// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * FootPrint Express shell — thinned; CAS/projects/proxy live in server/*.
 * NUCLEUS target: petalTongue serves SPA · nestGate footprint.* · songBird drawbridge.
 */
import express from 'express';
import type { Request, Response } from 'express';
import type { Server } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';
import { execFile } from 'node:child_process';
import type { ErrorResponse } from './types/project.js';
import { parseCommandPayload } from './agent/protocol.js';
import {
  initAgentBridge,
  getShadowState,
  isBrowserConnected,
  sendCommand,
  sendAgentMessage,
  sendAgentAction,
  getUserMessages,
} from './agent/server-bridge.js';
import { initPetalBridge } from './petal-bridge.js';
import {
  JSON_BODY_LIMIT,
  SHUTDOWN_GRACE_MS,
  SERVER_PORT,
  AGENT_PATH,
  HEALTH_PATH,
  AGENT_BRIDGE_PATH,
  APP_VERSION,
} from './constants.js';
import { cspImgSrcHosts } from './core/manifest.js';
import { registerOfflinePackRoutes } from './server/offline-pack-routes.js';
import { initEyesBridge, registerEyesHttp } from './server/eyes-bridge.js';
import { registerIntelligenceRoutes } from './server/intelligence.js';
import { registerCasRoutes } from './server/cas-routes.js';
import { registerProjectRoutes } from './server/project-routes.js';
import { registerProxyRoutes } from './server/proxy-routes.js';
import { petalSpaAlive, petalSpaOrigin, registerPetalSpaProxy } from './server/petal-spa-proxy.js';
import { EXPRESS_PEEL, listPresentPrimalBins } from './primal-bins.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = join(__dirname, '..');
const CAS_HINT = '/api/cas';

export interface ServerOptions {
  readonly root?: string;
  readonly projectsDir?: string;
  readonly cacheDir?: string;
  readonly enableAgentBridge?: boolean;
}

