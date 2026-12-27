// Own 8-bit torch with a living flame: hand-drawn frames, a soft warm halo that breathes, two embers.
// One animated SVG (SMIL), 24x30 art pixels shown at 3 css px each. r=red o=orange y=yellow w=core
const FRAMES = [
`
..........
....r.....
....rr....
...ror....
...rooor..
..rooyor..
..royyyor.
.rooywyor.
.royywwyo.
.royywwyor
..royyyor.`,
`
.....r....
.....r....
....rr....
....ror...
..rroor...
..rooyor..
.rooyyoor.
.royywyor.
.royywwyo.
rooywwyyor
.royyyyor.`,
`
..........
.......r..
.....rr...
....roor..
...rooor..
..royyor..
.rooyyyor.
.royywyor.
royywwwyo.
.royywwyor
..royyyor.`,
`
..........
...r......
...rr..r..
...ror....
..rooor...
..royoor..
.royyyor..
.royywyor.
.roywwyyor
rooywwwyor
.royyyyor.`,
`
......r...
..........
....r.....
...rrr....
...roorr..
..rooyoor.
..royyyor.
.royywyor.
.royywwyor
.royywwyor
..royyyor.`,
`
..........
....rr....
....ror...
...roor...
..rooyor..
..royyor..
.rooyyyor.
.royywyor.
.royywwyo.
rooywwyyor
.royyyyor.`,
];
const COLOR = { r: '#a83a18', o: '#e8741f', y: '#ffbb3d', w: '#fff0b8' };
const cell = (x, y, w, h, c) => `<path fill='${c}' d='M${x} ${y}h${w}v${h}h-${w}z'/>`;

function frame(art, i, n, dur) {
  const rows = art.replace(/^\n/, '').split('\n');
  if (rows.length !== 11 || rows.some((r) => r.length !== 10)) throw new Error('flame frame must be 10x11: ' + i);
  let body = '';
  rows.forEach((row, y) => { for (const m of row.matchAll(/([royw])\1*/g)) body += cell(7 + m.index, 7 + y, m[0].length, 1, COLOR[m[1]]); });
  // shown only during its own slice of the loop
  const values = Array.from({ length: n }, (_, k) => (k === i ? 'inline' : 'none')).join(';');
  return `<g display='${i ? 'none' : 'inline'}'><animate attributeName='display' calcMode='discrete' values='${values}' dur='${dur}s' repeatCount='indefinite'/>${body}</g>`;
}

const ember = (x, dx, dur, begin) => `<rect x='${x}' y='8' width='1' height='1' fill='#ffbb3d' opacity='0'>`
  + `<animate attributeName='y' values='9;0' dur='${dur}s' begin='${begin}s' repeatCount='indefinite'/>`
  + `<animate attributeName='x' values='${x};${x + dx};${x}' dur='${dur}s' begin='${begin}s' repeatCount='indefinite'/>`
  + `<animate attributeName='opacity' values='0;.9;.5;0' dur='${dur}s' begin='${begin}s' repeatCount='indefinite'/></rect>`;

/** `second` gives the other torch its own order and pace, so the two never move in step. */
export function torchSvg(second = false) {
  const frames = second ? [3, 4, 5, 0, 1, 2].map((k) => FRAMES[k]) : FRAMES;
  const dur = second ? 0.96 : 0.84;
  const glow = second ? 3.4 : 2.9;
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 30' width='72' height='90' shape-rendering='crispEdges'>`
    + `<defs><radialGradient id='g'><stop offset='0' stop-color='#ffb44a' stop-opacity='.55'/><stop offset='.35' stop-color='#ff8a2a' stop-opacity='.24'/><stop offset='.7' stop-color='#d9541a' stop-opacity='.07'/><stop offset='1' stop-color='#d9541a' stop-opacity='0'/></radialGradient></defs>`
    + `<circle cx='12' cy='13' r='12' fill='url(#g)' shape-rendering='auto'>`
    + `<animate attributeName='opacity' values='.78;1;.84;.95;.72;.9;.78' dur='${glow}s' repeatCount='indefinite'/>`
    + `<animate attributeName='r' values='11;12;11.3;11.8;10.8;11.6;11' dur='${glow}s' repeatCount='indefinite'/></circle>`
    + cell(9, 18, 6, 1, '#c39a56') + cell(10, 19, 4, 1, '#7a5c33') + cell(11, 20, 2, 5, '#7a5c33') + cell(11, 20, 1, 5, '#9b7a45')
    + frames.map((f, i) => frame(f, i, frames.length, dur)).join('')
    + ember(10, -2, second ? 2.7 : 2.3, 0.4) + ember(13, 2, second ? 3.3 : 3.7, 1.5)
    + `</svg>`;
}
