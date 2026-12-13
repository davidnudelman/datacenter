'use strict';
// Immediate-mode isometric drawing. Unit dimensions are tiles in all three axes.
// A static landscape and machine layer is cached separately from live indicators.
let pen;
const vx = (x, y) => (x - y) * 32,
  vy = (x, y, z = 0) => (x + y) * 16 - z * 32;
const at = (x, y, z = 0) => [vx(x, y), vy(x, y, z)];
function polygon(points, color, line, width = 1) {
  pen.beginPath();
  pen.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) pen.lineTo(...points[i]);
  if (color) {
    pen.closePath();
    pen.fillStyle = color;
    pen.fill();
  }
  if (line) {
    pen.strokeStyle = line;
    pen.lineWidth = width;
    pen.stroke();
  }
}
function plate(x, y, z, w, h, color, line, width) {
  polygon([at(x, y, z), at(x + w, y, z), at(x + w, y + h, z), at(x, y + h, z)], color, line, width);
}
function face(x, y, z, w, h, c, side = false) {
  const u = side ? 0 : w,
    v = side ? w : 0;
  polygon([at(x, y, z), at(x + u, y + v, z), at(x + u, y + v, z + h), at(x, y, z + h)], c);
}
function box(x, y, z, w, h, d, top, left, right, stroke) {
  face(x, y + h, z, w, d, left);
  face(x + w, y, z, h, d, right, true);
  plate(x, y, z + d, w, h, top, stroke, 0.85);
}
function cable(points, c, line = 2) {
  polygon(
    points.map((t) => at(...t)),
    null,
    c,
    line,
  );
}
function ellipse(x, y, w, h, c, line, width = 1) {
  pen.beginPath();
  pen.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  pen.fillStyle = c;
  pen.fill();
  if (line) {
    pen.strokeStyle = line;
    pen.lineWidth = width;
    pen.stroke();
  }
}
function glow(x, y, r, rgb, str = 0.5, ratio = 1) {
  pen.save();
  pen.translate(x, y);
  pen.scale(1, ratio);
  const a = pen.createRadialGradient(0, 0, 0, 0, 0, r);
  a.addColorStop(0, 'rgba(' + rgb + ',' + str + ')');
  a.addColorStop(1, 'rgba(' + rgb + ',0)');
  pen.fillStyle = a;
  pen.fillRect(-r, -r, r * 2, r * 2);
  pen.restore();
}
function textAt(s, x, y, size, color, align = 'center') {
  pen.fillStyle = color;
  pen.textAlign = align;
  pen.font = '800 ' + size + 'px Manrope, sans-serif';
  pen.fillText(s, x, y);
}
function seeded(seed) {
  let n = seed | 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) | 0;
    return (n >>> 0) / 4294967296;
  };
}
function wire(x, y, kind, z = 0.03) {
  const isP = kind === 'pwire',
    grid = isP ? g.pWire : g.cWire;
  const col = isP ? '#ffb336' : '#0fc3fc',
    offset = isP ? 0.39 : 0.61;
  const near = (i, j) => grid[x + i + ',' + (y + j)];
  const p = [x + offset, y + offset, z];
  for (const [i, j] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]) {
    if (!near(i, j)) continue;
    const end = [i ? x + (i > 0 ? 1 : 0) : p[0], j ? y + (j > 0 ? 1 : 0) : p[1], z];
    cable([p, end], '#3d5267', 5.8);
    cable([p, end], col, 3.3);
    cable([p, end], '#ffffff88', 0.8);
  }
  plate(x + offset - 0.09, y + offset - 0.09, z, 0.18, 0.18, col, '#273b50', 0.7);
}
function fan(x, y, z, r, spin = 0) {
  const [a, b] = at(x, y, z);
  pen.save();
  pen.translate(a, b);
  pen.scale(1, 0.5);
  ellipse(0, 0, r, r, '#172a43', '#b7d1e5', 1.8);
  ellipse(0, 0, r * 0.89, r * 0.89, '#0e2039', '#485f78', 1);
  pen.rotate(spin);
  for (let i = 0; i < 8; i++) {
    pen.rotate(Math.PI / 4);
    polygon(
      [
        [0, 0],
        [r * 0.1, -r * 0.55],
        [r * 0.47, -r * 0.71],
        [r * 0.68, -r * 0.46],
        [r * 0.38, -r * 0.04],
      ],
      i % 2 ? '#4b7a99' : '#6196b2',
    );
  }
  ellipse(0, 0, r * 0.22, r * 0.22, '#1c344f', '#8ca8bf', 1.4);
  ellipse(0, 0, r * 0.78, r * 0.78, '#0c294408', '#b8e4ed66', 1);
  pen.restore();
}
function badge(x, y, z, s, col, side = false, size = 10) {
  pen.save();
  pen.translate(...at(x, y, z));
  pen.transform(1, side ? -0.5 : 0.5, 0, 1, 0, 0);
  textAt(s, 0, 0, size, col);
  pen.restore();
}
function server(x, y, z, live, color, scale = 1) {
  pen.save();
  pen.translate(...at(x, y, z));
  pen.scale(scale, scale);
  box(0.04, 0.04, 0, 0.92, 0.92, 0.13, '#32445b', '#192c40', '#152238');
  box(0.055, 0.055, 0.13, 0.89, 0.89, 1.52, '#425873', '#263e55', '#192d47', '#879cb7');
  face(0.11, 0.95, 0.18, 0.77, 1.34, '#0b172b');
  face(0.948, 0.13, 0.21, 0.73, 1.26, '#1c314c', true);
  for (let i = 0; i < 9; i++) {
    const d = 0.23 + i * 0.139;
    face(0.15, 0.953, d, 0.68, 0.096, i % 2 ? '#30465d' : '#344e68');
    face(0.18, 0.957, d + 0.022, 0.27, 0.036, live ? color : '#528ab4');
    face(0.52, 0.96, d + 0.02, 0.08, 0.04, i % 4 === 0 ? '#ffc862' : '#58edca');
    face(0.69, 0.96, d + 0.02, 0.065, 0.04, '#799db1');
  }
  face(0.966, 0.18, 0.18, 0.032, 1.31, live ? color : '#486786', true);
  for (let k = 0; k < 8; k++) face(0.95, 0.3, 0.38 + k * 0.074, 0.44, 0.02, '#09162d', true);
  face(0.14, 0.95, 1.51, 0.7, 0.062, color);
  plate(0.17, 0.18, 1.656, 0.64, 0.64, '#263b53', '#587189', 0.8);
  for (let i = 0; i < 5; i++) plate(0.24 + i * 0.1, 0.26, 1.662, 0.046, 0.48, '#101e31');
  if (live) glow(-12, -19, 20, color === '#bd93ff' ? '149,100,255' : '24,202,255', 0.24);
  pen.restore();
}
function coolingUnit(x, y, w, h, high) {
  const z = high ? 1.8 : 1.04;
  box(x + 0.05, y + 0.05, 0, w - 0.1, h - 0.1, 0.18, '#546d83', '#324d6a', '#213752');
  box(x + 0.08, y + 0.08, 0.18, w - 0.16, h - 0.16, z - 0.18, '#cce2f1', '#90b2cf', '#5c7998', '#e8faff');
  face(x + 0.12, y + h - 0.07, z - 0.21, w - 0.24, 0.13, '#00cbf9');
  face(x + w - 0.07, y + 0.1, z - 0.21, h - 0.2, 0.13, '#009fe1', true);
  for (let i = 0; i < w; i++) {
    face(x + i + 0.19, y + h - 0.069, 0.28, 0.59, z - 0.6, '#234765');
    for (let k = 0.32; k < z - 0.31; k += 0.089) face(x + i + 0.2, y + h - 0.068, k, 0.58, 0.022, '#6491ae');
  }
  for (let i = 0; i < h; i++) {
    face(x + w - 0.065, y + i + 0.14, 0.26, 0.7, z - 0.6, '#3f6284', true);
    for (let k = 0; k < 7; k++)
      face(x + w - 0.064, y + i + 0.18 + k * 0.09, 0.3, 0.026, z - 0.69, '#224663', true);
  }
  if (w > 1 && h === 2) fan(x + 1, y + 1, z + 0.02, 33);
  else if (high) {
    for (let i = 0; i < 2; i++) fan(x + 1, y + 0.8 + i * 1.4, z + 0.03, 25);
  } else for (let i = 0; i < 2; i++) fan(x + 0.5, y + 0.55 + i * 0.9, z + 0.02, 16);
  for (let j = 0; j < 2; j++)
    cable(
      [
        [x + w + 0.01, y + 0.31 + j * 0.21, 0.02],
        [x + w + 0.01, y + 0.31 + j * 0.21, 0.63],
        [x + w - 0.14, y + 0.31 + j * 0.21, 0.69],
      ],
      j ? '#40dfff' : '#027cda',
      3,
    );
}
function powerUnit(x, y, w, h, type) {
  const gen = type === 'generator',
    ups = type.startsWith('ups'),
    z = gen ? 1 : 1.17;
  const cap = ups ? '#cdd7ea' : '#ffce57',
    body = ups ? '#8aa5c0' : '#ee9225',
    side = ups ? '#59728b' : '#b75d1e';
  box(x + 0.04, y + 0.04, 0, w - 0.08, h - 0.08, 0.15, '#566d84', '#34465b', '#26374b');
  box(x + 0.09, y + 0.09, 0.15, w - 0.18, h - 0.18, z - 0.15, cap, body, side, '#fff0bd');
  for (let i = 0; i < w; i++) {
    face(x + i + 0.15, y + h - 0.085, 0.21, 0.68, z - 0.3, '#34445a');
    face(x + i + 0.18, y + h - 0.079, 0.24, 0.62, z - 0.36, ups ? '#69829d' : '#f3a12e');
    face(x + i + 0.23, y + h - 0.078, z - 0.42, 0.48, 0.2, '#203246');
    face(x + i + 0.29, y + h - 0.077, z - 0.36, 0.24, 0.07, '#59f2cc');
    for (let j = 0; j < 3; j++) face(x + i + 0.26, y + h - 0.077, 0.29 + j * 0.07, 0.43, 0.028, '#33485c');
  }
  face(x + w - 0.08, y + 0.19, 0.24, h - 0.38, z - 0.4, '#213246', true);
  for (let j = 0; j < 9; j++)
    face(x + w - 0.07, y + 0.21, 0.26 + j * 0.064, h - 0.42, 0.022, '#5e6c77', true);
  if (gen) {
    fan(x + 0.64, y + 1.24, z + 0.02, 18);
    box(x + 1.17, y + 0.39, z, 0.54, 0.91, 0.16, '#3f5361', '#263446', '#172239');
    for (let j = 0; j < 2; j++) {
      box(x + 1.27, y + 0.49 + j * 0.44, z + 0.1, 0.22, 0.21, 0.72, '#b8c5cb', '#49586a', '#263243');
      box(x + 1.24, y + 0.46 + j * 0.44, z + 0.78, 0.28, 0.28, 0.12, '#61717c', '#1c2f40', '#263243');
    }
  } else if (!ups) {
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 4; j++)
        box(
          x + 0.39,
          y + 0.32 + i * 0.52,
          z + j * 0.13,
          0.22,
          0.22,
          0.095,
          j === 3 ? '#ffc055' : '#495568',
          '#28374d',
          '#102444',
        );
    for (let j = 0; j < 3; j++)
      cable(
        [
          [x + 0.5, y + 0.35 + j * 0.51, z + 0.45],
          [x + 0.95, y + 0.35 + j * 0.51, z + 0.3],
          [x + 1.05, y + 0.35 + j * 0.51, 0.1],
        ],
        '#303e52',
        2.2,
      );
  } else {
    for (let i = 0; i < w; i++) {
      plate(x + 0.18 + i, y + 0.17, z + 0.01, 0.6, h - 0.34, '#51677d');
      for (let j = 0; j < 6; j++)
        plate(x + 0.22 + i, y + 0.22 + (j * (h - 0.43)) / 6, z + 0.02, 0.52, 0.06, '#213449');
      plate(x + 0.76 + i, y + 0.2, z + 0.02, 0.09, h - 0.4, '#ffb431');
    }
  }
}
function room(x, y, type) {
  const network = type === 'mmr',
    sales = type === 'sales_office';
  const neon = network ? '#bcb0ff' : sales ? '#ffbd68' : '#5ff1e3';
  box(x + 0.02, y + 0.02, 0.01, 2.96, 1.96, 0.14, '#68849c', '#4f627d', '#344966');
  box(x + 0.05, y + 0.05, 0.14, 2.86, 0.13, 1.49, '#bdcfde', '#223e59', '#19344c');
  box(x + 0.05, y + 0.18, 0.14, 0.12, 1.76, 1.49, '#b5c8dc', '#294157', '#1b2b40');
  face(x + 0.17, y + 0.19, 1.35, 2.71, 0.075, neon);
  face(x + 0.18, y + 0.2, 1.35, 1.68, 0.075, neon, true);
  if (network) {
    for (let i = 0; i < 3; i++) server(x + 0.33 + i * 0.78, y + 0.43, 0.14, true, neon, 0.77);
    for (let i = 0; i < 4; i++)
      cable(
        [
          [x + 0.31, y + 1.34 + i * 0.12, 0.17],
          [x + 2.35, y + 1.34 + i * 0.12, 0.17],
          [x + 2.7, y + 1.34 + i * 0.12, 0.17],
          [x + 2.7, y + 1.12, 0.17],
        ],
        i % 2 ? '#ff9b37' : '#7bdefb',
        1.7,
      );
  } else {
    box(x + 0.24, y + 0.43, 0.15, 2.55, 0.65, 0.49, '#a4bfd4', '#446487', '#29445f');
    for (let i = 0; i < 3; i++) {
      const a = x + 0.33 + i * 0.79,
        b = y + 0.74;
      face(a, b, 0.72, 0.74, 0.5, '#132943');
      face(a + 0.044, b + 0.009, 0.77, 0.65, 0.4, '#115283');
      for (let k = 0; k < 4; k++)
        face(a + 0.1, b + 0.013, 0.83 + k * 0.07, 0.27 + Math.sin(k + i) * 0.15, 0.027, neon);
      plate(a + 0.12, b + 0.12, 0.657, 0.42, 0.13, '#193247');
      box(a + 0.2, b + 0.61, 0.19, 0.4, 0.36, 0.33, '#385077', '#253957', '#142642');
      box(a + 0.2, b + 0.9, 0.4, 0.4, 0.13, 0.49, '#51698a', '#233656', '#162747');
    }
  }
  box(x + 0.1, y + 1.93, 0.15, 2.86, 0.05, 0.79, '#beddf3', '#32b9ee48', '#66e8f5aa');
  face(x + 2.91, y + 0.19, 0.16, 1.74, 1.21, '#2ba5ec44', true);
  for (let k = 0; k <= 3; k++)
    box(x + 0.08 + k * 0.93, y + 1.9, 0.15, 0.06, 0.065, 0.83, '#f1ffff', '#59758d', '#2d435f');
  face(x + 0.12, y + 1.98, 0.2, 2.77, 0.25, '#253f62');
  badge(x + 1.55, y + 1.99, 0.25, network ? 'MMR' : sales ? 'SALES' : 'NOC', neon, false, 8);
}
function machine(b, thumb = false) {
  const { x, y, type } = b,
    { w, h } = B[type];
  if (b.status === 'destroyed') {
    box(x + 0.1, y + 0.1, 0, w - 0.2, h - 0.2, 0.23, '#43495b', '#242636', '#0a1c33');
    return;
  }
  switch (type) {
    case 'rack':
      server(
        x,
        y,
        0,
        !!b.contractId || reserved(b) || thumb,
        reserved(b) ? '#bd93ff' : b.contractId || thumb ? '#54ffda' : b.xcEnabled ? '#af9bf9' : '#5fc9ff',
      );
      break;
    case 'crac':
    case 'ctower':
    case 'wcrac':
      coolingUnit(x, y, w, h, type === 'ctower');
      break;
    case 'utility':
    case 'generator':
    case 'ups':
    case 'upsfly':
      powerUnit(x, y, w, h, type);
      break;
    case 'mmr':
    case 'noc':
    case 'sales_office':
      room(x, y, type);
      break;
    case 'cage':
      box(x + 0.02, y + 0.02, 0, 5.96, 3.96, 0.12, '#7794ac', '#506886', '#2a4159');
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 6; i++)
          server(x + 0.23 + i * 0.91, y + 0.38 + j * 1.72, 0.13, !!b.contractId, '#70d6ff', 0.86);
      face(x, y + 4, 0, 6, 1.36, '#3994da44');
      face(x + 6, y, 0, 4, 1.36, '#1a4c7f55', true);
      for (let i = 0; i <= 6; i++) box(x + i, y + 3.94, 0, 0.05, 0.06, 1.36, '#cbe4f3', '#496283', '#283d54');
      cable(
        [
          [x, y + 4, 1.36],
          [x + 6, y + 4, 1.36],
          [x + 6, y, 1.36],
        ],
        '#b1d1ef',
        2,
      );
      break;
    default: {
      const col = ['#f76345', '#409afd', '#9c7dce'][b.sprinkLevel || 0];
      box(x + 0.2, y + 0.2, 0, 0.61, 0.6, 0.18, '#dcdbe5', '#596578', '#3c435a');
      box(x + 0.29, y + 0.29, 0.18, 0.43, 0.43, 0.54, col, '#b93337', '#982839');
      box(x + 0.27, y + 0.27, 0.5, 0.47, 0.47, 0.105, '#ffebc4', '#f2e7d2', '#bcbbb8');
      box(x + 0.4, y + 0.4, 0.7, 0.22, 0.22, 0.19, '#dedede', '#566279', '#293349');
      box(x + 0.29, y + 0.29, 0.85, 0.44, 0.44, 0.08, col, '#db685b', '#a64951');
    }
  }
}
function miniature(el, type) {
  if (el.dataset.done === type) return;
  el.dataset.done = type;
  const prior = pen;
  pen = el.getContext('2d');
  const d = B[type] || { w: 1, h: 1 };
  const scale = 92 / Math.max(76, (d.w + d.h) * 32 + 6);
  pen.setTransform(
    scale,
    0,
    0,
    scale,
    52 - (d.w - d.h) * 16 * scale,
    48 + (B[type] ? 20 : 0) * scale - (d.w + d.h) * 8 * scale,
  );
  if (B[type]) machine({ x: 0, y: 0, id: -1, type }, true);
  else if (type === 'bwall') box(0.08, 0.27, 0, 0.84, 0.42, 1.1, '#ffb6a6', '#ec715f', '#924350');
  else {
    box(0, 0, 0, 1, 1, 0.26, '#c3d6e7', '#758ba6', '#475f7d', '#e9f4f4');
    if (type === 'floor') {
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) plate(i * 0.5, j * 0.5, 0.27, 0.5, 0.5, '#b8cfe4', '#45647c', 1);
    } else {
      for (let j = 0; j < 3; j++)
        box(
          0.1,
          0.13 + j * 0.27,
          0.26,
          0.8,
          0.14,
          0.12,
          type === 'cwire' ? '#38dafa' : type === 'pwire' ? '#ffbd35' : '#c596fb',
          '#243e5c',
          '#29405a',
        );
    }
  }
  pen = prior;
}