export async function createApp(options: ServerOptions = {}): Promise<express.Application> {
  const root = options.root ?? DEFAULT_ROOT;
  const projectsDir = options.projectsDir ?? process.env['FOOTPRINT_PROJECTS_DIR'] ?? join(root, 'projects');
  const cacheDir = options.cacheDir ?? process.env['FOOTPRINT_CACHE_DIR'] ?? join(root, 'cache');

  const app = express();

  app.use(express.json({ limit: JSON_BODY_LIMIT }));
  app.use(express.text({ limit: JSON_BODY_LIMIT, type: 'text/plain' }));

  const skipCsp = process.env['SKIP_CSP'] === '1';
  app.use((_req: Request, res: Response, next: () => void) => {
    if (!skipCsp) {
      const imgSrc = ["'self'", 'data:', 'blob:', ...cspImgSrcHosts()].join(' ');
      res.setHeader(
        'Content-Security-Policy',
        [
          "default-src 'self'",
          "script-src 'self'",
          "style-src 'self' 'unsafe-inline'",
          `img-src ${imgSrc}`,
          "connect-src 'self' ws: wss:",
          "font-src 'self'",
          "frame-src 'none'",
          "object-src 'none'",
          "frame-ancestors 'none'",
        ].join('; '),
      );
      res.setHeader('X-Frame-Options', 'DENY');
    } else {
      // Desktop: Electron may load file:// OR same-origin /earth-shell.
      // CSP '*' does NOT match file: — must list file: explicitly.
      res.setHeader(
        'Content-Security-Policy',
        "frame-ancestors 'self' file: null http://127.0.0.1:* http://localhost:* http://192.168.4.248:* *",
      );
      res.setHeader('Access-Control-Allow-Origin', '*');
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const publicDir = join(root, 'public');
  const desktopDir = join(root, 'desktop');

  // Same-origin Earth shell for the EXE (avoids file:// → iframe ERR_BLOCKED_BY_RESPONSE)
  const sendDesktopShell = async (name: string, res: Response): Promise<void> => {
    const path = join(desktopDir, name);
    if (!existsSync(path)) {
      res.status(404).type('text/plain').send(`missing ${name}`);
      return;
    }
    const html = await readFile(path, 'utf8');
    res.type('html').send(html);
  };
  app.get('/earth-shell', (_req, res) => {
    void sendDesktopShell('shell.html', res);
  });
  app.get('/earth-shell-tri', (_req, res) => {
    void sendDesktopShell('shell-tri.html', res);
  });

  // Cycle 12: petalTongue is SPA truth — Express serves plates + API.
  // TRUE LOCAL / desk: fall back to dist/client husk when petalTongue is down.
  // Built index references /footprint/assets/* — mount client under BOTH roots.
  const clientDir = join(root, 'dist', 'client');
  const trueLocal =
    process.env['FOOTPRINT_TRUE_LOCAL'] === '1' || process.env['FOOTPRINT_OFFLINE'] === '1';
  const assetsDir = join(clientDir, 'assets');
  if (existsSync(assetsDir)) {
    app.use('/footprint/assets', express.static(assetsDir));
    app.use('/assets', express.static(assetsDir));
  }

  const sendMembrane = async (res: Response): Promise<void> => {
    const html = await readFile(join(publicDir, 'membrane.html'), 'utf8');
    res.type('html').send(html);
  };
  const sendGis = async (res: Response): Promise<void> => {
    const husk = join(clientDir, 'index.html');
    const devIndex = join(root, 'index.html');
    const chosen = existsSync(husk) ? husk : devIndex;
    if (!existsSync(chosen)) {
      res.status(503).type('text/plain').send('GIS entry is not built.');
      return;
    }
    res.type('html').send(await readFile(chosen, 'utf8'));
  };
  app.get(['/', '/membrane', '/footprint', '/footprint/'], (req: Request, res: Response) => {
    if (req.query['activate'] === 'gis') {
      void sendGis(res);
      return;
    }
    void sendMembrane(res);
  });
  app.get(['/gis', '/gis.html', '/footprint/gis', '/footprint/gis.html'], (_req: Request, res: Response) => {
    void sendGis(res);
  });

  let activeProvisions = 0;
  const provisionScript = join(root, 'scripts', 'provision_mouth.py');
  app.get(['/provision', '/footprint/provision'], (req: Request, res: Response) => {
    res.set('Cache-Control', 'no-store');
    if (activeProvisions >= 2) {
      res.set('Retry-After','1').status(503).json({error:'Provider busy',executed:[],validated:false});
      return;
    }
    const q = req.query;
    if (Object.entries(q).some(([k,v]) => !['west','south','east','north','z','layers'].includes(k)
        || typeof v !== 'string' || !v || v.length > 96)) {
      res.status(400).json({error:'Invalid viewport',executed:[],validated:false});
      return;
    }
    const pick = (key: string, fallback: string): string => {
      const value = q[key];
      return typeof value === 'string' && value.length > 0 ? value : fallback;
    };
    activeProvisions++;
    execFile(
      process.platform === 'win32' ? 'python' : 'python3',
      [
        provisionScript,
        'once',
        '--seat', 'footprint-express',
        '--west', pick('west', '-180'),
        '--south', pick('south', '-85'),
        '--east', pick('east', '180'),
        '--north', pick('north', '85'),
        '--z', pick('z', '2'),
        '--layers', pick('layers', 'places'),
      ],
      { encoding:'utf8', windowsHide:true, maxBuffer:160000, timeout:4000 },
      (error, stdout) => {
        activeProvisions--;
        if (error) {
          const invalid = error.code === 2;
          res.status(invalid ? 400 : 503).json({
            error:invalid ? 'Invalid viewport or layer' : 'Provider unavailable',executed:[],validated:false
          });
          return;
        }
        res.type('json').send(stdout.trim());
      },
    );
  });

  app.use('/footprint', express.static(publicDir));
  app.use(express.static(publicDir));

  await mkdir(projectsDir, { recursive: true });
  await mkdir(cacheDir, { recursive: true });

  const neuralApi = registerCasRoutes(app);
  registerProjectRoutes(app, projectsDir, neuralApi);
  registerProxyRoutes(app, cacheDir);
  registerPetalSpaProxy(app);

  app.get(`${AGENT_PATH}/status`, (_req: Request, res: Response) => {
    const state = getShadowState();
    res.json({
      connected: isBrowserConnected(),
      entityCount: state.length,
      timestamp: Date.now(),
    });
  });

  app.get(`${AGENT_PATH}/state`, (_req: Request, res: Response) => {
    res.json({
      entities: getShadowState(),
      connected: isBrowserConnected(),
      timestamp: Date.now(),
    });
  });

  app.post(`${AGENT_PATH}/command`, async (req: Request, res: Response) => {
    const payload = parseCommandPayload(req.body);
    if (!payload) {
      res
        .status(400)
        .json({ error: 'Invalid command payload — must include a known "action" field' } satisfies ErrorResponse);
      return;
    }

    const result = await sendCommand(payload);
    const eid =
      payload.action === 'remove-entity' || payload.action === 'update-component' || payload.action === 'move-geometry'
        ? payload.entityId
        : undefined;
    sendAgentAction(`Executed ${payload.action}`, eid);
    if (result.ok) {
      res.json(result);
    } else {
      res.status(result.error === 'No browser connected' ? 503 : 500).json(result);
    }
  });

  app.get(`${AGENT_PATH}/messages`, (req: Request, res: Response) => {
    const flush = req.query['flush'] !== 'false';
    res.json({ messages: getUserMessages(flush) });
  });

  app.post(`${AGENT_PATH}/messages`, (req: Request, res: Response) => {
    const body: unknown = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({ error: 'Missing "text" field' });
      return;
    }
    const text = (body as Record<string, unknown>)['text'];
    if (typeof text !== 'string' || text.length === 0) {
      res.status(400).json({ error: 'Missing "text" field' });
      return;
    }

    const delivered = sendAgentMessage(text);
    res.json({ delivered, timestamp: Date.now() });
  });

  app.get(HEALTH_PATH, (_req: Request, res: Response) => {
    void petalSpaAlive().then((petalUp) => {
      res.json({
        status: 'ok',
        version: APP_VERSION,
        uptime: Math.floor(process.uptime()),
        agentConnected: isBrowserConnected(),
        timestamp: Date.now(),
        nucleus: {
          composition: 'footprint_composition',
          cycle: 15,
          cas: `${CAS_HINT}/health`,
          footprintPing: `${CAS_HINT}/footprint/ping`,
          nucleusDogfood: `${CAS_HINT}/nucleus/dogfood`,
          petalSpa: `${petalSpaOrigin()}/footprint/`,
          petalSpaAlive: petalUp,
          expressRole: 'api-peel+petal-proxy-only',
          clientHusk: 'crushed',
          expressPeel: EXPRESS_PEEL,
          primalBinsPresent: listPresentPrimalBins(),
          law: 'JS jelly→TS/rustscript evidence→.rs UniBin truth · petal owns SPA · songBird owns /ext',
        },
      });
    });
  });

  registerOfflinePackRoutes(app, cacheDir);
  registerEyesHttp(app);
  registerIntelligenceRoutes(app, join(root, 'data'));

  // SPA catch-all: TRUE LOCAL husk index.html · else petalTongue 503
  app.get('{*path}', async (req: Request, res: Response) => {
    if (trueLocal && existsSync(join(clientDir, 'index.html'))) {
      try {
        const html = await readFile(join(clientDir, 'index.html'), 'utf8');
        res.type('html').send(html);
        return;
      } catch {
        /* fall through */
      }
    }
    res.status(503).json({
      error: 'SPA crushed off Express — drink petalTongue',
      petalSpa: `${petalSpaOrigin()}/footprint/`,
      hint: 'systemctl --user start footprint-petal.service',
      path: req.path,
    });
  });

  return app;
}

export interface StartServerOptions extends ServerOptions {
  readonly port?: number;
}

export async function startServer(options: StartServerOptions = {}): Promise<Server> {
  const app = await createApp(options);
  const port = options.port ?? (Number(process.env['PORT']) || SERVER_PORT);
  const server = app.listen(port);

  if (options.enableAgentBridge !== false) {
    initAgentBridge(server);
  }
  initPetalBridge(server);
  initEyesBridge(server);

  console.log(`FootPrint server running at http://localhost:${String(port)}`);
  console.log(`  Agent WebSocket: ws://localhost:${String(port)}${AGENT_BRIDGE_PATH}`);
  console.log(`  Eyes WebSocket:  ws://localhost:${String(port)}/ws/eyes`);
  console.log(`  Agent REST API:  http://localhost:${String(port)}${AGENT_PATH}/`);
  console.log(`  Health check:    http://localhost:${String(port)}${HEALTH_PATH}`);
  console.log(`  nestGate CAS:    http://localhost:${String(port)}${CAS_HINT}/footprint/ping`);

  return server;
}

function isMainModule(): boolean {
  if (!process.argv[1]) return false;
  return import.meta.url === pathToFileURL(process.argv[1]).href;
}

if (isMainModule()) {
  const server = await startServer();

  function shutdown(): void {
    console.log('Shutting down…');
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => {
      process.exit(1);
    }, SHUTDOWN_GRACE_MS);
  }

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
