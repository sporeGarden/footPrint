// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Pane / plane embed mode — FootPrint desktop shell owns the ONE guide window.
 * When `pane=1` (or trueLocal eye embed), suppress per-iframe welcome/tutorial
 * so guides are not cloned across the N planar eyes beneath.
 */

export function isPaneEmbed(): boolean {
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('pane') === '1' || q.get('pane') === 'true') return true;
    if (q.get('suppressGuide') === '1') return true;
    // nested in Electron shell triad
    if (window.self !== window.top && q.get('eye')) return true;
  } catch {
    /* ignore */
  }
  return false;
}
