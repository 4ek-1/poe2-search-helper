// Own header emblem (not the game's logo): a bronze rune medallion holding an ember gem, 14x14.
export const ART = [
  '......KK......',
  '.....KLLK.....',
  '....KLLBBK....',
  '..KKLBssBBKK..',
  '.KLLBsKKsBBBK.',
  '.KLBsKRRKsLBK.',
  'KLBsKRWORKsBBK',
  'KLBsKRORRKsBDK',
  '.KLBsKRRKsBDK.',
  '.KBBBsKKsBDDK.',
  '..KKBBssBDKK..',
  '....KBBDDK....',
  '.....KBDK.....',
  '......KK......',
];
export const COLOR = { K: '#0a0706', L: '#e6bd6e', B: '#a5773c', D: '#6a4a26', s: '#2b2118', R: '#a5261c', O: '#f0701f', W: '#ffe9a8' };
export function emblemSymbol(id) {
  if (ART.length !== 14 || ART.some((r) => r.length !== 14)) throw new Error('emblem must be 14x14');
  const paths = Object.entries(COLOR).map(([ch, fill]) => {
    let d = '';
    ART.forEach((row, y) => { for (const m of row.matchAll(new RegExp(ch + '+', 'g'))) d += `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`; });
    return `<path fill="${fill}" d="${d}"/>`;
  }).join('');
  return `<symbol id="${id}" viewBox="0 0 14 14">${paths}</symbol>`;
}

/** The same emblem as one animated picture: breathing ember light, a slow glint over the bronze, one spark.
 *  22x22 art pixels (emblem in the middle) shown at 3 css px each, so the light can spread around it. */
export function emblemSvg() {
  const cells = (chars, ox = 4, oy = 4) => {
    let d = '';
    ART.forEach((row, y) => [...row].forEach((c, x) => { if (chars.includes(c)) d += `M${x + ox} ${y + oy}h1v1h-1z`; }));
    return d;
  };
  const body = Object.entries(COLOR).map(([ch, fill]) => `<path fill='${fill}' d='${cells(ch)}'/>`).join('');
  // glint: diagonal after diagonal of the bronze lights up briefly, then a long rest
  let glint = '';
  for (let k = 0; k < 27; k++) {
    let d = '';
    ART.forEach((row, y) => { const x = k - y; if (x >= 0 && x < 14 && 'LBD'.includes(row[x])) d += `M${x + 4} ${y + 4}h1v1h-1z`; });
    if (d) glint += `<path fill='#fff3c8' opacity='0' d='${d}'><animate attributeName='opacity' values='0;.8;0;0' keyTimes='0;.035;.09;1' dur='4.8s' begin='${(k * 0.035).toFixed(3)}s' repeatCount='indefinite'/></path>`;
  }
  const breathe = (values) => `<animate attributeName='opacity' values='${values}' dur='3.3s' repeatCount='indefinite'/>`;
  const glow = (id, color) => `<radialGradient id='${id}'><stop offset='0' stop-color='${color}' stop-opacity='.85'/><stop offset='.5' stop-color='${color}' stop-opacity='.28'/><stop offset='1' stop-color='${color}' stop-opacity='0'/></radialGradient>`;
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 22 22' width='66' height='66' shape-rendering='crispEdges'>`
    + `<defs>${glow('h', '#f0701f')}${glow('g', '#ffb44a')}</defs>`
    + `<circle cx='11' cy='11' r='11' fill='url(#h)' opacity='.3' shape-rendering='auto'>${breathe('.3;.55;.4;.5;.26;.42;.3')}</circle>`
    + `<path fill='#000' opacity='.8' transform='translate(.67 .67)' d='${cells('KLBDsROW')}'/>`
    + body
    + `<circle cx='11' cy='11' r='4.5' fill='url(#g)' opacity='.3' shape-rendering='auto'>${breathe('.25;.8;.45;.7;.2;.55;.25')}</circle>`
    + glint
    + `<rect x='11' y='9' width='1' height='1' fill='#ffd86b' opacity='0'><animate attributeName='y' values='9;9;1' keyTimes='0;.6;1' dur='5.4s' repeatCount='indefinite'/><animate attributeName='x' values='11;11;12;11' keyTimes='0;.6;.82;1' dur='5.4s' repeatCount='indefinite'/><animate attributeName='opacity' values='0;0;.95;0' keyTimes='0;.6;.68;1' dur='5.4s' repeatCount='indefinite'/></rect>`
    + `</svg>`;
}
