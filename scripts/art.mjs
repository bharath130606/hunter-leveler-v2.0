// An original panorama in layers of ink. Run once to make the static artwork and icons.
// No external assets. Keep the random sequence stable when regenerating.
import { createCanvas } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
let seed = 5129;
function r() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const W = 1200,
  H = 320,
  S = 2.5;
const sheet = createCanvas(W * S, H * S);
let c = sheet.getContext('2d');
c.scale(S, S);
function grad(x, y, X, Y, ...colors) {
  const g = c.createLinearGradient(x, y, X, Y);
  colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
  return g;
}
function box(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function path(points, fill, width) {
  c.beginPath();
  points.forEach(([x, y], i) => {
    if (!i) c.moveTo(x, y);
    else c.lineTo(x, y);
  });
  if (width) {
    c.strokeStyle = fill;
    c.lineWidth = width;
    c.stroke();
  } else {
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }
}
function spot(x, y, w, h, fill, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, w, h, rot, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}
function rough(points, n, amp) {
  if (!n) return points;
  let out = [];
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [X, Y] = points[i];
    out.push([x, y], [(x + X) / 2 + (r() - 0.5) * amp * 0.52, (y + Y) / 2 + (r() - 0.5) * amp]);
  }
  return rough([...out, points.at(-1)], n - 1, amp * 0.57);
}
function pine(x, y, h, color) {
  const w = h * (0.08 + 0.12 * r()),
    tilt = (r() - 0.5) * h * 0.09;
  path(
    [
      [x - w * 0.08, y],
      [x + tilt, y - h],
      [x + w * 0.08, y],
    ],
    color,
  );
  for (let k = 0; k < 20; k++) {
    const p = (k + 0.5) / 22,
      yy = y - h + h * p * 0.92,
      xx = x + (1 - p) * tilt;
    for (let sign of [-1, 1]) {
      const ww = w * Math.pow(p, 0.65) * (0.52 + 0.6 * r()) * sign,
        yy2 = yy + h * (0.03 + 0.07 * r());
      path(
        [
          [xx, yy - h * 0.045],
          [xx + ww * 0.63, yy2 - h * 0.033],
          [xx + ww, yy2 - h * 0.021],
          [xx + ww * 0.81, yy2 - h * 0.011],
          [xx + ww * 1.18, yy2 + h * 0.006],
          [xx + ww * 0.63, yy2],
          [xx + ww * 0.22, yy2 + h * 0.025],
          [xx, yy2],
        ],
        color,
      );
    }
  }
}
function ridge(points, top, bottom, trees = 0, a = 10) {
  const line = rough(points, 5, a);
  path(
    [...line, [line.at(-1)[0], H], [line[0][0], H]],
    grad(
      0,
      Math.min(...points.map((p) => p[1])),
      0,
      Math.max(...points.map((p) => p[1])) + 10,
      top,
      bottom,
    ),
  );
  if (trees)
    for (let i = 1; i < line.length; i++) {
      const [x, y] = line[i - 1],
        [X, Y] = line[i];
      for (let u = 0; u < Math.max(1, ((X - x) * 5) / trees); u++) {
        let t = r();
        const height = trees * (0.15 + r() ** 2);
        if (height > 9) pine(x + (X - x) * t, y + (Y - y) * t + height * 0.23, height, top);
        else
          path(
            [
              [x - 1, y + 1],
              [x, y - height],
              [x + 1, y + 1],
            ],
            top,
          );
      }
    }
}
box(0, 0, W, H, grad(0, 0, 0, 225, '#559da8', '#c3ddcd', '#ffe6b1', '#edbd8e'));
const sun = c.createRadialGradient(845, 103, 25, 845, 103, 325);
sun.addColorStop(0, '#ffe3a5');
sun.addColorStop(0.5, '#ffe2aa77');
sun.addColorStop(1, '#fff6bc00');
box(0, 0, W, H, sun);
for (let i = 0; i < 21; i++) {
  let x = 360 + r() * 890,
    y = 5 + r() * 140,
    w = 12 + r() * 118;
  const pp = [
    [x - w, y],
    [x - w * 0.6, y - 2],
    [x - w * 0.4, y - w * 0.04],
    [x, y - w * 0.08],
    [x + w * 0.36, y - w * 0.025],
    [x + w, y],
    [x + w * 0.5, y + 2],
    [x, y + 3],
  ];
  path(rough(pp, 4, 3), '#ffefd251');
}
spot(845, 97, 37, 37, '#fff7ce');
for (let i = 0; i < 40; i++) box(450 + r() * 800, 110 + r() * 47, r() * 75, r() * 1.2, '#fff7d68a');
ridge(
  [
    [300, 80],
    [492, 97],
    [612, 120],
    [681, 91],
    [706, 107],
    [744, 99],
    [799, 142],
    [832, 131],
    [858, 136],
    [891, 111],
    [913, 125],
    [995, 88],
    [1174, 105],
    [1200, 98],
  ],
  '#a5b8ae',
  '#ffdfaa',
  0,
  15,
);
function peak(pp, faces, color, light) {
  const edge = rough(pp, 4, 6);
  path([...edge, [pp.at(-1)[0], 290], [pp[0][0], 290]], grad(0, 60, 0, 207, color, '#a7c1b2'));
  for (const pts of faces) {
    const p = rough(pts, 4, 4);
    path(p, light);
    const [x, y] = pts[0];
    for (let k = 0; k < 65; k++) {
      const [a, b] = pts[1 + Math.floor(r() * (pts.length - 1))];
      const u = r() * 0.84,
        xx = x + (a - x) * u,
        yy = y + (b - y) * u,
        dir = Math.sign(a - x);
      const l = r() * 20;
      path(
        rough(
          [
            [xx, yy],
            [xx + dir * l * 0.33, yy + l * 0.56],
            [xx + dir * l * 0.7, yy + l * 0.8],
            [xx + dir * l, yy + l * 1.3],
          ],
          2,
          2,
        ),
        r() < 0.2 ? '#fff0cb96' : '#b9d5c599',
        0.35 + r() * 0.85,
      );
    }
  }
}
peak(
  [
    [216, 120],
    [478, 98],
    [536, 59],
    [567, 79],
    [589, 70],
    [602, 74],
    [633, 42],
    [647, 60],
    [654, 57],
    [681, 89],
    [696, 85],
    [736, 135],
    [769, 126],
    [829, 171],
  ],
  [
    [
      [633, 42],
      [619, 80],
      [634, 69],
      [665, 119],
      [649, 72],
      [671, 87],
      [654, 57],
      [647, 60],
    ],
    [
      [589, 70],
      [579, 93],
      [592, 87],
      [604, 103],
      [602, 74],
    ],
    [
      [696, 85],
      [709, 128],
      [718, 119],
      [741, 144],
    ],
    [
      [536, 59],
      [538, 87],
      [568, 80],
    ],
  ],
  '#478193',
  '#fce2b4',
);
peak(
  [
    [814, 169],
    [895, 134],
    [920, 103],
    [944, 92],
    [962, 73],
    [971, 78],
    [1011, 40],
    [1027, 64],
    [1040, 55],
    [1100, 104],
    [1153, 59],
    [1220, 73],
  ],
  [
    [
      [1011, 40],
      [993, 80],
      [984, 104],
      [1002, 88],
      [1007, 97],
      [1004, 64],
    ],
    [
      [962, 73],
      [925, 123],
      [947, 108],
      [958, 114],
    ],
    [
      [1040, 55],
      [1014, 99],
      [1035, 78],
      [1054, 89],
    ],
  ],
  '#427780',
  '#ffddad',
);
ridge(
  [
    [0, 35],
    [201, 99],
    [438, 92],
    [529, 119],
    [571, 114],
    [610, 135],
    [652, 123],
    [694, 150],
    [731, 152],
    [807, 198],
    [876, 172],
    [910, 161],
    [974, 115],
    [1057, 104],
    [1200, 58],
  ],
  '#578e95',
  '#ffdfa8',
  3,
);
ridge(
  [
    [603, 216],
    [757, 196],
    [837, 186],
    [916, 158],
    [976, 143],
    [1060, 91],
    [1203, 29],
  ],
  '#317077',
  '#a6beb0',
  6,
);
ridge(
  [
    [0, 40],
    [228, 54],
    [333, 106],
    [455, 88],
    [574, 143],
    [650, 151],
    [713, 180],
    [833, 207],
    [872, 223],
  ],
  '#3f7985',
  '#98b9aa',
  7,
);
ridge(
  [
    [616, 240],
    [786, 213],
    [878, 197],
    [985, 164],
    [1060, 121],
    [1205, 58],
  ],
  '#23606a',
  '#69978b',
  9,
);
box(0, 212, W, 125, grad(0, 212, 0, 310, '#f2ddad', '#79b6b0', '#296772'));
for (let i = 0; i < 2400; i++) {
  let y = r() * 110,
    x = r() * 450 + 550;
  if (i % 2) x = 845 + (r() - 0.5) * (y + 48);
  box(
    x,
    212 + y,
    r() * (i % 2 ? 11 : 28),
    0.2 + r() * 0.98,
    i % 2 ? '#fff2bf7d' : r() > 0.5 ? '#e9e9c13a' : '#225e721e',
  );
}
ridge(
  [
    [0, 48],
    [238, 39],
    [403, 91],
    [556, 140],
    [651, 193],
    [752, 213],
    [792, 218],
    [817, 222],
    [700, 248],
    [645, 330],
  ],
  '#285e67',
  '#517d73',
  9,
);
ridge(
  [
    [0, 83],
    [260, 78],
    [404, 130],
    [535, 172],
    [634, 217],
    [694, 231],
    [733, 234],
    [614, 262],
    [511, 330],
  ],
  '#164955',
  '#3e7773',
  15,
);
ridge(
  [
    [0, 83],
    [167, 115],
    [361, 160],
    [433, 193],
    [515, 241],
    [565, 279],
    [682, 320],
  ],
  '#123f49',
  '#1c4850',
  27,
);
for (let i = 0; i < 64; i++) {
  let x = r() * 650;
  pine(x, 210 + x * 0.24, 22 + r() * 114, '#113943');
}
ridge(
  [
    [836, 329],
    [937, 245],
    [1016, 201],
    [1083, 162],
    [1220, 82],
  ],
  '#1c5155',
  '#336a62',
  18,
);
ridge(
  [
    [940, 327],
    [1034, 230],
    [1080, 203],
    [1220, 147],
  ],
  '#123d40',
  '#194748',
  29,
);
for (let i = 0; i < 55; i++) {
  let x = 986 + r() * 269;
  pine(x, 315 - (x - 976) * 0.46, 12 + r() * (x - 960) * 0.48, r() > 0.4 ? '#103437' : '#164448');
}
pine(1165, 212, 215, '#0d343a');
pine(1105, 242, 145, '#103b3e');
pine(1086, 254, 112, '#123d40');
const ground = [
  [740, 326],
  [851, 278],
  [865, 255],
  [906, 250],
  [942, 255],
  [980, 251],
  [1042, 269],
  [1230, 199],
];
path([...rough(ground, 4, 6), [1220, 330]], '#102f34');
path(
  [
    ...rough(ground, 4, 5),
    [1200, 246],
    [1042, 279],
    [990, 273],
    [924, 264],
    [877, 262],
    [875, 279],
    [840, 302],
  ],
  '#35564a',
);
path(
  rough(
    [
      [856, 262],
      [864, 255],
      [907, 250],
      [974, 254],
      [921, 256],
      [913, 260],
      [898, 259],
    ],
    4,
    3,
  ),
  '#d4a652',
);
for (const [x, y, w] of [
  [916, 264, 17],
  [869, 284, 26],
  [983, 262, 16],
  [959, 281, 22],
  [1050, 275, 18],
  [1100, 286, 36],
  [902, 306, 31],
]) {
  path(
    rough(
      [
        [x - w, y + 7],
        [x, y],
        [x + w, y + 5],
        [x + w * 0.2, y + 17],
        [x - w, y + 23],
      ],
      3,
      2,
    ),
    '#223f40',
  );
}
for (let i = 0; i < 1700; i++) {
  const x = 858 + r() * 369,
    y = 257 + Math.max(0, x - 980) * 0.13 + r() * 12;
  path(
    [
      [x, y],
      [x + r() * 6 - 3, y - r() * 7],
      [x + 1, y],
    ],
    r() < 0.3 ? '#d89d42' : '#536347',
  );
}
for (let i = 0; i < 5; i++) {
  let w = 11 - i * 1.65,
    x = 892 + (r() - 0.5) * 2,
    y = 252 - i * 4;
  spot(x, y, w, 3, '#17373a', 0.13 - r() * 0.24);
  spot(x - w * 0.23, y - 1.6, w * 0.7, 0.9, '#887d55');
}
// A hiker at the overlook
c.save();
c.translate(955, 255);
const ink = '#0c2731',
  lit = '#ffb428';
