// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Cycle 11 — Express husk proxies non-API GETs to petalTongue SPA (truth).
 * Same-origin /ext+/api stay on Express peel → nestGate/songBird.
 */
import type { Express, Request, Response, NextFunction } from 'express';

const API_PREFIXES = [
  '/api/',
  '/ext',
  '/ws',
  '/earth-shell',
  '/earth-shell-tri',
] as const;

function isApiPath(url: string): boolean {
  const path = url.split('?')[0] ?? url;
  return API_PREFIXES.some((p) => path === p || path.startsWith(p.endsWith('/') ? p : `${p}/`) || path === p);
}

export function petalSpaOrigin(): string {
  return (process.env['FOOTPRINT_PETAL_SPA'] ?? 'http://127.0.0.1:8096').replace(/\/$/, '');
}

/** True when petalTongue FootPrint SPA answers. */
export async function petalSpaAlive(origin = petalSpaOrigin()): Promise<boolean> {
  try {
    const r = await fetch(`${origin}/footprint/`, {
      method: 'HEAD',
      signal: AbortSignal.timeout(800),
    });
    return r.ok || r.status === 405;
  } catch {
    try {
      const r = await fetch(`${origin}/footprint/`, {
        method: 'GET',
        signal: AbortSignal.timeout(800),
      });
      return r.ok;
    } catch {
      return false;
    }
  }
}

/**
 * Proxy browser asset GETs to petalTongue. Falls through when petal is down
 * so local dist/client husk can still serve (degraded).
 */
export function registerPetalSpaProxy(app: Express): void {
  const origin = petalSpaOrigin();

  app.use(async (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }
    if (isApiPath(req.originalUrl)) {
      next();
      return;
    }

    const target = `${origin}${req.originalUrl}`;
    try {
      const upstream = await fetch(target, {
        method: req.method,
        headers: {
          Accept: req.headers.accept ?? '*/*',
          'User-Agent': req.headers['user-agent'] ?? 'footprint-petal-proxy',
        },
        redirect: 'manual',
        signal: AbortSignal.timeout(15_000),
      });

      if (upstream.status === 404 || upstream.status === 502 || upstream.status === 503) {
        next();
        return;
      }

      res.status(upstream.status);
      const ct = upstream.headers.get('content-type');
      if (ct) res.setHeader('Content-Type', ct);
      const cache = upstream.headers.get('cache-control');
      if (cache) res.setHeader('Cache-Control', cache);
      res.setHeader('X-FootPrint-SPA', 'petaltongue');
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.send(buf);
    } catch {
      next();
    }
  });
}
