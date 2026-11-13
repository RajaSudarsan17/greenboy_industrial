import * as THREE from 'three';

function noiseCanvas(size: number, base: number, spread: number, streak = 0): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  let seed = 1337;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < size; y++) {
    const row = streak ? (rnd() - 0.5) * streak : 0;
    for (let x = 0; x < size; x++) {
      const v = Math.max(0, Math.min(255, base + (rnd() - 0.5) * spread + row));
      const i = (y * size + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

function perforationTexture(hole = 0.34, rx = 44, ry = 26): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  const g = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * hole * 0.53,
    size / 2,
    size / 2,
    size * hole
  );
  g.addColorStop(0, '#181c16');
  g.addColorStop(0.8, '#2a2f33');
  g.addColorStop(1, '#ffffff');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * hole, 0, Math.PI * 2);
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function honeycombTexture(base: string, cellColor: string, repeat: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = cellColor;
  const cell = 8;
  for (let y = 0; y < size; y += cell)
    for (let x = 0; x < size; x += cell) ctx.fillRect(x + 1.5, y + 1.5, cell - 3, cell - 3);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function plugTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#b9b2a6';
  ctx.fillRect(0, 0, size, size);
  const cell = 8;
  for (let y = 0; y < size; y += cell)
    for (let x = 0; x < size; x += cell) {
      const plugged = ((x + y) / cell) % 2 === 0;
      ctx.fillStyle = plugged ? '#d8d2c6' : '#2f2b27';
      ctx.fillRect(x + 1.2, y + 1.2, cell - 2.4, cell - 2.4);
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function matTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d9d5cc';
  ctx.fillRect(0, 0, size, size);
  let seed = 4242;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    ctx.strokeStyle = `rgba(150,142,128,${(0.15 + rnd() * 0.25).toFixed(2)})`;
    ctx.lineWidth = 0.6 + rnd();
    const x = rnd() * size;
    const y = rnd() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rnd() - 0.5) * 30, y + (rnd() - 0.5) * 6);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function gaugeTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const m = size / 2;
  ctx.fillStyle = '#f4f5f2';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#1a1c1e';
  for (let i = 0; i <= 40; i++) {
    const a = Math.PI * 0.75 + (i / 40) * Math.PI * 1.5;
    const r0 = i % 5 === 0 ? m * 0.66 : m * 0.74;
    ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.1;
    ctx.beginPath();
    ctx.moveTo(m + Math.cos(a) * r0, m + Math.sin(a) * r0);
    ctx.lineTo(m + Math.cos(a) * m * 0.84, m + Math.sin(a) * m * 0.84);
    ctx.stroke();
  }
  ctx.strokeStyle = '#c62828';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(m, m, m * 0.8, Math.PI * 1.95, Math.PI * 2.25);
  ctx.stroke();
  ctx.fillStyle = '#1a1c1e';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('bar', m, m + 26);
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(m, m);
  ctx.lineTo(m + Math.cos(-0.6) * m * 0.7, m + Math.sin(-0.6) * m * 0.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(m, m, 5, 0, Math.PI * 2);
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function wearTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgb(128,128,128)';
  ctx.fillRect(0, 0, size, size);
  let seed = 4242;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) {
    const v = 110 + rnd() * 40;
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(rnd() * size, rnd() * size, 2, 2);
  }
  for (let i = 0; i < 70; i++) {
    const v = 40 + rnd() * 50;
    ctx.strokeStyle = `rgb(${v},${v},${v})`;
    ctx.lineWidth = 0.6 + rnd() * 0.8;
    const x = rnd() * size;
    const y = rnd() * size;
    const a = rnd() * Math.PI;
    const l = 6 + rnd() * 26;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

function weaveTexture(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3c4044';
  ctx.fillRect(0, 0, size, size);
  const cell = 8;
  for (let y = 0; y < size; y += cell)
    for (let x = 0; x < size; x += cell) {
      const odd = (x / cell + y / cell) % 2 === 0;
      const g = ctx.createLinearGradient(x, y, odd ? x + cell : x, odd ? y : y + cell);
      g.addColorStop(0, '#4d5156');
      g.addColorStop(0.5, '#767a7f');
      g.addColorStop(1, '#4d5156');
      ctx.fillStyle = g;
      ctx.fillRect(x + 0.6, y + 0.6, cell - 1.2, cell - 1.2);
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(26, 10);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function datsatTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 360;
  const ctx = c.getContext('2d')!;
  const bg = ctx.createLinearGradient(0, 0, 512, 360);
  bg.addColorStop(0, '#1e2d17');
  bg.addColorStop(1, '#101a0c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 360);
  ctx.strokeStyle = '#85e654';
  ctx.fillStyle = '#85e654';
  ctx.lineWidth = 3;
  [70, 92, 140, 162, 184].forEach((y0, i) => {
    const lift = i < 2 ? -70 : 0;
    ctx.beginPath();
    ctx.moveTo(110, y0 + 40);
    ctx.bezierCurveTo(220, y0 + 40, 230, y0 + 40 + lift, 330, y0 + 40 + lift);
    ctx.lineTo(380, y0 + 40 + lift);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(380, y0 + 34 + lift);
    ctx.lineTo(392, y0 + 40 + lift);
    ctx.lineTo(380, y0 + 46 + lift);
    ctx.fill();
  });
  ctx.fillStyle = '#3ddc6c';
  [
    [60, 150],
    [74, 150],
    [60, 166],
    [74, 166],
    [430, 70],
    [446, 70],
    [462, 70],
    [478, 70],
    [438, 86],
    [454, 86],
  ].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  });
  [
    [70, 280, 0.72],
    [70, 310, 0.5],
    [300, 270, 0.85],
    [300, 300, 0.6],
  ].forEach(([x, y, f]) => {
    ctx.fillStyle = '#2e3d27';
    ctx.fillRect(x + 20, y - 8, 160, 16);
    ctx.fillStyle = '#79de49';
    ctx.fillRect(x + 20, y - 8, 160 * f, 16);
    ctx.fillStyle = '#acc4a1';
    ctx.fillRect(x, y - 10, 6, 20);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function statusTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#051203';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#99ec65';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('NOx 18', 14, 40);
  ctx.font = '20px monospace';
  ctx.fillStyle = '#c0f3a4';
  ctx.fillText('ppm  DOSE OK', 14, 74);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function plateTexture(lines: string[], w = 512, h = 160): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#d7dadd');
  g.addColorStop(1, '#a9aeb3');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#5b6066';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, w - 12, h - 12);
  ctx.fillStyle = '#439e27';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(lines[0], 26, 58);
  ctx.fillStyle = '#1c1e22';
  ctx.font = '22px monospace';
  lines.slice(1).forEach((l, i) => ctx.fillText(l, 28, 96 + i * 30));
  [14, w - 14].forEach((x) =>
    [14, h - 14].forEach((y) => {
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#6f7479';
      ctx.fill();
    })
  );
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function brandPlateTexture(): THREE.CanvasTexture {
  const w = 384;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#e5e9e3');
  g.addColorStop(1, '#b4b9be');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#5b6066';
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  ctx.fillStyle = '#439e27';
  ctx.font = 'bold 66px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GREEN BOY', w / 2, h / 2 + 3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function tankLabelTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#439e27';
  ctx.fillRect(0, 0, 384, 192);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('AUS 32', 28, 88);
  ctx.font = '26px sans-serif';
  ctx.fillText('ISO 22241 · DEF ONLY', 30, 140);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('GREEN BOY', 30, 176);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function hazardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e3b341';
  ctx.beginPath();
  ctx.moveTo(64, 8);
  ctx.lineTo(122, 116);
  ctx.lineTo(6, 116);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#111';
  ctx.stroke();
  ctx.fillStyle = '#111';
  ctx.fillRect(58, 42, 12, 44);
  ctx.fillRect(58, 94, 12, 12);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export interface MaterialSet {
  stainless: THREE.MeshStandardMaterial;
  heatTint: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  frame: THREE.MeshStandardMaterial;
  brand: THREE.MeshStandardMaterial;
  enclosureDark: THREE.MeshStandardMaterial;
  aluminium: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  connector: THREE.MeshStandardMaterial;
  sensorBody: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  substrate: THREE.MeshStandardMaterial;
  scrSubstrate: THREE.MeshStandardMaterial;
  dpfSubstrate: THREE.MeshStandardMaterial;
  insulation: THREE.MeshStandardMaterial;
  clip: THREE.MeshStandardMaterial;
  mat: THREE.MeshStandardMaterial;
  tank: THREE.MeshStandardMaterial;
  capBlue: THREE.MeshStandardMaterial;
  screen: THREE.MeshStandardMaterial;
  ledBlue: THREE.MeshStandardMaterial;
  ledRed: THREE.MeshStandardMaterial;
  plateScr: THREE.MeshStandardMaterial;
  plateDpf: THREE.MeshStandardMaterial;
  plateDosing: THREE.MeshStandardMaterial;
  tankLabel: THREE.MeshStandardMaterial;
  plateBrand: THREE.MeshStandardMaterial;
  hazard: THREE.MeshStandardMaterial;
  perforated: THREE.MeshStandardMaterial;
  pcb: THREE.MeshStandardMaterial;
  chip: THREE.MeshStandardMaterial;
  connectorGrey: THREE.MeshStandardMaterial;
  latch: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  housing: THREE.MeshStandardMaterial;
  canopyPaint: THREE.MeshPhysicalMaterial;
  truckPaint: THREE.MeshPhysicalMaterial;
  tyre: THREE.MeshStandardMaterial;
  enginePaint: THREE.MeshPhysicalMaterial;
  marinePaint: THREE.MeshPhysicalMaterial;
  safetyYellow: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  radiatorCore: THREE.MeshStandardMaterial;
  ledGreen: THREE.MeshStandardMaterial;
  fabric: THREE.MeshStandardMaterial;
  whitePlastic: THREE.MeshStandardMaterial;
  marineLight: THREE.MeshPhysicalMaterial;
  castIron: THREE.MeshStandardMaterial;
  pumpBlue: THREE.MeshPhysicalMaterial;
  gaugeFace: THREE.MeshStandardMaterial;
  glassClear: THREE.MeshPhysicalMaterial;
  ledYellow: THREE.MeshStandardMaterial;
  estop: THREE.MeshStandardMaterial;
  galvanised: THREE.MeshStandardMaterial;
  perforatedFine: THREE.MeshStandardMaterial;
  heatBlue: THREE.MeshPhysicalMaterial;
  weave: THREE.MeshStandardMaterial;
  datsatScreen: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createMaterials(): MaterialSet {
  const paintRough = noiseCanvas(128, 120, 36);
  const brushed = noiseCanvas(128, 95, 30, 60);
  brushed.repeat.set(1, 6);
  const castRough = noiseCanvas(128, 170, 60);
  const castBump = noiseCanvas(128, 128, 90);
  castBump.repeat.set(4, 4);
  const tankRough = noiseCanvas(128, 150, 30);
  const honey = honeycombTexture('#c9c2b4', '#4a463f', 2);
  const scrHoney = honeycombTexture('#d3c79a', '#5a5235', 2);
  const fibre = matTexture();
  const plugs = plugTexture();
  const status = statusTexture();
  const plateS = plateTexture(['GREEN BOY', 'UREA SCR SYSTEM', 'CPCB IV+  NOx ≥95%']);
  const plateD = plateTexture(['GREEN BOY', 'DOC + DPF SYSTEM', 'STAGE V  PM ≥99%']);
  const plateU = plateTexture(['GREEN BOY', 'DOSING MODULE', '12/24 V  IP67']);
  const label = tankLabelTexture();
  const brandTex = brandPlateTexture();
  const haz = hazardTexture();
  const decal = (map: THREE.Texture) =>
    new THREE.MeshStandardMaterial({
      map,
      roughness: 0.45,
      metalness: 0.35,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      transparent: map === haz,
      alphaTest: map === haz ? 0.5 : 0,
    });

  const stainless = new THREE.MeshPhysicalMaterial({
    color: '#c8ccce',
    roughness: 0.3,
    metalness: 1,
    roughnessMap: brushed,
    anisotropy: 0.55,
  });
  const heatTint = new THREE.MeshPhysicalMaterial({
    color: '#aba59c',
    roughness: 0.36,
    metalness: 1,
    roughnessMap: brushed,
    anisotropy: 0.4,
    iridescence: 0.16,
    iridescenceIOR: 1.5,
    iridescenceThicknessRange: [390, 450],
  });
  const steel = new THREE.MeshStandardMaterial({
    color: '#2b2f31',
    roughness: 0.55,
    metalness: 0.75,
    roughnessMap: paintRough,
  });
  const frame = new THREE.MeshPhysicalMaterial({
    color: '#22321d',
    roughness: 0.55,
    roughnessMap: paintRough,
    metalness: 0.35,
    clearcoat: 0.3,
    clearcoatRoughness: 0.4,
  });
  const brand = new THREE.MeshPhysicalMaterial({
    color: '#439e27',
    roughness: 0.42,
    roughnessMap: paintRough,
    metalness: 0.2,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
  });
  const enclosureDark = new THREE.MeshStandardMaterial({
    color: '#192117',
    roughness: 0.7,
    metalness: 0.2,
  });
  const aluminium = new THREE.MeshStandardMaterial({
    color: '#a9afb5',
    roughness: 0.55,
    metalness: 0.85,
    roughnessMap: castRough,
    bumpMap: castBump,
    bumpScale: 0.25,
  });
  const rubber = new THREE.MeshStandardMaterial({ color: '#0f1112', roughness: 0.9, metalness: 0 });
  const connector = new THREE.MeshStandardMaterial({
    color: '#161b14',
    roughness: 0.6,
    metalness: 0.05,
  });
  const sensorBody = new THREE.MeshStandardMaterial({
    color: '#4f5b47',
    roughness: 0.45,
    metalness: 0.7,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: '#c9a24a',
    roughness: 0.3,
    metalness: 1,
  });
  const substrate = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: honey,
    roughness: 0.85,
  });
  const scrSubstrate = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: scrHoney,
    roughness: 0.85,
  });
  const mat = new THREE.MeshStandardMaterial({ map: fibre, roughness: 0.95, metalness: 0 });
  const dpfSubstrate = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: plugs,
    roughness: 0.9,
  });
  const insulation = new THREE.MeshStandardMaterial({
    color: '#cfd3d6',
    map: fibre,
    roughness: 0.75,
    metalness: 0.35,
  });
  const clip = new THREE.MeshStandardMaterial({ color: '#8d969d', roughness: 0.4, metalness: 0.9 });
  const tank = new THREE.MeshStandardMaterial({
    color: '#ebefe9',
    roughness: 0.55,
    roughnessMap: tankRough,
    metalness: 0,
  });
  const capBlue = new THREE.MeshStandardMaterial({
    color: '#50cb2a',
    roughness: 0.45,
    metalness: 0.05,
  });
  const screenMat = new THREE.MeshStandardMaterial({
    color: '#000000',
    emissive: '#ffffff',
    emissiveMap: status,
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });
  const ledBlue = new THREE.MeshStandardMaterial({
    color: '#0f200a',
    emissive: '#89f564',
    emissiveIntensity: 2,
  });
  const ledRed = new THREE.MeshStandardMaterial({
    color: '#2a0505',
    emissive: '#ff3b2f',
    emissiveIntensity: 1.6,
  });

  const plateScr = decal(plateS);
  const plateDpf = decal(plateD);
  const plateDosing = decal(plateU);
  const tankLabel = decal(label);
  const plateBrand = decal(brandTex);
  const hazard = decal(haz);

  const holes = perforationTexture();
  const perforated = new THREE.MeshStandardMaterial({
    color: '#c8ccce',
    roughness: 0.3,
    metalness: 1,
    roughnessMap: brushed,
    map: holes,
    side: THREE.DoubleSide,
  });
  const pcb = new THREE.MeshStandardMaterial({ color: '#2f9a55', roughness: 0.5, metalness: 0.1 });
  const chip = new THREE.MeshStandardMaterial({
    color: '#16181a',
    roughness: 0.45,
    metalness: 0.2,
  });
  const connectorGrey = new THREE.MeshStandardMaterial({
    color: '#c2c7cc',
    roughness: 0.6,
    metalness: 0.05,
  });
  const latch = new THREE.MeshStandardMaterial({ color: '#f07a22', roughness: 0.5, metalness: 0 });
  const copper = new THREE.MeshStandardMaterial({
    color: '#c9a24a',
    roughness: 0.35,
    metalness: 1,
  });
  const housing = new THREE.MeshStandardMaterial({
    color: '#1b1d20',
    roughness: 0.62,
    metalness: 0.35,
    roughnessMap: castRough,
  });
  const canopyPaint = new THREE.MeshPhysicalMaterial({
    color: '#344a2c',
    roughness: 0.48,
    roughnessMap: paintRough,
    metalness: 0.3,
    clearcoat: 0.5,
    clearcoatRoughness: 0.28,
  });
  const truckPaint = new THREE.MeshPhysicalMaterial({
    color: '#9e1b1f',
    roughness: 0.32,
    roughnessMap: paintRough,
    metalness: 0.25,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const tyre = new THREE.MeshStandardMaterial({ color: '#161718', roughness: 0.92, metalness: 0 });
  const enginePaint = new THREE.MeshPhysicalMaterial({
    color: '#485841',
    roughness: 0.5,
    roughnessMap: castRough,
    metalness: 0.45,
    clearcoat: 0.3,
    clearcoatRoughness: 0.35,
  });
  const marinePaint = new THREE.MeshPhysicalMaterial({
    color: '#8d97a1',
    roughness: 0.5,
    roughnessMap: paintRough,
    metalness: 0.35,
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
  });
  const safetyYellow = new THREE.MeshStandardMaterial({
    color: '#e0b21b',
    roughness: 0.45,
    metalness: 0.1,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#12210b',
    roughness: 0.06,
    metalness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  const radiatorCore = new THREE.MeshStandardMaterial({
    color: '#252c23',
    roughness: 0.6,
    metalness: 0.7,
    bumpMap: castBump,
    bumpScale: 0.6,
  });
  const ledGreen = new THREE.MeshStandardMaterial({
    color: '#052a12',
    emissive: '#22c55e',
    emissiveIntensity: 1.8,
  });
  const fabric = new THREE.MeshStandardMaterial({
    color: '#9a9ea3',
    roughness: 0.95,
    metalness: 0.05,
    bumpMap: castBump,
    bumpScale: 0.9,
  });
  const whitePlastic = new THREE.MeshStandardMaterial({
    color: '#eff2ee',
    roughness: 0.4,
    metalness: 0,
  });
  const wear = wearTexture();
  const dial = gaugeTexture();
  const marineLight = new THREE.MeshPhysicalMaterial({
    color: '#aab0b5',
    roughness: 0.52,
    roughnessMap: wear,
    bumpMap: wear,
    bumpScale: 0.12,
    metalness: 0.18,
    clearcoat: 0.35,
    clearcoatRoughness: 0.32,
  });
  const castIron = new THREE.MeshStandardMaterial({
    color: '#4a5056',
    roughness: 0.62,
    metalness: 0.55,
    roughnessMap: castRough,
    bumpMap: castBump,
    bumpScale: 0.35,
  });
  const pumpBlue = new THREE.MeshPhysicalMaterial({
    color: '#2e8826',
    roughness: 0.38,
    metalness: 0.25,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
  });
  const gaugeFace = new THREE.MeshStandardMaterial({ map: dial, roughness: 0.3, metalness: 0 });
  const glassClear = new THREE.MeshPhysicalMaterial({
    color: '#c3d2ba',
    roughness: 0.05,
    metalness: 0,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
  });
  const ledYellow = new THREE.MeshStandardMaterial({
    color: '#2a2205',
    emissive: '#facc15',
    emissiveIntensity: 1.6,
  });
  const estop = new THREE.MeshStandardMaterial({
    color: '#c81e1e',
    roughness: 0.35,
    metalness: 0.05,
  });
  const galvanised = new THREE.MeshStandardMaterial({
    color: '#b4b9bd',
    roughness: 0.48,
    metalness: 0.8,
    roughnessMap: castRough,
    bumpMap: wear,
    bumpScale: 0.08,
  });
  const finePerf = perforationTexture(0.2, 110, 46);
  const perforatedFine = new THREE.MeshStandardMaterial({
    color: '#c8ccce',
    roughness: 0.32,
    metalness: 1,
    roughnessMap: brushed,
    map: finePerf,
    side: THREE.DoubleSide,
  });
  const heatBlue = new THREE.MeshPhysicalMaterial({
    color: '#b4ada4',
    roughness: 0.3,
    metalness: 1,
    roughnessMap: brushed,
    anisotropy: 0.4,
    iridescence: 0.3,
    iridescenceIOR: 1.5,
    iridescenceThicknessRange: [360, 440],
  });
  const weaveMap = weaveTexture();
  const weave = new THREE.MeshStandardMaterial({
    map: weaveMap,
    bumpMap: weaveMap,
    bumpScale: 0.6,
    roughness: 0.92,
    metalness: 0.08,
  });
  const dsMap = datsatTexture();
  const datsatScreen = new THREE.MeshStandardMaterial({
    color: '#000000',
    emissive: '#ffffff',
    emissiveMap: dsMap,
    emissiveIntensity: 1.1,
    roughness: 0.12,
    metalness: 0.1,
  });
  const all = [
    datsatScreen,
    weave,
    perforatedFine,
    heatBlue,
    marineLight,
    castIron,
    pumpBlue,
    gaugeFace,
    glassClear,
    ledYellow,
    estop,
    galvanised,
    canopyPaint,
    truckPaint,
    tyre,
    enginePaint,
    marinePaint,
    safetyYellow,
    glass,
    radiatorCore,
    ledGreen,
    fabric,
    whitePlastic,
    pcb,
    chip,
    connectorGrey,
    latch,
    copper,
    housing,
    perforated,
    stainless,
    heatTint,
    steel,
    frame,
    brand,
    enclosureDark,
    aluminium,
    rubber,
    connector,
    sensorBody,
    brass,
    substrate,
    scrSubstrate,
    dpfSubstrate,
    insulation,
    clip,
    mat,
    tank,
    capBlue,
    screenMat,
    ledBlue,
    ledRed,
    plateScr,
    plateDpf,
    plateDosing,
    tankLabel,
    plateBrand,
    hazard,
  ];
  const tex = [
    dsMap,
    weaveMap,
    finePerf,
    wear,
    dial,
    holes,
    paintRough,
    brushed,
    castRough,
    castBump,
    tankRough,
    honey,
    scrHoney,
    fibre,
    plugs,
    status,
    plateS,
    plateD,
    plateU,
    label,
    brandTex,
    haz,
  ];
  return {
    stainless,
    heatTint,
    steel,
    frame,
    brand,
    enclosureDark,
    aluminium,
    rubber,
    connector,
    sensorBody,
    brass,
    substrate,
    scrSubstrate,
    dpfSubstrate,
    insulation,
    clip,
    mat,
    tank,
    capBlue,
    screen: screenMat,
    ledBlue,
    ledRed,
    plateScr,
    plateDpf,
    plateDosing,
    tankLabel,
    hazard,
    perforated,
    pcb,
    chip,
    connectorGrey,
    latch,
    copper,
    housing,
    canopyPaint,
    truckPaint,
    tyre,
    enginePaint,
    marinePaint,
    safetyYellow,
    glass,
    radiatorCore,
    ledGreen,
    fabric,
    whitePlastic,
    marineLight,
    castIron,
    pumpBlue,
    gaugeFace,
    glassClear,
    ledYellow,
    estop,
    galvanised,
    perforatedFine,
    heatBlue,
    weave,
    datsatScreen,
    plateBrand,
    dispose: () => {
      all.forEach((m) => m.dispose());
      tex.forEach((t) => t.dispose());
    },
  };
}