path(
  [
    [-7, -29],
    [6, -28],
    [7, -16],
    [5, -13],
    [6, -1],
    [2, -1],
    [-1, -19],
    [-6, -2],
    [-10, -2],
    [-8, -15],
  ],
  ink,
);
path(
  [
    [-10, -4],
    [-6, -3],
    [-6, 0],
    [-14, 0],
    [-14, -2],
  ],
  ink,
);
path(
  [
    [2, -4],
    [6, -4],
    [7, 1],
    [0, 1],
    [0, -1],
  ],
  ink,
);
path(
  [
    [-7, -28],
    [-4, -23],
    [-8, -16],
  ],
  '#98784a',
  1,
);
path(
  [
    [-7, -47],
    [-1, -51],
    [6, -48],
    [10, -38],
    [6, -30],
    [8, -24],
    [-9, -26],
  ],
  '#c05b18',
);
path(
  [
    [-6, -48],
    [2, -47],
    [3, -37],
    [0, -30],
    [5, -26],
    [-8, -25],
    [-9, -42],
  ],
  lit,
);
path(
  [
    [-5, -47],
    [-8, -45],
    [-12, -35],
    [-12, -28],
    [-9, -29],
    [-3, -39],
  ],
  '#ffdc6e',
);
path(
  [
    [-12, -29],
    [-8, -30],
    [-10, -25],
    [-12, -24],
  ],
  ink,
);
path(
  [
    [-11, -26],
    [-19, 0],
  ],
  ink,
  1,
);
spot(-2, -52, 4.9, 6, ink);
path(
  [
    [-8, -53],
    [-6, -57],
    [-3, -56],
    [1, -58],
    [4, -54],
    [4, -51],
  ],
  ink,
);
path(
  [
    [-9, -47],
    [-7, -50],
    [2, -49],
    [7, -45],
    [-5, -44],
  ],
  '#ffca41',
);
box(-1, -45, 10, 16, ink);
spot(4, -44, 5, 2.4, ink);
box(1, -42, 7, 9, '#214243');
box(2, -41, 5, 1, '#ba8151');
path(
  [
    [9, -41],
    [11, -38],
    [11, -31],
    [8, -30],
  ],
  '#e89822',
);
c.restore();
for (const [x, y, s] of [
  [737, 61, 1],
  [768, 69, 0.7],
  [785, 56, 0.55],
  [893, 132, 0.5],
  [908, 121, 0.35],
  [723, 78, 0.6],
]) {
  path(
    [
      [x - 8 * s, y - 3 * s],
      [x - 3 * s, y - 2 * s],
      [x, y],
      [x + 4 * s, y - 4 * s],
      [x + 9 * s, y - 5 * s],
      [x + 3 * s, y - 2 * s],
      [x, y + 2 * s],
    ],
    '#143941',
  );
}
box(
  0,
  0,
  736,
  H,
  grad(0, 0, 736, 0, '#0a2e35', '#0f343ce8', '#0b3036c1', '#12374163', '#0e354100'),
);
// Slight paper tooth
const pic = c.getImageData(0, 0, W * S, H * S);
for (let j = 0; j < pic.data.length; j += 4) {
  const v = (r() + r() - 1) * 13;
  for (let k = 0; k < 3; k++) pic.data[j + k] += v;
}
c.putImageData(pic, 0, 0);
writeFileSync('public/ridge.webp', sheet.toBuffer('image/webp', 90));
const stones = [
  ['M7 41Q1 37 9 31L40 27Q47 27 45 34L42 40Q40 43 30 43Z', '#b9e1c2'],
  ['M6 24Q3 20 9 16L31 12Q38 11 41 19Q44 24 36 24L11 27Z', '#65c2a4'],
  ['M14 11Q10 9 17 5L25 1Q33 -1 36 6Q38 9 31 9Z', '#ffc45c'],
];
const logo =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 46">' +
  stones.map(([d, fill]) => '<path d="' + d + '" fill="' + fill + '"/>').join('') +
  '</svg>\n';
writeFileSync(
  'public/cairn.svg',
  logo.replace('#b9e1c2', '#113f3d').replace('#65c2a4', '#278475').replace('#ffc45c', '#ec9c32'),
);
const { Path2D } = await import('@napi-rs/canvas');
for (const n of [192, 512, 180]) {
  const icon = createCanvas(n, n);
  c = icon.getContext('2d');
  box(0, 0, n, n, '#103639');
  const scale = n / 70;
  c.scale(scale, scale);
  c.translate(11, 12);
  for (const [d, color] of stones) {
    c.fillStyle = color;
    c.fill(new Path2D(d));
  }
  writeFileSync('public/icon-' + n + '.png', icon.toBuffer('image/png'));
}