// The landscape uses its own seeded noise so decoration never affects game odds.
function pine(x, y, s, rng) {
  const [a, b] = at(x, y, -0.6);
  pen.save();
  pen.translate(a, b);
  pen.scale(s, s);
  const frost = g.campus.site === 'frost',
    dry = g.campus.site === 'mesa';
  ellipse(5, 0, 22, 9, '#06112969');
  pen.fillStyle = '#504151';
  pen.fillRect(-3, -25, 6, 25);
  const cols = dry
    ? ['#6f6860', '#484858', '#39394d', '#83866c']
    : frost
      ? ['#68829f', '#3c5a79', '#2a415e', '#adc6d4']
      : rng() < 0.5
        ? ['#207073', '#104c5a', '#103348', '#348782']
        : ['#295975', '#1a405c', '#102c48', '#36738b'];
  for (let i = 0; i < 4; i++) {
    let w = 23 - i * 4,
      o = -10 - i * 13,
      top = o - 37 - rng() * 12;
    polygon(
      [
        [0, top],
        [-w, o - 1],
        [-w * 0.35, o - 4],
        [-w * 0.55, o + 4],
        [0, o + 8],
        [w * 0.67, o + 2],
        [w * 0.56, o - 3],
        [w, o],
      ],
      cols[2],
    );
    polygon(
      [
        [0, top],
        [-w, o - 1],
        [-w * 0.34, o - 4],
        [-w * 0.54, o + 4],
        [0, o + 8],
        [w * 0.14, o - 20],
      ],
      cols[1],
    );
    polygon(
      [
        [0, top],
        [-w, o - 1],
        [-w * 0.38, o - 7],
        [0, o - 3],
        [-w * 0.08, o - 14],
        [w * 0.4, o - 9],
      ],
      cols[0],
    );
    polygon(
      [
        [0, top],
        [-w * 0.77, o - 9],
        [-w * 0.4, o - 14],
        [-w * 0.35, o - 9],
      ],
      cols[3],
    );
  }
  pen.restore();
}
function lamp(x, y, z = -0.48, s = 1) {
  const [a, b] = at(x, y, z);
  glow(a, b, 72 * s, '255,172,69', 0.33, 0.5);
  box(x - 0.09, y - 0.09, z, 0.18, 0.18, 0.33, '#738998', '#24334a', '#18263c');
  box(x - 0.035, y - 0.035, z, 0.07, 0.07, 1.71 * s, '#bbc7ce', '#576877', '#19283c');
  box(x - 0.13, y - 0.13, z + 1.57 * s, 0.26, 0.26, 0.27, '#ffeaca', '#ffe7a4', '#ffcb72');
  box(x - 0.16, y - 0.16, z + 1.83 * s, 0.32, 0.32, 0.09, '#7695ad', '#2e455d', '#203247');
  glow(a, b - 55 * s, 31, '255,173,68', 0.46);
  glow(a, b - 55 * s, 11, '255,207,96', 0.6);
}
function van(x, y, paint) {
  box(x, y, -0.52, 1.92, 0.93, 0.19, '#51647c', '#17273b', '#152339');
  box(x + 0.03, y + 0.045, -0.33, 1.84, 0.85, 0.58, paint, '#8397ac', '#526581');
  box(x + 1.13, y + 0.055, -0.12, 0.65, 0.83, 0.4, '#acc4d7', '#1b394f', '#27506b');
  face(x + 0.06, y + 0.91, -0.12, 1.03, 0.12, '#23adae');
  for (const dx of [0.37, 1.55]) {
    ellipse(...at(x + dx, y + 0.96, -0.41), 5.7, 7.2, '#0c182b');
    ellipse(...at(x + dx, y + 0.96, -0.41), 2.6, 3.8, '#68758c');
  }
  for (const j of [0.16, 0.7]) {
    face(x + 1.92, y + j, -0.22, 0.13, 0.09, '#fff6b8', true);
    glow(...at(x + 1.93, y + j, -0.22), 10, '255,212,109', 0.4);
  }
  glow(...at(x + 2.7, y + 0.45, -0.5), 39, '255,226,167', 0.21, 0.5);
}
function scenery() {
  const W = g.unlockedW,
    H = g.unlockedH,
    rand = seeded(709 + W);
  const snow = g.campus.site === 'frost',
    dry = g.campus.site === 'mesa';
  const base = snow ? '#47617c' : dry ? '#463849' : '#132d43';
  plate(-160, -160, -0.65, 350, 350, base);
  const trees = [];
  for (let i = 0; i < 2500; i++) {
    const x = rand() * (W + 36) - 18,
      y = rand() * (H + 36) - 18;
    if (x >= -1.6 && x < W + 1.6 && y >= -1.6 && y < H + 1.6) continue;
    if ((x > W + 1 && x < W + 5.9) || (y > H + 0.9 && y < H + 6.1)) continue;
    if (i % 2) trees.push({ x, y, s: 0.38 + rand() * 0.84 });
    const [a, b] = at(x, y, -0.62);
    polygon(
      [
        [a - 21, b],
        [a + 11, b - 16],
        [a + 28, b + 3],
        [a + 8, b + 11],
      ],
      i % 2 ? '#04092b1a' : '#7398ac13',
    );
  }
  for (let j = 0; j < 2; j++) {
    const road = (x, y, w, h, c) => (j ? plate(y, x, -0.56, h, w, c) : plate(x, y, -0.56, w, h, c));
    const v = j ? W : H;
    road(-45, v + 1.5, 145, 3.98, '#3f5367');
    road(-45, v + 1.7, 145, 3.58, '#17263c');
    for (let i = -38; i < 80; i += 2.05) road(i, v + 3.45, 1.06, 0.08, '#a1a39c');
    for (let i of [1.85, 5.08]) road(-45, v + i, 145, 0.045, '#758496');
  }
  plate(W + 1.7, H + 1.7, -0.55, 3.58, 3.58, '#17263c');
  van(4, H + 2.24, '#cbd7e0');
  van(8.5, H + 2.13, '#ffb859');
  van(W + 2.4, 6, '#a1b6cb');
  trees.sort((a, b) => a.x + a.y - (b.x + b.y));
  for (const p of trees)
    if (p.x + p.y < Math.min(W, H) + 1 || p.x < -1 || p.y < -1) pine(p.x, p.y, p.s, rand);
  for (let i = -6; i < W + 4; i += 5) lamp(i, -1.2);
  for (let i = 1; i < H; i += 6) lamp(-1.3, i);
  // Raised service deck with recessed edge lights, concrete foundations and expansion grid.
  box(-0.5, -0.5, -0.61, W + 1, H + 1, 0.49, '#35465c', '#243046', '#1b293e', '#7391a9');
  for (let i = 0; i < W; i++) {
    face(i, H + 0.51, -0.55, 0.91, 0.33, '#344861');
    face(i + 0.18, H + 0.52, -0.31, 0.53, 0.06, '#5cccde');
    if (i % 3 === 0) glow(...at(i + 0.45, H + 0.52, -0.31), 22, '67,222,255', 0.24, 0.62);
  }
  for (let i = 0; i < H; i++) {
    face(W + 0.51, i, -0.55, 0.9, 0.33, '#253950', true);
    face(W + 0.51, i + 0.23, -0.33, 0.5, 0.067, '#46a7c7', true);
  }
  box(-0.37, -0.37, -0.12, W + 0.74, H + 0.74, 0.1, '#697e95', '#405670', '#364d67', '#a2b4c3');
  plate(0, 0, -0.01, W, H, '#475f77');
  for (let i = 0; i < W; i++) {
    for (let j = 0; j < H; j++) {
      const k = i + ',' + j,
        tone = g.floorTone[k] || 'neutral';
      if (g.floor[k]) {
        const col =
          {
            blue: '#83b8e4',
            pink: '#ce9eb6',
            green: '#86c8bc',
            light: '#d7e4f0',
            neutral: (i + j) % 2 ? '#aabfd1' : '#b0c5d6',
          }[tone] || '#aec6d9';
        plate(i, j, 0, 1, 1, col, '#738ea7', 0.85);
        cable(
          [
            [i + 0.025, j + 0.95, 0.005],
            [i + 0.025, j + 0.025, 0.005],
            [i + 0.95, j + 0.025, 0.005],
          ],
          '#e4f4ff99',
          0.95,
        );
        plate(i + 0.075, j + 0.075, 0.01, 0.043, 0.043, '#607b9966');
      } else {
        plate(i, j, 0, 1, 1, (i + j) % 2 ? '#435970' : '#43586d', '#597189', 0.87);
        plate(i + 0.46, j + 0.46, 0.015, 0.075, 0.075, '#7990a4');
      }
    }
  }
  for (const k of Object.keys(g.pWire)) wire(...k.split(',').map(Number), 'pwire');
  for (const k of Object.keys(g.cWire)) wire(...k.split(',').map(Number), 'cwire');
  for (let i = 0; i < 2; i++) {
    const n = i ? H : W;
    for (let j = 0; j < n; j++) {
      const back = (a, b, c, d, z, h) =>
        i
          ? box(b, a, z, d, c, h, '#8ba2b7', '#5c7992', '#465f7e')
          : box(a, b, z, c, d, h, '#8ba2b7', '#5c7992', '#465f7e');
      back(j, -0.32, 0.99, 0.3, -0.05, 0.76);
      if (j % 4 === 0) back(j, -0.34, 0.12, 0.43, 0, 0.91);
      if (i) face(0.01, j + 0.14, 0.45, 0.69, 0.07, '#b4eaff', true);
      else face(j + 0.14, 0.01, 0.45, 0.69, 0.07, '#d4f5ff');
      if (j % 2 === 0) glow(...at(i ? 0.04 : j + 0.5, i ? j + 0.5 : 0.04, 0.43), 32, '89,204,255', 0.3);
      if (j < 3 || j > n - 4)
        for (let q = 0; q < 4; q++) {
          if (i) plate(W + 0.05, j + 0.25 * q, 0.025, 0.21, 0.17, q % 2 ? '#f2ba52' : '#192e48');
          else plate(j + 0.25 * q, H + 0.05, 0.025, 0.17, 0.21, q % 2 ? '#f2ba52' : '#192e48');
        }
    }
    for (let j = 1; j < n; j += 5) lamp(i ? W + 0.9 : j, i ? j : H + 0.92, -0.55, 0.94);
  }
  if (W >= 16) {
    face(7, 0.02, 0.08, 4, 0.78, '#19334c');
    badge(9, 0.03, 0.35, 'D C   /   0 1', '#94fbed', false, 15);
  }
  for (const p of trees)
    if (p.x + p.y >= Math.min(W, H) + 1 && p.x >= -1 && p.y >= -1) pine(p.x, p.y, p.s, rand);
}
function wallTile(x, y) {
  const hole = g.bDuct[x + ',' + y];
  box(x, y, 0, 0.99, 0.99, 0.61, '#c57f73', '#954952', '#743843', '#f4ac98');
  if (hole) plate(x + 0.22, y + 0.22, 0.62, 0.56, 0.56, '#2e3644');
}
function artLayer() {
  scenery();
  const order = [];
  for (const b of g.buildings) {
    const { w, h } = B[b.type],
      x = b.x,
      y = b.y;
    order.push({ b, depth: x + y + (w + h) / 2 });
    plate(x + 0.09, y + 0.04, 0.04, w + 0.24, h + 0.22, '#1b385343');
    plate(x + 0.09, y + 0.05, 0.04, w + 0.06, h + 0.07, '#0b214d55');
  }
  for (const k of Object.keys(g.bWall)) {
    const [x, y] = k.split(',').map(Number);
    order.push({ x, y, depth: x + y + 1 });
  }
  order.sort((a, b) => a.depth - b.depth);
  for (const o of order)
    if (o.b) machine(o.b);
    else wallTile(o.x, o.y);
  scene.ordered = order.filter((o) => o.b).map((o) => o.b);
}
