import * as THREE from 'three';
import type { FlowSpec, FlowStream } from './models';

const SAMPLES = 256;

const DARK = {
  soot: new THREE.Color('#2a2b2e'),
  nox: new THREE.Color('#c27a3a'),
  cohc: new THREE.Color('#8d939b'),
  clean: new THREE.Color('#d0f9a5'),
  co2: new THREE.Color('#ffffff'),
  urea: new THREE.Color('#6bf33b'),
  flash: new THREE.Color('#ffffff'),
  grit: new THREE.Color('#5a524b'),
  nh3: new THREE.Color('#7fe6c9'),
  gasLow: new THREE.Color('#9bba92'),
  gasHigh: new THREE.Color('#dbf9a5'),
};
const LIGHT = {
  soot: new THREE.Color('#141518'),
  nox: new THREE.Color('#b4501a'),
  cohc: new THREE.Color('#5e646c'),
  clean: new THREE.Color('#67d31c'),
  co2: new THREE.Color('#9ae664'),
  urea: new THREE.Color('#50cb2a'),
  flash: new THREE.Color('#439e27'),
  grit: new THREE.Color('#1b1a1a'),
  nh3: new THREE.Color('#0e9f7e'),
  gasLow: new THREE.Color('#68845f'),
  gasHigh: new THREE.Color('#68ca17'),
};

interface Particle {
  u: number;
  speed: number;
  a: number;
  spin: number;
  rf: number;
  kind: 0 | 1 | 2 | 3 | 4 | 5;
  seed: number;
  flash: number;
  done: boolean;
}

