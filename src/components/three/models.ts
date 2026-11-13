import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { MaterialSet } from './materials';

export interface PartInfo {
  id: string;
  name: string;
  description: string;
}

export interface FlowStream {
  points: [number, number, number][];
  radii: number[];
  count: number;
  mode: 'exhaust' | 'liquid' | 'gas';
  oxidise?: number;
  trap?: number;
  reduce?: number;
  dose?: number;
  fine?: boolean;
  plume?: boolean;
}

export interface FlowSpec {
  streams: FlowStream[];
  xray: string[];
  xrayCore: string[];
  note?: string;
}

export interface BuiltModel {
  root: THREE.Group;
  parts: THREE.Group[];
  offset?: THREE.Vector3;
  flow?: FlowSpec;
  radius: number;
  focusY?: number;
  tick?: (dt: number) => void;
}

const geoCache: THREE.BufferGeometry[] = [];
function keep<T extends THREE.BufferGeometry>(g: T): T {
  geoCache.push(g);
  return g;
}

function mesh(
  name: string,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  detail = false
): THREE.Mesh {
  const m = new THREE.Mesh(keep(geo), mat);
  m.name = name;
  m.castShadow = false;
  m.receiveShadow = false;
  if (detail) m.userData.explodeWithParent = true;
  return m;
}

const box = (name: string, w: number, h: number, d: number, mat: THREE.Material, detail = false) =>
  mesh(name, new THREE.BoxGeometry(w, h, d), mat, detail);

const rbox = (
  name: string,
  w: number,
  h: number,
  d: number,
  r: number,
  mat: THREE.Material,
  detail = false
) => mesh(name, new RoundedBoxGeometry(w, h, d, 3, r), mat, detail);

const cylX = (
  name: string,
  r: number,
  len: number,
  mat: THREE.Material,
  seg = 32,
  detail = false
) => {
  const m = mesh(name, new THREE.CylinderGeometry(r, r, len, seg), mat, detail);
  m.rotation.z = Math.PI / 2;
  return m;
};

const cylY = (name: string, r: number, h: number, mat: THREE.Material, seg = 32, detail = false) =>
  mesh(name, new THREE.CylinderGeometry(r, r, h, seg), mat, detail);

const tube = (
  name: string,
  pts: [number, number, number][],
  r: number,
  mat: THREE.Material,
  detail = true
) =>
  mesh(
    name,
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))),
      Math.max(12, pts.length * 10),
      r,
      10,
      false
    ),
    mat,
    detail
  );

const decal = (name: string, w: number, h: number, mat: THREE.Material) => {
  const m = mesh(name, new THREE.PlaneGeometry(w, h), mat, true);
  m.castShadow = false;
  return m;
};

const brandPlate = (name: string, w: number, M: MaterialSet) => decal(name, w, w / 3, M.plateBrand);

function part(
  id: string,
  name: string,
  description: string,
  explode: [number, number, number]
): THREE.Group {
  const g = new THREE.Group();
  g.name = id;
  g.userData.part = { id, name, description } satisfies PartInfo;
  g.userData.explode = new THREE.Vector3(...explode);
  return g;
}

function batchDetails(part: THREE.Group) {
  const runs = new Map<string, THREE.Mesh[]>();
  part.children.forEach((ch) => {
    const m = ch as THREE.Mesh;
    if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || !m.userData.explodeWithParent)
      return;
    const g = m.geometry as THREE.BufferGeometry & { parameters?: unknown };
    if (!g.boundingBox) g.computeBoundingBox();
    const sz = g.boundingBox!.getSize(new THREE.Vector3());
    const key = `${(m.material as THREE.Material).uuid}|${g.type}|${JSON.stringify(g.parameters ?? g.uuid)}|${sz.x.toFixed(4)},${sz.y.toFixed(4)},${sz.z.toFixed(4)}`;
    const list = runs.get(key);
    if (list) list.push(m);
    else runs.set(key, [m]);
  });
  runs.forEach((list) => {
    if (list.length < 3) return;
    const first = list[0];
    const inst = new THREE.InstancedMesh(
      first.geometry,
      first.material as THREE.Material,
      list.length
    );
    inst.name = `${first.name.replace(/-[^-]*$/, '')}-batch`;
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.userData.explodeWithParent = true;
    list.forEach((m, i) => {
      m.updateMatrix();
      inst.setMatrixAt(i, m.matrix);
      part.remove(m);
      if (m !== first) m.geometry.dispose();
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.computeBoundingBox();
    part.add(inst);
  });
}

function finish(root: THREE.Group, parts: THREE.Group[]): BuiltModel {
  parts.forEach(batchDetails);
  parts.forEach((p) => root.add(p));
  const bb = new THREE.Box3().setFromObject(root);
  const c = bb.getCenter(new THREE.Vector3());
  root.children.forEach((ch) => {
    ch.position.x -= c.x;
    ch.position.z -= c.z;
    ch.position.y -= bb.min.y;
  });
  parts.forEach((p) => (p.userData.base = p.position.clone()));
  const size = bb.getSize(new THREE.Vector3());
  return {
    root,
    parts,
    radius: size.length() / 2,
    offset: new THREE.Vector3(-c.x, -bb.min.y, -c.z),
  };
}

export function disposeModelGeometry() {
  geoCache.splice(0).forEach((g) => g.dispose());
}

const cylZ = (
  name: string,
  r: number,
  len: number,
  mat: THREE.Material,
  seg = 16,
  detail = true
) => {
  const m = mesh(name, new THREE.CylinderGeometry(r, r, len, seg), mat, detail);
  m.rotation.x = Math.PI / 2;
  return m;
};

const matBand = (name: string, r: number, len: number, M: MaterialSet) => {
  const m = mesh(name, new THREE.CylinderGeometry(r, r, len, 48, 1, true), M.mat, true);
  m.rotation.z = Math.PI / 2;
  return m;
};

const latheX = (name: string, pts: [number, number][], mat: THREE.Material, detail = false) => {
  const m = mesh(
    name,
    new THREE.LatheGeometry(
      pts.map(([r, h]) => new THREE.Vector2(r, h)),
      48
    ),
    mat,
    detail
  );
  m.rotation.z = -Math.PI / 2;
  return m;
};

const ring = (name: string, r: number, t: number, mat: THREE.Material, detail = true) => {
  const m = mesh(name, new THREE.TorusGeometry(r, t, 8, 64), mat, detail);
  m.rotation.y = Math.PI / 2;
  return m;
};

function flangeBolts(
  grp: THREE.Group,
  key: string,
  x: number,
  y: number,
  z: number,
  r: number,
  M: MaterialSet,
  count = 6
) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const b = cylX(`${key}-bolt-${i}`, 0.012, 0.05, M.stainless, 6, true);
    b.position.set(x, y + Math.sin(a) * r, z + Math.cos(a) * r);
    grp.add(b);
  }
}

function lug(grp: THREE.Group, key: string, x: number, y: number, M: MaterialSet) {
  const base = box(`${key}-lug-base`, 0.07, 0.02, 0.05, M.stainless, true);
  base.position.set(x, y, 0);
  grp.add(base);
  const eye = mesh(
    `${key}-lug-eye`,
    new THREE.TorusGeometry(0.03, 0.009, 8, 20),
    M.stainless,
    true
  );
  eye.position.set(x, y + 0.035, 0);
  grp.add(eye);
}

function drainPlug(grp: THREE.Group, key: string, x: number, y: number, M: MaterialSet) {
  const plug = cylY(`${key}-drain-plug`, 0.018, 0.025, M.brass, 6, true);
  plug.position.set(x, y, 0);
  grp.add(plug);
}

function noxSensor(grp: THREE.Group, key: string, x: number, y: number, z: number, M: MaterialSet) {
  const boss = cylY(`${key}-boss`, 0.022, 0.04, M.stainless, 16, true);
  boss.position.set(x, y, z);
  grp.add(boss);
  const probe = cylY(`${key}-probe`, 0.016, 0.1, M.sensorBody, 16, true);
  probe.position.set(x, y + 0.07, z);
  grp.add(probe);
  const hex = cylY(`${key}-hex`, 0.026, 0.02, M.stainless, 6, true);
  hex.position.set(x, y + 0.035, z);
  grp.add(hex);
}

function vbandClamp(
  grp: THREE.Group,
  key: string,
  x: number,
  y: number,
  r: number,
  M: MaterialSet,
  turn = 0.35
) {
  const band = ring(`${key}-band`, r + 0.018, 0.016, M.stainless);
  band.position.set(x, y, 0);
  grp.add(band);
  const cy = y + Math.cos(turn) * (r + 0.04);
  const cz = Math.sin(turn) * (r + 0.04);
  [-1, 1].forEach((side) => {
    const lugB = box(`${key}-latch-lug-${side}`, 0.026, 0.05, 0.03, M.stainless, true);
    lugB.position.set(x + side * 0.022, cy, cz);
    lugB.rotation.x = -turn;
    grp.add(lugB);
  });
  const bolt = cylX(`${key}-t-bolt`, 0.008, 0.11, M.steel, 8, true);
  bolt.position.set(x, cy + Math.cos(turn) * 0.012, cz + Math.sin(turn) * 0.012);
  grp.add(bolt);
  const nut = cylX(`${key}-nut`, 0.014, 0.016, M.stainless, 6, true);
  nut.position.set(x + 0.062, cy + Math.cos(turn) * 0.012, cz + Math.sin(turn) * 0.012);
  grp.add(nut);
}

function weldSeams(
  grp: THREE.Group,
  key: string,
  xs: number[],
  y: number,
  r: number,
  M: MaterialSet
) {
  xs.forEach((x, i) => {
    const bead = ring(`${key}-seam-${i}`, r + 0.002, 0.005, M.steel);
    bead.position.set(x, y, 0);
    grp.add(bead);
  });
}

function overheadHarness(
  grp: THREE.Group,
  key: string,
  x0: number,
  x1: number,
  top: number,
  coilX: number,
  M: MaterialSet
) {
  const pts: [number, number, number][] = [
    [x0, top - 0.12, 0.02],
    [x0 + 0.08, top, -0.08],
  ];
  for (let x = x0 + 0.25; x < coilX - 0.06; x += 0.25) pts.push([x, top + 0.02, -0.1]);
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 5;
    pts.push([
      coilX + i * 0.0016,
      top + 0.07 + Math.sin(a) * 0.05,
      -0.1 + Math.cos(a) * 0.05 - 0.05,
    ]);
  }
  for (let x = coilX + 0.2; x < x1 - 0.1; x += 0.25) pts.push([x, top + 0.02, -0.1]);
  pts.push([x1 - 0.06, top, -0.08], [x1, top - 0.12, 0.02]);
  grp.add(tube(`${key}-harness`, pts, 0.009, M.rubber));
  for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.45) {
    if (Math.abs(x - coilX) < 0.12) continue;
    const c = box(`${key}-harness-clip-${x.toFixed(2)}`, 0.02, 0.03, 0.03, M.clip, true);
    c.position.set(x, top + 0.005, -0.1);
    grp.add(c);
  }
}

export function createScrSystem(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'mx-uscr-800';
  const y = 0.62;
  const R1 = 0.26;
  const R2 = 0.33;

  const frame = part(
    'frame',
    'Skid frame & saddles',
    'Powder-coated Green Boy green skid with saddles and stainless straps that isolate the canisters from engine vibration.',
    [0, -0.25, 0]
  );
  [-1, 1].forEach((s) => {
    const rail = box(`frame-rail-${s}`, 3.3, 0.1, 0.02, M.brand);
    rail.position.set(0.05, 0.12, s * 0.34);
    frame.add(rail);
    [0.066, 0.174].forEach((fy, k) => {
      const flange = box(`frame-rail-flange-${s}-${k}`, 3.3, 0.014, 0.09, M.brand);
      flange.position.set(0.05, fy, s * 0.34);
      frame.add(flange);
    });
    for (let i = 0; i < 6; i++) {
      const b = cylY(`frame-rail-bolt-${s}-${i}`, 0.009, 0.014, M.stainless, 6, true);
      b.position.set(-1.35 + i * 0.58, 0.186, s * 0.34 + 0.025);
      frame.add(b);
    }
  });
  [-1.45, -0.55, 0.55, 1.5].forEach((x, i) => {
    const cross = box(`frame-cross-${i}`, 0.08, 0.08, 0.6, M.brand, true);
    cross.position.set(x, 0.12, 0);
    frame.add(cross);
  });
  [-1.55, 1.6].forEach((x) =>
    [-1, 1].forEach((s) => {
      const foot = box(`frame-foot-${x}-${s}`, 0.16, 0.06, 0.16, M.frame, true);
      foot.position.set(x, 0.03, s * 0.34);
      frame.add(foot);
    })
  );
  [
    [-0.85, R1],
    [-0.2, R1],
    [1.05, R2],
    [1.55, R2],
  ].forEach(([x, r], i) => {
    const h = y - r - 0.16;
    [-1, 1].forEach((s) => {
      const post = box(`frame-saddle-post-${i}-${s}`, 0.06, h, 0.06, M.frame, true);
      post.position.set(x, 0.16 + h / 2, s * 0.22);
      frame.add(post);
    });
    const cradle = mesh(
      `frame-saddle-${i}`,
      new THREE.CylinderGeometry(
        r + 0.012,
        r + 0.012,
        0.07,
        32,
        1,
        true,
        Math.PI * 0.6,
        Math.PI * 0.8
      ),
      M.frame,
      true
    );
    cradle.rotation.z = Math.PI / 2;
    cradle.position.set(x, y, 0);
    frame.add(cradle);
    const strap = mesh(
      `frame-strap-${i}`,
      new THREE.TorusGeometry(r + 0.014, 0.008, 6, 48, Math.PI),
      M.stainless,
      true
    );
    strap.rotation.y = Math.PI / 2;
    strap.position.set(x, y, 0);
    frame.add(strap);
  });

  const inlet = part(
    'inlet',
    'Engine inlet & diffuser',
    'Flanged inlet and diffuser cone that spread the engine exhaust evenly across the oxidation catalyst face.',
    [-0.8, 0, 0]
  );
  const inFl = cylX('inlet-flange', 0.16, 0.05, M.stainless, 40, true);
  inFl.position.set(-1.62, y, 0);
  inlet.add(inFl);
  const inBore = cylX('inlet-bore', 0.075, 0.052, M.rubber, 32, true);
  inBore.position.set(-1.62, y, 0);
  inlet.add(inBore);
  const inPipe = cylX('inlet-pipe', 0.09, 0.12, M.heatTint, 32);
  inPipe.position.set(-1.54, y, 0);
  inlet.add(inPipe);
  const inCone = latheX(
    'inlet-cone',
    [
      [0.09, 0],
      [0.13, 0.07],
      [0.22, 0.16],
      [R1, 0.22],
    ],
    M.heatTint
  );
  inCone.position.set(-1.48, y, 0);
  inlet.add(inCone);
  flangeBolts(inlet, 'inlet-flange', -1.62, y, 0, 0.13, M);

  const docCan = part(
    'doc-can',
    'Oxidation catalyst (DOC) can',
    'Stainless can holding the DOC that oxidises CO and HC and supports passive soot burn-off.',
    [0, 0.7, 0]
  );
  const docShell = cylX('doc-can-shell', R1, 0.52, M.stainless, 48);
  docShell.position.set(-1.0, y, 0);
  docCan.add(docShell);
  lug(docCan, 'doc', -1.0, y + R1, M);
  weldSeams(docCan, 'doc', [-1.24, -0.76], y, R1, M);
  drainPlug(docCan, 'doc', -1.0, y - R1 - 0.01, M);
  const docCore = part(
    'doc-core',
    'DOC substrate',
    'Coated honeycomb substrate for low light-off temperature.',
    [0, 0, 0.8]
  );
  const docC = cylX('doc-substrate', R1 - 0.03, 0.44, M.substrate, 48);
  docC.position.set(-1.0, y, 0);
  docCore.add(docC);
  const docMat = matBand('doc-mat-wrap', R1 - 0.012, 0.42, M);
  docMat.position.set(-1.0, y, 0);
  docCore.add(docMat);

  const clamp = part(
    'v-band',
    'V-band service joint',
    'Quick-release V-band clamp so the DPF can be removed for ash cleaning without unbolting the line.',
    [0, 0.35, -0.75]
  );
  const vb = ring('v-band-ring', R1 + 0.024, 0.02, M.steel, false);
  vb.position.set(-0.7, y, 0);
  clamp.add(vb);
  const latch = box('v-band-latch', 0.05, 0.07, 0.05, M.stainless, true);
  latch.position.set(-0.7, y + R1 + 0.05, 0);
  clamp.add(latch);
  const tbolt = cylX('v-band-t-bolt', 0.01, 0.12, M.stainless, 8, true);
  tbolt.position.set(-0.7, y + R1 + 0.085, 0);
  clamp.add(tbolt);
  vbandClamp(clamp, 'vb-inlet', -1.27, y, R1, M);
  vbandClamp(clamp, 'vb-collector', -0.03, y, R1 * 0.95, M, -0.35);
  vbandClamp(clamp, 'vb-scr-in', 0.69, y, 0.1, M);
  vbandClamp(clamp, 'vb-outlet', 1.81, y, R2, M, -0.35);

  const dpfCan = part(
    'dpf-can',
    'Particulate filter (DPF) can',
    'Stainless can holding the wall-flow DPF, with a perforated heat shield over the hottest section.',
    [0, 0.7, 0]
  );
  const dpfShell = cylX('dpf-can-shell', R1, 0.64, M.stainless, 48);
  dpfShell.position.set(-0.36, y, 0);
  dpfCan.add(dpfShell);
  const shield = mesh(
    'dpf-heat-shield',
    new THREE.CylinderGeometry(
      R1 + 0.035,
      R1 + 0.035,
      0.5,
      48,
      1,
      true,
      -Math.PI * 0.35,
      Math.PI * 0.7
    ),
    M.stainless,
    true
  );
  shield.rotation.z = Math.PI / 2;
  shield.position.set(-0.36, y, 0);
  dpfCan.add(shield);
  for (let i = 0; i < 4; i++) {
    const rib = mesh(
      `dpf-shield-rib-${i}`,
      new THREE.TorusGeometry(R1 + 0.04, 0.006, 6, 32, Math.PI * 0.7),
      M.stainless,
      true
    );
    rib.rotation.set(0, Math.PI / 2, Math.PI * 0.15);
    rib.position.set(-0.56 + i * 0.13, y, 0);
    dpfCan.add(rib);
  }
  lug(dpfCan, 'dpf', -0.36, y + R1 + 0.035, M);
  weldSeams(dpfCan, 'dpf', [-0.66, -0.06], y, R1, M);
  const dpfCore = part(
    'dpf-core',
    'DPF substrate',
    'Wall-flow filter with alternately plugged channels, trapping 99 % of particulate mass.',
    [0, 0, -0.8]
  );
  const dpfC = cylX('dpf-substrate', R1 - 0.03, 0.56, M.dpfSubstrate, 48);
  dpfC.position.set(-0.36, y, 0);
  dpfCore.add(dpfC);
  const dpfMat = matBand('dpf-mat-wrap', R1 - 0.012, 0.54, M);
  dpfMat.position.set(-0.36, y, 0);
  dpfCore.add(dpfMat);

  const mixer = part(
    'mixer',
    'Decomposition pipe & mixer',
    'Transfer pipe where AUS 32 evaporates into ammonia, with a swirl mixer for uniform NH₃ across the SCR face.',
    [0, 0.45, 0.55]
  );
  const outConeA = latheX(
    'mixer-collector-cone',
    [
      [R1, 0],
      [0.2, 0.08],
      [0.12, 0.17],
      [0.1, 0.22],
    ],
    M.stainless
  );
  outConeA.position.set(-0.04, y, 0);
  mixer.add(outConeA);
  const mixPipe = cylX('mixer-pipe', 0.1, 0.5, M.heatTint, 40);
  mixPipe.position.set(0.43, y, 0);
  mixer.add(mixPipe);
  const mixBulge = cylX('mixer-swirl-housing', 0.15, 0.16, M.stainless, 40);
  mixBulge.position.set(0.55, y, 0);
  mixer.add(mixBulge);
  [0.47, 0.63].forEach((x, i) => {
    const bead = ring(`mixer-weld-${i}`, 0.15, 0.005, M.steel);
    bead.position.set(x, y, 0);
    mixer.add(bead);
  });
  for (let i = 0; i < 6; i++) {
    const blade = box(`mixer-swirl-blade-${i}`, 0.012, 0.12, 0.05, M.steel, true);
    blade.position.set(0.55, y, 0);
    blade.rotation.set((i / 6) * Math.PI * 2, 0.5, 0);
    mixer.add(blade);
  }
  const blanket = matBand('mixer-insulation-blanket', 0.118, 0.26, M);
  blanket.material = M.insulation;
  blanket.position.set(0.3, y, 0);
  mixer.add(blanket);
  [0.18, 0.42].forEach((x, i) => {
    const band = ring(`mixer-blanket-band-${i}`, 0.121, 0.006, M.clip);
    band.position.set(x, y, 0);
    mixer.add(band);
  });
  const boss = cylX('mixer-injector-boss', 0.04, 0.08, M.stainless, 24, true);
  boss.rotation.set(0, 0, Math.PI / 4);
  boss.position.set(0.27, y + 0.11, 0);
  mixer.add(boss);

  const injector = part(
    'injector',
    'Urea dosing injector',
    'Solenoid AUS 32 injector, with a heat shield and anti-crystallisation purge.',
    [0, 0.9, 0.25]
  );
  const injBody = cylY('injector-body', 0.035, 0.14, M.sensorBody, 24);
  injBody.rotation.z = -Math.PI / 4;
  injBody.position.set(0.32, y + 0.2, 0);
  injector.add(injBody);
  for (let i = 0; i < 4; i++) {
    const fin = cylY(`injector-fin-${i}`, 0.05, 0.008, M.stainless, 24, true);
    fin.rotation.z = -Math.PI / 4;
    fin.position.set(0.29 + i * 0.018, y + 0.17 + i * 0.018, 0);
    injector.add(fin);
  }
  const injConn = box('injector-connector', 0.05, 0.035, 0.04, M.connector, true);
  injConn.rotation.z = -Math.PI / 4;
  injConn.position.set(0.39, y + 0.27, 0);
  injector.add(injConn);
  injector.add(
    tube(
      'injector-urea-line',
      [
        [0.36, y + 0.26, 0.03],
        [0.3, y + 0.38, 0.12],
        [0.05, y + 0.4, 0.3],
        [-0.3, y + 0.1, 0.42],
        [-0.3, 0.2, 0.42],
      ],
      0.012,
      M.rubber
    )
  );

  const scrCan = part(
    'scr-can',
    'SCR catalyst can',
    'Large stainless can where ammonia reduces NOx to nitrogen and water over the SCR catalyst.',
    [0, 0.75, 0]
  );
  const scrInCone = latheX(
    'scr-inlet-cone',
    [
      [0.1, 0],
      [0.18, 0.06],
      [0.28, 0.14],
      [R2, 0.2],
    ],
    M.stainless
  );
  scrInCone.position.set(0.68, y, 0);
  scrCan.add(scrInCone);
  const scrShell = cylX('scr-can-shell', R2, 0.92, M.stainless, 56);
  scrShell.position.set(1.34, y, 0);
  scrCan.add(scrShell);
  [0.9, 1.78].forEach((x, i) => {
    const bead = ring(`scr-weld-${i}`, R2 + 0.002, 0.006, M.steel);
    bead.position.set(x, y, 0);
    scrCan.add(bead);
  });
  const diffuser = cylX('scr-inlet-diffuser-plate', R2 - 0.02, 0.008, M.steel, 48, true);
  diffuser.position.set(0.9, y, 0);
  scrCan.add(diffuser);
  lug(scrCan, 'scr', 1.15, y + R2, M);
  lug(scrCan, 'scr-rear', 1.55, y + R2, M);
  drainPlug(scrCan, 'scr', 1.34, y - R2 - 0.01, M);
  const plate = decal('scr-data-plate', 0.3, 0.095, M.plateScr);
  plate.position.set(1.3, y, R2 + 0.002);
  scrCan.add(plate);

  const scrCore = part(
    'scr-core',
    'SCR & ammonia-slip substrates',
    'SCR bricks for ≥95 % NOx conversion, followed by an ammonia-slip catalyst that stops NH₃ escaping.',
    [0, 0, 0.85]
  );
  [1.08, 1.4].forEach((x, i) => {
    const c = cylX(`scr-substrate-${i}`, R2 - 0.03, 0.28, M.scrSubstrate, 48);
    c.position.set(x, y, 0);
    scrCore.add(c);
  });
  const asc = cylX('asc-substrate', R2 - 0.03, 0.16, M.substrate, 48);
  asc.position.set(1.66, y, 0);
  scrCore.add(asc);

  const outlet = part(
    'outlet',
    'Outlet & tailpipe',
    'Collector cone and elbow returning clean exhaust to the stack.',
    [0.75, 0.3, 0]
  );
  const outCone = latheX(
    'outlet-cone',
    [
      [R2, 0],
      [0.26, 0.07],
      [0.14, 0.17],
      [0.09, 0.22],
    ],
    M.stainless
  );
  outCone.position.set(1.8, y, 0);
  outlet.add(outCone);
  outlet.add(
    tube(
      'outlet-elbow',
      [
        [2.0, y, 0],
        [2.12, y + 0.02, 0],
        [2.2, y + 0.14, 0],
        [2.22, y + 0.42, 0],
      ],
      0.09,
      M.heatTint,
      false
    )
  );
  const stackFl = cylY('outlet-stack-flange', 0.15, 0.04, M.stainless, 40, true);
  stackFl.position.set(2.22, y + 0.44, 0);
  outlet.add(stackFl);

  const sensors = part(
    'sensors',
    'NOx, temperature & ΔP sensors',
    'Upstream and downstream NOx sensors close the dosing loop; thermocouples and a differential-pressure sensor track catalyst temperature and soot load.',
    [0, 1.05, 0.5]
  );
  noxSensor(sensors, 'nox-up', -1.32, y + 0.2, 0, M);
  noxSensor(sensors, 'nox-down', 1.92, y + 0.2, 0, M);
  [-1.18, -0.68, 0.2, 0.86].forEach((x, i) => {
    const t = cylY(`temp-sensor-${i}`, 0.012, 0.11, M.sensorBody, 12, true);
    t.position.set(x, y + (x < 0.5 && x > -1.5 ? (x < 0 ? R1 : 0.1) : R2) + 0.05, 0.1);
    sensors.add(t);
  });
  const dp = rbox('dp-sensor', 0.1, 0.06, 0.05, 0.01, M.connector, true);
  dp.position.set(-0.36, y + R1 + 0.16, 0.18);
  sensors.add(dp);
  [
    [-0.7, -0.4],
    [-0.02, -0.32],
  ].forEach(([x0, x1], i) =>
    sensors.add(
      tube(
        `dp-line-${i}`,
        [
          [x0, y + R1 * 0.7, R1 * 0.7],
          [x0, y + R1 + 0.08, 0.2],
          [x1, y + R1 + 0.14, 0.18],
        ],
        0.006,
        M.stainless
      )
    )
  );
  (
    [
      [-1.32, 'nox-up'],
      [1.92, 'nox-down'],
    ] as [number, string][]
  ).forEach(([x, k]) => {
    const box2 = rbox(`${k}-control-box`, 0.1, 0.03, 0.07, 0.008, M.connector, true);
    box2.position.set(x, y - 0.15, 0.4);
    sensors.add(box2);
    sensors.add(
      tube(
        `${k}-harness`,
        [
          [x, y + 0.3, 0],
          [x + 0.05, y + 0.32, 0.2],
          [x, y - 0.13, 0.4],
        ],
        0.008,
        M.rubber
      )
    );
  });

  overheadHarness(sensors, 'top', -1.32, 1.92, y + R2 + 0.14, 0.3, M);
  [-1.1, -0.5, 0.3, 1.0, 1.6].forEach((x, i) => {
    const c = box(`harness-clip-${i}`, 0.03, 0.02, 0.02, M.clip, true);
    c.position.set(x, 0.18, 0.36);
    sensors.add(c);
  });

  const atcu = part(
    'atcu',
    'aftertreatment control unit',
    'Aftertreatment control unit on the skid: closed-loop dosing, thermal strategy, OBD diagnostics and CAN to the engine ECU.',
    [0, -0.1, 0.8]
  );
  const ab = rbox('atcu-housing', 0.34, 0.07, 0.24, 0.015, M.aluminium);
  ab.position.set(0.95, 0.2, 0.0);
  atcu.add(ab);
  for (let i = 0; i < 7; i++) {
    const fin = box(`atcu-fin-${i}`, 0.3, 0.02, 0.008, M.aluminium, true);
    fin.position.set(0.95, 0.245, -0.09 + i * 0.03);
    atcu.add(fin);
  }
  [0.86, 1.02].forEach((x, i) => {
    const c = rbox(`atcu-connector-${i}`, 0.1, 0.045, 0.05, 0.006, M.connector, true);
    c.position.set(x, 0.2, 0.14);
    atcu.add(c);
  });
  const led = box('atcu-led', 0.014, 0.008, 0.014, M.ledBlue, true);
  led.position.set(1.1, 0.24, 0.09);
  atcu.add(led);

  const built = finish(root, [
    frame,
    inlet,
    docCan,
    docCore,
    clamp,
    dpfCan,
    dpfCore,
    mixer,
    injector,
    scrCan,
    scrCore,
    outlet,
    sensors,
    atcu,
  ]);
  built.flow = {
    xray: ['inlet', 'doc-can', 'dpf-can', 'mixer', 'scr-can', 'outlet', 'v-band'],
    xrayCore: ['doc-core', 'dpf-core', 'scr-core'],
    streams: [
      {
        mode: 'exhaust',
        count: 700,
        points: [
          [-2.1, y, 0],
          [-1.62, y, 0],
          [-1.48, y, 0],
          [-1.26, y, 0],
          [-0.76, y, 0],
          [-0.66, y, 0],
          [-0.06, y, 0],
          [0.18, y, 0],
          [0.47, y, 0],
          [0.63, y, 0],
          [0.9, y, 0],
          [1.75, y, 0],
          [2.0, y, 0],
          [2.15, y + 0.04, 0],
          [2.21, y + 0.2, 0],
          [2.22, y + 0.46, 0],
          [2.24, y + 1.3, 0],
        ],
        radii: [
          0.06, 0.07, 0.08, 0.21, 0.21, 0.21, 0.21, 0.085, 0.085, 0.12, 0.27, 0.27, 0.08, 0.075,
          0.075, 0.09, 0.32,
        ],
        oxidise: 4,
        trap: 6,
        reduce: 11,
        plume: true,
      },
      {
        mode: 'liquid',
        count: 70,
        points: [
          [0.3, y + 0.14, 0],
          [0.36, y + 0.04, 0],
          [0.48, y, 0],
          [0.66, y, 0],
          [0.9, y, 0],
        ],
        radii: [0.004, 0.03, 0.06, 0.09, 0.12],
      },
    ],
  };
  return built;
}

export function createDpf(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'mx-dpf-150';
  const R = 0.3;
  const y = 0.55;

  const inlet = part(
    'inlet',
    'Inlet cone & flange',
    'Diffuser cone spreading exhaust evenly across the catalyst face, with a pressure-sensor boss.',
    [-0.75, 0, 0]
  );
  const inPipe = cylX('inlet-pipe', 0.085, 0.1, M.heatTint, 32);
  inPipe.position.set(-1.03, y, 0);
  inlet.add(inPipe);
  const inFl = cylX('inlet-flange', 0.17, 0.05, M.stainless, 40, true);
  inFl.position.set(-1.1, y, 0);
  inlet.add(inFl);
  const inBore = cylX('inlet-bore', 0.07, 0.052, M.rubber, 32, true);
  inBore.position.set(-1.1, y, 0);
  inlet.add(inBore);
  const inCone = latheX(
    'inlet-cone',
    [
      [0.08, 0],
      [0.12, 0.08],
      [0.24, 0.2],
      [R, 0.27],
    ],
    M.heatTint
  );
  inCone.position.set(-0.98, y, 0);
  inlet.add(inCone);
  flangeBolts(inlet, 'inlet-flange', -1.1, y, 0, 0.14, M);

  const shellA = part(
    'doc-housing',
    'DOC housing',
    'Stainless canister holding the diesel oxidation catalyst.',
    [0, 0.75, 0]
  );
  const sa = cylX('doc-housing-shell', R, 0.5, M.stainless, 48);
  sa.position.set(-0.46, y, 0);
  weldSeams(shellA, 'doc-housing', [-0.69, -0.23], y, R, M);
  shellA.add(sa);
  const fl1 = ring('doc-housing-flange', R + 0.01, 0.015, M.steel);
  fl1.position.set(-0.7, y, 0);
  shellA.add(fl1);
  const dataPlate = decal('doc-data-plate', 0.26, 0.08, M.plateDpf);
  dataPlate.position.set(-0.46, y, R + 0.002);
  shellA.add(dataPlate);

  const doc = part(
    'doc-core',
    'DOC substrate',
    'Oxidation catalyst converting CO and HC and supporting continuous passive regeneration.',
    [0, 0, 0.75]
  );
  const docC = cylX('doc-substrate', R - 0.03, 0.42, M.substrate, 48);
  docC.position.set(-0.46, y, 0);
  doc.add(docC);
  const docMat = matBand('doc-mat-wrap', R - 0.012, 0.4, M);
  docMat.position.set(-0.46, y, 0);
  doc.add(docMat);

  const clamp = part(
    'v-band-clamp',
    'V-band clamp',
    'Quick-release V-band joint so the filter can be removed for ash cleaning in minutes.',
    [0, 0.35, -0.7]
  );
  const vb = ring('v-band', R + 0.025, 0.022, M.steel, false);
  vb.position.set(-0.2, y, 0);
  clamp.add(vb);
  const latch = box('v-band-latch', 0.05, 0.08, 0.05, M.stainless, true);
  latch.position.set(-0.2, y + R + 0.05, 0);
  clamp.add(latch);
  const tb = cylX('v-band-t-bolt', 0.01, 0.12, M.stainless, 8, true);
  tb.position.set(-0.2, y + R + 0.09, 0);
  clamp.add(tb);
  vbandClamp(clamp, 'vb-inlet', -0.72, y, R, M);
  vbandClamp(clamp, 'vb-outlet', 0.44, y, R, M, -0.35);

  const shellB = part(
    'dpf-housing',
    'DPF housing',
    'Stainless canister holding the wall-flow particulate filter, under a perforated heat shield.',
    [0, 0.75, 0]
  );
  const sb = cylX('dpf-housing-shell', R, 0.62, M.stainless, 48);
  sb.position.set(0.12, y, 0);
  weldSeams(shellB, 'dpf-housing', [-0.17, 0.41], y, R, M);
  shellB.add(sb);
  const shield = mesh(
    'dpf-heat-shield',
    new THREE.CylinderGeometry(
      R + 0.04,
      R + 0.04,
      0.5,
      48,
      1,
      true,
      -Math.PI * 0.35,
      Math.PI * 0.7
    ),
    M.stainless,
    true
  );
  shield.rotation.z = Math.PI / 2;
  shield.position.set(0.12, y, 0);
  shellB.add(shield);
  for (let i = 0; i < 4; i++) {
    const rib = mesh(
      `dpf-shield-rib-${i}`,
      new THREE.TorusGeometry(R + 0.045, 0.006, 6, 32, Math.PI * 0.7),
      M.stainless,
      true
    );
    rib.rotation.set(0, Math.PI / 2, Math.PI * 0.15);
    rib.position.set(-0.08 + i * 0.13, y, 0);
    shellB.add(rib);
  }
  [-0.71, -0.21, -0.19, 0.43].forEach((x, i) => {
    const bead = ring(`housing-weld-bead-${i}`, R + 0.002, 0.006, M.steel);
    bead.position.set(x, y, 0);
    (i < 2 ? shellA : shellB).add(bead);
  });

  const dpf = part(
    'dpf-core',
    'DPF substrate',
    'Wall-flow filter: alternate channels are plugged so exhaust passes through porous walls and soot stays behind.',
    [0, 0, -0.75]
  );
  const dpfC = cylX('dpf-substrate', R - 0.03, 0.55, M.dpfSubstrate, 48);
  dpfC.position.set(0.12, y, 0);
  dpf.add(dpfC);
  const dpfMat = matBand('dpf-mat-wrap', R - 0.012, 0.53, M);
  dpfMat.position.set(0.12, y, 0);
  dpf.add(dpfMat);

  const outlet = part(
    'outlet',
    'Outlet cone & flange',
    'Collector cone returning filtered exhaust to the tailpipe.',
    [0.75, 0, 0]
  );
  const outCone = latheX(
    'outlet-cone',
    [
      [R, 0],
      [0.24, 0.07],
      [0.12, 0.19],
      [0.08, 0.27],
    ],
    M.stainless
  );
  outCone.position.set(0.43, y, 0);
  outlet.add(outCone);
  const outPipe = cylX('outlet-pipe', 0.085, 0.1, M.stainless, 32);
  outPipe.position.set(0.75, y, 0);
  outlet.add(outPipe);
  const outFl = cylX('outlet-flange', 0.17, 0.05, M.stainless, 40, true);
  outFl.position.set(0.82, y, 0);
  outlet.add(outFl);
  const outBore = cylX('outlet-bore', 0.07, 0.052, M.rubber, 32, true);
  outBore.position.set(0.82, y, 0);
  outlet.add(outBore);
  flangeBolts(outlet, 'outlet-flange', 0.82, y, 0, 0.14, M);

  const mount = part(
    'mounting',
    'Mounting rail & feet',
    'Green Boy green rail and saddles on four bolt-down bracket feet.',
    [0, -0.2, 0]
  );
  const rail = box('mount-rail', 1.08, 0.04, 0.2, M.brand);
  rail.position.set(-0.16, y - R - 0.04, 0);
  mount.add(rail);
  [-0.46, 0.12].forEach((x, i) => {
    const saddle = box(`mount-saddle-${i}`, 0.12, 0.05, 0.26, M.brand, true);
    saddle.position.set(x, y - R + 0.005, 0);
    mount.add(saddle);
  });
  [-0.62, -0.3, -0.02, 0.3].forEach((x, i) => {
    [-1, 1].forEach((s) => {
      const web = box(`mount-foot-web-${i}-${s}`, 0.1, y - R - 0.06, 0.018, M.frame, true);
      web.position.set(x, (y - R - 0.06) / 2, s * 0.08);
      mount.add(web);
    });
    const pad = box(`mount-foot-pad-${i}`, 0.14, 0.02, 0.22, M.frame, true);
    pad.position.set(x, 0.01, 0);
    mount.add(pad);
    [-0.07, 0.07].forEach((z) => {
      const b = cylY(`mount-anchor-bolt-${i}-${z}`, 0.014, 0.02, M.steel, 6, true);
      b.position.set(x, 0.03, z);
      mount.add(b);
    });
  });

  const sensors = part(
    'sensors',
    'Sensors & harness',
    'Differential-pressure and exhaust-temperature sensors that track soot load and request regeneration from the ATCU.',
    [0, 0.95, 0.55]
  );
  overheadHarness(sensors, 'top', -0.9, 0.7, y + R + 0.12, -0.2, M);
  const boss1 = cylY('inlet-pressure-sensor', 0.025, 0.12, M.sensorBody, 16, true);
  boss1.position.set(-0.86, y + 0.27, 0);
  const boss2 = cylY('outlet-pressure-sensor', 0.025, 0.12, M.sensorBody, 16, true);
  boss2.position.set(0.55, y + 0.24, 0);
  const temp = cylY('housing-temp-sensor', 0.02, 0.1, M.sensorBody, 12, true);
  temp.position.set(0.3, y + R + 0.03, 0.1);
  sensors.add(boss1, boss2, temp);
  sensors.add(
    tube(
      'sensor-harness',
      [
        [0.55, y + 0.3, 0],
        [0.4, y + 0.42, 0.1],
        [0.0, y + 0.4, 0.18],
        [-0.4, y + 0.38, 0.15],
        [-0.86, y + 0.33, 0],
      ],
      0.01,
      M.rubber
    )
  );
  const conn = box('sensor-connector', 0.05, 0.03, 0.03, M.connector, true);
  conn.position.set(0.55, y + 0.33, 0);
  sensors.add(conn);

  [inlet, outlet].forEach((g, k) => {
    const gasket = ring(`flange-gasket-${k}`, 0.12, 0.008, M.rubber);
    gasket.position.set(k === 0 ? -1.13 : 0.85, y, 0);
    g.add(gasket);
  });
  lug(shellA, 'doc', -0.46, y + R, M);
  lug(shellB, 'dpf', 0.3, y + R + 0.04, M);
  drainPlug(shellB, 'dpf', 0.12, y - R - 0.01, M);
  const built = finish(root, [mount, inlet, shellA, doc, clamp, shellB, dpf, outlet, sensors]);
  built.flow = {
    xray: ['inlet', 'doc-housing', 'dpf-housing', 'outlet', 'v-band-clamp'],
    xrayCore: ['doc-core', 'dpf-core'],
    note: 'A DPF removes soot, CO and HC. NOx passes through, so it is paired with SCR for CPCB IV+.',
    streams: [
      {
        mode: 'exhaust',
        count: 900,
        fine: true,
        points: [
          [-1.5, y, 0],
          [-1.1, y, 0],
          [-0.98, y, 0],
          [-0.69, y, 0],
          [-0.24, y, 0],
          [-0.16, y, 0],
          [0.38, y, 0],
          [0.5, y, 0],
          [0.82, y, 0],
          [1.4, y + 0.05, 0],
        ],
        radii: [0.06, 0.06, 0.07, 0.25, 0.25, 0.25, 0.25, 0.12, 0.06, 0.14],
        oxidise: 4,
        trap: 6,
      },
    ],
  };
  return built;
}

