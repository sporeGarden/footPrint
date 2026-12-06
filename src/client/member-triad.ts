// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * MAP · GLOBE · ORRERY triad.
 * One face is CENTER (stage). The other two are GUIDES.
 * Zoom in/out swaps center ↔ guides among the three.
 *
 * Galaxy is orrery-outward (same triad seat as orrery; stage paints deeper).
 */
import type { Member } from './globe/constants.js';

export type TriadFace = 'map' | 'globe' | 'orrery';

export type TriadRoles = {
  readonly center: TriadFace;
  readonly guides: readonly [TriadFace, TriadFace];
  /** Leaflet/trackball member that owns the stage */
  readonly member: Member;
};

const ORDER: readonly TriadFace[] = ['map', 'globe', 'orrery'];

/** Map member → which triad face is central. */
export function triadCenterFromMember(member: Member): TriadFace {
  if (member === 'mercator') return 'map';
  if (member === 'globe') return 'globe';
  return 'orrery'; // solar + galaxy
}

export function triadRoles(member: Member): TriadRoles {
  const center = triadCenterFromMember(member);
  const guides = ORDER.filter((f) => f !== center) as [TriadFace, TriadFace];
  return { center, guides, member };
}

/** Promote a guide face to center → Member to apply. */
export function memberFromTriadFace(face: TriadFace): Member {
  if (face === 'map') return 'mercator';
  if (face === 'globe') return 'globe';
  return 'solar';
}

export function triadFaceLabel(face: TriadFace): string {
  switch (face) {
    case 'map':
      return 'MAP · Mercator';
    case 'globe':
      return 'GLOBE · sphere';
    case 'orrery':
      return 'ORRERY · ☉';
  }
}

export function triadLawLine(roles: TriadRoles): string {
  const [g0, g1] = roles.guides;
  return `TRIAD · center ${roles.center.toUpperCase()} · guides ${g0} + ${g1}`;
}

export function triadZoomHint(roles: TriadRoles): string {
  switch (roles.center) {
    case 'map':
      return 'MAP center · guides globe+orrery · zoom out → globe center';
    case 'globe':
      return 'GLOBE center · guides map+orrery · out → orrery · in → map';
    case 'orrery':
      return 'ORRERY center · guides map+globe · out → galaxy · in → globe';
  }
}