const vert = `
attribute float size;
attribute vec4 tint;
varying vec4 vTint;
uniform float uScale;
void main() {
  vTint = tint;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = size * uScale / -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

const frag = `
varying vec4 vTint;
uniform float uSoft;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c) * 2.0;
  float a = smoothstep(1.0, uSoft, d);
  if (a <= 0.001) discard;
  gl_FragColor = vec4(vTint.rgb, vTint.a * a);
}
`;

function buildStream(stream: FlowStream, offset: THREE.Vector3) {
  const pts = stream.points.map((p) => new THREE.Vector3(...p).add(offset));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const frames = curve.computeFrenetFrames(SAMPLES - 1, false);
  const pos: THREE.Vector3[] = [];
  for (let i = 0; i < SAMPLES; i++) pos.push(curve.getPointAt(i / (SAMPLES - 1)));
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const total = cum[cum.length - 1] || 1;
  const uAt = cum.map((d) => d / total);
  const radiusAt = (u: number) => {
    let i = 1;
    while (i < uAt.length - 1 && uAt[i] < u) i++;
    const a = uAt[i - 1];
    const b = uAt[i];
    const k = b > a ? (u - a) / (b - a) : 0;
    return (
      stream.radii[i - 1] + (stream.radii[i] - stream.radii[i - 1]) * Math.min(1, Math.max(0, k))
    );
  };
  const uOx = stream.oxidise !== undefined ? uAt[stream.oxidise] : 2;
  const uTrap = stream.trap !== undefined ? uAt[stream.trap] : 2;
  const uRed = stream.reduce !== undefined ? uAt[stream.reduce] : 2;
  const uDose = stream.dose !== undefined ? uAt[stream.dose] : 2;
  const fine = !!stream.fine;
  const LANES = 12;
  const firstStage = Math.min(uOx, uTrap, uRed, 2) < 2 ? Math.min(uOx, uTrap, uRed) : 1;
  const liquid = stream.mode === 'liquid';
  const gas = stream.mode === 'gas';
  const worldSpeed = liquid ? 0.45 : 0.62;

  const n = stream.count;
  const ps: Particle[] = [];
  const spawn = (p: Particle, anywhere: boolean) => {
    p.u = anywhere ? Math.random() : Math.random() * 0.02;
    p.speed = (worldSpeed * (0.8 + Math.random() * 0.4)) / total;
    if (fine) {
      p.a = (Math.floor(Math.random() * LANES) / LANES) * Math.PI * 2 + Math.random() * 0.08;
      p.spin = 0.12;
      p.rf = [0.3, 0.6, 0.88][Math.floor(Math.random() * 3)] + (Math.random() - 0.5) * 0.04;
    } else {
      p.a = Math.random() * Math.PI * 2;
      p.spin = (Math.random() - 0.5) * 1.6;
      p.rf = Math.sqrt(Math.random());
    }
    p.seed = Math.random() * 100;
    p.flash = 0;
    p.done = false;
    if (gas) p.kind = 5;
    else if (liquid) p.kind = 3;
    else if (uDose < 2) p.kind = Math.random() < 0.55 ? 1 : 4;
    else {
      const r = Math.random();
      p.kind = r < 0.38 ? 0 : r < 0.68 ? 1 : 2;
    }
  };
  for (let i = 0; i < n; i++) {
    const p = {
      u: 0,
      speed: 0,
      a: 0,
      spin: 0,
      rf: 0,
      kind: 0,
      seed: 0,
      flash: 0,
      done: false,
    } as Particle;
    spawn(p, true);
    ps.push(p);
  }

  const geo = new THREE.BufferGeometry();
  const posArr = new Float32Array(n * 3);
  const tintArr = new Float32Array(n * 4);
  const sizeArr = new Float32Array(n);
  geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  geo.setAttribute('tint', new THREE.BufferAttribute(tintArr, 4));
  geo.setAttribute('size', new THREE.BufferAttribute(sizeArr, 1));
  const mat = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: { uScale: { value: 600 }, uSoft: { value: fine ? 0.6 : 0.15 } },
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 20;

  let C = DARK;
  let time = 0;
  const tmp = new THREE.Color();
  const v = new THREE.Vector3();
  const update = (dt: number) => {
    time += dt;
    for (let i = 0; i < n; i++) {
      const p = ps[i];
      const dirty = p.u < firstStage;
      p.u += p.speed * dt * (dirty ? 0.85 : 1.25);
      p.a += p.spin * dt * (dirty ? 1.6 : 0.4);
      p.flash = Math.max(0, p.flash - dt * 2.6);
      if (p.kind === 0 && p.u >= uTrap) spawn(p, false);
      if (p.u >= 1) spawn(p, false);
      if (!p.done) {
        if (
          (p.kind === 1 && p.u >= uRed) ||
          (p.kind === 2 && p.u >= uOx) ||
          (p.kind === 4 && p.u >= uDose) ||
          (p.kind === 5 && p.u >= uRed)
        ) {
          p.done = true;
          p.flash = 1;
        }
      }
      const idx = Math.min(SAMPLES - 1, Math.floor(p.u * (SAMPLES - 1)));
      const turb = fine ? (dirty ? 0.05 : 0.015) : dirty ? 0.35 : 0.05;
      const wob = Math.sin(time * 3 + p.seed) * turb;
      const r = radiusAt(p.u) * Math.min(1, p.rf + wob);
      v.copy(pos[idx])
        .addScaledVector(frames.normals[idx], Math.cos(p.a) * r)
        .addScaledVector(frames.binormals[idx], Math.sin(p.a) * r);
      if (dirty && !liquid && !fine && !gas) v.y += Math.sin(time * 2.2 + p.seed * 1.7) * 0.012;
      posArr[i * 3] = v.x;
      posArr[i * 3 + 1] = v.y;
      posArr[i * 3 + 2] = v.z;
      let alpha = 1;
      let size = 0.05;
      if (p.kind === 5) {
        const k = Math.min(1, Math.max(0, (p.u - uRed) / 0.05));
        tmp.copy(C.gasLow).lerp(C.gasHigh, k);
        size = 0.011 - k * 0.003;
        alpha = 0.9;
      } else if (fine && p.kind === 0) {
        tmp.copy(C.grit);
        size = 0.032 + (p.seed % 1) * 0.014;
        alpha = 0.95 - Math.max(0, (p.u - (uTrap - 0.03)) / 0.03) * 0.95;
      } else if (fine && p.kind === 4) {
        tmp.copy(C.nh3);
        size = 0.02;
        alpha = p.u >= uDose ? 0.95 : 0;
      } else if (fine && p.kind === 1) {
        const k = Math.min(1, Math.max(0, (p.u - uRed) / 0.03));
        tmp.copy(C.nox).lerp(C.clean, k);
        size = 0.026 - k * 0.006;
        alpha = 0.95;
      } else if (fine && p.kind === 2) {
        const k = Math.min(1, Math.max(0, (p.u - uOx) / 0.03));
        tmp.copy(C.cohc).lerp(C.co2, k);
        size = 0.024 - k * 0.006;
        alpha = 0.92;
      } else if (fine && p.kind === 3) {
        tmp.copy(C.urea);
        size = 0.018 + p.u * 0.01;
        alpha = 0.95;
      } else if (p.kind === 0) {
        tmp.copy(C.soot);
        const growth = 1 + Math.min(1, p.u / Math.max(0.05, uTrap)) * 0.5;
        size = (0.1 + (p.seed % 1) * 0.06) * growth;
        alpha = 0.72 - Math.max(0, (p.u - (uTrap - 0.05)) / 0.05) * 0.7;
      } else if (p.kind === 1) {
        const k = Math.min(1, Math.max(0, (p.u - uRed) / 0.03));
        tmp.copy(C.nox).lerp(C.clean, k);
        size = 0.065 - k * 0.025;
        alpha = 0.85;
      } else if (p.kind === 2) {
        const k = Math.min(1, Math.max(0, (p.u - uOx) / 0.03));
        tmp.copy(C.cohc).lerp(C.co2, k);
        size = 0.055 - k * 0.022;
        alpha = 0.8;
      } else {
        tmp.copy(C.urea);
        size = 0.03 + p.u * 0.02;
        alpha = 0.95;
      }
      if (p.flash > 0) {
        tmp.lerp(C.flash, p.flash);
        size *= 1 + p.flash * (fine ? 1.4 : 2.2);
        alpha = Math.min(1, alpha + p.flash * 0.3);
      }
      if (p.u < 0.03) alpha *= p.u / 0.03;
      if (p.u > 0.85) alpha *= Math.max(0, (1 - p.u) / 0.15);
      tintArr[i * 4] = tmp.r;
      tintArr[i * 4 + 1] = tmp.g;
      tintArr[i * 4 + 2] = tmp.b;
      tintArr[i * 4 + 3] = Math.max(0, alpha);
      sizeArr[i] = size;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.tint.needsUpdate = true;
    geo.attributes.size.needsUpdate = true;
  };
  update(0);
  return {
    points,
    update,
    setTheme: (light: boolean) => {
      C = light ? LIGHT : DARK;
      mat.blending = light ? THREE.NormalBlending : THREE.NormalBlending;
    },
    setScale: (s: number) => (mat.uniforms.uScale.value = s),
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

export function createFlow(spec: FlowSpec, offset: THREE.Vector3) {
  const group = new THREE.Group();
  group.name = 'gas-flow';
  const streams = spec.streams.map((s) => buildStream(s, offset));
  streams.forEach((s) => group.add(s.points));
  return {
    group,
    update: (dt: number) => streams.forEach((s) => s.update(dt)),
    setTheme: (light: boolean) => streams.forEach((s) => s.setTheme(light)),
    setScale: (px: number) => streams.forEach((s) => s.setScale(px)),
    dispose: () => streams.forEach((s) => s.dispose()),
  };
}