export function createDosing(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'mx-udm';

  const base = part(
    'base',
    'Mounting plate',
    'Green Boy green mounting plate carrying the tank, pump module and control unit as one serviceable module.',
    [0, -0.2, 0]
  );
  const plate = rbox('base-plate', 1.5, 0.04, 0.7, 0.01, M.brand);
  plate.position.set(0.15, 0.02, 0);
  base.add(plate);
  [-0.5, 0.8].forEach((x) =>
    [-0.28, 0.28].forEach((z) => {
      const b = cylY(`base-bolt-${x}-${z}`, 0.016, 0.02, M.steel, 6, true);
      b.position.set(x, 0.05, z);
      base.add(b);
    })
  );
  const plateTag = decal('base-data-plate', 0.22, 0.07, M.plateDosing);
  plateTag.rotation.x = -Math.PI / 2;
  plateTag.position.set(-0.3, 0.041, 0.29);
  base.add(plateTag);

  const tank = part(
    'tank',
    'AUS 32 tank',
    'Rotomoulded HDPE tank for AUS 32 (32.5 % carbonyl diamide, ISO 22241), sized for a full fill per diesel refuel.',
    [-0.6, 0.15, 0]
  );
  const tb = rbox('tank-body', 0.62, 0.5, 0.48, 0.08, M.tank);
  tb.position.set(-0.3, 0.3, 0);
  tank.add(tb);
  [-0.1, 0.1].forEach((z, i) => {
    const rib = rbox(`tank-rib-${i}`, 0.64, 0.025, 0.02, 0.008, M.tank, true);
    rib.position.set(-0.3, 0.3, z * 2.35);
    tank.add(rib);
  });
  const label = decal('tank-label', 0.3, 0.15, M.tankLabel);
  label.position.set(-0.3, 0.32, 0.241);
  tank.add(label);
  const neck = cylY('tank-filler-neck', 0.05, 0.07, M.tank, 24);
  neck.position.set(-0.45, 0.58, 0.1);
  tank.add(neck);
  const cap = cylY('tank-filler-cap', 0.062, 0.035, M.capBlue, 24);
  cap.position.set(-0.45, 0.63, 0.1);
  tank.add(cap);
  [-1, 1].forEach((s) => {
    const strap = box(`tank-strap-${s}`, 0.035, 0.012, 0.52, M.steel, true);
    strap.position.set(-0.3 + s * 0.18, 0.556, 0);
    tank.add(strap);
  });

  const header = part(
    'header',
    'Level, quality & heater header',
    'Tank header with level and AUS 32 quality sensing, a heater for −40 °C freeze protection and the suction pick-up.',
    [-0.2, 0.75, 0]
  );
  const hd = cylY('header-flange', 0.09, 0.03, M.aluminium, 32);
  hd.position.set(-0.2, 0.57, -0.08);
  header.add(hd);
  const hc = rbox('header-connector', 0.07, 0.04, 0.05, 0.006, M.connector, true);
  hc.position.set(-0.2, 0.61, -0.08);
  header.add(hc);
  [-0.24, -0.16].forEach((x, i) => {
    const port = cylY(`header-port-${i}`, 0.012, 0.05, M.brass, 12, true);
    port.position.set(x, 0.61, -0.02);
    header.add(port);
  });

  const pump = part(
    'pump',
    'Urea pump module',
    'Electric diaphragm pump, self-priming with dry-run protection, IP67.',
    [0.1, 0.4, 0.7]
  );
  const pb = rbox('pump-housing', 0.26, 0.18, 0.18, 0.02, M.aluminium);
  pb.position.set(0.28, 0.14, 0.12);
  pump.add(pb);
  const filt = cylY('pump-filter', 0.045, 0.12, M.connector, 24);
  filt.position.set(0.18, 0.16, 0.12);
  pump.add(filt);
  const pc = rbox('pump-connector', 0.06, 0.035, 0.045, 0.005, M.connector, true);
  pc.position.set(0.37, 0.25, 0.12);
  pump.add(pc);
  [0.24, 0.3, 0.36].forEach((x, i) => {
    const f = cylZ(`pump-fitting-${i}`, 0.011, 0.04, M.brass);
    f.position.set(x, 0.12, 0.23);
    pump.add(f);
  });

  const lines = part(
    'lines',
    'Suction, pressure & return lines',
    'Heated SAE J2044 quick-connect lines carrying AUS 32 from tank to pump to injector, with a return for purge.',
    [0, 0.5, 0.3]
  );
  lines.add(
    tube(
      'line-suction',
      [
        [-0.24, 0.62, -0.02],
        [-0.1, 0.66, 0.1],
        [0.1, 0.4, 0.26],
        [0.24, 0.13, 0.26],
      ],
      0.01,
      M.rubber
    )
  );
  lines.add(
    tube(
      'line-pressure',
      [
        [0.3, 0.13, 0.26],
        [0.45, 0.2, 0.32],
        [0.75, 0.42, 0.28],
        [0.86, 0.58, 0.1],
        [0.88, 0.62, 0.03],
      ],
      0.009,
      M.rubber
    )
  );
  lines.add(
    tube(
      'line-return',
      [
        [0.36, 0.13, 0.26],
        [0.2, 0.3, 0.33],
        [-0.05, 0.6, 0.12],
        [-0.16, 0.62, -0.02],
      ],
      0.008,
      M.rubber
    )
  );

  const exhaust = part(
    'exhaust-section',
    'Exhaust mixing section',
    'Exhaust pipe section with the injector boss and a swirl mixer that breaks the spray into fine droplets.',
    [0.6, 0.2, -0.4]
  );
  const ep = cylX('exhaust-pipe', 0.1, 0.62, M.heatTint, 40);
  ep.position.set(0.9, 0.42, -0.12);
  exhaust.add(ep);
  const emix = cylX('exhaust-mixer-housing', 0.14, 0.18, M.stainless, 40);
  emix.position.set(1.02, 0.42, -0.12);
  exhaust.add(emix);
  [0.59, 1.21].forEach((x, i) => {
    const fl = cylX(`exhaust-flange-${i}`, 0.15, 0.03, M.stainless, 40, true);
    fl.position.set(x, 0.42, -0.12);
    exhaust.add(fl);
    flangeBolts(exhaust, `exhaust-flange-${i}`, x, 0.42, -0.12, 0.125, M);
  });
  [-1, 1].forEach((s, i) => {
    const post = box(`exhaust-support-${i}`, 0.04, 0.3, 0.04, M.frame, true);
    post.position.set(0.9 + s * 0.22, 0.2, -0.12);
    exhaust.add(post);
  });

  const injector = part(
    'injector',
    'Dosing injector',
    'Solenoid injector, fast response, multi-hole spray for fast evaporation, rated beyond a billion cycles.',
    [0.2, 0.75, 0]
  );
  const ib = cylY('injector-body', 0.035, 0.13, M.sensorBody, 24);
  ib.rotation.x = Math.PI / 5;
  ib.position.set(0.85, 0.58, -0.06);
  injector.add(ib);
  for (let i = 0; i < 4; i++) {
    const fin = cylY(`injector-fin-${i}`, 0.05, 0.008, M.stainless, 24, true);
    fin.rotation.x = Math.PI / 5;
    fin.position.set(0.85, 0.54 + i * 0.016, -0.08 + i * 0.011);
    injector.add(fin);
  }
  const ic = box('injector-connector', 0.045, 0.035, 0.04, M.connector, true);
  ic.position.set(0.85, 0.66, 0.0);
  injector.add(ic);

  const atcu = part(
    'atcu',
    'aftertreatment control unit',
    'Die-cast aluminium controller running dosing, heater and purge logic, NOx feedback and OBD over CAN and PWM.',
    [0.5, 0.35, 0.5]
  );
  const ab = rbox('atcu-housing', 0.32, 0.07, 0.24, 0.015, M.aluminium);
  ab.position.set(0.55, 0.075, 0.18);
  atcu.add(ab);
  for (let i = 0; i < 7; i++) {
    const fin = box(`atcu-fin-${i}`, 0.28, 0.02, 0.008, M.aluminium, true);
    fin.position.set(0.55, 0.12, 0.09 + i * 0.03);
    atcu.add(fin);
  }
  const win = decal('atcu-status', 0.1, 0.038, M.screen);
  win.rotation.x = -Math.PI / 2;
  win.position.set(0.47, 0.111, 0.07);
  atcu.add(win);
  const led = box('atcu-led', 0.012, 0.008, 0.012, M.ledBlue, true);
  led.position.set(0.66, 0.115, 0.07);
  atcu.add(led);
  [0.48, 0.62].forEach((x, i) => {
    const c = rbox(`atcu-connector-${i}`, 0.09, 0.045, 0.05, 0.006, M.connector, true);
    c.position.set(x, 0.075, 0.32);
    atcu.add(c);
  });
  atcu.add(
    tube(
      'atcu-harness',
      [
        [0.62, 0.08, 0.35],
        [0.75, 0.2, 0.36],
        [0.86, 0.5, 0.2],
        [0.86, 0.67, 0.02],
      ],
      0.009,
      M.rubber
    )
  );

  const gauge = box('tank-level-gauge', 0.03, 0.3, 0.004, M.tank, true);
  gauge.position.set(-0.05, 0.32, 0.242);
  tank.add(gauge);
  const fill = box('tank-level-fill', 0.02, 0.17, 0.006, M.capBlue, true);
  fill.position.set(-0.05, 0.255, 0.243);
  tank.add(fill);
  const breather = cylY('tank-breather', 0.018, 0.04, M.connector, 12, true);
  breather.position.set(-0.12, 0.575, 0.15);
  tank.add(breather);
  const bracket = box('pump-bracket', 0.3, 0.012, 0.22, M.frame, true);
  bracket.position.set(0.28, 0.046, 0.12);
  pump.add(bracket);
  [
    [0.24, 0.13, 0.26],
    [0.3, 0.13, 0.26],
    [0.36, 0.13, 0.26],
    [0.88, 0.62, 0.03],
  ].forEach(([x, yy, z], i) => {
    const hc = mesh(`hose-clamp-${i}`, new THREE.TorusGeometry(0.016, 0.004, 6, 16), M.clip, true);
    hc.position.set(x, yy, z);
    lines.add(hc);
  });

  let t = 0;
  const built = finish(root, [base, tank, header, pump, lines, exhaust, injector, atcu]);
  built.flow = {
    xray: ['exhaust-section', 'tank'],
    xrayCore: [],
    note: 'AUS 32 is pumped under pressure and sprayed into the exhaust, where it turns into ammonia for the SCR catalyst.',
    streams: [
      {
        mode: 'exhaust',
        count: 460,
        fine: true,
        dose: 3,
        points: [
          [0.3, 0.42, -0.12],
          [0.59, 0.42, -0.12],
          [0.85, 0.42, -0.12],
          [1.02, 0.42, -0.12],
          [1.21, 0.42, -0.12],
          [1.55, 0.42, -0.12],
        ],
        radii: [0.07, 0.08, 0.08, 0.11, 0.08, 0.1],
      },
      {
        mode: 'liquid',
        count: 120,
        fine: true,
        points: [
          [-0.24, 0.62, -0.02],
          [-0.1, 0.66, 0.1],
          [0.1, 0.4, 0.26],
          [0.27, 0.15, 0.26],
          [0.45, 0.2, 0.32],
          [0.75, 0.42, 0.28],
          [0.86, 0.58, 0.1],
          [0.86, 0.52, -0.06],
          [0.9, 0.44, -0.12],
          [1.05, 0.42, -0.12],
        ],
        radii: [0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.01, 0.04, 0.08],
      },
    ],
  };
  built.tick = (dt: number) => {
    t += dt;
    M.ledBlue.emissiveIntensity = 1.2 + Math.max(0, Math.sin(t * 4)) * 1.6;
  };
  return built;
}

export function createAtcu(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'mx-atcu';

  const base = part(
    'base',
    'Base housing',
    'Die-cast aluminium base with four bolt-down ears and moulded bosses that hold the circuit board clear of vibration.',
    [0, -0.18, 0]
  );
  const floor = rbox('base-floor', 1.0, 0.07, 0.75, 0.02, M.housing);
  floor.position.set(0, 0.035, 0);
  base.add(floor);
  [-1, 1].forEach((sx) =>
    [-1, 1].forEach((sz) => {
      const ear = rbox(`base-ear-${sx}-${sz}`, 0.14, 0.02, 0.12, 0.01, M.housing, true);
      ear.position.set(sx * 0.55, 0.01, sz * 0.28);
      base.add(ear);
    })
  );

  const gasket = part(
    'gasket',
    'Sealing gasket',
    'Moulded perimeter seal giving the housing its IP67 rating against water, dust and pressure washing.',
    [0, 0.12, 0]
  );
  const seal = box('gasket-ring', 0.96, 0.008, 0.71, M.rubber);
  seal.position.set(0, 0.074, 0);
  gasket.add(seal);

  const pcb = part(
    'pcb',
    'Control board',
    'Automotive-grade microcontroller, CAN transceivers, injector and heater drivers on a conformally coated board.',
    [0, 0.3, 0]
  );
  const board = box('pcb-board', 0.9, 0.016, 0.66, M.pcb);
  board.position.set(0, 0.1, -0.02);
  pcb.add(board);
  const mcu = box('pcb-mcu', 0.14, 0.02, 0.14, M.chip, true);
  mcu.position.set(0.05, 0.118, -0.08);
  pcb.add(mcu);

  const connA = part(
    'connector-a',
    'Engine-side connector',
    'Sealed 48-way connector for the NOx, temperature and pressure sensors, with an orange secondary lock.',
    [0, 0.3, 0.35]
  );
  const ca = rbox('conn-a-body', 0.3, 0.11, 0.12, 0.012, M.connectorGrey);
  ca.position.set(-0.2, 0.13, 0.42);
  connA.add(ca);
  const la = box('conn-a-latch', 0.06, 0.02, 0.05, M.latch, true);
  la.position.set(-0.2, 0.19, 0.42);
  connA.add(la);

  const connB = part(
    'connector-b',
    'Vehicle-side connector',
    'Sealed connector for power, CAN to the engine ECU, the dosing pump, injector and line heaters.',
    [0, 0.3, 0.35]
  );
  const cb = rbox('conn-b-body', 0.26, 0.11, 0.12, 0.012, M.connector);
  cb.position.set(0.2, 0.13, 0.42);
  connB.add(cb);
  const lb = box('conn-b-latch', 0.05, 0.02, 0.05, M.latch, true);
  lb.position.set(0.2, 0.19, 0.42);
  connB.add(lb);

  const cover = part(
    'cover',
    'Finned cover',
    'Die-cast finned cover that sheds controller heat, with the status LED and a label window.',
    [0, 0.62, 0]
  );
  const shell = rbox('cover-shell', 1.0, 0.13, 0.75, 0.03, M.housing);
  shell.position.set(0, 0.145, 0);
  cover.add(shell);
  for (let i = 0; i < 16; i++) {
    const fin = box(`cover-fin-${i}`, 0.022, 0.06, 0.58, M.housing, true);
    fin.position.set(-0.42 + i * 0.056, 0.24, -0.05);
    cover.add(fin);
  }
  const led = box('cover-led', 0.02, 0.008, 0.02, M.ledBlue, true);
  led.position.set(-0.25, 0.214, 0.3);
  cover.add(led);
  const coverPlate = brandPlate('cover-brand-plate', 0.27, M);
  coverPlate.rotation.x = -Math.PI / 2;
  cover.add(at(coverPlate, 0.05, 0.2145, 0.29));

  const screws = part(
    'screws',
    'Cover screws',
    'Four stainless Torx screws that clamp the cover onto the gasket.',
    [0, 0.85, 0]
  );
  [-1, 1].forEach((sx) =>
    [-1, 1].forEach((sz) => {
      const s = cylY(`screw-${sx}-${sz}`, 0.018, 0.02, M.stainless, 12, true);
      s.position.set(sx * 0.46, 0.22, sz * 0.33);
      screws.add(s);
    })
  );

  let t = 0;
  const built = finish(root, [base, gasket, pcb, connA, connB, cover, screws]);
  built.tick = (dt: number) => {
    t += dt;
    M.ledBlue.emissiveIntensity = 1.2 + Math.max(0, Math.sin(t * 6)) * 2.2;
  };
  return built;
}

const ringY = (name: string, r: number, t: number, mat: THREE.Material, detail = true) => {
  const m = mesh(name, new THREE.TorusGeometry(r, t, 8, 48), mat, detail);
  m.rotation.x = Math.PI / 2;
  return m;
};

const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number) => {
  o.position.set(x, y, z);
  return o;
};

function boltRow(
  grp: THREE.Group,
  key: string,
  pts: [number, number, number][],
  r: number,
  M: MaterialSet,
  axis: 'x' | 'y' | 'z' = 'z'
) {
  pts.forEach((p, i) => {
    const b =
      axis === 'x'
        ? cylX(`${key}-bolt-${i}`, r, r * 1.2, M.stainless, 6, true)
        : axis === 'y'
          ? cylY(`${key}-bolt-${i}`, r, r * 1.2, M.stainless, 6, true)
          : cylZ(`${key}-bolt-${i}`, r, r * 1.2, M.stainless, 6, true);
    grp.add(at(b, ...p));
  });
}

function rectTubeX(
  grp: THREE.Group,
  key: string,
  x: number,
  y: number,
  z: number,
  len: number,
  w: number,
  h: number,
  t: number,
  mat: THREE.Material
) {
  grp.add(at(box(`${key}-top`, len, t, w, mat), x, y + h / 2 - t / 2, z));
  grp.add(at(box(`${key}-bot`, len, t, w, mat), x, y - h / 2 + t / 2, z));
  grp.add(at(box(`${key}-in`, len, h - 2 * t, t, mat), x, y, z - w / 2 + t / 2));
  grp.add(at(box(`${key}-out`, len, h - 2 * t, t, mat), x, y, z + w / 2 - t / 2));
}

function rectTubeZ(
  grp: THREE.Group,
  key: string,
  x: number,
  y: number,
  z: number,
  len: number,
  w: number,
  h: number,
  t: number,
  mat: THREE.Material
) {
  grp.add(at(box(`${key}-top`, w, t, len, mat), x, y + h / 2 - t / 2, z));
  grp.add(at(box(`${key}-bot`, w, t, len, mat), x, y - h / 2 + t / 2, z));
  grp.add(at(box(`${key}-a`, t, h - 2 * t, len, mat), x - w / 2 + t / 2, y, z));
  grp.add(at(box(`${key}-b`, t, h - 2 * t, len, mat), x + w / 2 - t / 2, y, z));
}

function swageRing(
  grp: THREE.Group,
  key: string,
  x: number,
  y: number,
  r: number,
  mat: THREE.Material
) {
  grp.add(at(ring(`${key}-swage`, r + 0.004, 0.007, mat), x, y, 0));
}

function bandClamp(
  grp: THREE.Group,
  key: string,
  x: number,
  y: number,
  r: number,
  w: number,
  M: MaterialSet,
  side = 1
) {
  grp.add(at(cylX(`${key}-strap`, r + 0.006, w, M.stainless, 48, false), x, y, 0));
  grp.add(
    at(box(`${key}-latch-a`, w * 0.9, 0.04, 0.016, M.stainless, true), x, y, side * (r + 0.012))
  );
  grp.add(
    at(
      box(`${key}-latch-b`, w * 0.9, 0.012, 0.03, M.stainless, true),
      x,
      y + 0.02,
      side * (r + 0.026)
    )
  );
  grp.add(
    at(
      box(`${key}-latch-c`, w * 0.9, 0.012, 0.03, M.stainless, true),
      x,
      y - 0.02,
      side * (r + 0.026)
    )
  );
  grp.add(at(cylY(`${key}-bolt`, 0.006, 0.07, M.steel, 8, true), x, y, side * (r + 0.036)));
  hexNut(grp, `${key}-nut`, 0.01, 0.012, M, 'y', x, y + 0.04, side * (r + 0.036));
}

export function createRegen(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'mx-regen';
  const y = 0.52;
  const braid = M.sensorBody;

  const frame = part(
    'frame',
    'Skid frame & saddles',
    'Open-ended rectangular-tube Green Boy green skid with two cross members and two A-frame saddles that carry the regeneration line clear of the genset roof.',
    [0, -0.3, 0]
  );
  [-1, 1].forEach((s) =>
    rectTubeX(frame, `rail-${s}`, 0.02, 0.04, s * 0.23, 2.2, 0.06, 0.08, 0.006, M.brand)
  );
  [-0.82, 0.86].forEach((x, i) => {
    rectTubeZ(frame, `cross-${i}`, x, 0.04, 0, 0.4, 0.06, 0.08, 0.006, M.brand);
    [-1, 1].forEach((s) =>
      frame.add(
        at(cylY(`cross-bolt-${i}-${s}`, 0.012, 0.01, M.stainless, 6, true), x, 0.085, s * 0.23)
      )
    );
  });
  [
    [-0.66, 0.17],
    [0.34, 0.25],
  ].forEach(([x, r], i) => {
    const h = y - r - 0.06;
    [-1, 1].forEach((s) => {
      const leg = box(`saddle-leg-${i}-${s}`, 0.1, h / Math.cos(0.36), 0.012, M.brand, true);
      leg.rotation.x = s * 0.36;
      frame.add(at(leg, x, 0.08 + h / 2, s * (0.11 - h * 0.18)));
      frame.add(
        at(
          box(`saddle-gusset-${i}-${s}`, 0.012, h * 0.7, 0.07, M.brand, true),
          x,
          0.08 + h * 0.4,
          s * (0.1 - h * 0.12)
        )
      );
      frame.add(
        at(box(`saddle-foot-${i}-${s}`, 0.14, 0.012, 0.09, M.brand, true), x, 0.086, s * 0.2)
      );
      [-1, 1].forEach((t) =>
        frame.add(
          at(
            cylY(`saddle-bolt-${i}-${s}-${t}`, 0.01, 0.014, M.stainless, 6, true),
            x + t * 0.05,
            0.096,
            s * 0.23
          )
        )
      );
    });
    const cradle = mesh(
      `saddle-cradle-${i}`,
      new THREE.CylinderGeometry(
        r + 0.012,
        r + 0.012,
        0.11,
        40,
        1,
        true,
        Math.PI * 0.62,
        Math.PI * 0.76
      ),
      M.brand,
      true
    );
    cradle.rotation.z = Math.PI / 2;
    frame.add(at(cradle, x, y, 0));
    frame.add(
      at(
        box(`saddle-top-plate-${i}`, 0.11, 0.012, (r + 0.02) * 1.6, M.brand, true),
        x,
        y - r - 0.016,
        0
      )
    );
    const strap = mesh(
      `saddle-strap-${i}`,
      new THREE.TorusGeometry(r + 0.016, 0.007, 6, 48, Math.PI),
      M.stainless,
      true
    );
    strap.rotation.y = Math.PI / 2;
    frame.add(at(strap, x, y, 0));
    [-1, 1].forEach((s) =>
      hexNut(frame, `saddle-strap-nut-${i}-${s}`, 0.012, 0.014, M, 'y', x, y - 0.01, s * (r + 0.02))
    );
  });

  const inlet = part(
    'inlet',
    'Inlet flange & pipe',
    'Thick six-bolt inlet flange with hex bolts, taking exhaust from the genset stack into the regeneration module.',
    [-0.6, 0, 0]
  );
  inlet.add(at(cylX('inlet-flange', 0.15, 0.045, M.stainless, 48), -1.12, y, 0));
  inlet.add(at(cylX('inlet-bore', 0.068, 0.05, M.enclosureDark, 32, true), -1.12, y, 0));
  inlet.add(at(ring('inlet-bore-lip', 0.07, 0.004, M.stainless), -1.142, y, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const py = y + Math.sin(a) * 0.115;
    const pz = Math.cos(a) * 0.115;
    inlet.add(at(cylX(`inlet-bolt-head-${i}`, 0.016, 0.014, M.stainless, 6, true), -1.15, py, pz));
    inlet.add(at(cylX(`inlet-washer-${i}`, 0.019, 0.004, M.stainless, 16, true), -1.143, py, pz));
    inlet.add(at(cylX(`inlet-bolt-shank-${i}`, 0.008, 0.07, M.steel, 8, true), -1.11, py, pz));
  }
  inlet.add(at(cylX('inlet-pipe', 0.075, 0.16, M.heatTint, 32), -1.02, y, 0));
  inlet.add(at(ring('inlet-weld', 0.077, 0.005, M.heatTint), -1.095, y, 0));
  inlet.add(at(ring('inlet-weld-b', 0.077, 0.005, M.heatTint), -0.945, y, 0));

  const module = part(
    'regen-module',
    'Regeneration module',
    'Heat-tinted burner chamber: a fuel injector atomises a small, metered diesel dose onto a glowing heater coil to lift the exhaust temperature on demand.',
    [0, 0.7, 0]
  );
  module.add(
    at(
      latheX(
        'module-cone-in',
        [
          [0.075, 0],
          [0.11, 0.03],
          [0.155, 0.07],
          [0.17, 0.09],
        ],
        M.heatBlue
      ),
      -0.94,
      y,
      0
    )
  );
  module.add(at(cylX('module-shell', 0.17, 0.36, M.heatBlue, 56), -0.67, y, 0));
  weldSeams(module, 'module', [-0.85, -0.49], y, 0.17, M);
  bandClamp(module, 'module-band', -0.56, y, 0.17, 0.05, M, 1);
  module.add(
    at(
      latheX(
        'module-cone-out',
        [
          [0.17, 0],
          [0.15, 0.03],
          [0.1, 0.07],
        ],
        M.heatBlue
      ),
      -0.49,
      y,
      0
    )
  );
  module.add(at(cylX('module-neck', 0.1, 0.08, M.heatTint, 40), -0.38, y, 0));
  module.add(at(ring('module-neck-weld', 0.102, 0.005, M.heatTint), -0.42, y, 0));
  module.add(at(cylY('injector-boss', 0.026, 0.03, M.stainless, 6, true), -0.76, y + 0.175, 0));
  const injG = new THREE.Group();
  injG.add(at(cylY('fuel-injector-body', 0.022, 0.09, M.housing, 20), 0, 0.05, 0));
  injG.add(at(cylY('fuel-injector-collar', 0.026, 0.012, M.stainless, 6, true), 0, 0.006, 0));
  injG.add(at(rbox('fuel-injector-coil', 0.06, 0.05, 0.05, 0.008, M.connector), 0, 0.11, 0));
  injG.add(
    at(rbox('fuel-injector-plug-a', 0.05, 0.03, 0.035, 0.005, M.connector, true), 0.04, 0.13, 0)
  );
  injG.add(
    at(rbox('fuel-injector-plug-b', 0.05, 0.03, 0.035, 0.005, M.connector, true), 0.05, 0.16, 0)
  );
  injG.add(
    at(box('fuel-injector-latch', 0.012, 0.012, 0.024, M.connectorGrey, true), 0.07, 0.15, 0)
  );
  injG.add(at(cylX('fuel-inlet-hex', 0.012, 0.02, M.stainless, 6, true), -0.04, 0.08, 0));
  injG.rotation.z = 0.25;
  injG.position.set(-0.76, y + 0.19, 0);
  module.add(injG);
  module.add(
    tube(
      'fuel-line',
      [
        [-0.81, y + 0.27, 0],
        [-0.88, y + 0.3, -0.06],
        [-0.98, y + 0.15, -0.16],
        [-0.98, 0.18, -0.2],
        [-0.9, 0.12, -0.2],
      ],
      0.005,
      M.stainless
    )
  );
  module.add(
    tube(
      'injector-harness',
      [
        [-0.71, y + 0.35, 0],
        [-0.64, y + 0.38, -0.02],
        [-0.56, y + 0.3, -0.05],
        [-0.46, y + 0.23, -0.05],
        [-0.42, y + 0.15, -0.02],
      ],
      0.008,
      braid
    )
  );
  const boot = mesh('heater-boot', new THREE.SphereGeometry(0.045, 20, 14), M.fabric);
  boot.scale.set(1, 1.5, 1);
  module.add(at(boot, -0.4, y + 0.14, 0));
  module.add(at(cylY('heater-boot-neck', 0.03, 0.05, M.fabric, 16, true), -0.4, y + 0.09, 0));
  module.add(
    tube(
      'heater-cable',
      [
        [-0.4, y + 0.2, 0],
        [-0.42, y + 0.28, 0.04],
        [-0.5, y + 0.33, 0.02],
        [-0.64, y + 0.38, -0.02],
      ],
      0.009,
      braid
    )
  );

  const docH = part(
    'doc-housing',
    'DOC housing',
    'Swaged stainless canister holding the oxidation catalyst that burns the injected diesel and lifts DPF inlet temperature.',
    [0, 0.7, 0.2]
  );
  docH.add(
    at(
      latheX(
        'doc-cone-in',
        [
          [0.1, 0],
          [0.15, 0.03],
          [0.2, 0.06],
          [0.215, 0.08],
        ],
        M.stainless
      ),
      -0.34,
      y,
      0
    )
  );
  docH.add(at(cylX('doc-shell', 0.215, 0.34, M.stainless, 56), -0.09, y, 0));
  [-0.22, 0.04].forEach((x, i) => swageRing(docH, `doc-${i}`, x, y, 0.215, M.stainless));
  weldSeams(docH, 'doc', [-0.26, 0.08], y, 0.215, M);
  docH.add(
    at(
      latheX(
        'doc-cone-out',
        [
          [0.215, 0],
          [0.23, 0.02],
          [0.24, 0.03],
        ],
        M.stainless
      ),
      0.08,
      y,
      0
    )
  );
  docH.add(at(decal('doc-plate', 0.16, 0.05, M.plateDpf), -0.09, y, 0.217));
  const docCore = part(
    'doc-core',
    'DOC substrate',
    'Catalyst coating with low CO and HC light-off that supports passive soot burn.',
    [0, 0, 0.7]
  );
  docCore.add(at(cylX('doc-substrate', 0.19, 0.3, M.substrate, 48), -0.09, y, 0));
  docCore.add(at(matBand('doc-mat', 0.203, 0.3, M), -0.09, y, 0));

  const clamp = part(
    'v-band-clamp',
    'V-band clamp',
    'Quick-release T-bolt V-band joint so the DPF can come off for ash cleaning.',
    [0, 0.4, -0.6]
  );
  vbandClamp(clamp, 'vb', 0.13, y, 0.235, M);
  clamp.add(at(cylX('vb-flange-a', 0.25, 0.012, M.stainless, 56, true), 0.115, y, 0));
  clamp.add(at(cylX('vb-flange-b', 0.25, 0.012, M.stainless, 56, true), 0.145, y, 0));

  const dpfH = part(
    'dpf-housing',
    'DPF housing & heat shield',
    'Stainless canister under a perforated heat shield that also wraps the outlet cone, holding the wall-flow filter.',
    [0, 0.8, 0]
  );
  dpfH.add(at(cylX('dpf-shell', 0.25, 0.56, M.stainless, 56), 0.44, y, 0));
  const shield = mesh(
    'dpf-shield',
    new THREE.CylinderGeometry(0.268, 0.268, 0.52, 64, 1, true),
    M.perforatedFine,
    true
  );
  shield.rotation.z = Math.PI / 2;
  dpfH.add(at(shield, 0.44, y, 0));
  const shieldCone = mesh(
    'dpf-shield-cone',
    new THREE.CylinderGeometry(0.268, 0.11, 0.17, 64, 1, true),
    M.perforatedFine,
    true
  );
  shieldCone.rotation.z = -Math.PI / 2;
  dpfH.add(at(shieldCone, 0.785, y, 0));
  [0.18, 0.7].forEach((x, i) =>
    dpfH.add(at(ring(`shield-band-${i}`, 0.27, 0.006, M.stainless), x, y, 0))
  );
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    dpfH.add(
      at(
        cylX(`shield-rivet-${i}`, 0.006, 0.006, M.stainless, 8, true),
        0.2,
        y + Math.sin(a) * 0.272,
        Math.cos(a) * 0.272
      )
    );
  }
  weldSeams(dpfH, 'dpf', [0.17, 0.71], y, 0.25, M);
  drainPlug(dpfH, 'dpf', 0.48, y - 0.27, M);

  const dpfCore = part(
    'dpf-core',
    'DPF substrate',
    'High-capacity wall-flow filter: soot stays on the inlet channels until regeneration burns it off.',
    [0, 0, -0.75]
  );
  dpfCore.add(at(cylX('dpf-substrate', 0.225, 0.52, M.dpfSubstrate, 48), 0.44, y, 0));
  dpfCore.add(at(matBand('dpf-mat', 0.238, 0.5, M), 0.44, y, 0));

  const outlet = part(
    'outlet',
    'Outlet cone & flange',
    'Collector cone, tail pipe and two-bolt diamond flange back to the tailpipe.',
    [0.6, 0, 0]
  );
  outlet.add(
    at(
      latheX(
        'outlet-cone',
        [
          [0.25, 0],
          [0.2, 0.06],
          [0.12, 0.14],
          [0.085, 0.17],
        ],
        M.stainless
      ),
      0.72,
      y,
      0
    )
  );
  outlet.add(at(cylX('outlet-pipe', 0.085, 0.16, M.stainless, 40), 0.96, y, 0));
  [0.9, 1.03].forEach((x, i) =>
    outlet.add(at(ring(`outlet-weld-${i}`, 0.087, 0.005, M.heatTint), x, y, 0))
  );
  outlet.add(at(cylX('outlet-flange-centre', 0.12, 0.03, M.stainless, 40), 1.055, y, 0));
  [-1, 1].forEach((s) => {
    outlet.add(
      at(cylX(`outlet-flange-lobe-${s}`, 0.05, 0.03, M.stainless, 24), 1.055, y + s * 0.13, 0)
    );
    outlet.add(
      at(box(`outlet-flange-web-${s}`, 0.03, 0.09, 0.1, M.stainless), 1.055, y + s * 0.09, 0)
    );
    outlet.add(
      at(
        cylX(`outlet-flange-hole-${s}`, 0.017, 0.032, M.enclosureDark, 16, true),
        1.055,
        y + s * 0.13,
        0
      )
    );
  });
  outlet.add(at(cylX('outlet-bore', 0.07, 0.034, M.enclosureDark, 32, true), 1.057, y, 0));

  const sensors = part(
    'sensors',
    'ΔP & temperature sensors',
    'A differential-pressure sensor on the rail reads across the DPF and calls for regeneration when the filter loads up; temperature sensors keep the burn under control.',
    [0, 0.9, 0.5]
  );
  [
    [-0.66, y + 0.17],
    [-0.09, y + 0.215],
    [0.44, y - 0.25],
  ].forEach(([x, yy], i) => {
    const up = i < 2;
    sensors.add(at(cylY(`temp-boss-${i}`, 0.016, 0.026, M.stainless, 6, true), x, yy, 0.09));
    sensors.add(
      at(
        cylY(`temp-probe-${i}`, 0.009, 0.07, M.stainless, 12, true),
        x,
        yy + (up ? 0.045 : -0.045),
        0.09
      )
    );
    sensors.add(
      at(
        cylY(`temp-grommet-${i}`, 0.014, 0.025, M.rubber, 12, true),
        x,
        yy + (up ? 0.09 : -0.09),
        0.09
      )
    );
  });
  sensors.add(
    tube(
      'temp-harness',
      [
        [-0.66, y + 0.27, 0.09],
        [-0.5, y + 0.3, 0.17],
        [-0.3, y + 0.27, 0.22],
        [-0.12, y + 0.3, 0.15],
        [0.0, y + 0.1, 0.27],
        [0.1, 0.17, 0.27],
        [0.32, 0.13, 0.24],
      ],
      0.007,
      braid
    )
  );
  const dpx = 0.02;
  sensors.add(at(box('dp-bracket', 0.12, 0.008, 0.08, M.stainless, true), dpx, 0.088, 0.23));
  sensors.add(at(cylY('dp-sensor-body', 0.045, 0.06, M.housing, 32), dpx, 0.125, 0.23));
  sensors.add(at(cylY('dp-sensor-cap', 0.04, 0.012, M.connector, 32, true), dpx, 0.161, 0.23));
  sensors.add(
    at(rbox('dp-sensor-plug', 0.04, 0.03, 0.03, 0.005, M.connector, true), dpx + 0.05, 0.13, 0.23)
  );
  [-1, 1].forEach((s) => {
    sensors.add(
      at(cylX(`dp-port-${s}`, 0.008, 0.03, M.stainless, 6, true), dpx + s * 0.06, 0.105, 0.23)
    );
    hexNut(sensors, `dp-port-nut-${s}`, 0.011, 0.012, M, 'x', dpx + s * 0.08, 0.105, 0.23);
  });
  (
    [
      [0.12, -0.06, 0.105, -1],
      [0.7, 0.1, 0.105, 1],
    ] as [number, number, number, number][]
  ).forEach(([tX, px, py, sgn], i) => {
    sensors.add(at(cylZ(`dp-tap-${i}`, 0.01, 0.03, M.stainless, 6, true), tX, y - 0.15, 0.2));
    sensors.add(
      tube(
        `dp-line-${i}`,
        [
          [tX, y - 0.15, 0.22],
          [tX - sgn * 0.02, y - 0.25, 0.26],
          [tX - sgn * 0.08, 0.22, 0.27],
          [px + sgn * 0.06, 0.14, 0.25],
          [dpx + px + sgn * 0.03, py, 0.23],
        ],
        0.0055,
        M.stainless
      )
    );
  });

  const ecu = part(
    'ecu',
    'Regeneration ECU',
    'Finned black controller on the rail that reads ΔP and temperatures, runs the burn loop and logs every regeneration for remote monitoring.',
    [0.3, -0.2, 0.6]
  );
  const ex = 0.58;
  const ez = 0.23;
  ecu.add(at(rbox('ecu-housing', 0.24, 0.035, 0.14, 0.008, M.housing), ex, 0.098, ez));
  for (let i = 0; i < 11; i++)
    ecu.add(
      at(box(`ecu-fin-${i}`, 0.006, 0.026, 0.12, M.housing, true), ex - 0.09 + i * 0.018, 0.128, ez)
    );
  [-1, 1].forEach((s) =>
    [-1, 1].forEach((t) => {
      ecu.add(
        at(
          box(`ecu-ear-${s}-${t}`, 0.03, 0.006, 0.024, M.housing, true),
          ex + s * 0.135,
          0.083,
          ez + t * 0.05
        )
      );
      ecu.add(
        at(
          cylY(`ecu-ear-screw-${s}-${t}`, 0.006, 0.008, M.stainless, 6, true),
          ex + s * 0.138,
          0.088,
          ez + t * 0.05
        )
      );
    })
  );
  ecu.add(
    at(rbox('ecu-conn', 0.05, 0.03, 0.04, 0.005, M.connector, true), ex - 0.14, 0.1, ez - 0.02)
  );
  ecu.add(
    at(box('ecu-latch', 0.012, 0.03, 0.03, M.connectorGrey, true), ex - 0.168, 0.1, ez - 0.02)
  );
  ecu.add(
    tube(
      'ecu-harness',
      [
        [ex - 0.17, 0.1, ez - 0.02],
        [ex - 0.25, 0.11, ez],
        [0.32, 0.13, 0.24],
      ],
      0.008,
      braid
    )
  );

  const built = finish(root, [
    frame,
    inlet,
    module,
    docH,
    docCore,
    clamp,
    dpfH,
    dpfCore,
    outlet,
    sensors,
    ecu,
  ]);
  built.flow = {
    xray: ['inlet', 'regen-module', 'doc-housing', 'dpf-housing', 'outlet', 'v-band-clamp'],
    xrayCore: ['doc-core', 'dpf-core'],
    note: 'When the DPF fills, the module heats the exhaust to regeneration temperature so the trapped soot burns to CO₂, whatever the engine load.',
    streams: [
      {
        mode: 'exhaust',
        count: 900,
        fine: true,
        points: [
          [-1.45, y, 0],
          [-1.12, y, 0],
          [-0.88, y, 0],
          [-0.5, y, 0],
          [-0.38, y, 0],
          [-0.26, y, 0],
          [0.08, y, 0],
          [0.17, y, 0],
          [0.7, y, 0],
          [0.95, y, 0],
          [1.45, y + 0.05, 0],
        ],
        radii: [0.06, 0.06, 0.12, 0.12, 0.08, 0.16, 0.16, 0.2, 0.2, 0.06, 0.14],
        oxidise: 6,
        trap: 8,
      },
    ],
  };
  return built;
}

