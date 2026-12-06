// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * CAS client — rustscript Result evidence; throws only at legacy edges.
 */
import type { Result } from '@protokarya/rustscript';
import { Ok, Err, isOk } from '@protokarya/rustscript';
import type { ProjectFile } from '../types/project.js';
import { CAS_PATH, CAS_FAMILY } from '../constants.js';

export type CasError = { readonly path: string; readonly reason: string };

export interface CasStoreResult {
  readonly hash: string;
  readonly size: number;
  readonly stored: boolean;
}

export interface CasHashEntry {
  readonly hash: string;
  readonly size: number;
}

export interface CasListResult {
  readonly count: number;
  readonly hashes: readonly CasHashEntry[];
}

function unwrapOrThrow<T>(res: Result<T, CasError>, label: string): T {
  if (isOk(res)) return res.value;
  throw new Error(`${label}: ${res.error.reason} (${res.error.path})`);
}

/** Store a project in CAS. Returns the content hash. */
export async function casStoreProjectResult(
  project: ProjectFile,
): Promise<Result<CasStoreResult, CasError>> {
  const path = `${CAS_PATH}/store`;
  try {
    const resp = await fetch(path, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-CAS-Family': CAS_FAMILY,
      },
      body: JSON.stringify(project),
    });
    if (!resp.ok) return Err({ path, reason: `store ${String(resp.status)}` });
    return Ok((await resp.json()) as CasStoreResult);
  } catch (e: unknown) {
    return Err({ path, reason: e instanceof Error ? e.message : 'fetch failed' });
  }
}

export async function casStoreProject(project: ProjectFile): Promise<CasStoreResult> {
  return unwrapOrThrow(await casStoreProjectResult(project), 'CAS store');
}

/** Fetch a decoded project by content hash. */
export async function casFetchProjectResult(
  hash: string,
): Promise<Result<ProjectFile, CasError>> {
  const path = `${CAS_PATH}/fetch/${encodeURIComponent(hash)}`;
  try {
    const resp = await fetch(path);
    if (!resp.ok) return Err({ path, reason: `fetch ${String(resp.status)}` });
    return Ok((await resp.json()) as ProjectFile);
  } catch (e: unknown) {
    return Err({ path, reason: e instanceof Error ? e.message : 'fetch failed' });
  }
}

export async function casFetchProject(hash: string): Promise<ProjectFile> {
  return unwrapOrThrow(await casFetchProjectResult(hash), 'CAS fetch');
}

/** List all content hashes in the footPrint CAS family. */
export async function casListProjectsResult(): Promise<Result<CasListResult, CasError>> {
  const path = `${CAS_PATH}/index/${encodeURIComponent(CAS_FAMILY)}`;
  try {
    const resp = await fetch(path);
    if (!resp.ok) return Err({ path, reason: `index ${String(resp.status)}` });
    return Ok((await resp.json()) as CasListResult);
  } catch (e: unknown) {
    return Err({ path, reason: e instanceof Error ? e.message : 'fetch failed' });
  }
}

export async function casListProjects(): Promise<CasListResult> {
  return unwrapOrThrow(await casListProjectsResult(), 'CAS index');
}

/** Check if CAS is reachable — Result evidence, bool at the edge. */
export async function casHealthCheckResult(): Promise<Result<true, CasError>> {
  const path = `${CAS_PATH}/health`;
  try {
    const resp = await fetch(path, { method: 'GET' });
    if (!resp.ok) return Err({ path, reason: `health ${String(resp.status)}` });
    return Ok(true);
  } catch (e: unknown) {
    return Err({ path, reason: e instanceof Error ? e.message : 'fetch failed' });
  }
}

export async function casHealthCheck(): Promise<boolean> {
  return isOk(await casHealthCheckResult());
}
