// Same split logic as pace_band.scad (times are rounded DOWN = the faster time).
export const DISTANCES = { full: 42.195, half: 21.0975, '10k': 10 };
const HALF = 21.0975;

export function parseTime(t) {
  const p = String(t).split(':').map(x => parseInt(x.replace(/\D/g, '') || '0', 10));
  if (p.length >= 3) return p[0] * 3600 + p[1] * 60 + p[2];
  if (p.length === 2) return p[0] * 60 + p[1];
  return p[0];
}
export function validTime(t, parts) {
  const re = parts === 3 ? /^\d{1,2}:\d{1,2}:\d{1,2}$/ : /^\d{1,2}:\d{1,2}$/;
  return re.test(String(t).trim());
}
const pad2 = n => (n < 10 ? '0' : '') + n;
export function hms(s, forceH = false) {
  const t = Math.floor(s + 1e-6), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), x = t % 60;
  return h > 0 || forceH ? `${h}:${pad2(m)}:${pad2(x)}` : `${m}:${pad2(x)}`;
}
export function distKm(p) { return p.distance === 'custom' ? Number(p.custom_km) : DISTANCES[p.distance]; }

export function compute(p) {
  const DIST = distKm(p);
  const PACE = p.input_by === 'pace' ? parseTime(p.goal_pace) : parseTime(p.goal_time) / DIST;
  const GOAL = p.input_by === 'pace' ? PACE * DIST : parseTime(p.goal_time);
  const split = Number(p.split_km);
  const label = k => (p.show_k ? `${k}K` : `${k}`);
  const items = [];
  for (let i = 1; i * split <= DIST - 0.01 + 1e-9; i++) {
    const k = Math.round(i * split * 1000) / 1000;
    items.push({ k: label(k), t: hms(PACE * k) });
    if (DIST > 40 && k < HALF && k + split > HALF) items.push({ k: p.half_label, t: hms(PACE * HALF) });
  }
  items.push({ k: p.fin_label, t: hms(GOAL, true), fin: true });
  return { DIST, PACE, GOAL, goalTxt: hms(GOAL, true), paceTxt: hms(PACE), items, length: Number(p.wrist) + 41 };
}

// letters Inter can show on the 3D band (same set as the .scad width table)
export const BAND_CHARS = /^[A-Za-z0-9 \-.:/]*$/;