export function createEheater(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'mx-eheater';
  const R = 0.09;
  const ri = 0.04;
  const rr = 0.052;
  const L = 0.2;
  const y = R + 0.005;

  const core = part(
    'core',
    'Perforated core tube',
    'Stainless inner tube with laser-cut perforations and a perforated end ring; exhaust passes straight through while the coil heats it.',
    [-0.25, 0, 0]
  );
  const tubeShell = mesh(
    'core-shell',
    new THREE.CylinderGeometry(ri, ri, L, 48, 1, true),
    M.perforatedFine
  );
  tubeShell.rotation.z = Math.PI / 2;
  core.add(at(tubeShell, 0, y, 0));
  const inner = mesh(
    'core-inner',
    new THREE.CylinderGeometry(ri - 0.004, ri - 0.004, L - 0.004, 48, 1, true),
    M.enclosureDark
  );
  inner.rotation.z = Math.PI / 2;
  core.add(at(inner, 0, y, 0));
  [-1, 1].forEach((s) => {
    const x = s * (L / 2);
    core.add(at(ring(`core-lip-${s}`, ri + 0.001, 0.0032, M.stainless), x, y, 0));
    const face = mesh(
      `core-face-ring-${s}`,
      new THREE.RingGeometry(ri + 0.003, rr, 64, 1),
      M.perforatedFine,
      true
    );
    face.rotation.y = (s * Math.PI) / 2;
    core.add(at(face, x + s * 0.0005, y, 0));
    core.add(at(ring(`core-face-rim-${s}`, rr, 0.0028, M.stainless), x, y, 0));
    core.add(
      at(ring(`core-face-rim-in-${s}`, ri + 0.004, 0.002, M.stainless), x + s * 0.001, y, 0)
    );
  });

  const fins = part(
    'fins',
    'Radial fin pack',
    'Dense stainless fins radiate from the coil, spreading heat evenly into the gas stream.',
    [0, 0.2, 0]
  );
  const n = 180;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    if (Math.abs(a - Math.PI / 2) < 0.02) continue;
    const f = box(`fin-${i}`, L - 0.003, R - rr, 0.0009, M.clip, true);
    f.position.set(0, y + Math.sin(a) * ((R + rr) / 2), Math.cos(a) * ((R + rr) / 2));
    f.rotation.x = -a + Math.PI / 2;
    fins.add(f);
  }
  const root2 = mesh(
    'fin-root',
    new THREE.CylinderGeometry(rr, rr, L - 0.002, 64, 1, true),
    M.clip
  );
  root2.rotation.z = Math.PI / 2;
  fins.add(at(root2, 0, y, 0));
  [-0.035, 0.035].forEach((x, i) =>
    fins.add(at(ring(`fin-tie-${i}`, R * 0.83, 0.0012, M.clip), x, y, 0))
  );
  fins.add(at(ring('coil-ring', ri + 0.006, 0.004, M.copper), -L / 2 + 0.025, y, 0));

  const terminal = part(
    'terminal',
    'Terminal boot & cable',
    'Sealed black boot where the high-current cable leaves the coil through a gap in the fins, running to the controller.',
    [0, 0.25, 0]
  );
  terminal.add(at(cylY('terminal-stud', 0.006, R - rr, M.stainless, 12), 0, y + (R + rr) / 2, 0));
  terminal.add(at(cylY('terminal-boot', 0.012, 0.05, M.connector, 20), 0, y + R + 0.02, 0));
  terminal.add(
    at(cylY('terminal-boot-rib-a', 0.0135, 0.004, M.connector, 20, true), 0, y + R + 0.004, 0)
  );
  terminal.add(
    at(cylY('terminal-boot-rib-b', 0.0135, 0.004, M.connector, 20, true), 0, y + R + 0.03, 0)
  );
  terminal.add(
    at(
      latheX(
        'terminal-strain-relief',
        [
          [0.011, 0],
          [0.009, 0.015],
          [0.0065, 0.03],
        ],
        M.connector
      ),
      0,
      y + R + 0.044,
      0
    )
  );
  terminal.children[terminal.children.length - 1].rotation.set(0, 0, 0);
  terminal.add(
    tube(
      'power-cable',
      [
        [0, y + R + 0.07, 0],
        [-0.01, y + R + 0.13, -0.01],
        [-0.04, y + R + 0.2, -0.02],
        [-0.07, y + R + 0.25, -0.03],
      ],
      0.006,
      M.rubber
    )
  );

  const ctrl = part(
    'controller',
    'Smart controller',
    'Sealed black PWM controller with load-current sensing, open-load detection, short-circuit and over-temperature protection; four mounting ears and an 8-pin sealed connector, no relays or fuses needed.',
    [0, 0, 0.3]
  );
  const cz = 0.27;
  const ctrlPlate = brandPlate('ctrl-brand-plate', 0.12, M);
  ctrlPlate.rotation.x = -Math.PI / 2;
  ctrl.add(at(ctrlPlate, 0, 0.0515, cz));
  const cw = 0.2;
  const ch = 0.05;
  const cd = 0.15;
  ctrl.add(at(rbox('ctrl-base', cw, ch * 0.5, cd, 0.008, M.connector), 0, ch * 0.25, cz));
  ctrl.add(
    at(rbox('ctrl-lid', cw - 0.004, ch * 0.55, cd - 0.004, 0.014, M.connector), 0, ch * 0.62, cz)
  );
  ctrl.add(at(box('ctrl-seam', cw + 0.002, 0.003, cd + 0.002, M.connector, true), 0, ch * 0.5, cz));
  ctrl.add(
    at(
      rbox('ctrl-lid-panel', cw - 0.04, 0.004, cd - 0.04, 0.01, M.connector, true),
      0,
      ch * 0.9 + 0.002,
      cz
    )
  );
  [-1, 1].forEach((s) =>
    [-1, 1].forEach((t) => {
      const ex = s * (cw / 2 + 0.012);
      const ez = cz + t * (cd / 2 - 0.022);
      ctrl.add(
        at(rbox(`ctrl-ear-${s}-${t}`, 0.028, 0.008, 0.028, 0.008, M.connector, true), ex, 0.004, ez)
      );
      ctrl.add(
        at(
          cylY(`ctrl-ear-hole-${s}-${t}`, 0.0055, 0.0085, M.enclosureDark, 16, true),
          ex + s * 0.003,
          0.004,
          ez
        )
      );
      ctrl.add(
        at(
          box(`ctrl-ear-rib-${s}-${t}`, 0.012, 0.014, 0.004, M.connector, true),
          s * (cw / 2 + 0.004),
          0.012,
          ez
        )
      );
    })
  );
  const kz = cz + cd / 2;
  ctrl.add(
    at(rbox('ctrl-conn-shroud', 0.05, 0.034, 0.024, 0.005, M.connector), 0, 0.026, kz + 0.01)
  );
  ctrl.add(
    at(box('ctrl-conn-cavity', 0.04, 0.024, 0.006, M.enclosureDark, true), 0, 0.024, kz + 0.02)
  );
  for (let i = 0; i < 8; i++)
    ctrl.add(
      at(
        box(`ctrl-pin-${i}`, 0.004, 0.004, 0.006, M.copper, true),
        -0.0135 + (i % 4) * 0.009,
        0.019 + Math.floor(i / 4) * 0.01,
        kz + 0.022
      )
    );
  ctrl.add(
    at(box('ctrl-conn-latch', 0.012, 0.006, 0.014, M.connector, true), 0, 0.046, kz + 0.012)
  );
  ctrl.add(
    at(
      cylY('ctrl-vent', 0.006, 0.004, M.whitePlastic, 12, true),
      cw / 2 - 0.03,
      ch * 0.9 + 0.004,
      cz - cd / 2 + 0.03
    )
  );
  ctrl.add(
    at(
      cylY('ctrl-led', 0.004, 0.003, M.ledGreen, 12),
      -cw / 2 + 0.03,
      ch * 0.9 + 0.004,
      cz - cd / 2 + 0.03
    )
  );

  const built = finish(root, [core, fins, terminal, ctrl]);
  built.flow = {
    xray: ['core'],
    xrayCore: ['fins'],
    note: 'Cold exhaust from a lightly loaded genset picks up heat as it passes the coil, keeping the DOC and DPF in their working window.',
    streams: [
      {
        mode: 'exhaust',
        count: 300,
        fine: true,
        points: [
          [-0.38, y, 0],
          [-0.1, y, 0],
          [0, y, 0],
          [0.1, y, 0],
          [0.38, y + 0.02, 0],
        ],
        radii: [0.034, 0.034, 0.034, 0.034, 0.055],
        oxidise: 2,
      },
    ],
  };
  return built;
}

function rightAngleBoot(
  grp: THREE.Group,
  key: string,
  x: number,
  y: number,
  z: number,
  dir: THREE.Vector3,
  M: MaterialSet
) {
  const g = new THREE.Group();
  g.add(at(cylY(`${key}-hex`, 0.011, 0.01, M.stainless, 6, true), 0, 0.005, 0));
  g.add(at(cylY(`${key}-boot`, 0.009, 0.035, M.connector, 16, true), 0, 0.027, 0));
  const elbow = mesh(
    `${key}-elbow`,
    new THREE.TorusGeometry(0.014, 0.009, 10, 16, Math.PI / 2),
    M.connector,
    true
  );
  elbow.rotation.y = Math.PI / 2;
  g.add(at(elbow, 0, 0.044, -0.014));
  g.add(at(cylZ(`${key}-tail`, 0.008, 0.02, M.connector, 16, true), 0, 0.058, -0.024));
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  g.position.set(x, y, z);
  grp.add(g);
}

export function createOxb(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'mx-oxb';
  const y = 0.2;
  const Rb = 0.095;
  const Rf = 0.13;

  const saddle = part(
    'saddle',
    'Saddle bracket',
    'Folded Green Boy green steel bracket with four slotted feet that bolts the booster in line on the exhaust.',
    [0, -0.15, 0]
  );
  [-1, 1].forEach((s) => {
    saddle.add(at(box(`saddle-foot-${s}`, 0.06, 0.008, 0.2, M.brand), s * 0.14, 0.004, 0));
    [-1, 1].forEach((t) => {
      saddle.add(
        at(
          cylY(`saddle-hole-${s}-${t}`, 0.008, 0.009, M.enclosureDark, 12, true),
          s * 0.15,
          0.004,
          t * 0.075
        )
      );
      saddle.add(
        at(
          cylY(`saddle-bolt-${s}-${t}`, 0.007, 0.012, M.steel, 6, true),
          s * 0.15,
          0.011,
          t * 0.075
        )
      );
    });
    const wall = box(`saddle-wall-${s}`, 0.008, 0.09, 0.15, M.brand);
    wall.rotation.z = -s * 0.5;
    saddle.add(at(wall, s * 0.092, 0.045, 0));
    saddle.add(at(box(`saddle-lip-${s}`, 0.24, 0.07, 0.008, M.brand, true), 0, 0.068, s * 0.075));
  });
  const cradle = mesh(
    'saddle-cradle',
    new THREE.CylinderGeometry(
      Rb + 0.022,
      Rb + 0.022,
      0.26,
      40,
      1,
      true,
      Math.PI * 0.7,
      Math.PI * 0.6
    ),
    M.brand
  );
  cradle.rotation.z = Math.PI / 2;
  saddle.add(at(cradle, 0, y, 0));
  saddle.add(at(box('saddle-web', 0.22, 0.008, 0.15, M.brand, true), 0, 0.085, 0));

  const ends = part(
    'flanges',
    'Flanges & necks',
    'Thick four-bolt flanges with raised faces and heat-tinted stainless necks for in-line mounting ahead of the DPF.',
    [0, 0, 0]
  );
  [-1, 1].forEach((s) => {
    const fx = s * 0.29;
    ends.add(at(cylX(`flange-${s}`, Rf, 0.03, M.stainless, 56), fx, y, 0));
    ends.add(at(cylX(`flange-face-${s}`, 0.085, 0.034, M.stainless, 48, true), fx, y, 0));
    ends.add(at(ring(`flange-face-edge-${s}`, 0.085, 0.002, M.steel), fx + s * 0.017, y, 0));
    ends.add(at(cylX(`flange-bore-${s}`, 0.064, 0.036, M.enclosureDark, 40, true), fx, y, 0));
    ends.add(at(ring(`flange-bore-lip-${s}`, 0.065, 0.003, M.heatTint), fx + s * 0.018, y, 0));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      ends.add(
        at(
          cylX(`flange-hole-${s}-${i}`, 0.009, 0.032, M.enclosureDark, 16, true),
          fx,
          y + Math.sin(a) * 0.105,
          Math.cos(a) * 0.105
        )
      );
    }
    ends.add(at(cylX(`neck-${s}`, 0.07, 0.05, M.heatTint, 40), s * 0.25, y, 0));
    ends.add(at(ring(`neck-weld-${s}`, 0.072, 0.004, M.heatTint), s * 0.273, y, 0));
    ends.add(at(ring(`neck-weld-b-${s}`, 0.072, 0.004, M.heatTint), s * 0.226, y, 0));
    const cone = latheX(
      `cone-${s}`,
      [
        [0.07, 0],
        [0.08, 0.012],
        [Rb - 0.006, 0.03],
        [Rb, 0.04],
      ],
      M.heatTint
    );
    if (s > 0) cone.rotation.z = Math.PI / 2;
    ends.add(at(cone, s * 0.225, y, 0));
  });

  const body = part(
    'body',
    'Burner body',
    'Heat-tinted stainless chamber where fuel and glow plug lift the exhaust within seconds.',
    [0, 0.25, 0]
  );
  body.add(at(cylX('body-shell', Rb, 0.37, M.heatBlue, 56), 0, y, 0));
  weldSeams(body, 'body', [-0.18, 0.18], y, Rb, M);
  body.add(at(cylY('injector-boss', 0.018, 0.022, M.stainless, 6, true), -0.13, y + Rb + 0.008, 0));
  body.add(at(cylZ('drain-boss', 0.016, 0.02, M.stainless, 16, true), -0.15, y - 0.01, Rb + 0.004));
  hexNut(body, 'drain-plug', 0.012, 0.012, M, 'z', -0.15, y - 0.01, Rb + 0.018);
  body.add(
    at(cylY('sensor-boss-top', 0.014, 0.02, M.stainless, 6, true), 0.15, y + Rb + 0.006, 0.02)
  );

  const jacket = part(
    'jacket',
    'Insulation jacket',
    'Woven high-temperature jacket in three stitched panels, held by woven straps, keeping the heat in the gas.',
    [0, 0, 0.25]
  );
  const jx = 0.02;
  const jl = 0.25;
  const jacketPlate = brandPlate('jacket-brand-plate', 0.06, M);
  jacketPlate.rotation.x = 0.35;
  jacket.add(
    at(jacketPlate, 0, y - Math.sin(0.35) * (Rb + 0.0135), Math.cos(0.35) * (Rb + 0.0135))
  );
  jacket.add(at(cylX('jacket-wrap', Rb + 0.012, jl, M.weave, 56), jx, y, 0));
  [-1, 1].forEach((s) => {
    jacket.add(at(ring(`jacket-hem-${s}`, Rb + 0.012, 0.006, M.weave), jx + s * (jl / 2), y, 0));
    jacket.add(
      at(cylX(`jacket-strap-${s}`, Rb + 0.016, 0.03, M.weave, 56, true), jx + s * 0.065, y, 0)
    );
    jacket.add(
      at(
        ring(`jacket-strap-edge-a-${s}`, Rb + 0.016, 0.0018, M.weave),
        jx + s * 0.065 - 0.015,
        y,
        0
      )
    );
    jacket.add(
      at(
        ring(`jacket-strap-edge-b-${s}`, Rb + 0.016, 0.0018, M.weave),
        jx + s * 0.065 + 0.015,
        y,
        0
      )
    );
  });
  jacket.add(at(box('jacket-overlap', jl, 0.012, 0.03, M.weave, true), jx, y + Rb + 0.01, -0.035));
  for (let i = 0; i < 18; i++)
    jacket.add(
      at(
        box(`jacket-stitch-${i}`, 0.008, 0.0015, 0.002, M.weave, true),
        jx - jl / 2 + 0.01 + i * (jl / 18),
        y + Rb + 0.0165,
        -0.022
      )
    );

  const inj = part(
    'injector',
    'Fuel injector & glow plug',
    'Low-pressure fuel injector with an angled two-pin connector on top, and a glow plug with a right-angle boot through the jacket that lights the fuel instantly.',
    [0, 0.3, -0.15]
  );
  const ix = -0.13;
  const iy = y + Rb + 0.02;
  inj.add(at(cylY('inj-nozzle-collar', 0.014, 0.012, M.stainless, 6, true), ix, iy, 0));
  inj.add(at(ringY('inj-oring', 0.012, 0.0025, M.rubber), ix, iy + 0.008, 0));
  inj.add(at(cylY('inj-body', 0.012, 0.055, M.connector, 20), ix, iy + 0.038, 0));
  inj.add(at(cylY('inj-waist', 0.009, 0.01, M.connector, 20, true), ix, iy + 0.07, 0));
  inj.add(at(rbox('inj-head', 0.03, 0.022, 0.024, 0.004, M.connector), ix, iy + 0.085, 0));
  const plug = rbox('inj-plug', 0.028, 0.02, 0.02, 0.004, M.connector, true);
  plug.rotation.z = 0.6;
  inj.add(at(plug, ix + 0.02, iy + 0.1, 0));
  [-0.004, 0.004].forEach((zz, i) =>
    inj.add(at(box(`inj-pin-${i}`, 0.002, 0.008, 0.002, M.copper, true), ix + 0.028, iy + 0.11, zz))
  );
  inj.add(at(cylY('inj-fuel-cap', 0.008, 0.016, M.connector, 12, true), ix, iy + 0.104, 0));
  rightAngleBoot(inj, 'glow', 0.06, y, Rb + 0.012, new THREE.Vector3(0, 0, 1), M);
  inj.add(at(cylZ('glow-grommet', 0.018, 0.006, M.stainless, 20, true), 0.06, y, Rb + 0.014));
  inj.add(
    tube(
      'glow-cable',
      [
        [0.06, y + 0.06, Rb + 0.04],
        [0.08, y - 0.04, Rb + 0.06],
        [0.1, y - 0.13, Rb + 0.03],
        [0.12, 0.05, 0.08],
      ],
      0.004,
      M.rubber
    )
  );

  const sensors = part(
    'sensors',
    'Temperature sensors',
    'Inlet and outlet thermocouples with braided leads and a top pressure tap that let the ATCU hold the target temperature.',
    [0, 0.35, 0.2]
  );
  rightAngleBoot(sensors, 'ts-inlet', -0.08, y + 0.05, Rb + 0.01, new THREE.Vector3(0, 0.5, 1), M);
  [0.15, 0.2].forEach((x, i) => {
    sensors.add(
      at(
        cylY(`ts-hex-${i}`, 0.011, 0.012, M.stainless, 6, true),
        x,
        y + Rb + 0.015,
        0.02 - i * 0.05
      )
    );
    sensors.add(
      at(
        cylY(`ts-body-${i}`, 0.007, 0.03, M.stainless, 12, true),
        x,
        y + Rb + 0.035,
        0.02 - i * 0.05
      )
    );
    sensors.add(
      at(
        cylY(`ts-sleeve-${i}`, 0.006, 0.02, M.connector, 12, true),
        x,
        y + Rb + 0.06,
        0.02 - i * 0.05
      )
    );
  });
  sensors.add(
    tube(
      'ts-cable-a',
      [
        [0.15, y + Rb + 0.07, 0.02],
        [0.13, y + Rb + 0.12, 0.03],
        [0.04, y + Rb + 0.13, 0.05],
        [-0.04, y + Rb + 0.06, 0.09],
        [-0.12, y, Rb + 0.06],
        [-0.12, 0.08, 0.08],
      ],
      0.0035,
      M.rubber
    )
  );
  sensors.add(
    tube(
      'ts-cable-b',
      [
        [0.2, y + Rb + 0.07, -0.03],
        [0.19, y + Rb + 0.13, -0.02],
        [0.1, y + Rb + 0.14, 0.04],
        [-0.02, y + Rb + 0.08, 0.1],
        [-0.13, y - 0.02, Rb + 0.06],
        [-0.13, 0.08, 0.085],
      ],
      0.0035,
      M.rubber
    )
  );
  sensors.add(
    at(cylY('tap-cap-stem', 0.006, 0.02, M.stainless, 10, true), 0.11, y + Rb + 0.02, -0.04)
  );
  const capBall = mesh('tap-cap', new THREE.SphereGeometry(0.012, 16, 12), M.connector, true);
  sensors.add(at(capBall, 0.11, y + Rb + 0.035, -0.04));

  const built = finish(root, [saddle, ends, body, jacket, inj, sensors]);
  built.flow = {
    xray: ['flanges', 'body', 'jacket'],
    xrayCore: [],
    note: 'Fuel lit by the glow plug raises the exhaust temperature before the DPF, so the filter regenerates even at light load.',
    streams: [
      {
        mode: 'exhaust',
        count: 400,
        fine: true,
        points: [
          [-0.5, y, 0],
          [-0.29, y, 0],
          [-0.2, y, 0],
          [0, y, 0],
          [0.2, y, 0],
          [0.29, y, 0],
          [0.5, y + 0.02, 0],
        ],
        radii: [0.05, 0.05, 0.075, 0.075, 0.075, 0.05, 0.08],
        oxidise: 2,
      },
    ],
  };
  return built;
}

function roundedTriangleFlange(
  name: string,
  r: number,
  lobe: number,
  holeR: number,
  t: number,
  mat: THREE.Material
) {
  const shape = new THREE.Shape();
  const pts = [0, 1, 2].map((i) => {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 3;
    return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
  });
  const steps = 10;
  pts.forEach((p, i) => {
    const a0 = Math.PI / 2 + (i * Math.PI * 2) / 3 - Math.PI / 3;
    for (let k = 0; k <= steps; k++) {
      const a = a0 + (k / steps) * ((Math.PI * 2) / 3);
      const x = p.x + Math.cos(a) * lobe;
      const yv = p.y + Math.sin(a) * lobe;
      if (i === 0 && k === 0) shape.moveTo(x, yv);
      else shape.lineTo(x, yv);
    }
  });
  shape.closePath();
  [1, 2].forEach((i) => {
    const h = new THREE.Path();
    h.absarc(pts[i].x, pts[i].y, holeR, 0, Math.PI * 2, true);
    shape.holes.push(h);
  });
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: t,
    bevelEnabled: true,
    bevelThickness: 0.0008,
    bevelSize: 0.0008,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.translate(0, 0, -t / 2);
  const m = mesh(name, geo, mat);
  m.rotation.x = Math.PI / 2;
  return m;
}

export function createInjector(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'mx-injector';

  const nozzle = part(
    'nozzle',
    'Nozzle tube',
    'Machined stainless tube with a grooved tip that reaches into the exhaust and atomises the reductant into a fine cone.',
    [0, -0.08, 0]
  );
  nozzle.add(at(cylY('nozzle-tube', 0.016, 0.05, M.stainless, 40), 0, 0.029, 0));
  nozzle.add(at(cylY('nozzle-tip', 0.0155, 0.004, M.stainless, 40), 0, 0.002, 0));
  nozzle.add(at(ringY('nozzle-groove', 0.0155, 0.0012, M.steel), 0, 0.0055, 0));
  nozzle.add(at(cylY('nozzle-orifice-plate', 0.008, 0.0012, M.steel, 24, true), 0, 0.0002, 0));
  nozzle.add(at(cylY('nozzle-orifice', 0.0018, 0.0014, M.enclosureDark, 12, true), 0, 0.0001, 0));

  const flange = part(
    'flange',
    'Mounting flange',
    'Rounded three-lobe flange with two bolt holes, a locating pin and a gasket that seals the injector onto the mixing-pipe boss.',
    [0, 0, 0]
  );
  flange.add(
    at(roundedTriangleFlange('flange-plate', 0.036, 0.015, 0.0055, 0.01, M.stainless), 0, 0.059, 0)
  );
  flange.add(at(cylY('flange-hub', 0.021, 0.012, M.stainless, 40), 0, 0.06, 0));
  flange.add(at(ringY('flange-gasket', 0.021, 0.0016, M.rubber), 0, 0.0535, 0));
  const pin = mesh(
    'flange-locating-pin',
    new THREE.ConeGeometry(0.004, 0.012, 16),
    M.stainless,
    true
  );
  pin.rotation.x = Math.PI / 2;
  flange.add(at(pin, 0, 0.059, 0.026));
  flange.add(at(cylZ('flange-pin-base', 0.004, 0.006, M.stainless, 16, true), 0, 0.059, 0.02));

  const bellows = part(
    'bellows',
    'Cooling bellows',
    'Eight thin stainless convolutions on a sleeve shed exhaust heat so the reductant never boils inside the injector.',
    [0, 0.06, 0]
  );
  bellows.add(at(cylY('bellows-sleeve', 0.019, 0.02, M.stainless, 40), 0, 0.075, 0));
  bellows.add(at(cylY('bellows-core', 0.02, 0.048, M.stainless, 40), 0, 0.108, 0));
  for (let i = 0; i < 8; i++) {
    const yy = 0.087 + i * 0.0055;
    bellows.add(at(cylY(`bellows-fin-${i}`, 0.027, 0.0026, M.stainless, 48, true), 0, yy, 0));
    bellows.add(at(ringY(`bellows-fin-edge-${i}`, 0.027, 0.0013, M.stainless), 0, yy, 0));
  }
  bellows.add(at(cylY('bellows-collar', 0.029, 0.006, M.stainless, 48), 0, 0.134, 0));
  bellows.add(at(ringY('bellows-collar-chamfer', 0.0288, 0.0012, M.steel), 0, 0.137, 0));

  const body = part(
    'body',
    'Valve body & inlet',
    'Machined body with a hex push-in inlet fitting and a service port; a needle valve meters each dose within milliseconds.',
    [0, 0.12, 0.05]
  );
  body.add(at(cylY('body-shell', 0.026, 0.048, M.stainless, 48), 0, 0.161, 0));
  [0.139, 0.183].forEach((yy, i) =>
    body.add(at(ringY(`body-edge-${i}`, 0.0258, 0.0012, M.steel), 0, yy, 0))
  );
  body.add(at(cylX('inlet-boss', 0.009, 0.01, M.stainless, 24, true), 0.03, 0.165, 0));
  hexNut(body, 'inlet-hex', 0.011, 0.01, M, 'x', 0.039, 0.165, 0);
  body.add(at(cylX('inlet-fitting', 0.011, 0.022, M.whitePlastic, 32), 0.055, 0.165, 0));
  body.add(at(cylX('inlet-collet', 0.0085, 0.004, M.whitePlastic, 32, true), 0.067, 0.165, 0));
  body.add(
    at(cylX('inlet-collet-bore', 0.0045, 0.005, M.enclosureDark, 16, true), 0.0675, 0.165, 0)
  );
  body.add(at(cylZ('service-port', 0.0065, 0.004, M.stainless, 24, true), 0, 0.165, -0.026));
  body.add(
    at(cylZ('service-port-bore', 0.0035, 0.005, M.enclosureDark, 16, true), 0, 0.165, -0.027)
  );

  const coil = part(
    'coil',
    'Solenoid coil & connector',
    'Over-moulded black solenoid coil held by a hex nut, with a side tower carrying a sealed two-pin automotive connector driven by the ATCU.',
    [0, 0.2, 0]
  );
  coil.add(at(cylY('coil-housing', 0.031, 0.064, M.connector, 48), 0, 0.217, 0));
  coil.add(at(ringY('coil-top-edge', 0.0305, 0.0016, M.connector), 0, 0.249, 0));
  coil.add(at(ringY('coil-bottom-edge', 0.0305, 0.0016, M.connector), 0, 0.185, 0));
  coil.add(at(cylY('coil-washer', 0.011, 0.002, M.stainless, 24, true), 0, 0.25, 0));
  hexNut(coil, 'coil-nut', 0.009, 0.007, M, 'y', 0, 0.2545, 0);
  coil.add(at(cylY('coil-stem', 0.004, 0.004, M.stainless, 12, true), 0, 0.26, 0));
  coil.add(at(rbox('connector-tower', 0.03, 0.084, 0.026, 0.004, M.connector), 0, 0.232, 0.038));
  coil.add(
    at(rbox('connector-face-panel', 0.022, 0.03, 0.002, 0.003, M.connector, true), 0, 0.215, 0.052)
  );
  coil.add(at(rbox('connector-shroud', 0.026, 0.016, 0.022, 0.003, M.connector), 0, 0.279, 0.038));
  coil.add(
    at(box('connector-cavity', 0.02, 0.004, 0.015, M.enclosureDark, true), 0, 0.2865, 0.038)
  );
  [-0.005, 0.005].forEach((x, i) =>
    coil.add(at(box(`connector-pin-${i}`, 0.0022, 0.008, 0.0022, M.copper, true), x, 0.284, 0.038))
  );
  coil.add(at(box('connector-latch', 0.008, 0.01, 0.004, M.connector, true), 0, 0.282, 0.051));

  const built = finish(root, [nozzle, flange, bellows, body, coil]);
  built.focusY = 0.15;
  built.flow = {
    xray: ['body', 'bellows', 'nozzle'],
    xrayCore: [],
    note: 'AUS 32 enters at the side, the solenoid lifts the needle and a fine spray leaves the tip into the hot exhaust.',
    streams: [
      {
        mode: 'liquid',
        count: 120,
        points: [
          [0.07, 0.165, 0],
          [0.03, 0.165, 0],
          [0, 0.15, 0],
          [0, 0.09, 0],
          [0, 0.02, 0],
          [0, -0.06, 0],
        ],
        radii: [0.004, 0.004, 0.005, 0.005, 0.004, 0.03],
      },
    ],
  };
  return built;
}

