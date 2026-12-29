// The README banner's backdrop, in the site's own 8-bit look (scripts/art/scene.mjs): dusk sky, moon,
// stepped temple with a burning door, broken columns, stone floor. Own art, no game art or logos.
// One art pixel = one unit of the viewBox. W x H is free; `o` says where things stand.
const FIRE = [
  ['.oo.', '.oyo', 'oyyo', 'oywo', 'ywwy'], ['.o..', '.oo.', 'oyyo', 'oywo', 'oywy'], ['..o.', '.yo.', 'oyyo', 'owyo', 'ywwy'],
  ['....', 'o.o.', 'oyoo', 'oyyo', 'ywwy'], ['.o..', 'oyo.', 'oyyo', 'oywo', 'ywyo'],
];
const TONE = { o: '#e8741f', y: '#ffbb3d', w: '#fff0b8' };

export function bannerScene(W, H, o) {
  const out = [];
  const r = (x, y, w, h, c) => out.push(`<path fill='${c}' d='M${x} ${y}h${w}v${h}h-${w}z'/>`);
  const anim = (attr, values, dur, begin = 0) => `<animate attributeName='${attr}' values='${values}' dur='${dur}s' begin='-${begin}s' repeatCount='indefinite'/>`;
  const floor = o.floor;

  // sky: flat bands, each joined to the next by two checker rows
  const sky = [['#090b10', 0], ['#0d1016', 0.2], ['#14151c', 0.38], ['#1d181d', 0.53], ['#2f1c1c', 0.66], ['#4b2419', 0.77], ['#74301d', 0.86], ['#a34822', 0.94]]
    .map(([c, k]) => [c, Math.round(k * floor)]);
  sky.forEach(([c, y], i) => {
    r(0, y, W, (sky[i + 1]?.[1] ?? H) - y, c);
    if (!i) return;
    let d = '';
    for (let x = 0; x < W; x += 2) d += `M${x} ${y - 1}h1v1h-1z`;
    for (let x = 1; x < W; x += 4) d += `M${x} ${y - 2}h1v1h-1z`;
    out.push(`<path fill='${c}' d='${d}'/>`);
  });

  // stars: uneven pace so they never blink together; every third one flashes a small cross
  for (const [i, [x, y]] of o.stars.entries()) {
    const dur = [2, 3, 6][(i * 7) % 3], begin = ((i * 13) % 17) * 0.29;
    out.push(`<path fill='#f6e7b4' d='M${x} ${y}h1v1h-1z'>${anim('opacity', '1;.85;.3;.7;1;1;.55;1', dur, begin)}</path>`);
    if (i % 3 === 0) out.push(`<path fill='#f6e7b4' opacity='0' d='M${x} ${y - 1}h1v1h-1zM${x - 1} ${y}h1v1h-1zM${x + 1} ${y}h1v1h-1zM${x} ${y + 1}h1v1h-1z'>${anim('opacity', '0;0;0;0;.65;0;0', dur, begin)}</path>`);
  }

  // moon
  if (o.moon) {
    const [mx, my] = o.moon, c = '#f6e7b4', s = '#d8c48c';
    r(mx + 3, my, 8, 1, c); r(mx + 1, my + 1, 12, 2, c); r(mx, my + 3, 14, 8, c); r(mx + 1, my + 11, 12, 2, c); r(mx + 3, my + 13, 8, 1, c);
    r(mx + 3, my + 4, 3, 3, s); r(mx + 9, my + 3, 2, 1, s); r(mx + 8, my + 8, 3, 2, s); r(mx + 4, my + 10, 2, 1, s);
  }

  // two rows of hills
  for (let x = 0, i = 0; x < W; i++) { const w = 18 + ((i * 11) % 17), h = 9 + ((i * 7) % 8); r(x, floor - h, w, h, '#3d1d18'); x += w; }
  for (let x = 0, i = 3; x < W; i++) { const w = 14 + ((i * 5) % 19), h = 3 + ((i * 5) % 6); r(x, floor - h, w, h, '#27130f'); x += w; }

  // temple: tiers lit from the right, stairway, glowing door
  const { x: cx, tiers, step, rise } = o.temple;
  const top = floor - tiers * rise;
  for (let k = 0; k < tiers; k++) {
    const y = floor - (k + 1) * rise, half = 13 + (tiers - 1 - k) * step;
    r(cx - half, y, half * 2, rise, '#15100d');
    r(cx - half, y, half * 2, 1, '#8a4a2c');
    r(cx + half - 1, y + 1, 1, rise - 1, '#c8694a');
    for (let x = cx - half + 3 + (k % 2) * 4; x < cx + half - 4; x += 9) r(x, y + Math.ceil(rise / 2), 4, 1, '#231914');
  }
  r(cx - 9, top - 8, 18, 8, '#15100d'); r(cx - 11, top - 9, 22, 1, '#c8694a'); r(cx - 9, top - 10, 18, 1, '#15100d'); r(cx - 5, top - 11, 10, 1, '#8a4a2c');
  r(cx - 5, top, 10, floor - top, '#2a1a14');
  for (let y = top + 1; y < floor; y += 2) r(cx - 4, y, 8, 1, '#5a3420');
  out.push(`<defs><radialGradient id='door'><stop offset='0' stop-color='#ffb44a' stop-opacity='.6'/><stop offset='.45' stop-color='#f0701f' stop-opacity='.22'/><stop offset='1' stop-color='#f0701f' stop-opacity='0'/></radialGradient></defs>`);
  out.push(`<ellipse cx='${cx}' cy='${top - 2}' rx='13' ry='10' fill='url(#door)' shape-rendering='auto'>${anim('opacity', '.75;1;.8;.95;.68;.9;.75', 3)}</ellipse>`);
  r(cx - 2, top - 5, 4, 5, '#8a2f14');
  FIRE.forEach((rows, i) => {
    let body = '';
    rows.forEach((row, y) => [...row].forEach((c, x) => { if (TONE[c]) body += `<path fill='${TONE[c]}' d='M${cx - 2 + x} ${top - 5 + y}h1v1h-1z'/>`; }));
    const values = FIRE.map((_, k) => (k === i ? 'inline' : 'none')).join(';');
    out.push(`<g display='${i ? 'none' : 'inline'}'><animate attributeName='display' calcMode='discrete' values='${values}' dur='.75s' repeatCount='indefinite'/>${body}</g>`);
  });
  out.push(`<path fill='#f08a2c' opacity='.2' d='M${cx - 4} ${top + 1}h8v1h-8zM${cx - 4} ${top + 3}h8v1h-8zM${cx - 4} ${top + 5}h8v1h-8z'>${anim('opacity', '.12;.3;.16;.26;.1;.22;.12', 3)}</path>`);

  // broken columns
  for (const [x, h] of o.columns) {
    const y = floor - h;
    r(x, y, 6, h, '#0c0806'); r(x - 1, y, 8, 2, '#0c0806'); r(x + 1, y - 1, 3, 1, '#0c0806');
    r(x + 5, y + 2, 1, h - 2, '#a8503c'); r(x + 2, y + 4, 1, h - 5, '#1b120e');
  }

  // floor: the site's offset bricks behind a lit edge
  r(0, floor, W, H - floor, '#0f0c09'); r(0, floor, W, 1, '#7a4a28');
  for (let y = floor + 1, k = 0; y < H; y += 5, k++) {
    r(0, y + 4, W, 1, '#070504');
    for (let x = (k % 2) * 8; x < W; x += 16) { r(x, y, 1, 4, '#070504'); r(x + 1, y, 15, 1, '#1d1812'); }
  }
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} ${H}' shape-rendering='crispEdges'>${out.join('')}</svg>`;
}
