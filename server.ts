import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

type GeminiClient = import('@google/genai').GoogleGenAI;
let cachedAi: GeminiClient | null = null;
async function getGeminiClient(): Promise<GeminiClient | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedAi) {
    const { GoogleGenAI } = await import('@google/genai');
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAi;
}

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface LunaRequestBody {
  message?: string;
  history?: ChatTurn[];
  lang?: 'ru' | 'en';
  context?: {
    city?: string;
    weather?: string;
    theme?: string;
    wallpaper?: string;
    brightness?: number;
    openTabs?: string[];
    notesCount?: number;
    userName?: string;
  };
}

const RSS_FEEDS: Record<string, { label: string; url: string }> = {
  main: { label: 'Lenta.ru', url: 'https://lenta.ru/rss/top7' },
  tech: { label: 'Habr', url: 'https://habr.com/ru/rss/news/?fl=ru' },
  world: { label: 'РИА Мир', url: 'https://ria.ru/export/rss2/world/index.xml' },
};

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRssItems(xml: string, label: string) {
  const items: Array<{
    title: string;
    description: string;
    link: string;
    pubDate: string;
    source: string;
  }> = [];
  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
  for (const block of itemMatches.slice(0, 10)) {
    const titleMatch = block.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    const descMatch = block.match(/<description\b[^>]*>([\s\S]*?)<\/description>/i);
    const linkMatch = block.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i);
    const dateMatch = block.match(/<pubDate\b[^>]*>([\s\S]*?)<\/pubDate>/i);

    const title = decodeXmlEntities(titleMatch?.[1] ?? '');
    const description = decodeXmlEntities(descMatch?.[1] ?? '');
    const rawLink = decodeXmlEntities(linkMatch?.[1] ?? '');
    const link = /^https?:\/\//i.test(rawLink) ? rawLink : '#';
    const pubDate = decodeXmlEntities(dateMatch?.[1] ?? '');

    if (title) {
      items.push({
        title,
        description: description.slice(0, 180),
        link,
        pubDate,
        source: label,
      });
    }
  }
  return items;
}