function hexNut(
  grp: THREE.Group,
  key: string,
  r: number,
  len: number,
  M: MaterialSet,
  axis: 'x' | 'y' | 'z',
  x: number,
  y: number,
  z: number
) {
  const n =
    axis === 'x'
      ? cylX(key, r, len, M.stainless, 6, true)
      : axis === 'y'
        ? cylY(key, r, len, M.stainless, 6, true)
        : cylZ(key, r, len, M.stainless, 6, true);
  grp.add(at(n, x, y, z));
}

function pipeRun(
  grp: THREE.Group,
  key: string,
  pts: [number, number, number][],
  r: number,
  M: MaterialSet,
  fittings = true
) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = new THREE.Vector3(...pts[i]);
    const b = new THREE.Vector3(...pts[i + 1]);
    const len = a.distanceTo(b);
    if (len < 1e-4) continue;
    const seg = mesh(
      `${key}-seg-${i}`,
      new THREE.CylinderGeometry(r, r, len, 12),
      M.stainless,
      true
    );
    seg.position.copy(a).add(b).multiplyScalar(0.5);
    seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    grp.add(seg);
    if (i > 0) {
      const elbow = mesh(
        `${key}-elbow-${i}`,
        new THREE.SphereGeometry(r * 1.25, 12, 8),
        M.stainless,
        true
      );
      elbow.position.copy(a);
      grp.add(elbow);
    }
    if (fittings && len > 0.3) {
      const u = mesh(
        `${key}-union-${i}`,
        new THREE.CylinderGeometry(r * 1.9, r * 1.9, r * 3, 6),
        M.stainless,
        true
      );
      u.position.copy(a).lerp(b, 0.5);
      u.quaternion.copy(seg.quaternion);
      grp.add(u);
    }
  }
}

function dialGauge(
  grp: THREE.Group,
  key: string,
  x: number,
  y: number,
  z: number,
  r: number,
  M: MaterialSet,
  stem = 0.06
) {
  grp.add(at(cylZ(`${key}-case`, r, r * 0.45, M.stainless, 32, true), x, y, z));
  grp.add(at(cylZ(`${key}-face`, r * 0.86, r * 0.47, M.gaugeFace, 32, true), x, y, z + 0.002));
  const bezel = mesh(
    `${key}-bezel`,
    new THREE.TorusGeometry(r * 0.92, r * 0.09, 8, 32),
    M.stainless,
    true
  );
  grp.add(at(bezel, x, y, z + r * 0.24));
  grp.add(at(cylY(`${key}-stem`, r * 0.16, stem, M.brass, 8, true), x, y - r - stem / 2, z));
  grp.add(
    at(cylY(`${key}-stem-hex`, r * 0.28, r * 0.25, M.brass, 6, true), x, y - r - stem * 0.75, z)
  );
}

function rotameter(
  grp: THREE.Group,
  key: string,
  x: number,
  y: number,
  z: number,
  h: number,
  M: MaterialSet
) {
  grp.add(at(box(`${key}-back`, 0.05, h + 0.04, 0.012, M.stainless, true), x, y, z));
  grp.add(at(cylY(`${key}-tube`, 0.011, h - 0.02, M.glassClear, 16, true), x, y, z + 0.02));
  grp.add(at(cylY(`${key}-float`, 0.009, 0.014, M.latch, 12, true), x, y + h * 0.12, z + 0.02));
  [-1, 1].forEach((s) => {
    grp.add(
      at(
        rbox(`${key}-cap-${s}`, 0.04, 0.025, 0.035, 0.004, M.connector, true),
        x,
        y + s * (h / 2),
        z + 0.018
      )
    );
  });
  for (let i = 0; i < 6; i++)
    grp.add(
      at(
        box(`${key}-tick-${i}`, 0.012, 0.0018, 0.002, M.connector, true),
        x - 0.018,
        y - h * 0.35 + i * h * 0.14,
        z + 0.008
      )
    );
}

function handValve(
  grp: THREE.Group,
  key: string,
  x: number,
  y: number,
  z: number,
  M: MaterialSet,
  r = 0.012
) {
  grp.add(at(cylY(`${key}-body`, r * 1.6, r * 3, M.brass, 6, true), x, y, z));
  grp.add(at(cylZ(`${key}-bonnet`, r, r * 2.4, M.stainless, 12, true), x, y, z + r * 2));
  const lever = box(`${key}-lever`, r * 7, r * 0.7, r * 1.2, M.latch, true);
  grp.add(at(lever, x + r * 3, y, z + r * 3.4));
}

function butterflyValve(
  grp: THREE.Group,
  key: string,
  x: number,
  y: number,
  z: number,
  r: number,
  M: MaterialSet,
  wheelSide = 1
) {
  const ring0 = mesh(
    `${key}-body`,
    new THREE.TorusGeometry(r * 1.08, r * 0.24, 12, 40),
    M.castIron
  );
  grp.add(at(ring0, x, y, z));
  grp.add(at(cylZ(`${key}-liner`, r * 0.92, r * 0.42, M.rubber, 40, false), x, y, z));
  const disc = cylZ(`${key}-disc`, r * 0.82, r * 0.06, M.stainless, 32, false);
  disc.rotation.y = 0.45;
  grp.add(at(disc, x, y, z));
  grp.add(at(cylX(`${key}-shaft`, r * 0.07, r * 1.9, M.stainless, 12, true), x, y, z + 0.004));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    grp.add(
      at(
        cylZ(`${key}-lug-${i}`, r * 0.16, r * 0.5, M.castIron, 12, true),
        x + Math.cos(a) * r * 1.3,
        y + Math.sin(a) * r * 1.3,
        z
      )
    );
    grp.add(
      at(
        cylZ(`${key}-lug-bolt-${i}`, r * 0.07, r * 0.62, M.steel, 6, true),
        x + Math.cos(a) * r * 1.3,
        y + Math.sin(a) * r * 1.3,
        z
      )
    );
  }
  const gx = x + wheelSide * (r * 1.55);
  grp.add(
    at(cylX(`${key}-neck`, r * 0.18, r * 0.35, M.castIron, 12, true), x + wheelSide * r * 1.3, y, z)
  );
  grp.add(
    at(
      rbox(`${key}-gearbox`, r * 0.6, r * 0.62, r * 0.55, r * 0.06, M.castIron, true),
      gx + wheelSide * r * 0.25,
      y,
      z
    )
  );
  grp.add(
    at(
      cylZ(`${key}-gear-cover`, r * 0.22, r * 0.08, M.castIron, 24, true),
      gx + wheelSide * r * 0.25,
      y,
      z + r * 0.31
    )
  );
  grp.add(
    at(
      cylY(`${key}-wheel-shaft`, r * 0.06, r * 0.7, M.stainless, 10, true),
      gx + wheelSide * r * 0.25,
      y + r * 0.6,
      z
    )
  );
  const wheel = mesh(
    `${key}-handwheel`,
    new THREE.TorusGeometry(r * 0.48, r * 0.045, 8, 32),
    M.stainless,
    true
  );
  wheel.rotation.x = Math.PI / 2;
  grp.add(at(wheel, gx + wheelSide * r * 0.25, y + r * 0.95, z));
  for (let i = 0; i < 4; i++) {
    const sp = box(`${key}-spoke-${i}`, r * 0.9, r * 0.04, r * 0.05, M.stainless, true);
    sp.rotation.y = (i * Math.PI) / 4;
    grp.add(at(sp, gx + wheelSide * r * 0.25, y + r * 0.95, z));
  }
}

function cabinet(
  grp: THREE.Group,
  key: string,
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  M: MaterialSet,
  legBase: number,
  window = false
) {
  const p = M.marineLight;
  const fz = cz + d / 2;
  const ww = w * 0.74;
  const wh = h * 0.72;
  if (window) {
    const t = 0.012;
    grp.add(at(box(`${key}-back`, w, h, t, p), cx, cy, cz - d / 2 + t / 2));
    [-1, 1].forEach((s) => {
      grp.add(at(box(`${key}-side-${s}`, t, h, d, p), cx + s * (w / 2 - t / 2), cy, cz));
      grp.add(at(box(`${key}-cap-${s}`, w, t, d, p), cx, cy + s * (h / 2 - t / 2), cz));
      grp.add(
        at(
          box(`${key}-door-v-${s}`, (w - ww) / 2 - 0.015, h - 0.03, 0.012, p),
          cx + s * (ww / 2 + (w - ww) / 4 - 0.0075),
          cy,
          fz + 0.004
        )
      );
      grp.add(
        at(
          box(`${key}-door-h-${s}`, ww, (h - wh) / 2 - 0.015, 0.012, p),
          cx,
          cy + s * (wh / 2 + (h - wh) / 4 - 0.0075),
          fz + 0.004
        )
      );
    });
  } else {
    grp.add(at(rbox(`${key}-body`, w, h, d, 0.012, p), cx, cy, cz));
    grp.add(at(rbox(`${key}-door`, w - 0.03, h - 0.03, 0.012, 0.008, p), cx, cy, fz + 0.004));
  }
  grp.add(
    at(
      box(`${key}-door-gap-l`, 0.003, h - 0.03, 0.004, M.enclosureDark, true),
      cx - w / 2 + 0.014,
      cy,
      fz + 0.001
    )
  );
  grp.add(
    at(
      box(`${key}-door-gap-r`, 0.003, h - 0.03, 0.004, M.enclosureDark, true),
      cx + w / 2 - 0.014,
      cy,
      fz + 0.001
    )
  );
  [-1, 1].forEach((s) =>
    grp.add(
      at(
        cylY(`${key}-hinge-${s}`, 0.008, 0.06, M.stainless, 10, true),
        cx - w / 2 + 0.006,
        cy + s * h * 0.34,
        fz
      )
    )
  );
  grp.add(
    at(cylZ(`${key}-lock`, 0.012, 0.014, M.stainless, 16, true), cx + w / 2 - 0.045, cy, fz + 0.016)
  );
  grp.add(
    at(
      box(`${key}-lock-slot`, 0.003, 0.012, 0.002, M.enclosureDark, true),
      cx + w / 2 - 0.045,
      cy,
      fz + 0.024
    )
  );
  [-1, 1].forEach((sx) =>
    [-1, 1].forEach((sy) =>
      grp.add(
        at(
          cylZ(`${key}-screw-${sx}-${sy}`, 0.007, 0.006, M.stainless, 12, true),
          cx + sx * (w / 2 - 0.035),
          cy + sy * (h / 2 - 0.035),
          fz + 0.012
        )
      )
    )
  );
  [-1, 1].forEach((s) => {
    grp.add(
      at(
        box(`${key}-ear-${s}`, 0.035, 0.04, 0.006, p, true),
        cx + s * (w / 2 - 0.08),
        cy + h / 2 + 0.02,
        cz - d / 2 + 0.01
      )
    );
    grp.add(
      at(
        cylZ(`${key}-ear-hole-${s}`, 0.007, 0.008, M.enclosureDark, 12, true),
        cx + s * (w / 2 - 0.08),
        cy + h / 2 + 0.026,
        cz - d / 2 + 0.01
      )
    );
  });
  for (let i = 0; i < 3; i++)
    grp.add(
      at(
        cylY(`${key}-gland-${i}`, 0.013, 0.03, M.connector, 6, true),
        cx - w * 0.25 + i * w * 0.25,
        cy - h / 2 - 0.015,
        cz + d * 0.15
      )
    );
  const legH = cy - h / 2 - legBase;
  [-1, 1].forEach((s) => {
    grp.add(
      at(
        box(`${key}-leg-${s}`, 0.05, legH + 0.1, 0.05, p),
        cx + s * (w / 2 - 0.08),
        legBase + (legH + 0.1) / 2,
        cz - d / 2 + 0.03
      )
    );
    grp.add(
      at(
        box(`${key}-leg-foot-${s}`, 0.12, 0.012, 0.12, p, true),
        cx + s * (w / 2 - 0.08),
        legBase + 0.006,
        cz - d / 2 + 0.03
      )
    );
    [-1, 1].forEach((t) =>
      grp.add(
        at(
          cylY(`${key}-foot-bolt-${s}-${t}`, 0.008, 0.016, M.steel, 6, true),
          cx + s * (w / 2 - 0.08) + t * 0.04,
          legBase + 0.016,
          cz - d / 2 + 0.03
        )
      )
    );
  });
  if (window) {
    [-1, 1].forEach((s) => {
      grp.add(
        at(
          box(`${key}-gasket-v-${s}`, 0.02, wh + 0.04, 0.012, M.rubber, true),
          cx + s * (ww / 2 + 0.01),
          cy,
          fz + 0.012
        )
      );
      grp.add(
        at(
          box(`${key}-gasket-h-${s}`, ww + 0.04, 0.02, 0.012, M.rubber, true),
          cx,
          cy + s * (wh / 2 + 0.01),
          fz + 0.012
        )
      );
    });
    grp.add(at(box(`${key}-window`, ww, wh, 0.006, M.glassClear), cx, cy, fz + 0.014));
    grp.add(
      at(
        box(`${key}-backplate`, w - 0.04, h - 0.04, 0.004, M.whitePlastic, true),
        cx,
        cy,
        cz - d / 2 + 0.016
      )
    );
  }
}

export function createNonox(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'nonox-lp';
  const g = M.marineLight;
  const S = 1.4;
  const D = 1.4;
  const Hc = 3.2;
  const b0 = 0.42;
  const top = b0 + Hc;
  const fz = D / 2;
  const duY = 0.95;
  const duR = 0.3;
  const band = b0 + Hc * 0.6;

  const deck = part(
    'deck',
    'Deck frame',
    'I-beam deck frame with a stiffened base plinth that the chamber and units bolt to in the engine room.',
    [0, -0.3, 0]
  );
  const L = 7.2;
  const dx0 = 2.0;
  deck.add(at(box('deck-top', L, 0.03, 1.6, M.galvanised), dx0, 0.2, 0));
  [-1, 1].forEach((s) => {
    deck.add(at(box(`deck-web-${s}`, L, 0.16, 0.022, M.galvanised), dx0, 0.105, s * 0.72));
    deck.add(at(box(`deck-flange-${s}`, L, 0.02, 0.18, M.galvanised), dx0, 0.012, s * 0.72));
    deck.add(at(box(`deck-lip-${s}`, L, 0.025, 0.18, M.galvanised, true), dx0, 0.2, s * 0.72));
  });
  for (let i = 0; i < 7; i++)
    deck.add(
      at(
        box(`deck-cross-${i}`, 0.022, 0.16, 1.42, M.galvanised, true),
        dx0 - L / 2 + 0.1 + i * ((L - 0.2) / 6),
        0.105,
        0
      )
    );
  deck.add(at(box('plinth-plate', S + 0.3, 0.05, D + 0.3, g), 0, 0.24, 0));
  deck.add(at(box('plinth-skirt', S + 0.1, b0 - 0.27, D + 0.1, g), 0, 0.265 + (b0 - 0.27) / 2, 0));
  [-1, 1].forEach((sx) =>
    [-1, 1].forEach((sz) => {
      [0, 1].forEach((k) => {
        const gus = mesh(
          `gusset-${sx}-${sz}-${k}`,
          new THREE.CylinderGeometry(0, 0.14, 0.2, 3, 1),
          g,
          true
        );
        gus.scale.set(1, 1, 0.08);
        gus.rotation.y = k ? 0 : Math.PI / 2;
        gus.position.set(
          sx * (S / 2 + (k ? -0.15 : 0.07)),
          b0 - 0.05,
          sz * (D / 2 + (k ? 0.07 : -0.15))
        );
        deck.add(gus);
      });
    })
  );
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    deck.add(
      at(
        cylY(`plinth-bolt-${i}`, 0.016, 0.03, M.steel, 6, true),
        Math.cos(a) * (S / 2 + 0.1),
        0.28,
        Math.sin(a) * (D / 2 + 0.1)
      )
    );
  }

  const chamber = part(
    'chamber',
    'SCR chamber',
    'Low-pressure reactor installed after the turbocharger: 3.2 m tall, 1.4 m square, with a bolted mid-flange and an outlet stack on top.',
    [-0.6, 0, 0]
  );
  chamber.add(at(rbox('chamber-lower', S, band - b0, D, 0.03, g), 0, (b0 + band) / 2, 0));
  chamber.add(at(rbox('chamber-upper', S, top - band, D, 0.03, g), 0, (band + top) / 2, 0));
  chamber.add(at(rbox('chamber-flange', S + 0.09, 0.06, D + 0.09, 0.01, g), 0, band, 0));
  for (let i = 0; i < 13; i++) {
    const t = -S / 2 + 0.05 + i * ((S - 0.1) / 12);
    chamber.add(
      at(cylY(`flange-bolt-f-${i}`, 0.011, 0.075, M.stainless, 6, true), t, band, fz + 0.025)
    );
    chamber.add(
      at(cylY(`flange-bolt-b-${i}`, 0.011, 0.075, M.stainless, 6, true), t, band, -fz - 0.025)
    );
    chamber.add(
      at(cylY(`flange-bolt-l-${i}`, 0.011, 0.075, M.stainless, 6, true), -S / 2 - 0.025, band, t)
    );
    chamber.add(
      at(cylY(`flange-bolt-r-${i}`, 0.011, 0.075, M.stainless, 6, true), S / 2 + 0.025, band, t)
    );
  }
  chamber.add(at(box('chamber-top-plate', S + 0.02, 0.025, D + 0.02, g, true), 0, top + 0.012, 0));
  chamber.add(
    at(
      box('chamber-seam-back', 0.012, Hc - 0.1, 0.006, M.steel, true),
      0.18,
      b0 + Hc / 2,
      -fz - 0.003
    )
  );
  [0.2, 0.6, 0.85].forEach((k, i) =>
    chamber.add(
      at(
        box(`chamber-stiffener-${i}`, S + 0.004, 0.035, 0.012, g, true),
        0,
        b0 + Hc * k,
        -fz - 0.006
      )
    )
  );
  chamber.add(at(cylY('stack-neck', 0.3, 0.06, g, 48), 0, top + 0.05, 0));
  chamber.add(at(cylY('stack-pipe', 0.27, 0.62, g, 48), 0, top + 0.37, 0));
  chamber.add(at(cylY('stack-flange', 0.39, 0.04, g, 48), 0, top + 0.69, 0));
  chamber.add(at(cylY('stack-bore', 0.25, 0.045, M.enclosureDark, 40, true), 0, top + 0.693, 0));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    chamber.add(
      at(
        cylY(`stack-bolt-${i}`, 0.012, 0.06, M.stainless, 6, true),
        Math.cos(a) * 0.34,
        top + 0.7,
        Math.sin(a) * 0.34
      )
    );
  }
  [-1, 1].forEach((s) => {
    const sx = s * (S / 2);
    const len = 0.55;
    chamber.add(at(cylX(`duct-${s}`, duR, len, g, 48), sx + s * (len / 2), duY, 0));
    chamber.add(
      at(
        box(`duct-collar-${s}`, 0.03, duR * 2 + 0.16, duR * 2 + 0.16, g, true),
        sx + s * 0.015,
        duY,
        0
      )
    );
    chamber.add(
      at(cylX(`duct-flange-${s}`, duR + 0.1, 0.035, g, 48), sx + s * (len + 0.017), duY, 0)
    );
    chamber.add(
      at(
        cylX(`duct-bore-${s}`, duR - 0.02, 0.04, M.enclosureDark, 40, true),
        sx + s * (len + 0.02),
        duY,
        0
      )
    );
    flangeBolts(chamber, `duct-${s}`, sx + s * (len + 0.017), duY, 0, duR + 0.06, M, 12);
    chamber.add(at(ring(`duct-weld-${s}`, duR + 0.003, 0.006, M.steel), sx + s * 0.035, duY, 0));
  });
  const outletPlate = decal('chamber-plate', 0.26, 0.08, M.plateScr);
  chamber.add(at(outletPlate, -0.38, b0 + 0.35, fz + 0.002));

  const catalyst = part(
    'catalyst',
    'Catalyst layers',
    'Two stacked layers of honeycomb SCR blocks, sixteen per layer, where ammonia turns NOx into nitrogen and water.',
    [0, 0, 1.6]
  );
  [1.75, 2.95].forEach((yy, k) => {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        catalyst.add(
          at(
            box(`block-${k}-${i}-${j}`, 0.3, 0.55, 0.3, M.scrSubstrate, true),
            -0.48 + i * 0.32,
            yy,
            -0.48 + j * 0.32
          )
        );
    catalyst.add(at(box(`layer-grid-${k}`, 1.3, 0.03, 1.3, M.steel, true), 0, yy - 0.29, 0));
  });

  const hatches = part(
    'hatches',
    'Inspection hatches',
    'Two bolted front hatches and two narrow side hatches for catalyst inspection, soot checks and block replacement.',
    [0, 0, 0.6]
  );
  const frontHatch = (key: string, y: number) => {
    const w = 0.62;
    const h = 0.42;
    hatches.add(at(rbox(`${key}-frame`, w + 0.08, h + 0.08, 0.02, 0.05, g), 0, y, fz + 0.01));
    hatches.add(at(rbox(`${key}-cover`, w, h, 0.03, 0.045, g), 0, y, fz + 0.03));
    const pts: [number, number, number][] = [];
    for (let i = 0; i < 7; i++) {
      const px = -w / 2 + 0.02 + i * ((w - 0.04) / 6);
      pts.push([px, y + h / 2 + 0.018, fz + 0.03], [px, y - h / 2 - 0.018, fz + 0.03]);
    }
    for (let j = 0; j < 3; j++) {
      const py = y - h / 2 + 0.07 + j * ((h - 0.14) / 2);
      pts.push([-w / 2 - 0.018, py, fz + 0.03], [w / 2 + 0.018, py, fz + 0.03]);
    }
    pts.forEach((p, i) =>
      hatches.add(at(cylZ(`${key}-bolt-${i}`, 0.013, 0.03, M.stainless, 6, true), ...p))
    );
    [-1, 1].forEach((s) => {
      hatches.add(
        at(cylY(`${key}-handle-${s}`, 0.008, 0.16, M.stainless, 10, true), s * 0.12, y, fz + 0.075)
      );
      [-1, 1].forEach((t) =>
        hatches.add(
          at(
            cylZ(`${key}-handle-post-${s}-${t}`, 0.008, 0.04, M.stainless, 10, true),
            s * 0.12,
            y + t * 0.075,
            fz + 0.06
          )
        )
      );
    });
  };
  frontHatch('hatch-high', band + 0.85);
  frontHatch('hatch-low', b0 + 0.95);
  [band + 0.8, b0 + 1.25].forEach((y, k) => {
    const x = -S / 2 - 0.01;
    hatches.add(at(rbox(`side-hatch-${k}-frame`, 0.03, 0.5, 0.22, 0.04, g), x, y, -0.1));
    hatches.add(at(rbox(`side-hatch-${k}-cover`, 0.03, 0.44, 0.17, 0.035, g), x - 0.025, y, -0.1));
    for (let i = 0; i < 5; i++)
      [-1, 1].forEach((s) =>
        hatches.add(
          at(
            cylX(`side-hatch-${k}-bolt-${i}-${s}`, 0.01, 0.03, M.stainless, 6, true),
            x - 0.035,
            y - 0.2 + i * 0.1,
            -0.1 + s * 0.095
          )
        )
      );
    hatches.add(
      at(cylY(`side-hatch-${k}-handle`, 0.007, 0.18, M.stainless, 10, true), x - 0.07, y, -0.1)
    );
    [-1, 1].forEach((t) =>
      hatches.add(
        at(
          cylX(`side-hatch-${k}-post-${t}`, 0.007, 0.04, M.stainless, 10, true),
          x - 0.055,
          y + t * 0.08,
          -0.1
        )
      )
    );
  });

  const soot = part(
    'soot-blowing',
    'Soot blowing unit',
    'Compressed-air header with six blowing lances through a bolted wall strip; each lance has its own valve and nozzle.',
    [-0.5, 0, 0]
  );
  const swx = -S / 2;
  const swy = band - 0.14;
  soot.add(at(box('soot-strip', 0.025, 0.08, 0.9, g), swx - 0.012, swy, 0.1));
  for (let i = 0; i < 10; i++)
    soot.add(
      at(
        cylX(`soot-strip-bolt-${i}`, 0.009, 0.03, M.stainless, 6, true),
        swx - 0.03,
        swy + (i % 2 ? 0.025 : -0.025),
        -0.28 + Math.floor(i / 2) * 0.19
      )
    );
  soot.add(
    at(cylZ('soot-header', 0.03, 0.82, M.stainless, 16, false), swx - 0.22, swy - 0.42, 0.1)
  );
  [-1, 1].forEach((s) =>
    soot.add(
      at(
        cylZ(`soot-header-cap-${s}`, 0.034, 0.02, M.stainless, 6, true),
        swx - 0.22,
        swy - 0.42,
        0.1 + s * 0.42
      )
    )
  );
  for (let i = 0; i < 6; i++) {
    const z = -0.22 + i * 0.13;
    soot.add(
      tube(
        `soot-lance-${i}`,
        [
          [swx - 0.02, swy, z],
          [swx - 0.12, swy + 0.02, z],
          [swx - 0.2, swy - 0.06, z],
          [swx - 0.22, swy - 0.38, z],
        ],
        0.014,
        M.stainless
      )
    );
    soot.add(
      at(cylY(`soot-valve-${i}`, 0.024, 0.05, M.stainless, 6, true), swx - 0.22, swy - 0.26, z)
    );
    soot.add(
      at(cylY(`soot-nozzle-${i}`, 0.018, 0.05, M.stainless, 6, true), swx - 0.22, swy - 0.48, z)
    );
    soot.add(
      at(cylY(`soot-nozzle-tip-${i}`, 0.012, 0.02, M.brass, 12, true), swx - 0.22, swy - 0.515, z)
    );
  }
  soot.add(
    tube(
      'soot-air-feed',
      [
        [swx - 0.22, swy - 0.42, 0.52],
        [swx - 0.24, swy - 0.5, 0.62],
        [swx - 0.26, 0.6, 0.66],
        [swx - 0.26, 0.26, 0.66],
      ],
      0.016,
      M.stainless
    )
  );

  const bypass = part(
    'bypass',
    'Bypass duct & valves',
    'Bypass leg with a flanged elbow, reducer and two butterfly valves with worm gearboxes and handwheels that route exhaust around the catalyst outside emission control areas.',
    [0.7, 0.3, 0]
  );
  const bx = S / 2 + 0.34;
  const br = 0.15;
  bypass.add(
    tube(
      'bypass-elbow',
      [
        [S / 2, top - 0.42, 0],
        [S / 2 + 0.18, top - 0.42, 0],
        [bx, top - 0.52, 0],
        [bx, top - 0.78, 0],
      ],
      br,
      g,
      false
    )
  );
  bypass.add(at(box('bypass-collar', 0.03, 0.4, 0.4, g, true), S / 2 + 0.015, top - 0.42, 0));
  const fl = (key: string, y: number, r: number) => {
    bypass.add(at(cylY(key, r + 0.07, 0.03, g, 40), bx, y, 0));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      bypass.add(
        at(
          cylY(`${key}-bolt-${i}`, 0.009, 0.08, M.stainless, 6, true),
          bx + Math.cos(a) * (r + 0.04),
          y,
          Math.sin(a) * (r + 0.04)
        )
      );
    }
  };
  fl('bypass-flange-a', top - 0.8, br);
  fl('bypass-flange-b', top - 0.84, br);
  bypass.add(at(cylY('bypass-pipe-mid', br, 0.3, g, 40), bx, top - 1.0, 0));
  bypass.add(at(rbox('bypass-pipe-clamp', 0.36, 0.06, 0.36, 0.01, g, true), bx, band, 0));
  bypass.add(
    at(
      box('bypass-clamp-arm', S / 2 + 0.34 - S / 2, 0.04, 0.05, g, true),
      (S / 2 + bx) / 2,
      band,
      0
    )
  );
  const cone = mesh('bypass-reducer', new THREE.CylinderGeometry(br, br * 0.72, 0.26, 40), g);
  bypass.add(at(cone, bx, band - 0.17, 0));
  fl('bypass-flange-c', band - 0.31, br * 0.72);
  butterflyValve(bypass, 'bypass-valve-low', bx, band - 0.56, 0, 0.16, M, 1);
  bypass.add(at(cylY('bypass-valve-low-neck-top', br * 0.72, 0.1, g, 32), bx, band - 0.36, 0));
  bypass.add(at(cylY('bypass-valve-low-neck-bot', 0.08, 0.1, g, 32), bx, band - 0.78, 0));
  fl('bypass-flange-d', band - 0.84, 0.08);
  bypass.add(
    at(
      cylY('bypass-stem', 0.075, band - 0.86 - (duY + duR) + 0.04, g, 32),
      bx,
      (band - 0.86 + duY + duR) / 2,
      0
    )
  );
  bypass.add(at(cylY('bypass-stem-boss', 0.11, 0.05, g, 32), bx, duY + duR - 0.005, 0));
  const upperValve = new THREE.Group();
  butterflyValve(upperValve, 'bypass-valve-high', 0, 0, 0, 0.11, M, 1);
  upperValve.rotation.x = Math.PI / 2;
  upperValve.position.set(bx, top - 1.2, 0);
  bypass.add(upperValve);
  dialGauge(bypass, 'bypass-gauge', bx + 0.03, top - 1.42, br + 0.07, 0.05, M, 0.05);

  const injection = part(
    'injection',
    'Injection pipe & injector',
    'Black solenoid injector on the inlet duct, fed by a stainless line from the dosing unit kept under 10 m long.',
    [0.3, 0.2, 0.4]
  );
  const ix = S / 2 + 0.42;
  injection.add(
    at(cylZ('injector-boss', 0.035, 0.05, M.stainless, 6, true), ix, duY - 0.12, duR + 0.01)
  );
  injection.add(
    at(rbox('injector-body', 0.09, 0.07, 0.11, 0.01, M.connector), ix, duY - 0.12, duR + 0.09)
  );
  injection.add(
    at(rbox('injector-coil', 0.06, 0.05, 0.06, 0.008, M.connector, true), ix, duY - 0.06, duR + 0.1)
  );
  injection.add(
    at(
      cylX('injector-fitting', 0.012, 0.06, M.stainless, 12, true),
      ix + 0.075,
      duY - 0.12,
      duR + 0.09
    )
  );
  hexNut(injection, 'injector-fitting-nut', 0.017, 0.016, M, 'x', ix + 0.1, duY - 0.12, duR + 0.09);
  injection.add(
    tube(
      'injector-cable',
      [
        [ix, duY - 0.03, duR + 0.1],
        [ix + 0.05, duY + 0.04, duR + 0.16],
        [ix + 0.18, duY + 0.05, duR + 0.12],
      ],
      0.006,
      M.rubber
    )
  );
  const runY = 0.62;
  pipeRun(
    injection,
    'injection-line',
    [
      [ix + 0.11, duY - 0.12, duR + 0.09],
      [ix + 0.3, duY - 0.12, duR + 0.09],
      [ix + 0.3, runY, duR + 0.09],
      [3.0, runY, duR + 0.09],
    ],
    0.011,
    M
  );
  pipeRun(
    injection,
    'air-line',
    [
      [bx - 0.15, top - 0.5, 0.2],
      [bx - 0.2, top - 0.5, 0.25],
      [bx - 0.2, runY - 0.06, 0.25],
      [2.1, runY - 0.06, 0.25],
    ],
    0.01,
    M
  );

  const supply = part(
    'supply-unit',
    'AUS 32 supply unit',
    'Cabinet with a glass window over the blue centrifugal pump, filter, two pressure gauges and stainless piping.',
    [0, 0, 0.7]
  );
  const sx = 2.3;
  const sy = 1.5;
  cabinet(supply, 'supply', sx, sy, 0, 1.0, 1.1, 0.5, M, 0.215, true);
  const sz = 0.12;
  supply.add(at(box('pump-base', 0.4, 0.03, 0.18, M.galvanised, true), sx - 0.08, sy - 0.33, sz));
  supply.add(at(cylX('pump-motor', 0.075, 0.2, M.aluminium, 32), sx + 0.04, sy - 0.24, sz));
  for (let i = 0; i < 7; i++)
    supply.add(
      at(
        ring(`pump-motor-fin-${i}`, 0.078, 0.004, M.aluminium),
        sx - 0.04 + i * 0.026,
        sy - 0.24,
        sz
      )
    );
  supply.add(
    at(cylX('pump-fan-cover', 0.07, 0.05, M.galvanised, 24, true), sx + 0.165, sy - 0.24, sz)
  );
  supply.add(
    at(
      rbox('pump-terminal-box', 0.07, 0.04, 0.06, 0.006, M.aluminium, true),
      sx + 0.05,
      sy - 0.15,
      sz
    )
  );
  supply.add(at(cylX('pump-volute', 0.085, 0.07, M.pumpBlue, 32), sx - 0.13, sy - 0.24, sz));
  supply.add(at(cylX('pump-bracket', 0.055, 0.06, M.pumpBlue, 24, true), sx - 0.07, sy - 0.24, sz));
  supply.add(
    at(cylY('pump-discharge', 0.022, 0.08, M.pumpBlue, 16, true), sx - 0.13, sy - 0.13, sz)
  );
  supply.add(at(cylX('pump-suction', 0.024, 0.05, M.pumpBlue, 16, true), sx - 0.2, sy - 0.24, sz));
  [-1, 1].forEach((s) =>
    supply.add(
      at(
        box(`pump-foot-${s}`, 0.05, 0.04, 0.14, M.pumpBlue, true),
        sx - 0.13 + s * 0.15,
        sy - 0.3,
        sz
      )
    )
  );
  pipeRun(
    supply,
    'supply-pipe',
    [
      [sx - 0.13, sy - 0.09, sz],
      [sx - 0.13, sy + 0.12, sz],
      [sx + 0.16, sy + 0.12, sz],
      [sx + 0.16, sy - 0.48, sz],
    ],
    0.011,
    M,
    false
  );
  supply.add(
    at(cylY('supply-filter', 0.03, 0.12, M.whitePlastic, 20, true), sx - 0.13, sy + 0.25, sz)
  );
  supply.add(
    at(cylY('supply-filter-head', 0.034, 0.03, M.brass, 6, true), sx - 0.13, sy + 0.18, sz)
  );
  handValve(supply, 'supply-tee', sx + 0.03, sy + 0.12, sz, M);
  dialGauge(supply, 'supply-gauge-a', sx - 0.18, sy + 0.3, sz + 0.02, 0.055, M, 0.12);
  dialGauge(supply, 'supply-gauge-b', sx + 0.16, sy + 0.3, sz + 0.02, 0.055, M, 0.12);
  [-0.3, 0, 0.3].forEach((dx, i) =>
    supply.add(
      at(cylY(`supply-port-${i}`, 0.016, 0.06, M.stainless, 6, true), sx + dx, sy - 0.58, 0.1)
    )
  );

  const dosing = part(
    'dosing-unit',
    'Dosing unit',
    'Panel with a dial gauge, two glass rotameters, needle valves and a solenoid valve that meter AUS 32 to the injector.',
    [0, 0.3, 0.7]
  );
  const ddx = 3.45;
  const ddy = 1.62;
  cabinet(dosing, 'dosing', ddx, ddy, 0, 0.5, 0.5, 0.22, M, 0.215, false);
  rotameter(dosing, 'rotameter-a', ddx - 0.11, ddy + 0.02, 0.13, 0.3, M);
  rotameter(dosing, 'rotameter-b', ddx + 0.1, ddy + 0.02, 0.13, 0.3, M);
  dosing.add(
    at(cylY('dosing-gauge-riser', 0.008, 0.08, M.stainless, 10, true), ddx, ddy + 0.29, 0)
  );
  dialGauge(dosing, 'dosing-gauge', ddx, ddy + 0.38, 0.02, 0.055, M, 0.03);
  [-1, 1].forEach((s, i) => {
    pipeRun(
      dosing,
      `dosing-drop-${i}`,
      [
        [ddx + s * 0.1, ddy - 0.25, 0.05],
        [ddx + s * 0.1, runY + (i ? 0 : -0.06), 0.05],
      ],
      0.01,
      M,
      false
    );
    handValve(dosing, `dosing-needle-${i}`, ddx + s * 0.1, ddy - 0.34, 0.05, M, 0.011);
  });
  dosing.add(
    at(
      rbox('dosing-solenoid', 0.05, 0.06, 0.05, 0.006, M.connector, true),
      ddx - 0.1,
      runY + 0.08,
      0.1
    )
  );

  const control = part(
    'control-unit',
    'SCR control unit',
    'Marine cabinet with a touch screen, green, amber and red status lamps, an emergency stop and five cable conduits.',
    [0.5, 0, 0.7]
  );
  const kx = 4.6;
  const ky = 1.45;
  cabinet(control, 'control', kx, ky, 0, 0.8, 1.0, 0.36, M, 0.215, false);
  const kz = 0.18 + 0.012;
  control.add(
    at(rbox('screen-bezel', 0.34, 0.24, 0.02, 0.012, M.connector), kx, ky + 0.22, kz + 0.012)
  );
  control.add(at(box('screen', 0.29, 0.18, 0.004, M.screen), kx, ky + 0.22, kz + 0.024));
  [M.ledGreen, M.ledYellow, M.ledRed].forEach((m, i) => {
    control.add(
      at(
        cylZ(`lamp-ring-${i}`, 0.03, 0.02, M.stainless, 24, true),
        kx - 0.12 + i * 0.12,
        ky - 0.04,
        kz + 0.012
      )
    );
    control.add(
      at(cylZ(`lamp-${i}`, 0.022, 0.03, m, 24, true), kx - 0.12 + i * 0.12, ky - 0.04, kz + 0.02)
    );
  });
  control.add(
    at(cylZ('estop-base', 0.045, 0.02, M.safetyYellow, 32, true), kx, ky - 0.2, kz + 0.012)
  );
  control.add(at(cylZ('estop-stem', 0.018, 0.04, M.connector, 16, true), kx, ky - 0.2, kz + 0.03));
  const mush = mesh(
    'estop-head',
    new THREE.SphereGeometry(0.035, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    M.estop,
    true
  );
  mush.rotation.x = Math.PI / 2;
  control.add(at(mush, kx, ky - 0.2, kz + 0.05));
  for (let i = 0; i < 5; i++) {
    const x = kx - 0.2 + i * 0.1;
    control.add(
      at(cylY(`conduit-gland-${i}`, 0.018, 0.03, M.connector, 6, true), x, ky - 0.515, 0.05)
    );
    control.add(
      tube(
        `conduit-${i}`,
        [
          [x, ky - 0.53, 0.05],
          [x, ky - 0.7, 0.05],
          [x + 0.06, ky - 0.78, 0.05],
          [kx + 0.5, ky - 0.79 + i * 0.012, 0.05],
        ],
        0.011,
        M.galvanised
      )
    );
  }
  pipeRun(
    control,
    'signal-run',
    [
      [kx - 0.4, ky - 0.72, 0.05],
      [ddx + 0.3, runY + 0.1, 0.05],
      [ddx + 0.12, runY + 0.1, 0.05],
    ],
    0.007,
    M,
    false
  );

  const built = finish(root, [
    deck,
    chamber,
    catalyst,
    hatches,
    soot,
    bypass,
    injection,
    supply,
    dosing,
    control,
  ]);
  built.flow = {
    xray: ['chamber', 'hatches'],
    xrayCore: ['catalyst'],
    note: 'Exhaust from the turbocharger takes an AUS 32 spray in the inlet duct, rises through both catalyst layers and leaves the stack as nitrogen and water. Outside an ECA the bypass valves send it round the catalyst.',
    streams: [
      {
        mode: 'exhaust',
        count: 1200,
        points: [
          [1.9, duY, 0],
          [1.3, duY, 0],
          [0.7, duY, 0],
          [0.2, duY + 0.15, 0],
          [0, 1.45, 0],
          [0, 2.3, 0],
          [0, 3.4, 0],
          [0, top + 0.1, 0],
          [0, top + 0.7, 0],
          [0, top + 1.6, 0],
        ],
        radii: [0.22, 0.25, 0.26, 0.45, 0.6, 0.6, 0.6, 0.26, 0.24, 0.42],
        dose: 1,
        reduce: 5,
        plume: true,
      },
    ],
  };
  return built;
}

