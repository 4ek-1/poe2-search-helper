// Own 8-bit backdrop for the menu: Vaal-like stepped temple, moon and broken columns at dusk.
// 260x32 art pixels shown at 3 css px each; phones show the middle 130.
export function sceneSvg() {
  const W = 260, H = 32, out = [];
  const r = (x, y, w, h, c) => out.push(`<path fill='${c}' d='M${x} ${y}h${w}v${h}h-${w}z'/>`);
  // flat sky bands with one checker row between them
  const sky = [['#0a0d12', 0], ['#171820', 8], ['#2b1c1e', 14], ['#4f2519', 19], ['#86341f', 23], ['#c25a28', 27]];
  sky.forEach(([c, y], i) => {
    r(0, y, W, (sky[i + 1]?.[1] ?? H) - y, c);
    if (i) { let d = ''; for (let x = 0; x < W; x += 2) d += `M${x} ${y - 1}h1v1h-1z`; out.push(`<path fill='${c}' d='${d}'/>`); }
  });
  // stars: uneven pace and start so they never blink together; every third one flashes a small cross
  const anim = (attr, values, dur, begin) => `<animate attributeName='${attr}' values='${values}' dur='${dur}s' begin='-${begin}s' repeatCount='indefinite'/>`;
  const star = (x, y, i) => {
    const dur = (2.3 + ((i * 7) % 11) * 0.37).toFixed(2), begin = (((i * 13) % 17) * 0.29).toFixed(2);
    out.push(`<path fill='#f6e7b4' d='M${x} ${y}h1v1h-1z'>${anim('opacity', '1;.85;.25;.7;1;1;.55;1', dur, begin)}</path>`);
    if (i % 3 === 0) out.push(`<path fill='#f6e7b4' opacity='0' d='M${x} ${y - 1}h1v1h-1zM${x - 1} ${y}h1v1h-1zM${x + 1} ${y}h1v1h-1zM${x} ${y + 1}h1v1h-1z'>${anim('opacity', '0;0;0;0;.65;0;0', dur, begin)}</path>`);
  };
  for (const [i, [x, y]] of [[72, 3], [80, 9], [87, 2], [95, 12], [126, 2], [135, 7], [141, 3], [150, 11], [178, 5], [186, 13], [190, 2], [20, 4], [44, 9], [214, 6], [238, 3]].entries()) star(x, y, i);
  // moon
  r(162, 3, 6, 1, '#f6e7b4'); r(161, 4, 8, 6, '#f6e7b4'); r(162, 10, 6, 1, '#f6e7b4'); r(163, 5, 2, 2, '#d8c48c'); r(166, 8, 2, 1, '#d8c48c');
  // far hills
  for (const [x, w, y] of [[0, 30, 25], [30, 26, 23], [56, 22, 25], [78, 18, 24], [128, 20, 23], [148, 26, 25], [174, 30, 22], [204, 26, 24], [230, 30, 23]]) r(x, y, w, H - y, '#3a1c18');
  // temple: tiers lit from the right, stairway, glowing door
  const cx = 112;
  for (const [half, y] of [[34, 25], [27, 21], [20, 17], [13, 13]]) {
    r(cx - half, y, half * 2, 4, '#15100d'); r(cx - half, y, half * 2, 1, '#8a4a2c'); r(cx + half - 1, y + 1, 1, 3, '#c8694a');
  }
  r(cx - 6, 7, 12, 6, '#15100d'); r(cx - 8, 6, 16, 1, '#c8694a'); r(cx - 6, 5, 12, 1, '#15100d');
  r(cx - 4, 13, 8, 16, '#2a1a14');
  for (let y = 14; y < 29; y += 2) r(cx - 3, y, 6, 1, '#5a3420');
  // doorway fire: five small flame shapes in turn, warm light breathing around the door
  out.push(`<defs><radialGradient id='d'><stop offset='0' stop-color='#ffb44a' stop-opacity='.6'/><stop offset='.45' stop-color='#f0701f' stop-opacity='.22'/><stop offset='1' stop-color='#f0701f' stop-opacity='0'/></radialGradient></defs>`);
  out.push(`<ellipse cx='${cx}' cy='11' rx='11' ry='9' fill='url(#d)' shape-rendering='auto'><animate attributeName='opacity' values='.75;1;.8;.95;.68;.9;.75' dur='2.7s' repeatCount='indefinite'/></ellipse>`);
  r(cx - 2, 8, 4, 5, '#8a2f14');
  const fire = [
    ['.oo.', '.oyo', 'oyyo', 'oywo', 'ywwy'], ['.o..', '.oo.', 'oyyo', 'oywo', 'oywy'], ['..o.', '.yo.', 'oyyo', 'owyo', 'ywwy'],
    ['....', 'o.o.', 'oyoo', 'oyyo', 'ywwy'], ['.o..', 'oyo.', 'oyyo', 'oywo', 'ywyo'],
  ];
  const tone = { o: '#e8741f', y: '#ffbb3d', w: '#fff0b8' };
  fire.forEach((rows, i) => {
    let body = '';
    rows.forEach((row, y) => [...row].forEach((c, x) => { if (tone[c]) body += `<path fill='${tone[c]}' d='M${cx - 2 + x} ${8 + y}h1v1h-1z'/>`; }));
    const values = fire.map((_, k) => (k === i ? 'inline' : 'none')).join(';');
    out.push(`<g display='${i ? 'none' : 'inline'}'><animate attributeName='display' calcMode='discrete' values='${values}' dur='.8s' repeatCount='indefinite'/>${body}</g>`);
  });
  // light on the top steps
  out.push(`<path fill='#f08a2c' opacity='.2' d='M${cx - 3} 14h6v1h-6zM${cx - 3} 16h6v1h-6z'><animate attributeName='opacity' values='.12;.3;.16;.26;.1;.22;.12' dur='2.7s' repeatCount='indefinite'/></path>`);
  // broken columns
  for (const [x, t] of [[72, 14], [180, 12], [22, 16], [230, 14]]) {
    r(x, t, 4, H - t, '#0c0806'); r(x - 1, t, 6, 2, '#0c0806'); r(x + 3, t + 2, 1, H - t - 2, '#a8503c');
  }
  // ground
  r(0, 29, W, 3, '#0c0806');
  for (let x = 1; x < W; x += 7) r(x, 29, 3, 1, '#5a3420');
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} ${H}' shape-rendering='crispEdges'>${out.join('')}</svg>`;
}