function buildSystemInstruction(body: LunaRequestBody): string {
  const lang = body.lang === 'en' ? 'English' : 'Russian';
  const ctx = body.context ?? {};
  return [
    `You are Luna AI 2.0, the built-in system assistant of Linux Mobile OS 4.0.`,
    `Respond concisely and helpfully in ${lang}. Use clean Markdown when useful (lists, inline code, bold).`,
    `Current OS state: user=${ctx.userName || 'guest'}, city=${ctx.city || 'Ростов-на-Дону'}, weather=${ctx.weather || 'unknown'}, theme=${ctx.theme || 'dark'}, wallpaper=${ctx.wallpaper || 'aurora_peaks'}, brightness=${ctx.brightness ?? 100}%, openApps=[${(ctx.openTabs ?? []).join(', ')}], notesCount=${ctx.notesCount ?? 0}.`,
    `If the user asks to perform an OS action, append ONE action tag at the very end of your response on a new line using this exact format:`,
    `[[ACTION:{"type":"open_app","app":"terminal|notes|files|calc|messenger|store|settings|clock|monitor"}]]`,
    `[[ACTION:{"type":"set_wallpaper","wallpaper":"aurora_peaks|midnight_dune|indigo|ocean|ember|forest"}]]`,
    `[[ACTION:{"type":"set_theme","theme":"dark|light"}]]`,
    `[[ACTION:{"type":"set_brightness","value":80}]]`,
    `[[ACTION:{"type":"toggle_tile","tile":"wifi|bt|sound|torch|aero|dnd","value":true}]]`,
    `[[ACTION:{"type":"create_note","title":"Title","content":"Body"}]]`,
    `[[ACTION:{"type":"set_city","city":"Moscow"}]]`,
    `[[ACTION:{"type":"send_chat","chatId":"lumen|saved","text":"Message"}]]`,
    `Only include [[ACTION:...]] when the user clearly requested a system change or action. Do not explain the tag syntax to the user.`,
  ].join('\n');
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.get('/api/download/html', (_req: Request, res: Response) => {
    const publicPath = path.resolve(__dirname, 'public', 'linux-mobile-os-4.0.html');
    const distPath = path.resolve(__dirname, 'dist', 'linux-mobile-os-4.0.html');
    const filePath = fs.existsSync(publicPath) ? publicPath : distPath;
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Standalone HTML build not found' });
      return;
    }
    res.download(filePath, 'linux-mobile-os-4.0.html', (err) => {
      if (err && !res.headersSent) {
        res.status(404).json({ error: 'Standalone HTML build not found' });
      }
    });
  });

  app.post('/api/luna', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as LunaRequestBody;
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!message) {
      res.status(400).json({ error: 'Message is required' });
      return;
    }

    const ai = await getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY не задан. Настройте ключ в панели Settings > Secrets.',
        code: 'MISSING_KEY',
      });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const abortController = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    });

    const history = Array.isArray(body.history) ? body.history.slice(-10) : [];
    const input =
      history.length > 0
        ? [
            ...history.map((turn) =>
              turn.role === 'user'
                ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: String(turn.text).slice(0, 1200) }] }
                : { type: 'model_output' as const, content: [{ type: 'text' as const, text: String(turn.text).slice(0, 1600) }] },
            ),
            { type: 'user_input' as const, content: [{ type: 'text' as const, text: message.slice(0, 2000) }] },
          ]
        : message.slice(0, 2000);

    try {
      const stream = await ai.interactions.create(
        {
          model: 'gemini-helium',
          input,
          system_instruction: buildSystemInstruction(body),
          generation_config: { thinking_level: 'low' },
          stream: true,
          store: false,
        },
        { signal: abortController.signal },
      );

      for await (const event of stream) {
        if (abortController.signal.aborted) break;
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          res.write(`data: ${JSON.stringify({ type: 'delta', text: event.delta.text })}\n\n`);
        }
      }

      if (!abortController.signal.aborted) {
        res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
      }
      res.end();
    } catch (err: unknown) {
      if (abortController.signal.aborted) {
        res.end();
        return;
      }
      const errObj = err as { status?: number; message?: string };
      const msg = errObj?.message || 'Ошибка обращения к Gemini API';
      res.write(`data: ${JSON.stringify({ type: 'error', error: msg, status: errObj?.status || 500 })}\n\n`);
      res.end();
    }
  });

  app.get('/api/weather', async (req: Request, res: Response) => {
    const city = String(req.query.city || 'Ростов-на-Дону').trim().slice(0, 80);
    const lang = String(req.query.lang || 'ru') === 'en' ? 'en' : 'ru';
    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=${lang}&format=json`;
      const geoRes = await fetch(geoUrl, { signal: AbortSignal.timeout(8000) });
      if (!geoRes.ok) throw new Error('Geocoding failed');
      const geoData = (await geoRes.json()) as {
        results?: Array<{ name: string; latitude: number; longitude: number; country?: string }>;
      };
      const place = geoData.results?.[0];
      if (!place) {
        res.status(404).json({ error: lang === 'en' ? 'City not found' : 'Город не найден' });
        return;
      }

      const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto`;
      const wxRes = await fetch(wxUrl, { signal: AbortSignal.timeout(8000) });
      if (!wxRes.ok) throw new Error('Forecast failed');
      const wxData = (await wxRes.json()) as {
        current?: {
          temperature_2m: number;
          relative_humidity_2m: number;
          wind_speed_10m: number;
          weather_code: number;
        };
      };
      const current = wxData.current;
      if (!current) throw new Error('Empty forecast');

      res.json({
        city: place.name,
        country: place.country || '',
        temp: Math.round(current.temperature_2m),
        humidity: Math.round(current.relative_humidity_2m),
        wind: Math.round(current.wind_speed_10m),
        code: current.weather_code,
        updatedAt: Date.now(),
      });
    } catch {
      res.status(502).json({ error: lang === 'en' ? 'Weather unavailable' : 'Погода временно недоступна' });
    }
  });

  app.get('/api/news', async (req: Request, res: Response) => {
    const cat = String(req.query.cat || 'main');
    const feed = RSS_FEEDS[cat] || RSS_FEEDS.main;
    try {
      const response = await fetch(feed.url, {
        headers: { 'User-Agent': 'Mozilla/5.0 LinuxMobileOS/4.0' },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const xml = await response.text();
      const items = parseRssItems(xml, feed.label);
      if (!items.length) throw new Error('No items');
      res.json({ source: feed.label, items, updatedAt: Date.now() });
    } catch {
      res.status(502).json({ error: 'Feed unavailable', source: feed.label });
    }
  });

  const distDir = path.resolve(__dirname, 'dist');
  const distIndex = path.join(distDir, 'index.html');

  const mountStaticDist = () => {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(distIndex)) {
        res.sendFile(distIndex);
      } else {
        res.status(404).send('Build output (dist/index.html) not found.');
      }
    });
  };

  if (!isProd) {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } catch (err) {
      console.warn('Vite dev middleware unavailable, falling back to static dist:', err);
      mountStaticDist();
    }
  } else {
    mountStaticDist();
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Linux Mobile OS 4.0 server listening on http://0.0.0.0:${PORT}`);
  });

  server.on('error', (err) => {
    console.error('Server listen error:', err);
    process.exit(1);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