function probeSensor(
  grp: THREE.Group,
  key: string,
  x: number,
  y: number,
  z: number,
  dir: THREE.Vector3,
  M: MaterialSet,
  s = 1
) {
  const g = new THREE.Group();
  g.add(at(cylY(`${key}-boss`, 0.016 * s, 0.014 * s, M.stainless, 16, true), 0, 0.007 * s, 0));
  g.add(at(cylY(`${key}-hex`, 0.014 * s, 0.012 * s, M.stainless, 6, true), 0, 0.02 * s, 0));
  g.add(at(cylY(`${key}-body`, 0.009 * s, 0.025 * s, M.stainless, 16, true), 0, 0.038 * s, 0));
  g.add(at(cylY(`${key}-grommet`, 0.011 * s, 0.01 * s, M.connector, 16, true), 0, 0.055 * s, 0));
  g.add(at(cylY(`${key}-connector`, 0.013 * s, 0.032 * s, M.connector, 20, true), 0, 0.076 * s, 0));
  for (let i = 0; i < 3; i++)
    g.add(
      at(
        ringY(`${key}-rib-${i}`, 0.0132 * s, 0.0012 * s, M.connector),
        0,
        (0.066 + i * 0.008) * s,
        0
      )
    );
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  g.position.set(x, y, z);
  grp.add(g);
}

function fourBoltFlange(
  grp: THREE.Group,
  key: string,
  x: number,
  y: number,
  r: number,
  bore: number,
  M: MaterialSet,
  n = 4
) {
  grp.add(at(cylX(`${key}`, r, 0.022, M.stainless, 48), x, y, 0));
  grp.add(at(cylX(`${key}-bore`, bore, 0.024, M.enclosureDark, 32, true), x, y, 0));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.PI / n;
    grp.add(
      at(
        cylX(`${key}-hole-${i}`, r * 0.11, 0.024, M.enclosureDark, 12, true),
        x,
        y + Math.sin(a) * r * 0.76,
        Math.cos(a) * r * 0.76
      )
    );
  }
}

function finnedBox(
  grp: THREE.Group,
  key: string,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  M: MaterialSet
) {
  grp.add(at(rbox(`${key}-base`, w, 0.03, d, 0.006, M.housing), x, y + 0.015, z));
  const nf = Math.round(w / 0.014);
  for (let i = 0; i < nf; i++)
    grp.add(
      at(
        box(`${key}-fin-${i}`, 0.005, 0.026, d - 0.012, M.housing, true),
        x - w / 2 + 0.01 + i * ((w - 0.02) / (nf - 1)),
        y + 0.043,
        z
      )
    );
  [-1, 1].forEach((s) => {
    grp.add(
      at(
        rbox(`${key}-gland-${s}`, 0.024, 0.02, 0.024, 0.004, M.connector, true),
        x + s * (w / 2 + 0.01),
        y + 0.015,
        z
      )
    );
    grp.add(
      at(
        box(`${key}-flange-${s}`, 0.012, 0.006, d + 0.03, M.housing, true),
        x + s * (w / 2 - 0.02),
        y + 0.003,
        z
      )
    );
  });
}

export function createHcscr(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'mx-hcscr';
  const y = 0.44;
  const Rd = 0.15;
  const Rs = 0.17;
  const Rp = 0.05;

  const frame = part(
    'frame',
    'Mounting frame',
    'Royal-blue welded frame: a rectangular-tube base on four short legs with two upright posts that cradle the inlet pipe and the urea-less SCR outlet cone.',
    [0, -0.3, 0]
  );
  [-1, 1].forEach((s) =>
    rectTubeX(frame, `rail-${s}`, 0, 0.1, s * 0.2, 1.24, 0.05, 0.06, 0.005, M.brand)
  );
  [-0.6, -0.12, 0.6].forEach((x, i) =>
    rectTubeZ(frame, `cross-${i}`, x, 0.1, 0, 0.35, 0.05, 0.06, 0.005, M.brand)
  );
  [-0.56, 0.56].forEach((x) =>
    [-1, 1].forEach((s) => {
      frame.add(at(box(`leg-${x}-${s}`, 0.05, 0.07, 0.05, M.brand), x, 0.035, s * 0.2));
      frame.add(at(box(`leg-pad-${x}-${s}`, 0.07, 0.006, 0.07, M.brand, true), x, 0.003, s * 0.2));
    })
  );
  (
    [
      [-0.56, Rp],
      [0.56, 0.08],
    ] as [number, number][]
  ).forEach(([x, r], i) => {
    const h = y - r - 0.13;
    frame.add(at(box(`post-${i}`, 0.05, h, 0.05, M.brand), x, 0.13 + h / 2, 0));
    frame.add(
      at(box(`post-gusset-${i}`, 0.008, h * 0.5, 0.12, M.brand, true), x, 0.13 + h * 0.25, 0)
    );
    const cradle = mesh(
      `post-cradle-${i}`,
      new THREE.CylinderGeometry(
        r + 0.01,
        r + 0.01,
        0.05,
        32,
        1,
        true,
        Math.PI * 0.6,
        Math.PI * 0.8
      ),
      M.brand,
      true
    );
    cradle.rotation.z = Math.PI / 2;
    frame.add(at(cradle, x, y, 0));
    const strap = mesh(
      `post-strap-${i}`,
      new THREE.TorusGeometry(r + 0.012, 0.005, 6, 32, Math.PI),
      M.stainless,
      true
    );
    strap.rotation.y = Math.PI / 2;
    frame.add(at(strap, x, y, 0));
  });

  const inlet = part(
    'inlet',
    'Inlet pipe & flange',
    'Inlet pipe with a four-bolt flange and a black temperature sensor.',
    [-0.5, 0, 0]
  );
  fourBoltFlange(inlet, 'inlet-flange', -0.7, y, 0.095, 0.045, M);
  inlet.add(at(cylX('inlet-pipe', Rp, 0.18, M.stainless, 32), -0.6, y, 0));
  inlet.add(at(ring('inlet-weld', Rp + 0.002, 0.004, M.heatTint), -0.685, y, 0));
  inlet.add(at(ring('inlet-weld-blue', Rp + 0.002, 0.003, M.heatBlue), -0.62, y, 0));

  const doc = part(
    'doc',
    'DOC canister',
    'Brushed stainless oxidation catalyst canister with swaged ends; it oxidises CO and HC and warms the gas for the urea-less SCR.',
    [0, 0.6, 0]
  );
  doc.add(
    at(
      latheX(
        'doc-cone-in',
        [
          [Rp, 0],
          [0.08, 0.02],
          [0.13, 0.05],
          [Rd, 0.07],
        ],
        M.stainless
      ),
      -0.51,
      y,
      0
    )
  );
  doc.add(at(cylX('doc-shell', Rd, 0.28, M.stainless, 56), -0.3, y, 0));
  [-0.44, -0.16].forEach((x, i) =>
    doc.add(at(ring(`doc-tint-${i}`, Rd + 0.003, 0.004, M.heatTint), x + (i ? -0.01 : 0.01), y, 0))
  );
  doc.add(
    at(
      latheX(
        'doc-cone-out',
        [
          [Rd, 0],
          [0.13, 0.025],
          [0.08, 0.05],
          [Rp, 0.06],
        ],
        M.stainless
      ),
      -0.16,
      y,
      0
    )
  );
  const docCore = part(
    'doc-core',
    'DOC substrate',
    'Coated honeycomb substrate for low light-off.',
    [0, 0, 0.6]
  );
  docCore.add(at(cylX('doc-substrate', Rd - 0.02, 0.24, M.substrate, 48), -0.3, y, 0));
  docCore.add(at(matBand('doc-mat', Rd - 0.008, 0.24, M), -0.3, y, 0));

  const heater = part(
    'heater',
    'Electric heater boot',
    'Black moulded heater boot under the DOC with a side cable spigot that keeps the catalyst warm at light load.',
    [0, -0.25, 0.3]
  );
  heater.add(at(cylY('heater-collar', 0.075, 0.03, M.connector, 40), -0.3, y - Rd - 0.01, 0));
  heater.add(at(cylY('heater-cup', 0.068, 0.12, M.connector, 40), -0.3, y - Rd - 0.09, 0));
  [0.03, 0.06].forEach((d, i) =>
    heater.add(at(ringY(`heater-rib-${i}`, 0.069, 0.003, M.connector), -0.3, y - Rd - d, 0))
  );
  heater.add(at(cylY('heater-base', 0.04, 0.03, M.connector, 32, true), -0.3, y - Rd - 0.165, 0));
  heater.add(
    at(cylZ('heater-spigot', 0.016, 0.04, M.connector, 20, true), -0.3, y - Rd - 0.11, 0.08)
  );
  heater.add(
    tube(
      'heater-cable',
      [
        [-0.3, y - Rd - 0.11, 0.1],
        [-0.25, y - Rd - 0.16, 0.14],
        [-0.12, 0.17, 0.16],
      ],
      0.006,
      M.rubber
    )
  );

  const mixer = part(
    'mixer',
    'Mixing pipe & urea-less injector',
    'Short mixing pipe with a top temperature sensor and a small black low-pressure urea-less injector angled at 45° into the gas.',
    [0, 0.5, 0.4]
  );
  mixer.add(at(cylX('mixer-pipe', Rp, 0.15, M.stainless, 32), -0.025, y, 0));
  [-0.1, 0.05].forEach((x, i) =>
    mixer.add(at(ring(`mixer-weld-${i}`, Rp + 0.002, 0.004, M.heatTint), x, y, 0))
  );
  probeSensor(mixer, 'mixer-temp', -0.03, y + Rp, 0, new THREE.Vector3(0, 1, 0), M, 1.1);
  const injDir = new THREE.Vector3(0.7, -0.7, 0.18).normalize();
  const injBoss = mesh(
    'hc-injector-boss',
    new THREE.CylinderGeometry(0.02, 0.022, 0.06, 20),
    M.stainless
  );
  injBoss.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), injDir);
  mixer.add(at(injBoss, 0.0 + injDir.x * 0.06, y + injDir.y * 0.06, injDir.z * 0.06));
  probeSensor(
    mixer,
    'hc-injector',
    0.0 + injDir.x * 0.085,
    y + injDir.y * 0.085,
    injDir.z * 0.085,
    injDir,
    M,
    1.3
  );
  mixer.add(
    tube(
      'hc-fuel-line',
      [
        [injDir.x * 0.2, y + injDir.y * 0.2, injDir.z * 0.2],
        [0.17, y - 0.24, 0.08],
        [0.2, 0.17, 0.1],
      ],
      0.005,
      M.stainless
    )
  );

  const scr = part(
    'hc-scr',
    'Urea-less SCR canister',
    'Stainless canister with long conical ends where NOx is reduced with no urea tank.',
    [0, 0.65, 0]
  );
  scr.add(
    at(
      latheX(
        'scr-cone-in',
        [
          [Rp, 0],
          [0.07, 0.03],
          [0.13, 0.1],
          [Rs, 0.15],
        ],
        M.stainless
      ),
      0.05,
      y,
      0
    )
  );
  scr.add(at(cylX('scr-shell', Rs, 0.32, M.stainless, 56), 0.36, y, 0));
  [0.21, 0.51, 0.27].forEach((x, i) =>
    scr.add(
      at(ring(`scr-tint-${i}`, Rs + 0.003, 0.004, i === 2 ? M.heatBlue : M.heatTint), x, y, 0)
    )
  );
  scr.add(
    at(
      latheX(
        'scr-cone-out',
        [
          [Rs, 0],
          [0.14, 0.03],
          [0.08, 0.07],
          [Rp, 0.09],
        ],
        M.stainless
      ),
      0.52,
      y,
      0
    )
  );
  scr.add(at(decal('scr-plate', 0.16, 0.05, M.plateScr), 0.36, y, Rs + 0.002));
  const scrCore = part(
    'scr-core',
    'Urea-less SCR substrate',
    'Catalyst bricks that run urea-free.',
    [0, 0, 0.7]
  );
  scrCore.add(at(cylX('scr-substrate', Rs - 0.02, 0.28, M.scrSubstrate, 48), 0.36, y, 0));
  scrCore.add(at(matBand('scr-mat', Rs - 0.008, 0.28, M), 0.36, y, 0));

  const outlet = part(
    'outlet',
    'Outlet & flange',
    'Outlet pipe and four-bolt flange.',
    [0.5, 0, 0]
  );
  outlet.add(at(cylX('outlet-pipe', Rp, 0.1, M.stainless, 32), 0.64, y, 0));
  outlet.add(at(ring('outlet-weld', Rp + 0.002, 0.004, M.heatTint), 0.61, y, 0));
  fourBoltFlange(outlet, 'outlet-flange', 0.7, y, 0.095, 0.045, M);

  const sensors = part(
    'sensors',
    'NOx, O₂ & temperature sensors',
    'A black NOx sensor and an O₂ sensor on the outlet and a temperature sensor at the inlet feed the controller.',
    [0, 0.9, 0.4]
  );
  probeSensor(sensors, 'inlet-temp', -0.64, y + Rp, 0, new THREE.Vector3(0, 1, 0.15), M, 1.2);
  probeSensor(sensors, 'inlet-low', -0.6, y - Rp, 0.02, new THREE.Vector3(0.2, -1, 0.3), M, 1);
  probeSensor(sensors, 'nox', 0.57, y + 0.1, 0, new THREE.Vector3(0.3, 1, 0), M, 1.3);
  probeSensor(sensors, 'o2', 0.66, y, Rp, new THREE.Vector3(0, 0, 1), M, 1.1);
  probeSensor(sensors, 'outlet-low', 0.6, y - 0.08, 0.02, new THREE.Vector3(0.2, -1, 0.2), M, 1);

  const ecu = part(
    'controller',
    'Urea-less SCR controller',
    'Small black finned control box on the frame that times the reductant dose from the NOx and temperature readings.',
    [0, -0.1, 0.5]
  );
  finnedBox(ecu, 'ecu', 0.18, 0.13, 0.03, 0.22, 0.12, M);
  ecu.add(
    tube(
      'ecu-harness',
      [
        [0.06, 0.145, 0.03],
        [0.0, 0.15, 0.1],
        [-0.12, 0.16, 0.14],
      ],
      0.006,
      M.rubber
    )
  );
  ecu.add(
    tube(
      'ecu-harness-b',
      [
        [0.3, 0.145, 0.03],
        [0.36, 0.17, 0.08],
        [0.55, 0.3, 0.06],
        [0.6, y - 0.12, 0.03],
      ],
      0.005,
      M.rubber
    )
  );

  const built = finish(root, [
    frame,
    inlet,
    doc,
    docCore,
    heater,
    mixer,
    scr,
    scrCore,
    outlet,
    sensors,
    ecu,
  ]);
  built.flow = {
    xray: ['inlet', 'doc', 'mixer', 'hc-scr', 'outlet'],
    xrayCore: ['doc-core', 'scr-core'],
    note: 'Exhaust is warmed in the DOC, is conditioned in the mixing pipe and leaves the urea-less SCR with its NOx reduced to nitrogen, with no urea needed.',
    streams: [
      {
        mode: 'exhaust',
        count: 700,
        fine: true,
        points: [
          [-0.95, y, 0],
          [-0.7, y, 0],
          [-0.5, y, 0],
          [-0.44, y, 0],
          [-0.16, y, 0],
          [-0.08, y, 0],
          [0.05, y, 0],
          [0.2, y, 0],
          [0.52, y, 0],
          [0.62, y, 0],
          [0.95, y + 0.03, 0],
        ],
        radii: [0.04, 0.04, 0.05, 0.13, 0.13, 0.045, 0.045, 0.15, 0.15, 0.045, 0.08],
        oxidise: 4,
        dose: 5,
        reduce: 8,
      },
    ],
  };
  return built;
}

function liftEye(
  grp: THREE.Group,
  key: string,
  x: number,
  y: number,
  z: number,
  M: MaterialSet,
  r = 0.018
) {
  grp.add(at(cylY(`${key}-base`, r * 0.9, r * 0.5, M.stainless, 16, true), x, y + r * 0.25, z));
  grp.add(at(cylY(`${key}-shank`, r * 0.35, r * 0.6, M.stainless, 12, true), x, y + r * 0.75, z));
  const eye = mesh(`${key}-eye`, new THREE.TorusGeometry(r, r * 0.28, 10, 24), M.stainless, true);
  grp.add(at(eye, x, y + r * 2.1, z));
}

function stampStrip(
  grp: THREE.Group,
  key: string,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  z: number,
  w: number,
  mat: THREE.Material,
  axisFace: 'z' | 'x' = 'z'
) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const s = rbox(key, len, w, 0.006, Math.min(w / 2 - 0.0005, 0.004), mat, true);
  s.rotation.z = Math.atan2(y1 - y0, x1 - x0);
  if (axisFace === 'x') {
    const g = new THREE.Group();
    g.add(s);
    g.rotation.y = Math.PI / 2;
    g.position.set(z, (y0 + y1) / 2, (x0 + x1) / 2);
    grp.add(g);
    return;
  }
  grp.add(at(s, (x0 + x1) / 2, (y0 + y1) / 2, z));
}

export function createCscr(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'mx-cscr';
  const L = 0.7;
  const H = 0.38;
  const D = 0.42;
  const y0 = 0.06;
  const yc = y0 + H / 2;

  const housing = part(
    'housing',
    'Stamped stainless housing',
    'Box-shaped brushed stainless housing with rounded edges, a seam flange and a stamped X stiffening pattern that keeps the panels quiet.',
    [0, 0.5, 0]
  );
  housing.add(at(rbox('housing-shell', L, H, D, 0.06, M.stainless), 0, yc, 0));
  housing.add(at(brandPlate('housing-brand-plate', 0.14, M), 0.21, yc, D / 2 + 0.0075));
  [-1, 1].forEach((s) => {
    housing.add(
      at(
        rbox(`housing-seam-${s}`, 0.012, H + 0.012, D + 0.012, 0.064, M.stainless),
        s * (L / 2 - 0.035),
        yc,
        0
      )
    );
    [-1, 1].forEach((f) => {
      const fz = f * (D / 2 + 0.003);
      stampStrip(
        housing,
        `x-a-${s}-${f}`,
        -0.14,
        yc - 0.12,
        0.14,
        yc + 0.12,
        fz,
        0.026,
        M.stainless
      );
      stampStrip(
        housing,
        `x-b-${s}-${f}`,
        -0.14,
        yc + 0.12,
        0.14,
        yc - 0.12,
        fz,
        0.026,
        M.stainless
      );
      stampStrip(
        housing,
        `tri-top-${s}-${f}`,
        -0.1,
        yc + 0.135,
        0.1,
        yc + 0.135,
        fz,
        0.02,
        M.stainless
      );
      stampStrip(
        housing,
        `tri-bot-${s}-${f}`,
        -0.1,
        yc - 0.135,
        0.1,
        yc - 0.135,
        fz,
        0.02,
        M.stainless
      );
      stampStrip(
        housing,
        `tri-l-${s}-${f}`,
        -0.165,
        yc - 0.09,
        -0.165,
        yc + 0.09,
        fz,
        0.02,
        M.stainless
      );
      stampStrip(
        housing,
        `tri-r-${s}-${f}`,
        0.165,
        yc - 0.09,
        0.165,
        yc + 0.09,
        fz,
        0.02,
        M.stainless
      );
      [0.235, 0.275].forEach((x, k) =>
        stampStrip(
          housing,
          `end-rib-${s}-${f}-${k}`,
          s * x,
          yc - 0.12,
          s * x,
          yc + 0.12,
          fz,
          0.022,
          M.stainless
        )
      );
    });
  });
  for (let i = 0; i < 2; i++)
    housing.add(
      at(
        box(`weld-tack-${i}`, 0.012, 0.004, 0.006, M.heatTint, true),
        -0.05 + i * 0.1,
        y0 + 0.002,
        D / 2 - 0.01
      )
    );

  const ports = part(
    'ports',
    'Inlet & outlet pipes',
    'Round inlet and outlet pipes welded into opposite ends, with heat-tinted weld beads.',
    [0, 0, 0]
  );
  [-1, 1].forEach((s) => {
    const x = s * (L / 2 + 0.05);
    const pipe = mesh(
      `pipe-${s}`,
      new THREE.CylinderGeometry(0.06, 0.06, 0.12, 48, 1, true),
      M.stainless
    );
    pipe.rotation.z = Math.PI / 2;
    ports.add(at(pipe, x, yc - 0.02, 0));
    ports.add(
      at(ring(`pipe-lip-${s}`, 0.06, 0.003, M.stainless), s * (L / 2 + 0.11), yc - 0.02, 0)
    );
    ports.add(
      at(cylX(`pipe-inner-${s}`, 0.057, 0.1, M.enclosureDark, 32, true), x - s * 0.02, yc - 0.02, 0)
    );
    ports.add(
      at(ring(`pipe-weld-${s}`, 0.062, 0.005, M.heatTint), s * (L / 2 + 0.002), yc - 0.02, 0)
    );
  });

  const core = part(
    'catalyst',
    'SCR catalyst core',
    'SCR brick with an ammonia-slip layer packed inside the box.',
    [0, 0, 0.6]
  );
  core.add(at(box('core-brick', L - 0.18, H - 0.08, D - 0.08, M.scrSubstrate), 0, yc, 0));

  const top = part(
    'top-fittings',
    'Injector boss, heat shield & lifting eyes',
    'Perforated stamped heat shield round the injector boss on top, two lifting eyes and a hex service plug.',
    [0, 0.35, 0]
  );
  const ty = y0 + H;
  top.add(
    at(rbox('shield-pad', 0.24, 0.012, 0.16, 0.03, M.perforatedFine), -0.02, ty + 0.004, -0.04)
  );
  top.add(
    at(
      rbox('shield-dome', 0.12, 0.024, 0.1, 0.03, M.perforatedFine, true),
      -0.02,
      ty + 0.012,
      -0.04
    )
  );
  liftEye(top, 'eye-l', -0.26, ty, -0.1, M);
  liftEye(top, 'eye-r', 0.28, ty, -0.08, M);
  top.add(at(cylY('plug-base', 0.022, 0.01, M.stainless, 16, true), -0.2, ty + 0.005, 0.02));
  hexNut(top, 'plug-hex', 0.018, 0.016, M, 'y', -0.2, ty + 0.018, 0.02);
  top.add(at(cylY('plug-stem', 0.009, 0.014, M.stainless, 12, true), -0.2, ty + 0.032, 0.02));

  const inj = part(
    'injector',
    'Urea injector',
    'Small black solenoid injector on a stainless boss near the inlet, with an angled two-pin connector.',
    [0, 0.5, -0.2]
  );
  inj.add(at(cylY('inj-boss', 0.02, 0.02, M.stainless, 6, true), -0.02, ty + 0.03, -0.04));
  inj.add(at(cylY('inj-body', 0.016, 0.07, M.connector, 20), -0.02, ty + 0.075, -0.04));
  inj.add(at(cylY('inj-collar', 0.019, 0.01, M.connector, 20, true), -0.02, ty + 0.05, -0.04));
  const plugA = rbox('inj-plug', 0.04, 0.022, 0.024, 0.005, M.connector, true);
  plugA.rotation.z = 0.5;
  inj.add(at(plugA, -0.05, ty + 0.1, -0.04));
  inj.add(at(cylY('inj-cap', 0.009, 0.02, M.connector, 12, true), -0.02, ty + 0.12, -0.04));
  inj.add(at(cylY('inj-port', 0.006, 0.012, M.stainless, 12, true), 0.0, ty + 0.11, -0.04));

  const sensors = part(
    'sensors',
    'NOx & temperature sensors',
    'One black NOx sensor and two temperature sensors on top, with braided leads looping to the controller.',
    [0, 0.6, 0.2]
  );
  probeSensor(sensors, 'nox', 0.14, ty, -0.05, new THREE.Vector3(0, 1, 0), M, 1.5);
  probeSensor(sensors, 'temp-in', -0.13, ty, -0.08, new THREE.Vector3(0.15, 1, 0), M, 1.1);
  probeSensor(sensors, 'temp-mid', 0.02, ty, 0.05, new THREE.Vector3(0, 1, 0.15), M, 1.0);
  sensors.add(
    tube(
      'lead-a',
      [
        [-0.12, ty + 0.12, -0.08],
        [-0.16, ty + 0.18, -0.06],
        [-0.26, ty + 0.13, -0.02],
        [-0.3, ty + 0.03, 0.02],
      ],
      0.004,
      M.rubber
    )
  );
  sensors.add(
    tube(
      'lead-b',
      [
        [0.03, ty + 0.11, 0.05],
        [0.08, ty + 0.17, 0.02],
        [0.12, ty + 0.16, -0.02],
      ],
      0.004,
      M.rubber
    )
  );
  sensors.add(
    tube(
      'lead-c',
      [
        [-0.02, ty + 0.13, -0.04],
        [0.02, ty + 0.2, -0.06],
        [0.09, ty + 0.19, -0.07],
        [0.13, ty + 0.15, -0.06],
      ],
      0.004,
      M.rubber
    )
  );

  const straps = part(
    'straps',
    'Mounting straps',
    'Two royal-blue powder-coated steel straps wrap the housing and end in bolt-down feet.',
    [0, -0.25, 0]
  );
  [-0.17, 0.17].forEach((x, i) => {
    straps.add(at(box(`strap-top-${i}`, 0.05, 0.006, D + 0.012, M.brand), x, ty + 0.003, 0));
    [-1, 1].forEach((s) => {
      straps.add(
        at(
          box(`strap-side-${i}-${s}`, 0.05, H - 0.03, 0.006, M.brand),
          x,
          yc - 0.015,
          s * (D / 2 + 0.003)
        )
      );
      const bend = mesh(
        `strap-bend-${i}-${s}`,
        new THREE.CylinderGeometry(
          0.03,
          0.03,
          0.05,
          16,
          1,
          true,
          s > 0 ? 0 : Math.PI / 2,
          Math.PI / 2
        ),
        M.brand,
        true
      );
      bend.rotation.z = Math.PI / 2;
      straps.add(at(bend, x, ty - 0.03, s * (D / 2 - 0.027)));
      straps.add(
        at(
          box(`strap-leg-${i}-${s}`, 0.05, y0 + 0.01, 0.006, M.brand),
          x,
          (y0 + 0.01) / 2,
          s * (D / 2 + 0.003)
        )
      );
      [-1, 1].forEach((t) => {
        const gus = box(`strap-gusset-${i}-${s}-${t}`, 0.006, 0.05, 0.04, M.brand, true);
        straps.add(at(gus, x + t * 0.022, 0.03, s * (D / 2 + 0.022)));
      });
      straps.add(
        at(box(`strap-foot-${i}-${s}`, 0.07, 0.008, 0.07, M.brand), x, 0.004, s * (D / 2 + 0.035))
      );
      straps.add(
        at(
          cylY(`strap-hole-${i}-${s}`, 0.007, 0.009, M.enclosureDark, 12, true),
          x,
          0.004,
          s * (D / 2 + 0.05)
        )
      );
    });
  });

  const built = finish(root, [housing, ports, core, top, inj, sensors, straps]);
  built.flow = {
    xray: ['housing', 'ports'],
    xrayCore: ['catalyst'],
    note: 'Exhaust enters one end, takes a fine AUS 32 spray under the heat shield and leaves the other end with its NOx turned into nitrogen and water.',
    streams: [
      {
        mode: 'exhaust',
        count: 500,
        fine: true,
        points: [
          [-0.7, yc - 0.02, 0],
          [-0.41, yc - 0.02, 0],
          [-0.26, yc, 0],
          [0, yc, 0],
          [0.26, yc, 0],
          [0.41, yc - 0.02, 0],
          [0.7, yc - 0.02, 0],
        ],
        radii: [0.04, 0.05, 0.14, 0.15, 0.14, 0.05, 0.07],
        dose: 2,
        reduce: 4,
      },
    ],
  };
  return built;
}

function gateValveX(
  grp: THREE.Group,
  key: string,
  x: number,
  y: number,
  z: number,
  r: number,
  M: MaterialSet
) {
  grp.add(at(cylX(`${key}-body`, r * 1.15, r * 2.2, M.castIron, 24), x, y, z));
  [-1, 1].forEach((s) => {
    grp.add(
      at(cylX(`${key}-flange-${s}`, r * 1.7, r * 0.3, M.castIron, 32), x + s * r * 1.2, y, z)
    );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      grp.add(
        at(
          cylX(`${key}-bolt-${s}-${i}`, r * 0.12, r * 0.5, M.steel, 6, true),
          x + s * r * 1.2,
          y + Math.sin(a) * r * 1.4,
          z + Math.cos(a) * r * 1.4
        )
      );
    }
  });
  grp.add(at(cylY(`${key}-bonnet`, r * 0.8, r * 1.4, M.castIron, 20), x, y + r * 1.5, z));
  grp.add(
    at(cylY(`${key}-bonnet-flange`, r * 1.05, r * 0.2, M.castIron, 20, true), x, y + r * 2.25, z)
  );
  [-1, 1].forEach((s) =>
    grp.add(
      at(
        box(`${key}-yoke-${s}`, r * 0.18, r * 1.4, r * 0.3, M.castIron, true),
        x + s * r * 0.5,
        y + r * 3.0,
        z
      )
    )
  );
  grp.add(
    at(box(`${key}-yoke-top`, r * 1.2, r * 0.22, r * 0.4, M.castIron, true), x, y + r * 3.7, z)
  );
  grp.add(at(cylY(`${key}-stem`, r * 0.1, r * 2.4, M.stainless, 10, true), x, y + r * 3.4, z));
  const wheel = mesh(
    `${key}-wheel`,
    new THREE.TorusGeometry(r * 1.1, r * 0.08, 8, 32),
    M.castIron,
    true
  );
  wheel.rotation.x = Math.PI / 2;
  grp.add(at(wheel, x, y + r * 4.3, z));
  for (let i = 0; i < 3; i++) {
    const sp = box(`${key}-spoke-${i}`, r * 2.1, r * 0.08, r * 0.1, M.castIron, true);
    sp.rotation.y = (i * Math.PI) / 3;
    grp.add(at(sp, x, y + r * 4.3, z));
  }
  grp.add(
    at(cylY(`${key}-wheel-hub`, r * 0.22, r * 0.25, M.castIron, 12, true), x, y + r * 4.3, z)
  );
}

