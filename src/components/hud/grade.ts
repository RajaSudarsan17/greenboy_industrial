export type Zone = 'thermal' | 'dosing' | 'compliance';

export const ZONE_RGB: Record<Zone, [number, number, number]> = {
  thermal: [242, 169, 59],
  dosing: [43, 140, 230],
  compliance: [18, 165, 107],
};

export const ZONE_RGB_LIGHT: Record<Zone, [number, number, number]> = {
  thermal: [200, 90, 23],
  dosing: [2, 106, 162],
  compliance: [8, 116, 67],
};

type Stop = [target: string, zone: Zone, at?: number];

const HOME: Stop[] = [
  ['top', 'thermal'],
  ['hero-stage', 'dosing', 0.42],
  ['hero-stage', 'compliance', 0.62],
  ['blueprints', 'dosing'],
  ['partners-validation', 'compliance'],
];

export const GRADE_STOPS: Record<string, Stop[]> = {
  '/': HOME,
  '/homepage': HOME,
  '/products': [
    ['top', 'thermal'],
    ['technology', 'dosing'],
    ['certifications', 'compliance'],
  ],
  '/contact': [
    ['top', 'dosing'],
    ['about', 'dosing'],
  ],
  '/genset-fit': [
    ['top', 'thermal'],
    ['cpcb-iv-plus', 'compliance'],
  ],
  '/3d-explorer': [['top', 'dosing']],
  '/datsat': [['top', 'compliance']],
};

export const DEFAULT_STOPS: Stop[] = [['top', 'dosing']];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function gradeAt(
  stops: { y: number; zone: Zone }[],
  probe: number,
  blend: number,
  table: Record<Zone, [number, number, number]> = ZONE_RGB
) {
  if (!stops.length) return table.dosing;
  let i = 0;
  while (i + 1 < stops.length && stops[i + 1].y <= probe) i++;
  const cur = table[stops[i].zone];
  const next = stops[i + 1];
  if (!next) return cur;
  const t = Math.min(1, Math.max(0, (probe - (next.y - blend)) / blend));
  const to = table[next.zone];
  return [mix(cur[0], to[0], t), mix(cur[1], to[1], t), mix(cur[2], to[2], t)] as [
    number,
    number,
    number,
  ];
}
