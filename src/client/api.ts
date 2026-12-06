// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Backend abstraction — evidence layer (TS + rustscript Result).
 * Throws only at the edge for legacy callers; prefer *Result helpers.
 */
import type { Result } from '@protokarya/rustscript';
import { Ok, Err, isOk } from '@protokarya/rustscript';
import type { ProjectFile, SaveResponse, DeleteResponse } from '../types/project.js';
import { PROXY_PATH, PROJECTS_PATH, WS_PATH, AGENT_BRIDGE_PATH } from '../constants.js';

export type ApiError = { readonly path: string; readonly reason: string };

/** Optional absolute API origin when SPA is on petalTongue (:8096) and peel is :3002. */
function apiBase(): string {
  if (typeof document === 'undefined') return '';
  const meta = document.querySelector('meta[name="footprint-api"]');
  if (meta instanceof HTMLMetaElement && meta.content.trim()) {
    return meta.content.replace(/\/$/, '');
  }
  return '';
}

function apiPath(path: string): string {
  return `${apiBase()}${path}`;
}

function unwrapOrThrow<T>(res: Result<T, ApiError>, label: string): T {
  if (isOk(res)) return res.value;
  throw new Error(`${label}: ${res.error.reason} (${res.error.path})`);
}

// ── Proxy (external data sources) ───────────────────

export function proxyUrl(externalUrl: string): string {
  return `${apiPath(PROXY_PATH)}?url=${encodeURIComponent(externalUrl)}`;
}

export async function proxyGetResult<T = unknown>(
  externalUrl: string,
): Promise<Result<T, ApiError>> {
  const path = proxyUrl(externalUrl);
  try {
    const resp = await fetch(path);
    if (!resp.ok) return Err({ path, reason: `Proxy GET ${String(resp.status)}` });
    return Ok((await resp.json()) as T);
  } catch (e: unknown) {
    return Err({ path, reason: e instanceof Error ? e.message : 'fetch failed' });
  }
}

export async function proxyGet<T = unknown>(externalUrl: string): Promise<T> {
  return unwrapOrThrow(await proxyGetResult<T>(externalUrl), `Proxy GET ${externalUrl}`);
}

export async function proxyPostResult<T = unknown>(
  externalUrl: string,
  body: string,
): Promise<Result<T, ApiError>> {
  const path = proxyUrl(externalUrl);
  try {
    const resp = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body,
    });
    if (!resp.ok) return Err({ path, reason: `Proxy POST ${String(resp.status)}` });
    return Ok((await resp.json()) as T);
  } catch (e: unknown) {
    return Err({ path, reason: e instanceof Error ? e.message : 'fetch failed' });
  }
}

export async function proxyPost<T = unknown>(externalUrl: string, body: string): Promise<T> {
  return unwrapOrThrow(await proxyPostResult<T>(externalUrl, body), `Proxy POST ${externalUrl}`);
}

// ── Project persistence ─────────────────────────────

export async function listProjectsResult(): Promise<Result<readonly string[], ApiError>> {
  const path = apiPath(PROJECTS_PATH);
  try {
    const resp = await fetch(path);
    if (!resp.ok) return Err({ path, reason: `listProjects ${String(resp.status)}` });
    return Ok((await resp.json()) as string[]);
  } catch (e: unknown) {
    return Err({ path, reason: e instanceof Error ? e.message : 'fetch failed' });
  }
}

export async function listProjects(): Promise<readonly string[]> {
  return unwrapOrThrow(await listProjectsResult(), 'listProjects');
}

export async function loadProjectResult(name: string): Promise<Result<ProjectFile, ApiError>> {
  const path = `${apiPath(PROJECTS_PATH)}/${encodeURIComponent(name)}`;
  try {
    const resp = await fetch(path);
    if (!resp.ok) return Err({ path, reason: `loadProject ${String(resp.status)}` });
    return Ok((await resp.json()) as ProjectFile);
  } catch (e: unknown) {
    return Err({ path, reason: e instanceof Error ? e.message : 'fetch failed' });
  }
}

export async function loadProject(name: string): Promise<ProjectFile> {
  return unwrapOrThrow(await loadProjectResult(name), 'loadProject');
}

export async function saveProjectResult(
  name: string,
  data: ProjectFile,
): Promise<Result<SaveResponse, ApiError>> {
  const path = `${apiPath(PROJECTS_PATH)}/${encodeURIComponent(name)}`;
  try {
    const resp = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!resp.ok) return Err({ path, reason: `saveProject ${String(resp.status)}` });
    return Ok((await resp.json()) as SaveResponse);
  } catch (e: unknown) {
    return Err({ path, reason: e instanceof Error ? e.message : 'fetch failed' });
  }
}

export async function saveProject(name: string, data: ProjectFile): Promise<SaveResponse> {
  return unwrapOrThrow(await saveProjectResult(name, data), 'saveProject');
}

export async function deleteProjectResult(name: string): Promise<Result<DeleteResponse, ApiError>> {
  const path = `${apiPath(PROJECTS_PATH)}/${encodeURIComponent(name)}`;
  try {
    const resp = await fetch(path, { method: 'DELETE' });
    if (!resp.ok) return Err({ path, reason: `deleteProject ${String(resp.status)}` });
    return Ok((await resp.json()) as DeleteResponse);
  } catch (e: unknown) {
    return Err({ path, reason: e instanceof Error ? e.message : 'fetch failed' });
  }
}

export async function deleteProject(name: string): Promise<DeleteResponse> {
  return unwrapOrThrow(await deleteProjectResult(name), 'deleteProject');
}

// ── WebSocket ───────────────────────────────────────

function wsHost(): string {
  const base = apiBase();
  if (!base) return location.host;
  try {
    return new URL(base).host;
  } catch {
    return location.host;
  }
}

export function agentWsUrl(): string {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${wsHost()}${AGENT_BRIDGE_PATH}?agent=1`;
}

export function petalTongueWsUrl(): string {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${wsHost()}${WS_PATH}`;
}