function nozzle(
  grp: THREE.Group,
  key: string,
  base: THREE.Vector3,
  dir: THREE.Vector3,
  len: number,
  r: number,
  mat: THREE.Material,
  M: MaterialSet,
  open: boolean,
  bolts = 12
) {
  const g = new THREE.Group();
  g.add(at(cylY(`${key}-neck`, r, len, mat, 40), 0, len / 2, 0));
  g.add(at(cylY(`${key}-flange`, r * 1.45, r * 0.22, mat, 48), 0, len, 0));
  g.add(at(ringY(`${key}-weld`, r + 0.004, 0.006, M.steel), 0, 0.02, 0));
  if (open) {
    g.add(
      at(cylY(`${key}-bore`, r * 0.88, r * 0.24, M.enclosureDark, 40, true), 0, len + 0.002, 0)
    );
    g.add(at(ringY(`${key}-gasket`, r * 0.93, r * 0.04, M.rubber), 0, len + r * 0.11, 0));
  } else {
    g.add(at(cylY(`${key}-blind`, r * 1.42, r * 0.16, mat, 48), 0, len + r * 0.19, 0));
    g.add(at(ringY(`${key}-blind-edge`, r * 1.42, 0.004, M.steel), 0, len + r * 0.27, 0));
  }
  for (let i = 0; i < bolts; i++) {
    const a = (i / bolts) * Math.PI * 2;
    g.add(
      at(
        cylY(`${key}-bolt-${i}`, r * 0.07, r * 0.55, M.stainless, 6, true),
        Math.cos(a) * r * 1.22,
        len + r * 0.1,
        Math.sin(a) * r * 1.22
      )
    );
    g.add(
      at(
        cylY(`${key}-nut-${i}`, r * 0.1, r * 0.08, M.stainless, 6, true),
        Math.cos(a) * r * 1.22,
        len + r * 0.33,
        Math.sin(a) * r * 1.22
      )
    );
  }
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  g.position.copy(base);
  grp.add(g);
}

function manholeZ(
  grp: THREE.Group,
  key: string,
  x: number,
  y: number,
  zFace: number,
  r: number,
  mat: THREE.Material,
  M: MaterialSet
) {
  nozzle(
    grp,
    key,
    new THREE.Vector3(x, y, zFace - 0.06),
    new THREE.Vector3(0, 0, 1),
    0.14,
    r,
    mat,
    M,
    false,
    16
  );
  [-1, 1].forEach((s) => {
    grp.add(
      at(
        cylX(`${key}-handle-${s}`, 0.008, 0.08, M.stainless, 10, true),
        x + s * r * 0.55,
        y,
        zFace + 0.08 + r * 0.32 + 0.03
      )
    );
    [-1, 1].forEach((t) =>
      grp.add(
        at(
          cylZ(`${key}-handle-post-${s}-${t}`, 0.007, 0.03, M.stainless, 10, true),
          x + s * r * 0.55 + t * 0.035,
          y,
          zFace + 0.08 + r * 0.32 + 0.015
        )
      )
    );
  });
  grp.add(
    at(cylZ(`${key}-davit-pin`, 0.012, 0.05, M.stainless, 12, true), x + r * 1.45, y, zFace + 0.06)
  );
}

export function createNonoxHp(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'nonox-hp';
  const g = M.marineLight;
  const R = 0.8;
  const y0 = 0.82;
  const Hs = 1.68;
  const y1 = y0 + Hs;
  const band = y0 + Hs * 0.62;

  const legs = part(
    'legs',
    'Support legs',
    'Four box-section steel legs welded to the lower shell, with base plates and anchor bolts.',
    [0, -0.3, 0]
  );
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const lx = Math.cos(a) * (R - 0.06);
    const lz = Math.sin(a) * (R - 0.06);
    const h = y0 + 0.25;
    legs.add(at(box(`leg-${i}`, 0.12, h, 0.12, g), lx, h / 2, lz));
    legs.add(at(box(`leg-plate-${i}`, 0.26, 0.02, 0.26, g), lx, 0.01, lz));
    [-1, 1].forEach((s) =>
      [-1, 1].forEach((t) =>
        legs.add(
          at(
            cylY(`leg-anchor-${i}-${s}-${t}`, 0.012, 0.03, M.steel, 6, true),
            lx + s * 0.09,
            0.03,
            lz + t * 0.09
          )
        )
      )
    );
    const pad = box(`leg-pad-${i}`, 0.22, 0.36, 0.02, g, true);
    pad.rotation.y = -a + Math.PI / 2;
    legs.add(at(pad, Math.cos(a) * (R + 0.006), y0 + 0.08, Math.sin(a) * (R + 0.006)));
  }

  const vessel = part(
    'vessel',
    'Reactor vessel',
    'High-pressure reactor before the turbocharger: a 1.6 m diameter, 2.8 m tall light-grey pressure vessel with domed heads and a bolted body flange so the top section lifts off for catalyst change.',
    [0, 0.6, 0]
  );
  vessel.add(at(cylY('shell-lower', R, band - y0, g, 72), 0, (y0 + band) / 2, 0));
  vessel.add(at(cylY('shell-upper', R, y1 - band, g, 72), 0, (band + y1) / 2, 0));
  const domeB = mesh(
    'dome-bottom',
    new THREE.SphereGeometry(R, 64, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    g
  );
  domeB.scale.y = 0.4;
  vessel.add(at(domeB, 0, y0, 0));
  const domeT = mesh(
    'dome-top',
    new THREE.SphereGeometry(R, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2),
    g
  );
  domeT.scale.y = 0.42;
  vessel.add(at(domeT, 0, y1, 0));
  [y0, y1].forEach((yy, i) =>
    vessel.add(at(ringY(`head-weld-${i}`, R + 0.003, 0.006, M.steel), 0, yy, 0))
  );
  vessel.add(at(cylY('body-flange-a', R + 0.07, 0.045, g, 72), 0, band - 0.024, 0));
  vessel.add(at(cylY('body-flange-b', R + 0.07, 0.045, g, 72), 0, band + 0.024, 0));
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    vessel.add(
      at(
        cylY(`body-bolt-${i}`, 0.011, 0.14, M.stainless, 6, true),
        Math.cos(a) * (R + 0.045),
        band,
        Math.sin(a) * (R + 0.045)
      )
    );
    vessel.add(
      at(
        cylY(`body-nut-${i}`, 0.017, 0.018, M.stainless, 6, true),
        Math.cos(a) * (R + 0.045),
        band + 0.06,
        Math.sin(a) * (R + 0.045)
      )
    );
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const lugP = box(`top-lug-${i}`, 0.1, 0.07, 0.02, g, true);
    lugP.rotation.y = -a;
    const rr = R * 0.62;
    vessel.add(at(lugP, Math.cos(a) * rr, y1 + 0.27, Math.sin(a) * rr));
    const hole = mesh(
      `top-lug-hole-${i}`,
      new THREE.TorusGeometry(0.018, 0.006, 8, 16),
      M.steel,
      true
    );
    hole.rotation.y = -a;
    vessel.add(at(hole, Math.cos(a) * rr, y1 + 0.3, Math.sin(a) * rr));
  }
  nozzle(
    vessel,
    'top-vent',
    new THREE.Vector3(0, y1 + 0.3, 0),
    new THREE.Vector3(0, 1, 0),
    0.06,
    0.08,
    g,
    M,
    false,
    8
  );
  nozzle(
    vessel,
    'drain',
    new THREE.Vector3(0, y0 - 0.3, 0),
    new THREE.Vector3(0, -1, 0),
    0.06,
    0.05,
    g,
    M,
    false,
    6
  );
  vessel.add(at(decal('vessel-plate', 0.3, 0.1, M.plateScr), -0.42, y0 + 0.3, R * 0.88));
  vessel.children[vessel.children.length - 1].rotation.y = -0.5;

  const catalyst = part(
    'catalyst',
    'Catalyst bed',
    'Stacked honeycomb SCR elements in the shell, designed for the high pressure and temperature ahead of the turbocharger on HFO and MGO.',
    [0, 0, 1.6]
  );
  [band - 0.45, band + 0.25].forEach((yy, k) => {
    catalyst.add(at(cylY(`bed-${k}`, R - 0.06, 0.5, M.scrSubstrate, 48), 0, yy, 0));
    catalyst.add(at(cylY(`bed-grid-${k}`, R - 0.05, 0.025, M.steel, 48, true), 0, yy - 0.27, 0));
  });

  const nozzles = part(
    'nozzles',
    'Inlet, outlet & manholes',
    'Large inlet nozzle low on the front, outlet and bypass nozzles at the top and two round bolted manholes for catalyst inspection.',
    [0, 0, 0.7]
  );
  nozzle(
    nozzles,
    'outlet',
    new THREE.Vector3(-R + 0.05, y1 - 0.25, 0),
    new THREE.Vector3(-1, 0, 0),
    0.2,
    0.17,
    g,
    M,
    true,
    12
  );
  nozzle(
    nozzles,
    'bypass-out',
    new THREE.Vector3(R - 0.05, y1 - 0.25, 0),
    new THREE.Vector3(1, 0, 0),
    0.2,
    0.15,
    g,
    M,
    false,
    12
  );
  nozzle(
    nozzles,
    'inlet',
    new THREE.Vector3(0.18, y0 + 0.2, R - 0.06),
    new THREE.Vector3(0, 0, 1),
    0.22,
    0.17,
    g,
    M,
    true,
    12
  );
  manholeZ(nozzles, 'manhole-upper', 0.18, y1 - 0.36, R, 0.2, g, M);
  manholeZ(nozzles, 'manhole-lower', 0.18, band - 0.38, R, 0.2, g, M);
  [y1 - 0.25, band - 0.3, y0 + 0.25].forEach((yy, i) =>
    nozzle(
      nozzles,
      `side-port-${i}`,
      new THREE.Vector3(0, yy, -R + 0.05),
      new THREE.Vector3(0, 0, -1),
      0.12,
      0.09,
      g,
      M,
      false,
      8
    )
  );
  nozzle(
    nozzles,
    'soot-port-a',
    new THREE.Vector3(R * 0.7, band - 0.15, R * 0.7 - 0.04),
    new THREE.Vector3(0.7, 0, 0.7),
    0.1,
    0.07,
    g,
    M,
    false,
    8
  );
  nozzle(
    nozzles,
    'soot-port-b',
    new THREE.Vector3(-R * 0.7, band + 0.25, R * 0.7 - 0.04),
    new THREE.Vector3(-0.7, 0, 0.7),
    0.1,
    0.07,
    g,
    M,
    false,
    8
  );

  const injection = part(
    'injection',
    'Injection line & gate valve',
    'Side nozzle with a cast gate valve, a black injector coupling and a stainless pipe that drops to the deck, where AUS 32 is injected into the inlet gas.',
    [-0.6, 0, 0]
  );
  const iy = y0 + 0.12;
  nozzle(
    injection,
    'inj-nozzle',
    new THREE.Vector3(-R + 0.05, iy, 0),
    new THREE.Vector3(-1, 0, 0),
    0.16,
    0.08,
    g,
    M,
    false,
    8
  );
  gateValveX(injection, 'gate', -R - 0.3, iy, 0, 0.07, M);
  injection.add(at(cylX('inj-spool', 0.05, 0.16, M.stainless, 24), -R - 0.5, iy, 0));
  injection.add(at(cylX('inj-coupling', 0.065, 0.13, M.connector, 24), -R - 0.64, iy, 0));
  [-1, 1].forEach((s) =>
    injection.add(
      at(ring(`inj-coupling-band-${s}`, 0.066, 0.005, M.stainless), -R - 0.64 + s * 0.05, iy, 0)
    )
  );
  injection.add(
    tube(
      'inj-drop',
      [
        [-R - 0.7, iy, 0],
        [-R - 0.85, iy, 0],
        [-R - 0.93, iy - 0.08, 0],
        [-R - 0.93, 0.03, 0],
      ],
      0.035,
      M.stainless,
      false
    )
  );
  injection.add(at(box('inj-drop-plate', 0.14, 0.02, 0.14, M.stainless, true), -R - 0.93, 0.01, 0));

  const platform = part(
    'platform',
    'Platform & handrail',
    'Grated service platform at body-flange height with yellow handrails and diagonal braces, for manhole and soot-blower access.',
    [0.7, 0, 0]
  );
  const py = band - 0.32;
  const px0 = R - 0.1;
  const pw = 0.62;
  const pd = 0.9;
  platform.add(at(box('platform-grating', pw, 0.04, pd, M.galvanised), px0 + pw / 2, py, 0.15));
  for (let i = 0; i < 9; i++)
    platform.add(
      at(
        box(`grating-bar-${i}`, pw - 0.02, 0.006, 0.01, M.steel, true),
        px0 + pw / 2,
        py + 0.023,
        0.15 - pd / 2 + 0.05 + i * ((pd - 0.1) / 8)
      )
    );
  platform.add(
    at(box('platform-edge-out', 0.06, 0.08, pd, M.galvanised, true), px0 + pw, py - 0.02, 0.15)
  );
  [-1, 1].forEach((s) => {
    const zz = 0.15 + s * (pd / 2 - 0.03);
    const brace = box(`platform-brace-${s}`, 0.05, 0.75, 0.05, g);
    brace.rotation.z = 0.62;
    platform.add(at(brace, px0 + pw * 0.42, py - 0.32, zz));
    platform.add(at(box(`platform-post-out-${s}`, 0.06, py, 0.06, g), px0 + pw - 0.04, py / 2, zz));
  });
  const railY = [py + 0.5, py + 0.95];
  const posts: [number, number][] = [
    [px0 + pw - 0.03, 0.15 - pd / 2 + 0.03],
    [px0 + pw - 0.03, 0.15 + pd / 2 - 0.03],
    [px0 + 0.1, 0.15 + pd / 2 - 0.03],
    [px0 + pw - 0.03, 0.15],
  ];
  posts.forEach(([x, z], i) =>
    platform.add(at(cylY(`rail-post-${i}`, 0.022, 1.0, M.safetyYellow, 12), x, py + 0.5, z))
  );
  railY.forEach((ry, k) => {
    platform.add(
      at(
        cylZ(`rail-side-${k}`, 0.02, pd - 0.06, M.safetyYellow, 12, false),
        px0 + pw - 0.03,
        ry,
        0.15
      )
    );
    platform.add(
      at(
        cylX(`rail-back-${k}`, 0.02, pw - 0.13, M.safetyYellow, 12, false),
        px0 + 0.1 + (pw - 0.13) / 2,
        ry,
        0.15 + pd / 2 - 0.03
      )
    );
  });
  platform.add(
    at(
      box('toe-board', pw, 0.1, 0.012, M.safetyYellow, true),
      px0 + pw / 2,
      py + 0.07,
      0.15 + pd / 2 - 0.01
    )
  );

  const ladder = part(
    'ladder',
    'Access ladder',
    'Steel ladder from the deck to the platform with round rungs.',
    [1.0, 0, 0]
  );
  const lx = px0 + pw * 0.45;
  const lz = 0.15 - pd / 2 - 0.02;
  [-1, 1].forEach((s) =>
    ladder.add(
      at(box(`ladder-rail-${s}`, 0.05, py + 0.06, 0.02, g), lx + s * 0.2, (py + 0.06) / 2, lz)
    )
  );
  const nR = Math.floor(py / 0.28);
  for (let i = 1; i <= nR; i++)
    ladder.add(at(cylX(`ladder-rung-${i}`, 0.014, 0.4, M.galvanised, 10, true), lx, i * 0.28, lz));

  const built = finish(root, [legs, vessel, catalyst, nozzles, injection, platform, ladder]);
  built.focusY = 1.35;
  built.flow = {
    xray: ['vessel', 'nozzles'],
    xrayCore: ['catalyst'],
    note: 'Hot exhaust from the 2-stroke engine takes an AUS 32 spray, enters low in the vessel, rises through the catalyst bed and leaves at the top before the turbocharger.',
    streams: [
      {
        mode: 'exhaust',
        count: 1200,
        points: [
          [0.18, y0 + 0.2, R + 0.9],
          [0.18, y0 + 0.2, R + 0.2],
          [0.1, y0 + 0.25, 0.3],
          [0, y0 + 0.5, 0],
          [0, band - 0.2, 0],
          [0, band + 0.5, 0],
          [-0.3, y1 - 0.25, 0],
          [-R - 0.2, y1 - 0.25, 0],
          [-R - 1.0, y1 - 0.25, 0],
        ],
        radii: [0.12, 0.13, 0.35, 0.65, 0.68, 0.68, 0.3, 0.14, 0.24],
        dose: 1,
        reduce: 5,
      },
    ],
  };
  return built;
}

function cableCoil(
  grp: THREE.Group,
  key: string,
  x: number,
  y: number,
  z: number,
  r: number,
  turns: number,
  M: MaterialSet
) {
  for (let i = 0; i < turns; i++) {
    const t = mesh(
      `${key}-turn-${i}`,
      new THREE.TorusGeometry(r + i * 0.0035, 0.0032, 8, 48),
      M.rubber,
      true
    );
    t.rotation.x = Math.PI / 2;
    grp.add(at(t, x + i * 0.002, y + 0.0035 + i * 0.0045, z));
  }
}

function dsub(grp: THREE.Group, key: string, x: number, y: number, z: number, M: MaterialSet) {
  grp.add(at(rbox(`${key}-shell`, 0.05, 0.022, 0.006, 0.004, M.stainless, true), x, y, z));
  grp.add(
    at(rbox(`${key}-insert`, 0.036, 0.012, 0.008, 0.003, M.connector, true), x, y, z + 0.002)
  );
  for (let i = 0; i < 8; i++)
    grp.add(
      at(
        cylZ(`${key}-pin-${i}`, 0.0011, 0.004, M.copper, 6, true),
        x - 0.014 + (i % 4) * 0.009 + (i > 3 ? 0.0045 : 0),
        y + (i > 3 ? -0.003 : 0.003),
        z + 0.006
      )
    );
  [-1, 1].forEach((s) =>
    hexNut(grp, `${key}-jack-${s}`, 0.003, 0.006, M, 'z', x + s * 0.031, y, z + 0.002)
  );
}

export function createDatsat(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'datsat-set';
  const al = M.housing;

  const gateway = part(
    'gateway',
    'IoT gateway',
    'Black die-cast aluminium gateway with cooling fins, two stub antennas, status lights, two sealed connectors, a cable gland and slotted mounting flanges. It streams engine and aftertreatment data to the monitoring portal over 4G.',
    [-0.25, 0, 0]
  );
  const gx = -0.3;
  const gz = 0;
  const gw = 0.24;
  const gd = 0.16;
  const gh = 0.055;
  gateway.add(at(rbox('gw-body', gw, gh, gd, 0.008, al), gx, gh / 2 + 0.004, gz));
  const nf = 22;
  for (let i = 0; i < nf; i++)
    gateway.add(
      at(
        box(`gw-fin-${i}`, gw - 0.03, 0.012, 0.0028, al, true),
        gx,
        gh + 0.01,
        gz - gd / 2 + 0.012 + i * ((gd - 0.03) / (nf - 1))
      )
    );
  [-1, 1].forEach((s) => {
    gateway.add(
      at(
        rbox(`gw-flange-${s}`, 0.03, 0.006, gd - 0.02, 0.003, al),
        gx + s * (gw / 2 + 0.012),
        0.003,
        gz
      )
    );
    [-1, 1].forEach((t) =>
      gateway.add(
        at(
          rbox(`gw-slot-${s}-${t}`, 0.012, 0.007, 0.006, 0.0029, M.enclosureDark, true),
          gx + s * (gw / 2 + 0.016),
          0.003,
          gz + t * 0.05
        )
      )
    );
  });
  const fz = gz + gd / 2;
  const gwPlate = brandPlate('gw-brand-plate', 0.1, M);
  gwPlate.rotation.y = Math.PI;
  gateway.add(at(gwPlate, gx, gh / 2 + 0.004, gz - gd / 2 - 0.0015));
  [M.ledGreen, M.ledGreen, M.ledGreen, M.ledBlue, M.ledBlue].forEach((m, i) => {
    gateway.add(
      at(cylZ(`gw-led-${i}`, 0.0022, 0.003, m, 10, true), gx - 0.07 + i * 0.012, 0.042, fz + 0.001)
    );
    gateway.add(
      at(
        box(`gw-led-label-${i}`, 0.006, 0.0012, 0.0008, M.connectorGrey, true),
        gx - 0.07 + i * 0.012,
        0.048,
        fz + 0.0005
      )
    );
  });
  dsub(gateway, 'gw-dsub-a', gx - 0.055, 0.02, fz, M);
  dsub(gateway, 'gw-dsub-b', gx + 0.015, 0.02, fz, M);
  gateway.add(
    at(cylZ('gw-gland', 0.011, 0.014, M.connector, 6, true), gx + 0.085, 0.022, fz + 0.006)
  );
  gateway.add(
    at(cylZ('gw-gland-cap', 0.009, 0.01, M.connector, 20, true), gx + 0.085, 0.022, fz + 0.016)
  );
  [-1, 1].forEach((s) => {
    const ax = gx + s * 0.09;
    const az = gz - gd / 2 + 0.02;
    gateway.add(
      at(cylY(`gw-ant-base-${s}`, 0.008, 0.01, M.stainless, 6, true), ax, gh + 0.009, az)
    );
    gateway.add(
      at(cylY(`gw-ant-hinge-${s}`, 0.007, 0.012, M.connector, 16, true), ax, gh + 0.02, az)
    );
    gateway.add(at(cylY(`gw-ant-${s}`, 0.0065, 0.11, M.connector, 16), ax, gh + 0.08, az));
    const tip = mesh(
      `gw-ant-tip-${s}`,
      new THREE.SphereGeometry(0.0065, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      M.connector,
      true
    );
    gateway.add(at(tip, ax, gh + 0.135, az));
  });
  gateway.add(
    at(box('gw-din-clip', 0.06, 0.006, 0.035, M.connectorGrey, true), gx, 0.002, gz - 0.02)
  );

  const display = part(
    'display',
    'Rugged panel display',
    'Rugged panel display with a rubber-armoured bezel, a dark glass screen showing live exhaust flow, temperatures and alarms, and four rubber push buttons.',
    [0, 0.2, 0]
  );
  const dg = new THREE.Group();
  const dw = 0.3;
  const dh = 0.22;
  dg.add(rbox('disp-body', dw, dh, 0.045, 0.016, M.connector));
  dg.add(at(rbox('disp-bezel', dw - 0.016, dh - 0.016, 0.006, 0.012, M.housing), 0, 0, 0.024));
  dg.add(at(box('disp-screen', dw - 0.06, dh - 0.07, 0.003, M.datsatScreen), 0, 0.015, 0.028));
  dg.add(at(box('disp-glass-edge', dw - 0.05, dh - 0.06, 0.002, M.glass, true), 0, 0.015, 0.0265));
  for (let i = 0; i < 4; i++)
    dg.add(
      at(
        rbox(`disp-btn-${i}`, 0.034, 0.016, 0.008, 0.005, M.rubber, true),
        -0.075 + i * 0.05,
        -dh / 2 + 0.022,
        0.028
      )
    );
  [-1, 1].forEach((s) =>
    [-1, 1].forEach((t) =>
      dg.add(
        at(
          rbox(`disp-corner-${s}-${t}`, 0.03, 0.03, 0.05, 0.012, M.rubber, true),
          s * (dw / 2 - 0.012),
          t * (dh / 2 - 0.012),
          0
        )
      )
    )
  );
  dg.add(at(rbox('disp-mount', 0.08, 0.08, 0.02, 0.006, M.housing, true), 0, 0, -0.03));
  dg.rotation.x = -0.18;
  dg.position.set(0.05, dh / 2 + 0.03, 0);
  display.add(dg);
  display.add(at(rbox('disp-stand-foot', 0.16, 0.012, 0.11, 0.006, M.housing), 0.05, 0.006, -0.02));
  const neck = box('disp-stand-neck', 0.04, 0.09, 0.018, M.housing);
  neck.rotation.x = -0.35;
  display.add(at(neck, 0.05, 0.05, -0.05));

  const sensors = part(
    'sensors',
    'ΔP & temperature sensors',
    'Black differential-pressure sensor with two thin stainless tapping pipes, and a temperature probe on a coiled black braided cable.',
    [0.25, 0, 0]
  );
  const sx = 0.36;
  const sy = 0.07;
  sensors.add(at(rbox('dp-box', 0.06, 0.04, 0.05, 0.008, M.connector), sx, sy, 0.03));
  [-1, 1].forEach((s) =>
    [-1, 1].forEach((t) =>
      sensors.add(
        at(
          cylY(`dp-screw-${s}-${t}`, 0.0035, 0.003, M.stainless, 8, true),
          sx + s * 0.022,
          sy + 0.021,
          0.03 + t * 0.017
        )
      )
    )
  );
  [-1, 1].forEach((s) => {
    const pipe = mesh(
      `dp-tap-${s}`,
      new THREE.CylinderGeometry(0.0028, 0.0028, 0.15, 10),
      M.stainless,
      true
    );
    pipe.rotation.set(-1.25, 0, s * 0.06);
    sensors.add(at(pipe, sx + s * 0.016, sy - 0.047, 0.11));
    sensors.add(
      at(
        cylY(`dp-tap-fitting-${s}`, 0.005, 0.01, M.stainless, 6, true),
        sx + s * 0.012,
        sy - 0.024,
        0.04
      )
    );
  });
  sensors.add(at(cylZ('dp-gland', 0.007, 0.014, M.connector, 12, true), sx, sy + 0.005, 0.0));
  cableCoil(sensors, 'dp-coil', sx + 0.02, 0, -0.1, 0.06, 5, M);
  sensors.add(
    tube(
      'dp-lead',
      [
        [sx, sy + 0.005, -0.008],
        [sx + 0.01, sy, -0.04],
        [sx + 0.06, 0.02, -0.07],
      ],
      0.0032,
      M.rubber
    )
  );
  cableCoil(sensors, 'temp-coil', sx + 0.15, 0, 0.02, 0.05, 4, M);
  sensors.add(
    tube(
      'temp-lead',
      [
        [sx + 0.19, 0.012, 0.05],
        [sx + 0.22, 0.008, 0.1],
        [sx + 0.2, 0.006, 0.14],
      ],
      0.0032,
      M.rubber
    )
  );
  sensors.add(
    at(cylZ('temp-probe-sleeve', 0.006, 0.03, M.connector, 12, true), sx + 0.19, 0.006, 0.16)
  );
  sensors.add(at(cylZ('temp-probe', 0.0035, 0.06, M.stainless, 12, true), sx + 0.185, 0.006, 0.2));

  const built = finish(root, [gateway, display, sensors]);
  built.focusY = 0.08;
  return built;
}

function cableGlandY(
  grp: THREE.Group,
  key: string,
  x: number,
  y: number,
  z: number,
  r: number,
  M: MaterialSet
) {
  grp.add(at(cylY(`${key}-thread`, r * 0.85, r * 0.5, M.connector, 20, true), x, y + r * 0.25, z));
  grp.add(at(cylY(`${key}-hex`, r * 1.15, r * 0.7, M.connector, 6, true), x, y + r * 0.85, z));
  grp.add(at(cylY(`${key}-dome`, r, r * 0.9, M.connector, 20, true), x, y + r * 1.65, z));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    grp.add(
      at(
        box(`${key}-grip-${i}`, r * 0.18, r * 0.8, r * 0.12, M.connector, true),
        x + Math.cos(a) * r * 0.98,
        y + r * 1.65,
        z + Math.sin(a) * r * 0.98
      )
    );
  }
}

export function createPump(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'mx-pump';
  const pl = M.connector;
  const yc = 0.085;

  const bracket = part(
    'bracket',
    'Mounting bracket',
    'Royal-blue folded steel cradle with two slotted feet that bolts the module to the chassis or skid.',
    [0, -0.12, 0]
  );
  bracket.add(at(box('bracket-base', 0.26, 0.005, 0.12, M.brand), 0.02, 0.0025, 0));
  [-1, 1].forEach((s) => {
    const wall = box(`bracket-wall-${s}`, 0.26, 0.05, 0.005, M.brand);
    wall.rotation.x = s * 0.35;
    bracket.add(at(wall, 0.02, 0.025, s * 0.066));
    bracket.add(at(box(`bracket-foot-${s}`, 0.26, 0.005, 0.045, M.brand), 0.02, 0.0025, s * 0.1));
    [-1, 1].forEach((t) =>
      bracket.add(
        at(
          rbox(`bracket-slot-${s}-${t}`, 0.026, 0.006, 0.01, 0.0049, M.enclosureDark, true),
          0.02 + t * 0.1,
          0.0025,
          s * 0.108
        )
      )
    );
  });

  const housing = part(
    'housing',
    'Ribbed housing',
    'Black glass-filled plastic housing with moulded ribs and a bolted end plate, holding the diaphragm pump, pressure sensor and heater.',
    [0, 0.12, 0]
  );
  const body = mesh('housing-body', new RoundedBoxGeometry(0.22, 0.1, 0.11, 4, 0.03), pl);
  housing.add(at(body, 0.03, yc, 0));
  housing.add(at(brandPlate('housing-brand-plate', 0.07, M), 0.05, yc, 0.0605));
  const front = mesh('housing-front-drum', new THREE.CylinderGeometry(0.055, 0.055, 0.07, 40), pl);
  front.rotation.z = Math.PI / 2;
  housing.add(at(front, -0.105, yc, 0));
  for (let i = 0; i < 8; i++) {
    const x = -0.06 + i * 0.026;
    housing.add(at(rbox(`rib-v-${i}`, 0.006, 0.106, 0.116, 0.003, pl, true), x, yc, 0));
  }
  [-1, 1].forEach((s) =>
    housing.add(at(box(`rib-h-${s}`, 0.2, 0.008, 0.006, pl, true), 0.035, yc - 0.005, s * 0.057))
  );
  for (let i = 0; i < 6; i++) {
    const r = ring(`drum-rib-${i}`, 0.056, 0.0025, pl);
    housing.add(at(r, -0.13 + i * 0.011, yc, 0));
  }
  housing.add(at(cylX('end-plate', 0.06, 0.012, pl, 40), -0.145, yc, 0));
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    housing.add(
      at(
        cylX(`end-screw-${i}`, 0.005, 0.006, M.stainless, 12, true),
        -0.152,
        yc + Math.sin(a) * 0.05,
        Math.cos(a) * 0.05
      )
    );
  }
  for (let i = 0; i < 4; i++) {
    const sp = box(`end-spoke-${i}`, 0.004, 0.1, 0.004, pl, true);
    sp.rotation.x = (i * Math.PI) / 4;
    housing.add(at(sp, -0.152, yc, 0));
  }
  housing.add(at(cylX('rear-cap', 0.035, 0.012, pl, 32, true), 0.146, yc, 0));
  housing.add(at(rbox('top-deck', 0.2, 0.012, 0.09, 0.004, pl, true), 0.04, yc + 0.055, 0));

  const motor = part(
    'motor',
    'Diaphragm pump motor',
    'Round electric motor in a dark bronze metal can on top, driving the diaphragm pump.',
    [0, 0.25, 0]
  );
  motor.add(at(cylY('motor-can', 0.045, 0.06, M.castIron, 48), 0.04, yc + 0.09, 0));
  motor.add(at(ringY('motor-can-edge', 0.045, 0.002, M.castIron), 0.04, yc + 0.12, 0));
  motor.add(at(cylY('motor-flange', 0.05, 0.008, pl, 48, true), 0.04, yc + 0.062, 0));
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    motor.add(
      at(
        cylY(`motor-screw-${i}`, 0.004, 0.006, M.stainless, 6, true),
        0.04 + Math.cos(a) * 0.049,
        yc + 0.068,
        Math.sin(a) * 0.049
      )
    );
  }
  motor.add(at(cylY('motor-hub', 0.014, 0.004, M.stainless, 24, true), 0.04, yc + 0.122, 0));
  motor.add(
    at(cylY('motor-hub-dot', 0.003, 0.005, M.enclosureDark, 10, true), 0.04, yc + 0.123, 0)
  );
  [-1, 1].forEach((s) =>
    motor.add(
      at(
        cylY(`motor-top-hole-${s}`, 0.003, 0.003, M.enclosureDark, 8, true),
        0.04 + s * 0.025,
        yc + 0.121,
        0.012
      )
    )
  );
  motor.add(
    at(box('motor-label', 0.012, 0.006, 0.002, M.connectorGrey, true), 0.04, yc + 0.1, 0.0455)
  );

  const filter = part(
    'filter',
    'Filter cover',
    'Integrated filter housing with a black hex cap for quick element change.',
    [-0.05, 0.25, 0]
  );
  filter.add(at(cylY('filter-body', 0.03, 0.06, pl, 32), -0.06, yc + 0.08, 0));
  hexNut(filter, 'filter-cap', 0.026, 0.018, M, 'y', -0.06, yc + 0.118, 0);
  (filter.children[filter.children.length - 1] as THREE.Mesh).material = pl;
  filter.add(
    at(cylY('filter-cap-dot', 0.004, 0.003, M.connectorGrey, 10, true), -0.06, yc + 0.128, 0)
  );

  const ports = part(
    'ports',
    'Quick-connect ports & connector',
    'Three white quick-connect fluid ports (suction, pressure, return) on the end plate, and a sealed cable gland for power and CAN.',
    [-0.2, 0, 0]
  );
  (
    [
      [0, 0.02],
      [-0.025, -0.022],
      [0.025, -0.022],
    ] as [number, number][]
  ).forEach(([dz, dy], i) => {
    ports.add(at(cylX(`port-body-${i}`, 0.012, 0.03, M.whitePlastic, 24), -0.165, yc + dy, dz));
    ports.add(
      at(cylX(`port-collet-${i}`, 0.009, 0.008, M.whitePlastic, 24, true), -0.183, yc + dy, dz)
    );
    ports.add(
      at(cylX(`port-bore-${i}`, 0.0045, 0.01, M.enclosureDark, 12, true), -0.184, yc + dy, dz)
    );
  });
  cableGlandY(ports, 'gland', 0.12, yc + 0.06, 0, 0.016, M);

  const built = finish(root, [bracket, housing, motor, filter, ports]);
  built.flow = {
    xray: ['housing'],
    xrayCore: [],
    note: 'AUS 32 is drawn in through the suction port, filtered, pressurised by the diaphragm pump and sent to the injector, with excess returned to the tank.',
    streams: [
      {
        mode: 'liquid',
        count: 120,
        points: [
          [-0.26, yc + 0.02, 0],
          [-0.17, yc + 0.02, 0],
          [-0.06, yc + 0.05, 0],
          [0.04, yc + 0.03, 0],
          [-0.06, yc - 0.01, -0.01],
          [-0.17, yc - 0.022, -0.025],
          [-0.26, yc - 0.022, -0.025],
        ],
        radii: [0.004, 0.005, 0.008, 0.01, 0.007, 0.005, 0.004],
      },
    ],
  };
  return built;
}

export function createMaxforce(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'mx-maxforce';
  const y = 0.05;
  const R = 0.045;
  const anod = M.housing;

  const flange = part(
    'flange',
    'Square mounting flange',
    'Square anodised flange with four bolt holes and a pilot ring that locates the actuator on the rotary pump.',
    [-0.08, 0, 0]
  );
  flange.add(at(rbox('flange-plate', 0.012, 0.096, 0.096, 0.01, anod), -0.062, y, 0));
  [-1, 1].forEach((s) =>
    [-1, 1].forEach((t) =>
      flange.add(
        at(
          cylX(`flange-hole-${s}-${t}`, 0.0045, 0.014, M.enclosureDark, 16, true),
          -0.062,
          y + s * 0.036,
          t * 0.036
        )
      )
    )
  );
  flange.add(at(cylX('pilot-ring', 0.036, 0.006, anod, 48), -0.071, y, 0));
  flange.add(at(ring('pilot-groove', 0.03, 0.0012, M.enclosureDark), -0.074, y, 0));
  flange.add(at(cylX('seal-face', 0.016, 0.004, anod, 32, true), -0.076, y, 0));

  const shaft = part(
    'shaft',
    'Splined output shaft',
    'Short hardened steel shaft with a fine spline that drives the pump fuel-control lever directly.',
    [-0.12, 0, 0]
  );
  shaft.add(at(cylX('shaft-neck', 0.0085, 0.008, M.stainless, 24), -0.082, y, 0));
  shaft.add(at(cylX('shaft-core', 0.0085, 0.028, M.stainless, 24), -0.1, y, 0));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    shaft.add(
      at(
        box(`spline-${i}`, 0.026, 0.0024, 0.0016, M.stainless, true),
        -0.101,
        y + Math.sin(a) * 0.0088,
        Math.cos(a) * 0.0088
      )
    );
    shaft.children[shaft.children.length - 1].rotation.x = -a;
  }
  shaft.add(at(cylX('shaft-centre', 0.0025, 0.002, M.enclosureDark, 10, true), -0.1145, y, 0));

  const body = part(
    'body',
    'Grooved actuator body',
    'Sealed black-anodised aluminium body with fine circumferential grooves that shed heat from the brushless motor and position sensor inside.',
    [0, 0.12, 0]
  );
  body.add(at(cylX('body-shell', R, 0.11, anod, 64), 0, y, 0));
  body.add(at(brandPlate('body-brand-plate', 0.06, M), 0, y, R + 0.0015));
  for (let i = 0; i < 44; i++)
    body.add(
      at(ring(`groove-${i}`, R + 0.0002, 0.0007, M.enclosureDark), -0.047 + i * 0.0022, y, 0)
    );
  [-0.056, 0.056].forEach((x, i) =>
    body.add(at(cylX(`body-band-${i}`, R + 0.001, 0.006, anod, 64, true), x, y, 0))
  );

  const connector = part(
    'connector',
    'Sealed three-pin connector',
    'Rear end cap with a sealed hex gland and a three-pin round connector for power and position feedback.',
    [0.08, 0, 0]
  );
  connector.add(at(cylX('rear-cap', R - 0.004, 0.006, anod, 48), 0.058, y, 0));
  hexNut(connector, 'gland-hex', 0.013, 0.01, M, 'x', 0.066, y, 0);
  (connector.children[connector.children.length - 1] as THREE.Mesh).material = M.connector;
  connector.add(at(cylX('gland-body', 0.011, 0.018, M.connector, 24), 0.08, y, 0));
  for (let i = 0; i < 3; i++)
    connector.add(at(ring(`gland-rib-${i}`, 0.0112, 0.0012, M.connector), 0.074 + i * 0.006, y, 0));
  connector.add(at(cylX('plug-face', 0.0085, 0.003, M.enclosureDark, 24, true), 0.0905, y, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    connector.add(
      at(
        cylX(`plug-pin-${i}`, 0.0011, 0.004, M.copper, 8, true),
        0.092,
        y + Math.sin(a) * 0.004,
        Math.cos(a) * 0.004
      )
    );
  }

  const built = finish(root, [flange, shaft, body, connector]);
  built.focusY = 0.05;
  return built;
}

export function createGensetCanopy(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'genset-canopy-250';
  const L = 3.5;
  const W = 1.3;
  const H = 1.71;
  const hb = 0.2;
  const hz = H - hb;
  const p = M.canopyPaint;

  const base = part(
    'base-tank',
    'Base-frame fuel tank',
    'Welded base frame that doubles as the day tank, with fork-lift pockets, filler and level gauge.',
    [0, -0.35, 0]
  );
  base.add(at(rbox('tank', L, hb, W, 0.02, M.enclosureDark), 0, hb / 2, 0));
  [-1, 1].forEach((s) =>
    [-L * 0.27, L * 0.27].forEach((x, i) => {
      base.add(
        at(
          box(`fork-${s}-${i}`, 0.36, hb * 0.45, 0.02, M.rubber),
          x,
          hb * 0.32,
          s * (W / 2 + 0.001)
        )
      );
      base.add(
        at(
          box(`fork-lip-${s}-${i}`, 0.4, 0.014, 0.012, M.steel, true),
          x,
          hb * 0.57,
          s * (W / 2 + 0.004)
        )
      );
    })
  );
  base.add(
    at(box('level-gauge', 0.03, 0.09, 0.012, M.whitePlastic), L * 0.43, hb * 0.55, -W / 2 - 0.006)
  );
  base.add(
    at(box('level-tip', 0.012, 0.02, 0.014, M.ledRed, true), L * 0.43, hb * 0.6, -W / 2 - 0.008)
  );
  base.add(
    at(box('earth-lug', 0.05, 0.04, 0.015, M.copper, true), -L / 2 + 0.15, hb * 0.6, W / 2 + 0.008)
  );
  [-1, 1].forEach((s) =>
    [-L / 2 + 0.08, L / 2 - 0.08].forEach((x, i) =>
      base.add(
        at(
          cylZ(`lift-hole-${s}-${i}`, 0.03, 0.022, M.rubber, 20, true),
          x,
          hb * 0.5,
          s * (W / 2 + 0.001)
        )
      )
    )
  );

  const shell = part(
    'canopy',
    'Acoustic canopy',
    'Powder-coated sheet-steel enclosure lined with sound-absorbing foam, with a Green Boy green band.',
    [0, 0.35, 0]
  );
  shell.add(at(rbox('canopy-body', L * 0.985, hz, W * 0.985, 0.04, p), 0, hb + hz / 2, 0));
  shell.add(at(rbox('roof-cap', L * 0.985, 0.05, W * 0.985, 0.045, p), 0, H - 0.01, 0));
  shell.add(at(box('stripe', L * 0.99, 0.035, W * 0.99, M.brand), 0, hb + hz * 0.9, 0));
  shell.add(at(box('kick-plate', L * 0.99, 0.05, W * 0.99, M.enclosureDark), 0, hb + 0.025, 0));
  [-L / 2 + 0.16, L / 2 - 0.16].forEach((x, i) =>
    [-W / 2 + 0.14, W / 2 - 0.14].forEach((z, j) => {
      const eye = mesh(
        `eye-${i}-${j}`,
        new THREE.TorusGeometry(0.04, 0.012, 10, 24),
        M.stainless,
        true
      );
      eye.position.set(x, H + 0.06, z);
      shell.add(eye);
      shell.add(at(cylY(`eye-nut-${i}-${j}`, 0.03, 0.03, M.stainless, 6, true), x, H + 0.02, z));
    })
  );
  shell.add(at(cylY('filler-cap', 0.07, 0.035, M.connector, 28), -L * 0.36, H + 0.025, W * 0.2));

  const doors = part(
    'doors',
    'Service doors',
    'Three lockable doors per side with recessed panels, lift-and-turn handles and stainless hinges.',
    [0, 0, 0.45]
  );
  const dw = 0.655;
  [-1, 1].forEach((s) => {
    const zf = s * (W * 0.4925 + 0.004);
    const xs = s < 0 ? [0.94, 0.26, -0.42] : [0.74, 0.06];
    xs.forEach((x, i) => {
      doors.add(
        at(rbox(`door-${s}-${i}`, dw, hz * 0.8, 0.012, 0.008, M.canopyPaint), x, hb + hz * 0.47, zf)
      );
      [
        [0.66, 0.34],
        [0.26, 0.3],
      ].forEach(([zz, hh], k) => {
        doors.add(
          at(
            rbox(
              `door-groove-${s}-${i}-${k}`,
              dw * 0.8 + 0.012,
              hz * hh + 0.012,
              0.006,
              0.012,
              M.enclosureDark,
              true
            ),
            x,
            hb + hz * zz,
            zf + s * 0.004
          )
        );
        doors.add(
          at(
            rbox(`door-panel-${s}-${i}-${k}`, dw * 0.8, hz * hh, 0.008, 0.012, p, true),
            x,
            hb + hz * zz,
            zf + s * 0.007
          )
        );
      });
      doors.add(
        at(
          rbox(`handle-dish-${s}-${i}`, 0.09, 0.065, 0.008, 0.01, M.enclosureDark, true),
          x + dw * 0.3,
          hb + hz * 0.5,
          zf + s * 0.008
        )
      );
      doors.add(
        at(
          rbox(`handle-${s}-${i}`, 0.07, 0.05, 0.025, 0.008, M.stainless, true),
          x + dw * 0.3,
          hb + hz * 0.5,
          zf + s * 0.016
        )
      );
      doors.add(
        at(
          cylZ(`lock-${s}-${i}`, 0.01, 0.01, M.brass, 12, true),
          x + dw * 0.3,
          hb + hz * 0.47,
          zf + s * 0.03
        )
      );
      [0.15, 0.8].forEach((hz2, k) =>
        doors.add(
          at(
            rbox(`hinge-${s}-${i}-${k}`, 0.03, 0.07, 0.02, 0.006, M.stainless, true),
            x - dw / 2 - 0.012,
            hb + hz * hz2,
            zf + s * 0.008
          )
        )
      );
    });
  });

  const louvres = part(
    'louvres',
    'Air-intake louvres',
    'Angled acoustic louvres that draw cooling air in without letting noise out.',
    [-0.3, 0, 0.45]
  );
  [-1, 1].forEach((s) => {
    const zf = s * (W * 0.4925 + 0.004);
    const lx = s < 0 ? -L * 0.39 : -L * 0.36;
    louvres.add(
      at(rbox(`louvre-frame-${s}`, 0.48, hz * 0.84, 0.02, 0.008, M.frame), lx, hb + hz * 0.47, zf)
    );
    for (let i = 0; i < 16; i++) {
      const sl = box(`louvre-slat-${s}-${i}`, 0.42, 0.032, 0.02, M.enclosureDark, true);
      sl.position.set(lx, hb + 0.12 + i * hz * 0.051, zf + s * 0.01);
      sl.rotation.x = s * 0.6;
      louvres.add(sl);
    }
  });

  const radiator = part(
    'radiator-grille',
    'Radiator outlet & rain hood',
    'Slatted hot-air outlet at the radiator end under a sloping rain hood.',
    [-0.45, 0, 0]
  );
  const xf = -L * 0.4925 - 0.006;
  radiator.add(
    at(rbox('grille-frame', 0.02, hz * 0.84, W * 0.86, 0.008, M.frame), xf, hb + hz * 0.45, 0)
  );
  for (let i = 0; i < 20; i++) {
    const sl = box(`grille-slat-${i}`, 0.03, 0.02, W * 0.8, M.enclosureDark, true);
    sl.position.set(xf - 0.008, hb + 0.1 + i * hz * 0.04, 0);
    sl.rotation.z = 0.55;
    radiator.add(sl);
  }
  [-1, 0, 1].forEach((k) =>
    radiator.add(
      at(
        box(`grille-mullion-${k}`, 0.024, hz * 0.8, 0.02, M.enclosureDark, true),
        xf - 0.012,
        hb + hz * 0.45,
        k * W * 0.2
      )
    )
  );
  const hood = rbox('rain-hood', 0.32, 0.025, W * 0.96, 0.008, p);
  hood.position.set(xf - 0.13, hb + hz * 0.92, 0);
  hood.rotation.z = -0.3;
  radiator.add(hood);
  [-1, 1].forEach((s) =>
    radiator.add(
      at(
        rbox(`hood-wing-${s}`, 0.28, 0.14, 0.02, 0.006, p, true),
        xf - 0.12,
        hb + hz * 0.88,
        s * W * 0.48
      )
    )
  );

  const panel = part(
    'control-panel',
    'Control panel',
    'Genset controller with display and keys, emergency stop, status lamp and the cable gland plate.',
    [0.45, 0, 0]
  );
  const xb = L * 0.4925 + 0.006;
  panel.add(
    at(
      rbox('panel-door', 0.012, hz * 0.33, W * 0.5, 0.008, M.canopyPaint),
      xb,
      hb + hz * 0.74,
      -W * 0.14
    )
  );
  panel.add(
    at(
      rbox('panel-bezel', 0.016, hz * 0.18, W * 0.24, 0.01, M.connector),
      xb + 0.004,
      hb + hz * 0.74,
      -W * 0.18
    )
  );
  panel.add(
    at(
      box('panel-screen', 0.018, hz * 0.07, W * 0.11, M.screen),
      xb + 0.008,
      hb + hz * 0.77,
      -W * 0.2
    )
  );
  for (let i = 0; i < 4; i++)
    panel.add(
      at(
        rbox(`panel-key-${i}`, 0.02, 0.016, 0.022, 0.004, M.whitePlastic, true),
        xb + 0.01,
        hb + hz * 0.69,
        -W * 0.25 + i * 0.03
      )
    );
  panel.add(
    at(
      rbox('panel-switch', 0.02, 0.04, 0.06, 0.005, M.whitePlastic, true),
      xb + 0.01,
      hb + hz * 0.76,
      -W * 0.03
    )
  );
  panel.add(
    at(cylX('estop-ring', 0.05, 0.015, M.safetyYellow, 28), xb + 0.006, hb + hz * 0.8, W * 0.3)
  );
  panel.add(at(cylX('estop', 0.032, 0.035, M.ledRed, 24), xb + 0.03, hb + hz * 0.8, W * 0.3));
  const led = mesh('led', new THREE.SphereGeometry(0.016, 16, 10), M.ledGreen);
  panel.add(at(led, xb + 0.01, hb + hz * 0.69, W * 0.3));
  panel.add(
    at(
      rbox('gland-plate', 0.012, hz * 0.18, W * 0.55, 0.006, M.stainless),
      xb,
      hb + hz * 0.3,
      -W * 0.08
    )
  );
  for (let i = 0; i < 3; i++) {
    panel.add(
      at(
        cylX(`gland-${i}`, 0.04, 0.05, M.connector, 20),
        xb + 0.025,
        hb + hz * 0.3,
        -W * 0.25 + i * 0.17
      )
    );
    panel.add(
      at(
        cylX(`gland-bore-${i}`, 0.022, 0.054, M.rubber, 16, true),
        xb + 0.026,
        hb + hz * 0.3,
        -W * 0.25 + i * 0.17
      )
    );
  }

  return finish(root, [base, shell, doors, louvres, radiator, panel]);
}

export function createGensetOpen(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'genset-open-250';
  const L = 3.5;
  const W = 1.3;
  const hb = 0.2;
  const z0 = hb;
  const ex = -L * 0.08;
  const ez = z0 + 0.08;
  const E = M.enginePaint;

  const frame = part(
    'base-frame',
    'Base frame & mounts',
    'Fabricated steel base frame with anti-vibration mounts under the engine and alternator.',
    [0, -0.35, 0]
  );
  [-1, 1].forEach((s) =>
    frame.add(at(box(`rail-${s}`, L, hb, 0.12, M.enclosureDark), 0, hb / 2, s * (W / 2 - 0.06)))
  );
  [-L * 0.45, -L * 0.15, L * 0.15, L * 0.45].forEach((x, i) =>
    frame.add(at(box(`cross-${i}`, 0.1, 0.1, W - 0.2, M.enclosureDark), x, hb * 0.6, 0))
  );
  [-L * 0.47, L * 0.47].forEach((x, i) =>
    [-1, 1].forEach((s) =>
      frame.add(
        at(cylY(`foot-${i}-${s}`, 0.06, 0.05, M.rubber, 18, true), x, -0.02, s * (W / 2 - 0.06))
      )
    )
  );
  [-L * 0.2, L * 0.02, L * 0.24, L * 0.36].forEach((x, i) =>
    [-1, 1].forEach((s) => {
      frame.add(
        at(cylY(`av-${i}-${s}`, 0.05, 0.07, M.rubber, 18, true), x, z0 + 0.035, s * W * 0.3)
      );
      frame.add(
        at(cylY(`av-cap-${i}-${s}`, 0.055, 0.012, M.steel, 18, true), x, z0 + 0.075, s * W * 0.3)
      );
    })
  );

  const engine = part(
    'engine',
    'Six-cylinder engine',
    'In-line six with cast block, six heads, rocker covers, injectors and high-pressure fuel lines.',
    [0, 0.3, 0]
  );
  engine.add(at(rbox('sump', L * 0.36, 0.16, W * 0.36, 0.02, E), ex, ez + 0.08, 0));
  engine.add(at(rbox('crank-case', L * 0.4, 0.32, W * 0.44, 0.025, E), ex, ez + 0.32, 0));
  for (let i = 0; i < 6; i++)
    engine.add(
      at(
        box(`block-rib-${i}`, 0.03, 0.26, W * 0.45, E, true),
        ex - L * 0.17 + i * L * 0.068,
        ez + 0.33,
        0
      )
    );
  engine.add(at(rbox('block', L * 0.4, 0.3, W * 0.36, 0.022, E), ex, ez + 0.62, 0));
  for (let i = 0; i < 6; i++) {
    const x = ex - L * 0.17 + i * L * 0.068;
    engine.add(at(rbox(`head-${i}`, L * 0.062, 0.12, W * 0.34, 0.014, E), x, ez + 0.83, 0));
    engine.add(
      at(rbox(`rocker-${i}`, L * 0.055, 0.06, W * 0.22, 0.014, M.aluminium), x, ez + 0.92, 0.02)
    );
    engine.add(at(cylY(`injector-${i}`, 0.012, 0.09, M.stainless, 10, true), x, ez + 0.96, -0.06));
    engine.add(at(cylZ(`hp-line-${i}`, 0.006, 0.28, M.stainless, 8, true), x, ez + 0.88, W * 0.08));
    engine.add(at(cylZ(`intake-${i}`, 0.032, 0.16, M.aluminium, 16, true), x, ez + 0.78, W * 0.24));
  }
  engine.add(at(cylX('intake-manifold', 0.055, L * 0.4, M.aluminium, 24), ex, ez + 0.78, W * 0.32));
  engine.add(at(cylY('oil-filter', 0.05, 0.15, M.brand, 22), ex - L * 0.04, ez + 0.28, W * 0.26));
  engine.add(
    at(cylY('fuel-filter', 0.04, 0.14, M.whitePlastic, 22), ex + L * 0.04, ez + 0.4, W * 0.26)
  );
  engine.add(at(cylX('starter', 0.065, 0.24, M.stainless, 22), ex + L * 0.13, ez + 0.28, W * 0.22));
  engine.add(
    at(cylX('starter-solenoid', 0.035, 0.12, M.frame, 16, true), ex + L * 0.13, ez + 0.35, W * 0.3)
  );
  engine.add(at(cylX('flywheel-housing', 0.34, 0.14, E, 44), ex + L * 0.235, ez + 0.42, 0));
  engine.add(at(cylX('crank-pulley', 0.11, 0.05, M.stainless, 32), ex - L * 0.21, ez + 0.24, 0));

  const exhaust = part(
    'exhaust-turbo',
    'Exhaust manifold & turbocharger',
    'Heat-tinted manifold feeding the turbocharger; the vertical outlet is where the aftertreatment connects.',
    [0, 0.45, -0.4]
  );
  for (let i = 0; i < 6; i++)
    exhaust.add(
      at(
        cylZ(`runner-${i}`, 0.04, 0.2, M.heatTint, 16, true),
        ex - L * 0.17 + i * L * 0.068,
        ez + 0.8,
        -W * 0.26
      )
    );
  exhaust.add(
    at(cylX('exhaust-manifold', 0.065, L * 0.42, M.heatTint, 24), ex, ez + 0.8, -W * 0.36)
  );
  const tx = ex + L * 0.18;
  const ty = -W * 0.36;
  const tz = ez + 1.02;
  exhaust.add(
    tube(
      'turbo-feed',
      [
        [tx - 0.25, ez + 0.8, ty],
        [tx - 0.1, ez + 0.86, ty],
        [tx, tz - 0.08, ty],
      ],
      0.06,
      M.heatTint,
      false
    )
  );
  exhaust.add(at(cylZ('turbine', 0.12, 0.11, M.heatTint, 32, false), tx, tz, ty));
  exhaust.add(at(cylZ('turbo-core', 0.055, 0.12, M.stainless, 20, false), tx, tz, ty + 0.11));
  exhaust.add(at(cylZ('compressor', 0.11, 0.1, M.aluminium, 32, false), tx, tz, ty + 0.21));
  exhaust.add(at(cylY('turbo-outlet', 0.07, 0.42, M.stainless, 24), tx, tz + 0.27, ty));
  exhaust.add(at(ringY('outlet-clamp', 0.072, 0.008, M.stainless), tx, tz + 0.1, ty));

  const air = part(
    'air-cleaner',
    'Air cleaner',
    'Dry-type air cleaner with yellow service cap and rubber intake to the compressor.',
    [0, 0.5, 0.3]
  );
  air.add(at(cylX('cleaner-body', 0.16, 0.5, M.connector, 36), ex + L * 0.13, ez + 1.2, W * 0.2));
  air.add(
    at(
      cylX('cleaner-cap', 0.165, 0.05, M.safetyYellow, 36),
      ex + L * 0.13 + 0.27,
      ez + 1.2,
      W * 0.2
    )
  );
  air.add(
    at(cylY('cleaner-top', 0.06, 0.12, M.connector, 20), ex + L * 0.13 - 0.1, ez + 1.36, W * 0.2)
  );
  air.add(
    at(box('cleaner-strap', 0.05, 0.3, 0.05, M.frame, true), ex + L * 0.13, ez + 0.98, W * 0.2)
  );
  air.add(
    tube(
      'intake-hose',
      [
        [ex + L * 0.13 - 0.2, ez + 1.15, W * 0.2],
        [tx - 0.05, tz + 0.06, ty + 0.3],
        [tx, tz, ty + 0.26],
      ],
      0.05,
      M.rubber
    )
  );

  const radiator = part(
    'radiator',
    'Radiator & fan',
    'Tube-and-fin radiator with top and bottom tanks, guarded six-blade fan and belt drive.',
    [-0.6, 0, 0]
  );
  const fx = -L * 0.43;
  radiator.add(at(box('core', 0.1, 1.1, W * 0.84, M.radiatorCore), fx, z0 + 0.74, 0));
  for (let i = 0; i < 18; i++)
    radiator.add(
      at(
        box(`core-fin-${i}`, 0.102, 1.08, 0.004, M.steel, true),
        fx,
        z0 + 0.74,
        -W * 0.41 + i * W * 0.048
      )
    );
  radiator.add(at(rbox('tank-top', 0.16, 0.12, W * 0.88, 0.02, M.aluminium), fx, z0 + 1.35, 0));
  radiator.add(at(rbox('tank-bottom', 0.16, 0.09, W * 0.88, 0.02, M.aluminium), fx, z0 + 0.16, 0));
  [-1, 1].forEach((s) =>
    radiator.add(
      at(box(`side-${s}`, 0.16, 1.32, 0.05, M.enclosureDark), fx, z0 + 0.74, s * W * 0.445)
    )
  );
  radiator.add(at(cylY('rad-cap', 0.045, 0.05, M.safetyYellow, 22), fx, z0 + 1.43, W * 0.22));
  radiator.add(
    at(rbox('shroud', 0.14, 1.06, W * 0.82, 0.02, M.enclosureDark), fx + 0.12, z0 + 0.74, 0)
  );
  const guard = mesh('guard-ring', new THREE.TorusGeometry(0.46, 0.012, 8, 48), M.stainless);
  guard.rotation.y = Math.PI / 2;
  radiator.add(at(guard, fx - 0.07, z0 + 0.74, 0));
  for (let i = 0; i < 8; i++) {
    const w = box(`guard-wire-${i}`, 0.01, 0.92, 0.01, M.stainless, true);
    w.position.set(fx - 0.07, z0 + 0.74, 0);
    w.rotation.x = (i / 8) * Math.PI;
    radiator.add(w);
  }
  const fan = new THREE.Group();
  fan.name = 'fan';
  fan.add(cylX('fan-hub', 0.08, 0.08, M.enclosureDark, 24));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const b = box(`fan-blade-${i}`, 0.012, 0.32, 0.12, M.enclosureDark);
    b.position.set(0, Math.cos(a) * 0.24, Math.sin(a) * 0.24);
    b.rotation.set(a, 0.45, 0);
    fan.add(b);
  }
  fan.position.set(fx + 0.2, z0 + 0.74, 0);
  radiator.add(fan);
  radiator.add(at(cylX('fan-pulley', 0.08, 0.05, M.stainless, 32), fx + 0.27, z0 + 0.74, 0));
  radiator.add(
    tube(
      'belt',
      [
        [fx + 0.27, z0 + 0.82, 0.09],
        [ex - L * 0.21, ez + 0.32, 0.09],
        [ex - L * 0.21, ez + 0.16, 0.09],
        [fx + 0.27, z0 + 0.66, 0.09],
      ],
      0.012,
      M.rubber
    )
  );
  radiator.add(
    tube(
      'hose-top',
      [
        [fx + 0.08, z0 + 1.3, W * 0.3],
        [fx + 0.3, z0 + 1.2, W * 0.32],
        [ex - L * 0.2, ez + 0.9, W * 0.18],
      ],
      0.045,
      M.rubber
    )
  );
  radiator.add(
    tube(
      'hose-bottom',
      [
        [fx + 0.08, z0 + 0.2, -W * 0.3],
        [fx + 0.3, z0 + 0.25, -W * 0.3],
        [ex - L * 0.2, ez + 0.3, -W * 0.18],
      ],
      0.045,
      M.rubber
    )
  );

  const alt = part(
    'alternator',
    'Alternator',
    'Green Boy green brushless alternator with cooling ribs, ventilation slots and a terminal box housing the AVR.',
    [0.6, 0, 0]
  );
  const ax = ex + L * 0.43;
  alt.add(at(cylX('alt-body', 0.32, L * 0.26, M.brand, 56), ax, ez + 0.42, 0));
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const r = box(`alt-rib-${i}`, L * 0.2, 0.025, 0.03, M.brand, true);
    r.position.set(ax, ez + 0.42 + Math.sin(a) * 0.32, Math.cos(a) * 0.32);
    r.rotation.x = -a;
    alt.add(r);
  }
  for (let k = 0; k < 6; k++)
    alt.add(
      at(
        box(`alt-vent-${k}`, 0.012, 0.04, 0.36, M.enclosureDark, true),
        ax - L * 0.11,
        ez + 0.3 + k * 0.05,
        0
      )
    );
  alt.add(at(cylX('alt-endcap', 0.28, 0.06, M.brand, 48), ax + L * 0.135, ez + 0.42, 0));
  alt.add(at(rbox('terminal-box', 0.34, 0.24, 0.3, 0.015, M.connector), ax, ez + 0.86, 0));
  alt.add(at(box('avr-label', 0.16, 0.08, 0.005, M.whitePlastic, true), ax, ez + 0.88, -0.152));
  alt.add(at(box('alt-foot', L * 0.22, 0.06, W * 0.5, E), ax, ez + 0.03, 0));

  const batt = part(
    'batteries',
    'Starting batteries',
    'Twin 12 V starting batteries on the base frame.',
    [0, 0.25, -0.5]
  );
  [L * 0.06, L * 0.16].forEach((bx, i) => {
    batt.add(at(rbox(`battery-${i}`, 0.3, 0.2, 0.17, 0.01, M.connector), bx, z0 + 0.1, -W * 0.36));
    [-1, 1].forEach((s) =>
      batt.add(
        at(
          cylY(`terminal-${i}-${s}`, 0.016, 0.03, s > 0 ? M.ledRed : M.steel, 10, true),
          bx + s * 0.1,
          z0 + 0.215,
          -W * 0.36
        )
      )
    );
  });

  const panel = part(
    'control-panel',
    'Control panel',
    'Stand-mounted genset controller with display, emergency stop and status lamps.',
    [0.5, 0.2, 0.4]
  );
  const px = L * 0.46;
  const py = W * 0.36;
  panel.add(at(box('panel-post', 0.06, 1.0, 0.06, M.frame), px, z0 + 0.5, py));
  panel.add(at(rbox('panel-box', 0.4, 0.46, 0.2, 0.015, M.canopyPaint), px, z0 + 1.2, py));
  panel.add(
    at(rbox('panel-bezel', 0.22, 0.15, 0.012, 0.006, M.connector), px - 0.04, z0 + 1.27, py - 0.105)
  );
  panel.add(at(box('panel-screen', 0.12, 0.07, 0.014, M.screen), px - 0.04, z0 + 1.28, py - 0.108));
  panel.add(
    at(cylZ('panel-estop', 0.03, 0.04, M.ledRed, 20, false), px + 0.12, z0 + 1.08, py - 0.12)
  );
  const led = mesh('led', new THREE.SphereGeometry(0.015, 16, 10), M.ledGreen);
  panel.add(at(led, px + 0.12, z0 + 1.3, py - 0.11));

  return finish(root, [frame, engine, exhaust, air, radiator, alt, batt, panel]);
}

export function createMarineEngine(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'marine-engine-2mw';
  const L = 5.8;
  const W = 2.0;
  const g = M.marinePaint;

  const bed = part(
    'bedplate',
    'Bedplate & mounts',
    'Cast bedplate on resilient mounts that isolate the engine from the ship structure.',
    [0, -0.4, 0]
  );
  bed.add(at(rbox('bedplate', L * 0.86, 0.32, W * 0.75, 0.02, g), 0, 0.16, 0));
  [-1, 1].forEach((s) => {
    for (let i = 0; i < 6; i++) {
      const x = -L * 0.36 + i * L * 0.145;
      bed.add(at(rbox(`bed-lug-${s}-${i}`, 0.3, 0.1, 0.16, 0.01, g, true), x, 0.06, s * W * 0.42));
      bed.add(at(cylY(`mount-${s}-${i}`, 0.07, 0.06, M.rubber, 16, true), x, -0.02, s * W * 0.42));
    }
  });

  const block = part(
    'block',
    'Engine block & crankcase',
    'Eight-cylinder in-line block with crankcase inspection doors.',
    [0, 0, 0]
  );
  block.add(at(rbox('crankcase', L * 0.78, 0.78, W * 0.62, 0.03, g), -L * 0.02, 0.71, 0));
  [-1, 1].forEach((s) => {
    for (let i = 0; i < 8; i++) {
      block.add(
        at(
          rbox(`door-${s}-${i}`, L * 0.07, 0.4, 0.03, 0.03, g, true),
          -L * 0.33 + i * L * 0.091,
          0.62,
          s * W * 0.31
        )
      );
      block.add(
        at(
          cylZ(`door-boss-${s}-${i}`, 0.03, 0.04, M.stainless, 6, true),
          -L * 0.33 + i * L * 0.091,
          0.62,
          s * W * 0.33
        )
      );
    }
  });
  block.add(at(rbox('upper-block', L * 0.74, 0.36, W * 0.5, 0.03, g), -L * 0.02, 1.28, 0));

  const heads = part(
    'cylinder-heads',
    'Cylinder covers',
    'Individual cylinder covers with rocker covers, injectors and high-pressure fuel pipes.',
    [0, 0.5, 0]
  );
  for (let i = 0; i < 8; i++) {
    const x = -L * 0.32 + i * L * 0.091;
    heads.add(at(rbox(`cover-${i}`, L * 0.075, 0.3, W * 0.42, 0.03, g), x, 1.6, 0));
    heads.add(at(rbox(`rocker-${i}`, L * 0.065, 0.12, W * 0.32, 0.04, g, true), x, 1.8, 0));
    heads.add(at(cylZ(`hp-pipe-${i}`, 0.012, 0.5, M.stainless, 8, true), x, 1.5, W * 0.16));
    heads.add(at(cylY(`exh-branch-${i}`, 0.07, 0.42, M.heatTint, 18, true), x, 1.98, -W * 0.12));
  }

  const manifold = part(
    'exhaust-manifold',
    'Lagged exhaust manifold',
    'Insulated exhaust manifold carrying gas from all eight cylinders to the turbocharger.',
    [0, 0.6, -0.3]
  );
  manifold.add(at(cylX('manifold', 0.17, L * 0.72, M.heatTint, 32), -L * 0.05, 2.22, -W * 0.12));
  for (let i = 0; i < 7; i++)
    manifold.add(
      at(ring(`lag-band-${i}`, 0.173, 0.01, M.stainless), -L * 0.36 + i * L * 0.11, 2.22, -W * 0.12)
    );

  const turbo = part(
    'turbocharger',
    'Turbocharger',
    'Turbocharger with silencer-filter; the vertical outlet takes the low-pressure SCR.',
    [0.5, 0.4, 0]
  );
  const tx = L * 0.38;
  turbo.add(at(rbox('turbo-pedestal', 0.7, 0.9, W * 0.6, 0.03, g), tx, 1.35, 0));
  turbo.add(
    tube(
      'turbo-feed',
      [
        [tx - 0.6, 2.22, -W * 0.12],
        [tx - 0.3, 2.2, -W * 0.12],
        [tx, 2.05, -W * 0.12],
      ],
      0.17,
      M.heatTint,
      false
    )
  );
  turbo.add(at(cylZ('turbine', 0.32, 0.3, g, 40, false), tx, 2.0, -W * 0.12));
  turbo.add(at(cylZ('turbo-core', 0.16, 0.3, M.stainless, 28, false), tx, 2.0, W * 0.12));
  turbo.add(at(cylZ('compressor', 0.3, 0.26, g, 40, false), tx, 2.0, W * 0.36));
  turbo.add(at(cylZ('silencer', 0.26, 0.36, M.aluminium, 36, false), tx, 2.0, W * 0.6));
  for (let i = 0; i < 8; i++)
    turbo.add(
      at(
        cylZ(`silencer-rib-${i}`, 0.265, 0.012, M.stainless, 36, true),
        tx,
        2.0,
        W * 0.45 + i * 0.04
      )
    );
  turbo.add(at(cylY('exhaust-outlet', 0.2, 0.55, M.stainless, 32), tx, 2.47, -W * 0.12));
  turbo.add(at(cylY('outlet-flange', 0.27, 0.05, M.stainless, 40), tx, 2.75, -W * 0.12));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    turbo.add(
      at(
        cylY(`outlet-bolt-${i}`, 0.016, 0.04, M.steel, 6, true),
        tx + Math.cos(a) * 0.23,
        2.78,
        -W * 0.12 + Math.sin(a) * 0.23
      )
    );
  }
  turbo.add(at(rbox('charge-air-cooler', 0.6, 0.55, W * 0.5, 0.03, g), tx, 0.75, 0));
  for (let i = 0; i < 10; i++)
    turbo.add(
      at(
        box(`cac-fin-${i}`, 0.02, 0.45, W * 0.48, M.enclosureDark, true),
        tx - 0.25 + i * 0.055,
        0.75,
        0.002
      )
    );
  turbo.add(at(cylX('charge-air-receiver', 0.18, L * 0.66, g, 32), -L * 0.04, 1.25, W * 0.34));

  const flywheel = part(
    'flywheel',
    'Flywheel & turning gear',
    'Flywheel at the driving end with the turning gear used for maintenance.',
    [-0.5, 0, 0]
  );
  const fwx = -L * 0.45;
  flywheel.add(at(cylX('flywheel', 0.62, 0.22, M.stainless, 64), fwx, 0.78, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    flywheel.add(
      at(
        cylX(`fw-bolt-${i}`, 0.03, 0.24, M.enclosureDark, 10, true),
        fwx,
        0.78 + Math.sin(a) * 0.3,
        Math.cos(a) * 0.3
      )
    );
  }
  flywheel.add(at(rbox('turning-gear', 0.2, 0.28, 0.2, 0.02, g), fwx + 0.22, 0.3, W * 0.32));

  const pumps = part(
    'pumps',
    'Engine-driven pumps',
    'Lube-oil and cooling-water pumps at the free end with their pipework.',
    [0.5, 0, 0.3]
  );
  [
    [-W * 0.2, 0.55],
    [W * 0.15, 0.5],
  ].forEach(([pz, py], i) => {
    pumps.add(at(cylX(`pump-${i}`, 0.18, 0.3, g, 32), L * 0.44 + 0.08, py, pz));
    pumps.add(
      tube(
        `pump-pipe-${i}`,
        [
          [L * 0.44 + 0.15, py + 0.15, pz],
          [L * 0.44 + 0.3, py + 0.5, pz],
          [L * 0.4, py + 0.75, pz],
        ],
        0.06,
        M.stainless
      )
    );
  });

  const walk = part(
    'walkways',
    'Walkways & handrails',
    'Grated maintenance walkways with yellow safety handrails along both sides.',
    [0, 0, 0.6]
  );
  [-1, 1].forEach((s) => {
    walk.add(
      at(box(`grating-${s}`, L * 0.66, 0.03, 0.42, M.perforated), -L * 0.04, 1.05, s * W * 0.48)
    );
    for (let i = 0; i < 7; i++)
      walk.add(
        at(
          cylY(`post-${s}-${i}`, 0.018, 0.75, M.safetyYellow, 10, true),
          -L * 0.34 + i * L * 0.11,
          1.42,
          s * W * 0.66
        )
      );
    walk.add(
      at(cylX(`rail-top-${s}`, 0.02, L * 0.66, M.safetyYellow, 10), -L * 0.04, 1.8, s * W * 0.66)
    );
    walk.add(
      at(cylX(`rail-mid-${s}`, 0.016, L * 0.66, M.safetyYellow, 10), -L * 0.04, 1.45, s * W * 0.66)
    );
    for (let i = 0; i < 4; i++)
      walk.add(
        at(
          box(`bracket-${s}-${i}`, 0.06, 0.06, 0.4, g, true),
          -L * 0.3 + i * L * 0.18,
          1.0,
          s * W * 0.45
        )
      );
  });

  const panel = part(
    'local-panel',
    'Local control panel',
    'Engine-side gauges and controls.',
    [0.3, 0.2, 0.5]
  );
  panel.add(at(rbox('panel-box', 0.4, 0.36, 0.12, 0.02, g), L * 0.25, 0.95, W * 0.36));
  for (let i = 0; i < 4; i++) {
    panel.add(
      at(
        cylZ(`gauge-case-${i}`, 0.042, 0.022, M.stainless, 24, true),
        L * 0.17 + i * 0.075,
        1.0,
        W * 0.42
      )
    );
    panel.add(
      at(
        cylZ(`gauge-${i}`, 0.035, 0.024, M.gaugeFace, 24, true),
        L * 0.17 + i * 0.075,
        1.0,
        W * 0.421
      )
    );
  }
  for (let i = 0; i < 3; i++)
    panel.add(
      at(
        cylZ(`gauge-low-${i}`, 0.03, 0.024, M.gaugeFace, 24, true),
        L * 0.19 + i * 0.09,
        0.9,
        W * 0.421
      )
    );
  const led = mesh('led', new THREE.SphereGeometry(0.02, 16, 10), M.ledGreen);
  panel.add(at(led, L * 0.25 + 0.15, 0.85, W * 0.42));

  return finish(root, [bed, block, heads, manifold, turbo, flywheel, pumps, walk, panel]);
}

export function createCngBooster(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'mx-cngb';
  const yc = 0.122;
  const mr = 0.056;
  const xm0 = -0.198;
  const xm1 = -0.03;
  const xa = -0.018;
  const xb = 0.094;
  const hx = 0.162;
  const hr = 0.066;

  const motor = part(
    'motor',
    'Isolated drive motor',
    'Brushed-aluminium electric motor with domed end caps and two sealed cable glands. It drives the pump on its own, with no belt or engine take-off.',
    [-0.14, 0, 0]
  );
  motor.add(at(cylX('motor-can', mr, xm1 - xm0, M.stainless, 64), (xm0 + xm1) / 2, yc, 0));
  const cap = latheX(
    'motor-end-dome',
    [
      [mr, 0],
      [0.052, 0.01],
      [0.042, 0.017],
      [0.024, 0.022],
      [0, 0.024],
    ],
    M.stainless
  );
  cap.rotation.z = Math.PI / 2;
  motor.add(at(cap, xm0, yc, 0));
  motor.add(at(ring('motor-seam-rear', mr + 0.0006, 0.0011, M.aluminium), xm0 + 0.006, yc, 0));
  motor.add(at(ring('motor-seam-front', mr + 0.0006, 0.0011, M.aluminium), xm1 - 0.006, yc, 0));
  motor.add(
    at(cylX('motor-front-cap', mr + 0.002, 0.012, M.stainless, 64, true), xm1 - 0.002, yc, 0)
  );
  const plate = rbox('motor-plate-recess', 0.062, 0.03, 0.003, 0.003, M.aluminium, true);
  motor.add(at(plate, -0.12, yc + 0.012, mr - 0.0005));
  motor.add(at(brandPlate('motor-brand-plate', 0.046, M), -0.12, yc + 0.012, mr + 0.0035));
  [-1, 1].forEach((s) => {
    motor.add(
      at(
        cylX(`motor-plate-rivet-${s}`, 0.0018, 0.003, M.stainless, 10, true),
        -0.12 + s * 0.027,
        yc + 0.012,
        mr + 0.0012
      )
    );
  });
  [-1, 1].forEach((s) => {
    const gy = yc + s * 0.022;
    motor.add(
      at(cylX(`gland-hex-${s}`, 0.0085, 0.008, M.connector, 6, true), xm0 - 0.02, gy, 0.012)
    );
    motor.add(
      at(cylX(`gland-dome-${s}`, 0.0075, 0.012, M.connector, 20, true), xm0 - 0.03, gy, 0.012)
    );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      motor.add(
        at(
          box(`gland-grip-${s}-${i}`, 0.008, 0.0012, 0.0012, M.connector, true),
          xm0 - 0.03,
          gy + Math.cos(a) * 0.0076,
          0.012 + Math.sin(a) * 0.0076
        )
      );
    }
  });

  const stator = part(
    'stator',
    'Stator & rotor',
    'Copper-wound stator around a laminated rotor. It sits wholly inside the sealed motor can, away from the gas path.',
    [-0.14, 0.12, 0]
  );
  stator.add(at(cylX('stator-core', 0.046, 0.11, M.steel, 48), -0.115, yc, 0));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    [-1, 1].forEach((s) =>
      stator.add(
        at(
          box(`winding-${i}-${s}`, 0.012, 0.014, 0.012, M.copper, true),
          -0.115 + s * 0.06,
          yc + Math.cos(a) * 0.036,
          Math.sin(a) * 0.036
        )
      )
    );
  }
  const rotor = new THREE.Group();
  rotor.name = 'motor-rotor';
  rotor.position.set(-0.11, yc, 0);
  rotor.add(cylX('rotor-core', 0.022, 0.12, M.castIron, 24));
  for (let i = 0; i < 6; i++) {
    const bar = box(`rotor-bar-${i}`, 0.12, 0.004, 0.004, M.copper);
    const a = (i / 6) * Math.PI * 2;
    bar.position.set(0, Math.cos(a) * 0.022, Math.sin(a) * 0.022);
    rotor.add(bar);
  }
  rotor.add(at(cylX('rotor-shaft', 0.006, 0.2, M.stainless, 16), 0.06, 0, 0));
  stator.add(rotor);

  const drive = part(
    'drive',
    'Isolated drive section',
    'Two square aluminium flanges tied by four stainless rods around a bronze-gold sleeve. It keeps the motor and every electrical part physically apart from the gas.',
    [0, 0.13, 0]
  );
  [xa, xb].forEach((x, k) => {
    drive.add(at(rbox(`flange-${k}`, 0.016, 0.132, 0.132, 0.008, M.aluminium), x, yc, 0));
    drive.add(
      at(
        cylX(`flange-spigot-${k}`, 0.05, 0.006, M.aluminium, 48, true),
        x + (k ? -0.011 : 0.011),
        yc,
        0
      )
    );
  });
  const rodLen = xb - xa + 0.028;
  for (let i = 0; i < 4; i++) {
    const sy = i < 2 ? 1 : -1;
    const sz = i % 2 ? 1 : -1;
    const y = yc + sy * 0.052;
    const z = sz * 0.052;
    drive.add(at(cylX(`rod-${i}`, 0.0042, rodLen, M.stainless, 12, true), (xa + xb) / 2, y, z));
    for (let k = 0; k < 9; k++) {
      drive.add(
        at(ring(`rod-thread-${i}-${k}`, 0.0044, 0.0007, M.stainless), xa + 0.012 + k * 0.009, y, z)
      );
    }
    [xa - 0.012, xa + 0.012, xb - 0.012, xb + 0.012].forEach((x, k) =>
      hexNut(drive, `rod-nut-${i}-${k}`, 0.0072, 0.006, M, 'x', x, y, z)
    );
  }
  const sleeve = new THREE.Group();
  sleeve.name = 'sleeve';
  [0.01, 0.043].forEach((x, k) => {
    sleeve.add(at(cylX(`sleeve-ring-${k}`, 0.043, 0.03, M.brass, 64), x, yc, 0));
    sleeve.add(at(ring(`sleeve-edge-a-${k}`, 0.043, 0.0012, M.brass), x - 0.015, yc, 0));
    sleeve.add(at(ring(`sleeve-edge-b-${k}`, 0.043, 0.0012, M.brass), x + 0.015, yc, 0));
  });
  sleeve.add(at(cylX('sleeve-gap', 0.04, 0.004, M.enclosureDark, 48, true), 0.0265, yc, 0));
  drive.add(sleeve);

  const coupling = part(
    'coupling',
    'Magnetic coupling & can',
    'Two magnet rings turn together through a thin stainless separating can, so torque crosses into the pump with no shaft seal and no path for gas to reach the motor.',
    [0, 0.26, 0]
  );
  const outerMag = new THREE.Group();
  outerMag.name = 'coupling-outer';
  outerMag.position.set(0.0265, yc, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const mag = box(`outer-magnet-${i}`, 0.05, 0.012, 0.014, i % 2 ? M.castIron : M.steel);
    mag.position.set(0, Math.cos(a) * 0.033, Math.sin(a) * 0.033);
    mag.rotation.x = -a;
    outerMag.add(mag);
  }
  coupling.add(outerMag);
  coupling.add(at(cylX('containment-can', 0.025, 0.07, M.stainless, 48), 0.03, yc, 0));
  coupling.add(at(ring('can-lip', 0.026, 0.0016, M.stainless), -0.005, yc, 0));
  const innerMag = new THREE.Group();
  innerMag.name = 'coupling-inner';
  innerMag.position.set(0.0265, yc, 0);
  innerMag.add(cylX('inner-rotor', 0.019, 0.048, M.castIron, 24));
  coupling.add(innerMag);
  coupling.add(at(cylX('pump-shaft', 0.021, 0.034, M.castIron, 32), 0.072, yc, 0));
  coupling.add(at(ring('pump-shaft-collar', 0.022, 0.0018, M.stainless), 0.058, yc, 0));

  const head = part(
    'head',
    'Pump head & buffer gallery',
    'Cast-aluminium dome bolted to the outlet flange. The oil-free compression chamber and the ring-shaped buffer gallery sit inside it and smooth delivery to the injector.',
    [0.16, 0, 0]
  );
  const dome = latheX(
    'head-dome',
    [
      [0.05, 0],
      [0.058, 0.004],
      [0.064, 0.02],
      [hr, 0.045],
      [0.063, 0.07],
      [0.054, 0.092],
      [0.04, 0.106],
      [0.026, 0.113],
      [0, 0.116],
    ],
    M.aluminium
  );
  head.add(at(dome, xb + 0.008, yc, 0));
  head.add(at(ring('head-flange-seam', 0.051, 0.0016, M.aluminium), xb + 0.009, yc, 0));
  head.add(
    at(cylY('outlet-boss', 0.016, 0.02, M.aluminium, 32, true), hx - 0.012, yc + hr - 0.004, 0)
  );

  const gallery = part(
    'gallery',
    'Compression chamber & impeller',
    'Oil-free impeller inside a polished chamber, wrapped by the internal buffer gallery that feeds a steady pressure to the outlet.',
    [0.16, 0.2, 0]
  );
  const torus = mesh('buffer-gallery', new THREE.TorusGeometry(0.046, 0.011, 16, 64), M.stainless);
  torus.rotation.y = Math.PI / 2;
  gallery.add(at(torus, hx, yc, 0));
  gallery.add(at(cylX('chamber', 0.033, 0.04, M.stainless, 48), hx, yc, 0));
  const impeller = new THREE.Group();
  impeller.name = 'impeller';
  impeller.position.set(hx - 0.004, yc, 0);
  impeller.add(cylX('impeller-hub', 0.01, 0.034, M.castIron, 20));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const blade = box(`impeller-blade-${i}`, 0.03, 0.022, 0.0025, M.stainless);
    blade.position.set(0, Math.cos(a) * 0.017, Math.sin(a) * 0.017);
    blade.rotation.x = -a + 0.5;
    impeller.add(blade);
  }
  gallery.add(impeller);

  const inlet = part(
    'inlet',
    'CNG inlet port',
    'Black hexagonal inlet fitting on the pump axis. Low-pressure CNG enters here.',
    [0.26, 0, 0]
  );
  const ix = xb + 0.008 + 0.116;
  inlet.add(at(cylX('inlet-boss', 0.026, 0.012, M.aluminium, 48), ix - 0.004, yc, 0));
  inlet.add(at(cylX('inlet-hex', 0.026, 0.024, M.connector, 6), ix + 0.014, yc, 0));
  inlet.add(at(cylX('inlet-chamfer', 0.023, 0.004, M.connector, 32, true), ix + 0.028, yc, 0));
  inlet.add(at(cylX('inlet-bore', 0.012, 0.006, M.enclosureDark, 32, true), ix + 0.029, yc, 0));
  for (let i = 0; i < 4; i++) {
    inlet.add(
      at(ring(`inlet-thread-${i}`, 0.012, 0.0008, M.rubber), ix + 0.02 + i * 0.0025, yc, 0)
    );
  }

  const outlet = part(
    'outlet',
    'Outlet & pressure sensor',
    'Stainless and brass fittings rising at 30 degrees to a sealed pressure sensor that holds an adjustable set-point.',
    [0.06, 0.2, 0]
  );
  const stack = new THREE.Group();
  stack.name = 'outlet-stack';
  stack.position.set(hx - 0.012, yc + hr + 0.004, 0);
  stack.rotation.z = -0.52;
  const seg = (name: string, r: number, h: number, y: number, mat: THREE.Material, sides = 32) =>
    stack.add(at(cylY(name, r, h, mat, sides, true), 0, y, 0));
  seg('stub', 0.009, 0.02, 0.01, M.stainless);
  seg('stub-hex', 0.0135, 0.012, 0.024, M.stainless, 6);
  seg('brass-nut', 0.0128, 0.014, 0.037, M.brass, 6);
  seg('brass-collar', 0.0105, 0.004, 0.046, M.brass);
  seg('adapter', 0.01, 0.012, 0.054, M.stainless);
  seg('adapter-hex', 0.0135, 0.012, 0.066, M.stainless, 6);
  seg('sensor-body', 0.0125, 0.042, 0.093, M.connector);
  for (let i = 0; i < 3; i++)
    seg(`sensor-rib-${i}`, 0.0132, 0.0025, 0.104 + i * 0.006, M.connector);
  seg('sensor-tip', 0.0068, 0.016, 0.122, M.connector);
  for (let i = 0; i < 5; i++) {
    const r = ringY(`tip-thread-${i}`, 0.0069, 0.0008, M.connector);
    stack.add(at(r, 0, 0.116 + i * 0.0028, 0));
  }
  seg('sensor-bore', 0.003, 0.003, 0.1305, M.enclosureDark);
  outlet.add(stack);

  const legs = part(
    'legs',
    'Splayed mounting legs',
    'Two folded stainless brackets under the flanges, each on two splayed feet with rubber isolation pads.',
    [0, -0.1, 0]
  );
  const footY = 0.006;
  [xa, xb].forEach((x, k) => {
    const dir = k ? 1 : -1;
    legs.add(at(box(`leg-saddle-${k}`, 0.03, 0.006, 0.07, M.stainless), x, yc - 0.069, 0));
    [-1, 1].forEach((s) => {
      const fx = x + dir * 0.012;
      const fz = s * 0.072;
      const top = new THREE.Vector3(x, yc - 0.069, s * 0.03);
      const foot = new THREE.Vector3(fx, footY + 0.016, fz);
      const dy = top.y - foot.y;
      const dz = top.z - foot.z;
      const strut = box(`leg-strut-${k}-${s}`, 0.022, Math.hypot(dy, dz), 0.004, M.stainless);
      strut.position.copy(top).add(foot).multiplyScalar(0.5);
      strut.rotation.x = Math.atan2(dz, dy);
      legs.add(strut);
      const gusset = box(
        `leg-gusset-${k}-${s}`,
        0.004,
        Math.hypot(dy, dz) * 0.7,
        0.012,
        M.stainless,
        true
      );
      gusset.position.copy(strut.position);
      gusset.rotation.x = strut.rotation.x;
      legs.add(gusset);
      legs.add(
        at(
          rbox(`leg-pad-${k}-${s}`, 0.03, 0.004, 0.022, 0.0019, M.stainless, true),
          fx,
          footY + 0.014,
          fz
        )
      );
      legs.add(at(cylY(`leg-foot-${k}-${s}`, 0.012, 0.012, M.rubber, 24, true), fx, footY, fz));
      hexNut(legs, `leg-bolt-${k}-${s}`, 0.0045, 0.004, M, 'y', fx, footY + 0.019, fz);
    });
  });

  const cables = part(
    'cables',
    'Power cables',
    'Red and black supply leads through sealed glands on the motor end cap. Every electrical connection stays on the motor side.',
    [-0.2, 0, 0]
  );
  (
    [
      [1, M.connector],
      [-1, M.estop],
    ] as [number, THREE.Material][]
  ).forEach(([s, mat]) => {
    const gy = yc + s * 0.022;
    cables.add(
      tube(
        `cable-${s}`,
        [
          [xm0 - 0.036, gy, 0.012],
          [xm0 - 0.07, gy - 0.002, 0.014],
          [xm0 - 0.1, gy - 0.012 + s * 0.006, 0.02],
          [xm0 - 0.13, gy - 0.03 + s * 0.01, 0.03],
        ],
        0.0042,
        mat
      )
    );
  });

  const built = finish(root, [
    motor,
    stator,
    drive,
    coupling,
    head,
    gallery,
    inlet,
    outlet,
    legs,
    cables,
  ]);
  const P = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
  const oy = yc + hr + 0.004;
  const ox = hx - 0.012;
  const up = (d: number): [number, number, number] =>
    P(ox + Math.sin(0.52) * d, oy + Math.cos(0.52) * d, 0);
  built.flow = {
    xray: ['motor', 'head', 'drive'],
    xrayCore: ['coupling'],
    note: 'Low-pressure CNG enters the inlet, is compressed oil-free by the impeller, swirls through the buffer gallery and leaves the outlet at a steady pressure. The motor side never touches the gas.',
    streams: [
      {
        mode: 'gas',
        count: 220,
        reduce: 4,
        points: [
          P(ix + 0.11, yc, 0),
          P(ix + 0.04, yc, 0),
          P(hx + 0.02, yc, 0),
          P(hx, yc - 0.03, 0.03),
          P(hx - 0.004, yc - 0.046, 0),
          P(hx - 0.006, yc, -0.046),
          P(hx - 0.008, yc + 0.04, -0.02),
          P(ox, oy, 0),
          up(0.06),
          up(0.14),
        ],
        radii: [0.02, 0.014, 0.022, 0.012, 0.01, 0.01, 0.009, 0.008, 0.007, 0.009],
      },
    ],
  };
  built.tick = (dt: number) => {
    const w = dt * 14;
    rotor.rotation.x += w;
    outerMag.rotation.x += w;
    innerMag.rotation.x += w;
    impeller.rotation.x += w;
  };
  return built;
}

function truckWheel(
  grp: THREE.Group,
  key: string,
  x: number,
  z: number,
  r: number,
  w: number,
  M: MaterialSet,
  dual = false
) {
  const sides = dual ? [-1, 1] : [0];
  const side = Math.sign(z);
  sides.forEach((d) => {
    const zz = z + d * (w / 2 + 0.01) * side;
    grp.add(at(cylZ(`${key}-tyre-${d}`, r, w, M.tyre, 40, false), x, r, zz));
    for (let i = 0; i < 5; i++) {
      grp.add(
        at(
          ringZ(`${key}-tread-${d}-${i}`, r - 0.002, 0.006, M.tyre),
          x,
          r,
          zz - w / 2 + 0.03 + i * ((w - 0.06) / 4)
        )
      );
    }
    grp.add(at(cylZ(`${key}-rim-${d}`, r * 0.58, w * 0.9, M.galvanised, 32), x, r, zz));
  });
  const outer = z + (dual ? (w + 0.01) * side : 0) + side * (w / 2 + 0.004);
  grp.add(at(cylZ(`${key}-disc`, r * 0.56, 0.012, M.galvanised, 32), x, r, outer));
  grp.add(at(cylZ(`${key}-hub`, r * 0.2, 0.06, M.steel, 24), x, r, outer + side * 0.03));
  grp.add(at(cylZ(`${key}-hubcap`, r * 0.12, 0.03, M.stainless, 20), x, r, outer + side * 0.06));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    grp.add(
      at(
        cylZ(`${key}-stud-${i}`, 0.012, 0.03, M.stainless, 6),
        x + Math.cos(a) * r * 0.3,
        r + Math.sin(a) * r * 0.3,
        outer + side * 0.02
      )
    );
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    grp.add(
      at(
        cylZ(`${key}-vent-${i}`, 0.03, 0.014, M.enclosureDark, 10),
        x + Math.cos(a) * r * 0.44,
        r + Math.sin(a) * r * 0.44,
        outer + side * 0.004
      )
    );
  }
}

const ringZ = (name: string, r: number, t: number, mat: THREE.Material, detail = true) =>
  mesh(name, new THREE.TorusGeometry(r, t, 6, 48), mat, detail);

export function createTruck(M: MaterialSet): BuiltModel {
  const root = new THREE.Group();
  root.name = 'truck-tractor-6x4';
  const P = M.truckPaint;
  const R = 0.52;
  const railY = 1.02;
  const railH = 0.28;
  const railZ = 0.43;
  const cabX0 = 1.3;
  const cabX1 = 3.12;
  const cabY0 = 1.18;
  const cabY1 = 3.42;
  const cabW = 2.48;
  const axF = 2.42;
  const axR1 = -1.12;
  const axR2 = -2.48;

  const chassis = part(
    'chassis',
    'Chassis & suspension',
    'Twin C-section ladder frame on a front leaf-spring axle and a tandem rear bogie.',
    [0, -0.4, 0]
  );
  [-1, 1].forEach((s) => {
    chassis.add(
      at(
        box(`rail-web-${s}`, 5.95, railH, 0.012, M.enclosureDark),
        -0.1,
        railY + railH / 2,
        s * railZ
      )
    );
    chassis.add(
      at(
        box(`rail-top-${s}`, 5.95, 0.012, 0.09, M.enclosureDark),
        -0.1,
        railY + railH,
        s * (railZ - 0.04)
      )
    );
    chassis.add(
      at(box(`rail-bot-${s}`, 5.95, 0.012, 0.09, M.enclosureDark), -0.1, railY, s * (railZ - 0.04))
    );
    for (let i = 0; i < 24; i++)
      chassis.add(
        at(
          cylZ(`rail-rivet-${s}-${i}`, 0.012, 0.016, M.steel, 8),
          -2.9 + i * 0.25,
          railY + railH * 0.5,
          s * (railZ + 0.008)
        )
      );
    [axF, axR1, axR2].forEach((ax, k) => {
      const spring = box(`spring-${k}-${s}`, k ? 1.1 : 1.3, 0.09, 0.09, M.enclosureDark);
      chassis.add(at(spring, ax, R + 0.18, s * railZ));
      for (let l = 0; l < 4; l++)
        chassis.add(
          at(
            box(`leaf-${k}-${s}-${l}`, (k ? 1.0 : 1.2) - l * 0.18, 0.016, 0.088, M.steel),
            ax,
            R + 0.12 - l * 0.02,
            s * railZ
          )
        );
      chassis.add(
        at(box(`ubolt-${k}-${s}`, 0.12, 0.22, 0.11, M.galvanised), ax, R + 0.12, s * railZ)
      );
      chassis.add(
        at(
          cylY(`damper-${k}-${s}`, 0.035, 0.42, M.enclosureDark, 16),
          ax + 0.35,
          R + 0.38,
          s * (railZ + 0.08)
        )
      );
    });
  });
  [-2.95, -2.1, -1.5, -0.5, 0.4, 1.4, 2.6].forEach((x, i) =>
    chassis.add(at(box(`cross-${i}`, 0.12, 0.2, railZ * 2, M.enclosureDark), x, railY + 0.14, 0))
  );
  [axF, axR1, axR2].forEach((ax, k) => {
    chassis.add(at(cylZ(`axle-${k}`, k ? 0.1 : 0.07, 1.9, M.enclosureDark, 20), ax, R, 0));
    if (k)
      chassis.add(
        at(mesh(`diff-${k}`, new THREE.SphereGeometry(0.24, 24, 16), M.castIron), ax, R, 0)
      );
  });
  chassis.add(at(cylX('propshaft', 0.05, 3.2, M.steel, 16), 0.1, R + 0.12, 0));
  chassis.add(at(box('bumper', 0.3, 0.42, 2.5, M.enclosureDark), cabX1 + 0.1, 0.78, 0));
  chassis.add(at(box('bumper-step', 0.2, 0.05, 2.0, M.galvanised), cabX1 + 0.15, 0.58, 0));
  [-1, 1].forEach((s) => {
    chassis.add(
      at(rbox(`foglamp-${s}`, 0.04, 0.12, 0.22, 0.03, M.glass, true), cabX1 + 0.26, 0.8, s * 0.9)
    );
    chassis.add(at(box(`tow-${s}`, 0.06, 0.08, 0.12, M.safetyYellow), cabX1 + 0.27, 0.66, s * 0.4));
  });

  const wheels = part(
    'wheels',
    'Wheels & tyres',
    'Steer axle on single tyres and a tandem drive bogie on dual tyres, 315/80 R22.5 size.',
    [0, 0, 0]
  );
  [-1, 1].forEach((s) => {
    truckWheel(wheels, `wf-${s}`, axF, s * 1.0, R, 0.3, M);
    truckWheel(wheels, `wr1-${s}`, axR1, s * 0.86, R, 0.28, M, true);
    truckWheel(wheels, `wr2-${s}`, axR2, s * 0.86, R, 0.28, M, true);
  });

  const cab = part(
    'cab',
    'Cab-over cab',
    'Tilting steel cab with a high roof, air deflector, sleeper section and full-width windscreen.',
    [0.6, 0.5, 0]
  );
  const cabL = cabX1 - cabX0;
  const cabH = cabY1 - cabY0;
  cab.add(
    at(rbox('cab-shell', cabL, cabH, cabW, 0.14, P), (cabX0 + cabX1) / 2, cabY0 + cabH / 2, 0)
  );
  cab.add(
    at(
      rbox('roof-deflector', cabL * 0.85, 0.32, cabW * 0.96, 0.12, P),
      (cabX0 + cabX1) / 2 - 0.08,
      cabY1 + 0.12,
      0
    )
  );
  cab.add(
    at(
      rbox('windscreen', 0.05, 0.92, cabW * 0.9, 0.04, M.glass),
      cabX1 + 0.005,
      cabY0 + cabH * 0.66,
      0
    )
  );
  cab.add(
    at(
      box('screen-bar', 0.04, 0.06, cabW * 0.92, M.enclosureDark),
      cabX1 + 0.02,
      cabY0 + cabH * 0.46,
      0
    )
  );
  for (let i = 0; i < 2; i++) {
    const wiper = box(`wiper-${i}`, 0.02, 0.62, 0.025, M.enclosureDark, true);
    wiper.rotation.x = 0.9;
    cab.add(at(wiper, cabX1 + 0.035, cabY0 + cabH * 0.55, -0.55 + i * 1.0));
  }
  cab.add(
    at(rbox('grille', 0.04, 0.62, cabW * 0.7, 0.03, M.enclosureDark), cabX1 + 0.01, cabY0 + 0.42, 0)
  );
  for (let i = 0; i < 7; i++)
    cab.add(
      at(
        box(`grille-slat-${i}`, 0.05, 0.03, cabW * 0.68, M.galvanised, true),
        cabX1 + 0.02,
        cabY0 + 0.18 + i * 0.08,
        0
      )
    );
  cab.add(
    at(
      rbox('badge-plate', 0.03, 0.08, 0.5, 0.02, M.galvanised, true),
      cabX1 + 0.03,
      cabY0 + 0.82,
      0
    )
  );
  [-1, 1].forEach((s) => {
    cab.add(
      at(
        rbox(`headlamp-${s}`, 0.06, 0.18, 0.42, 0.04, M.glassClear, true),
        cabX1 + 0.01,
        cabY0 + 0.1,
        s * 0.92
      )
    );
    cab.add(
      at(
        rbox(`indicator-${s}`, 0.06, 0.08, 0.12, 0.02, M.ledYellow, true),
        cabX1 + 0.01,
        cabY0 + 0.1,
        s * 1.18
      )
    );
    cab.add(
      at(
        rbox(`side-window-${s}`, 0.62, 0.62, 0.03, 0.04, M.glass),
        cabX1 - 0.42,
        cabY0 + cabH * 0.67,
        s * (cabW / 2 + 0.002)
      )
    );
    cab.add(
      at(
        box(`door-seam-f-${s}`, 0.008, cabH * 0.8, 0.006, M.enclosureDark, true),
        cabX1 - 0.06,
        cabY0 + cabH * 0.48,
        s * (cabW / 2 + 0.003)
      )
    );
    cab.add(
      at(
        box(`door-seam-r-${s}`, 0.008, cabH * 0.8, 0.006, M.enclosureDark, true),
        cabX1 - 0.98,
        cabY0 + cabH * 0.48,
        s * (cabW / 2 + 0.003)
      )
    );
    cab.add(
      at(
        box(`door-handle-${s}`, 0.16, 0.035, 0.03, M.galvanised, true),
        cabX1 - 0.86,
        cabY0 + cabH * 0.42,
        s * (cabW / 2 + 0.015)
      )
    );
    cab.add(
      at(
        rbox(`sleeper-vent-${s}`, 0.5, 0.3, 0.02, 0.02, M.enclosureDark, true),
        cabX0 + 0.35,
        cabY0 + cabH * 0.6,
        s * (cabW / 2 + 0.004)
      )
    );
    const arm = tube(
      `mirror-arm-${s}`,
      [
        [cabX1 - 0.1, cabY0 + cabH * 0.85, (s * cabW) / 2],
        [cabX1 + 0.08, cabY0 + cabH * 0.86, s * (cabW / 2 + 0.22)],
        [cabX1 + 0.1, cabY0 + cabH * 0.7, s * (cabW / 2 + 0.3)],
      ],
      0.016,
      M.enclosureDark
    );
    cab.add(arm);
    cab.add(
      at(
        rbox(`mirror-${s}`, 0.06, 0.42, 0.2, 0.03, M.enclosureDark),
        cabX1 + 0.1,
        cabY0 + cabH * 0.62,
        s * (cabW / 2 + 0.32)
      )
    );
    cab.add(
      at(
        rbox(`mirror-glass-${s}`, 0.012, 0.38, 0.17, 0.02, M.glassClear, true),
        cabX1 + 0.135,
        cabY0 + cabH * 0.62,
        s * (cabW / 2 + 0.32)
      )
    );
    for (let i = 0; i < 3; i++)
      cab.add(
        at(
          box(`step-${s}-${i}`, 0.34, 0.03, 0.22, M.galvanised),
          cabX1 - 0.5,
          0.42 + i * 0.3,
          s * (cabW / 2 - 0.08)
        )
      );
    cab.add(
      at(
        box(`grab-${s}`, 0.03, 0.8, 0.03, M.stainless, true),
        cabX1 - 1.08,
        cabY0 + cabH * 0.5,
        s * (cabW / 2 + 0.03)
      )
    );
    cab.add(
      at(
        rbox(`front-guard-${s}`, 0.9, 0.08, 0.38, 0.03, M.enclosureDark),
        axF,
        R * 2 + 0.06,
        s * 1.02
      )
    );
    cab.add(
      at(
        box(`marker-${s}`, 0.06, 0.04, 0.12, M.ledYellow, true),
        cabX0 + 0.3,
        cabY1 + 0.3,
        s * 0.95
      )
    );
  });
  [-0.45, 0, 0.45].forEach((z, i) =>
    cab.add(
      at(box(`roof-lamp-${i}`, 0.05, 0.05, 0.1, M.ledYellow, true), cabX1 - 0.15, cabY1 + 0.29, z)
    )
  );

  const exhaust = part(
    'exhaust',
    'Exhaust stack',
    'Vertical exhaust stack behind the cab with a perforated heat shield and rain cap.',
    [-0.3, 0.3, 0]
  );
  const ex = cabX0 - 0.16;
  const ez = 0.98;
  exhaust.add(at(cylY('stack', 0.07, 2.3, M.stainless, 24), ex, 1.95, ez));
  exhaust.add(at(cylY('stack-shield', 0.1, 1.2, M.perforated, 24), ex, 2.1, ez));
  exhaust.add(at(cylY('stack-tip', 0.08, 0.12, M.heatTint, 24, true), ex, 3.12, ez));
  [1.4, 2.7].forEach((y, i) =>
    exhaust.add(
      at(box(`stack-clamp-${i}`, 0.04, 0.05, 0.3, M.galvanised, true), ex + 0.05, y, ez - 0.12)
    )
  );
  exhaust.add(at(cylX('silencer', 0.24, 0.9, M.stainless, 32), 0.75, 0.9, 0.88));
  exhaust.add(at(cylY('intake-snorkel', 0.12, 1.9, M.enclosureDark, 24), ex, 2.15, -0.98));
  exhaust.add(at(rbox('intake-cap', 0.3, 0.12, 0.3, 0.04, M.enclosureDark, true), ex, 3.15, -0.98));
  const top = new THREE.Object3D();
  top.name = 'exhaust-top';
  top.position.set(ex, 3.2, ez);
  exhaust.add(top);

  const tanks = part(
    'tanks',
    'Fuel & air tanks',
    'Aluminium diesel tank and air reservoirs on the frame rails.',
    [0, 0, 0.5]
  );
  tanks.add(at(rbox('diesel-tank', 1.2, 0.62, 0.62, 0.18, M.aluminium), -0.15, 0.95, 0.8));
  tanks.add(at(cylY('diesel-cap', 0.06, 0.05, M.stainless, 20, true), -0.15, 1.28, 0.95));
  [-0.55, 0.25].forEach((x, i) =>
    tanks.add(at(box(`tank-strap-${i}`, 0.05, 0.66, 0.66, M.galvanised, true), x, 0.95, 0.8))
  );
  [0, 1].forEach((i) =>
    tanks.add(
      at(
        cylX(`air-tank-${i}`, 0.12, 0.8, M.enclosureDark, 20),
        -1.8 + i * 0.05,
        0.84 + i * 0.26,
        -0.72
      )
    )
  );
  tanks.add(at(rbox('battery-box', 0.7, 0.4, 0.5, 0.04, M.enclosureDark), 0.35, 0.86, -0.82));

  const coupling = part(
    'fifth-wheel',
    'Fifth wheel',
    'Fifth-wheel coupling plate on the rear bogie for the semi-trailer kingpin.',
    [0, 0.3, 0]
  );
  coupling.add(
    at(cylY('fifth-plate', 0.62, 0.06, M.enclosureDark, 40), -1.8, railY + railH + 0.14, 0)
  );
  coupling.add(
    at(box('fifth-mount', 0.9, 0.12, 0.9, M.enclosureDark), -1.8, railY + railH + 0.06, 0)
  );
  coupling.add(
    at(box('fifth-slot', 0.62, 0.065, 0.12, M.castIron, true), -2.1, railY + railH + 0.15, 0)
  );
  [-1, 1].forEach((s) => {
    coupling.add(
      at(
        rbox(`rear-guard-${s}`, 1.7, 0.05, 0.62, 0.02, M.enclosureDark),
        (axR1 + axR2) / 2,
        R * 2 + 0.1,
        s * 0.86
      )
    );
    coupling.add(
      at(
        rbox(`rear-lamp-${s}`, 0.06, 0.14, 0.3, 0.03, M.ledRed, true),
        -3.06,
        railY + 0.1,
        s * 0.85
      )
    );
  });

  const mounts = new THREE.Group();
  mounts.name = 'anchors';
  const add = (name: string, x: number, y: number, z: number) => {
    const o = new THREE.Object3D();
    o.name = name;
    o.position.set(x, y, z);
    mounts.add(o);
  };
  chassis.add(
    at(box('booster-deck', 0.62, 0.02, 0.36, M.galvanised), -0.62, railY + railH - 0.01, -0.7)
  );
  [-0.85, -0.39].forEach((x, i) =>
    chassis.add(
      at(box(`booster-arm-${i}`, 0.05, 0.18, 0.34, M.enclosureDark), x, railY + railH - 0.1, -0.62)
    )
  );
  add('cng-rack', 0.62, railY + railH, 0);
  add('cng-booster', -0.62, railY + railH, -0.72);
  add('engine-inlet', cabX0 + 0.55, 1.15, -0.25);
  chassis.add(mounts);

  return finish(root, [chassis, wheels, cab, exhaust, tanks, coupling]);
}

export const MODEL_FACTORIES = {
  scr: createScrSystem,
  dpf: createDpf,
  dosing: createDosing,
  atcu: createAtcu,
  regen: createRegen,
  eheater: createEheater,
  oxb: createOxb,
  injector: createInjector,
  nonox: createNonox,
  nonoxhp: createNonoxHp,
  hcscr: createHcscr,
  cscr: createCscr,
  datsat: createDatsat,
  pump: createPump,
  maxforce: createMaxforce,
  cngb: createCngBooster,
  canopy: createGensetCanopy,
  open: createGensetOpen,
  marine: createMarineEngine,
  truck: createTruck,
} as const;

export type ModelKey = keyof typeof MODEL_FACTORIES;
