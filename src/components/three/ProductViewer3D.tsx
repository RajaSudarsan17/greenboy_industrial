'use client';

import { useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { motion } from 'motion/react';
import type { ModelKey, PartInfo } from './models';
import { GENERATED } from '@/components/cinematic/generated';
import { FS_ICON, useFullscreen } from '@/hooks/useFullscreen';

export interface ViewerModel {
  key: ModelKey;
  label: string;
  caption: string;
  poster: string;
}

export const VIEWER_MODELS: ViewerModel[] = [
  {
    key: 'canopy',
    label: 'GB-GS500 Canopy Genset',
    caption: '500 kVA · acoustic canopy · digital control panel',
    poster: 'gb/genset-gs500',
  },
  {
    key: 'open',
    label: 'GB-GS Open Skid Genset',
    caption: 'Open frame for plant rooms · 25–1250 kVA',
    poster: 'gb/genset-line',
  },
  {
    key: 'marine',
    label: 'GB-DG Heavy Duty Engine',
    caption: 'Turbocharged common-rail diesel · 750–1000 kW',
    poster: 'gb/engine-dg1000',
  },
];

export interface ViewerControl {
  choose: (k: ModelKey) => void;
  select: (id: string | null) => void;
}

interface Props {
  models?: ModelKey[];
  initial?: ModelKey;
  variant?: 'full' | 'hero';
  studio?: boolean;
  /** Model and its exploded view only: no gas flow and no X-ray (the Product Teardown carries the working view). */
  lean?: boolean;
  className?: string;
  controlRef?: MutableRefObject<ViewerControl | null>;
  onModelChange?: (k: ModelKey) => void;
  onSelect?: (id: string | null) => void;
  fsOverlay?: ReactNode;
}

const SOOT = 'bg-[#2a2622] ring-1 ring-ink/30';
const NOX = 'bg-[#d0742c]';
const COHC = 'bg-[#7d838c]';
const CLEAN = 'bg-[#e2fccc]';
const CO2 = 'bg-[#f3feef]';
const UREA = 'bg-[#6bf33b]';
const GAS_LOW = 'bg-[#9bba92]';
const GAS_HIGH = 'bg-[#dbf9a5]';
const NH3 = 'bg-[#4fd1ae]';

const LEGEND: Record<string, Record<'in' | 'out', [string, string][]>> = {
  scr: {
    in: [
      ['Soot (PM)', SOOT],
      ['NOx', NOX],
      ['CO · HC', COHC],
    ],
    out: [
      ['N₂ + H₂O', CLEAN],
      ['CO₂', CO2],
      ['Reductant', UREA],
    ],
  },
  dpf: {
    in: [
      ['Soot (PM)', SOOT],
      ['CO · HC', COHC],
      ['NOx', NOX],
    ],
    out: [
      ['CO₂ + H₂O', CO2],
      ['NOx to SCR', NOX],
    ],
  },
  dosing: {
    in: [
      ['NOx', NOX],
      ['Reductant spray', UREA],
    ],
    out: [['NH₃ mixed with NOx, to SCR', NH3]],
  },
  regen: {
    in: [
      ['Soot (PM)', SOOT],
      ['CO · HC', COHC],
    ],
    out: [
      ['CO₂ + H₂O', CO2],
      ['Clean exhaust', CLEAN],
    ],
  },
  eheater: {
    in: [['Cold exhaust', COHC]],
    out: [['Heated exhaust', CLEAN]],
  },
  oxb: {
    in: [['Cool exhaust', COHC]],
    out: [['Hot exhaust to DPF', CLEAN]],
  },
  injector: {
    in: [['Reductant', UREA]],
    out: [['Fine spray', NH3]],
  },
  nonox: {
    in: [
      ['NOx', NOX],
      ['Reductant spray', UREA],
    ],
    out: [['N₂ + H₂O', CLEAN]],
  },
  nonoxhp: {
    in: [
      ['NOx', NOX],
      ['Reductant spray', UREA],
    ],
    out: [['N₂ + H₂O', CLEAN]],
  },
  hcscr: {
    in: [
      ['NOx', NOX],
      ['CO · HC', COHC],
    ],
    out: [
      ['N₂ + H₂O', CLEAN],
      ['CO₂', CO2],
    ],
  },
  cscr: {
    in: [
      ['NOx', NOX],
      ['Reductant spray', UREA],
    ],
    out: [['N₂ + H₂O', CLEAN]],
  },
  pump: {
    in: [['Reductant from tank', UREA]],
    out: [['Pressurised supply to injector', NH3]],
  },
  cngb: {
    in: [['Low-pressure CNG', GAS_LOW]],
    out: [['Steady pressure to injector', GAS_HIGH]],
  },
};

export default function ProductViewer3D({
  models = ['scr', 'dpf', 'dosing', 'atcu'],
  initial = 'scr',
  variant = 'full',
  studio = false,
  lean = false,
  className = '',
  controlRef,
  onModelChange,
  onSelect,
  fsOverlay,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const fs = useFullscreen(rootRef);
  const apiRef = useRef<{
    setModel: (k: ModelKey) => void;
    setExplode: (v: number) => void;
    select: (id: string | null) => void;
    setFlow: (on: boolean) => void;
    zoom: (f: number) => void;
    turn: (deg: number) => void;
    reset: () => void;
  } | null>(null);
  const [active, setActive] = useState<ModelKey>(initial);
  const [explode, setExplode] = useState(0);
  const [parts, setParts] = useState<PartInfo[]>([]);
  const [selected, setSelected] = useState<PartInfo | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unsupported'>('loading');
  const [flowOn, setFlowOn] = useState(!lean);
  const [flowNote, setFlowNote] = useState<string | null>(null);
  const [hasFlow, setHasFlow] = useState(true);
  const wantRef = useRef<{
    model: ModelKey;
    explode: number;
    flow: boolean;
    select: string | null;
  }>({ model: initial, explode: 0, flow: !lean, select: null });
  const startRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let cleanup = () => {};

    const init = async () => {
      const THREE = await import('three');
      const { OrbitControls } = await import('three/examples/jsm/controls/OrbitControls.js');
      const { RoomEnvironment } =
        await import('three/examples/jsm/environments/RoomEnvironment.js');
      const { createMaterials } = await import('./materials');
      const { MODEL_FACTORIES, disposeModelGeometry } = await import('./models');
      const { createFlow } = await import('./flow');
      const { loadPartMeshes, swapPartMeshes, GLB_URLS, GLB_HD_URLS } = await import('./glbParts');
      const { getTheme, onThemeChange } = await import('@/lib/theme');
      const breathe = () => new Promise<void>((r) => window.setTimeout(r, 0));
      await breathe();
      if (disposed) return;

      let renderer: import('three').WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        });
      } catch {
        setStatus('unsupported');
        return;
      }
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const maxDpr = Math.min(window.devicePixelRatio || 1, 2);
      const minDpr = Math.min(maxDpr, Math.max(1, maxDpr * 0.8));
      let dpr = maxDpr;
      renderer.setPixelRatio(dpr);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.shadowMap.autoUpdate = false;
      renderer.domElement.style.touchAction = variant === 'hero' ? 'pan-y' : 'none';
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      await breathe();
      scene.environment = envTex;

      const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 100);

      const key = new THREE.DirectionalLight('#fff4e6', 2.4);
      key.position.set(4, 6, 5);
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.bias = -0.0004;
      key.shadow.normalBias = 0.02;
      scene.add(key);
      scene.add(key.target);
      const catcher = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.ShadowMaterial({ color: '#070c05', opacity: 0.32, depthWrite: false })
      );
      catcher.rotation.x = -Math.PI / 2;
      catcher.position.y = 0.008;
      catcher.renderOrder = 2;
      catcher.receiveShadow = true;
      scene.add(catcher);
      const fill = new THREE.HemisphereLight('#d3eacd', '#0c140b', 0.6);
      scene.add(fill);
      const rim = new THREE.DirectionalLight('#79dd51', 2.2);
      rim.position.set(-5, 3, -4);
      scene.add(rim);
      const thermalRim = new THREE.DirectionalLight('#ff6a1f', 1.1);
      thermalRim.position.set(5, 1.5, -5);
      scene.add(thermalRim);
      const complianceRim = new THREE.DirectionalLight('#10b981', 0.45);
      complianceRim.position.set(0, -1.5, -6);
      scene.add(complianceRim);

      const shadowTex = (() => {
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const g = c.getContext('2d')!;
        const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        grd.addColorStop(0, 'rgba(0,0,0,0.85)');
        grd.addColorStop(0.55, 'rgba(0,0,0,0.35)');
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grd;
        g.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
      })();
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.6,
        })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = 0.004;
      ground.renderOrder = 1;
      scene.add(ground);
      const gridMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color('#6ed536') },
          uSize: { value: 4 },
          uAlpha: { value: 0.55 },
          uScale: { value: 2 },
        },
        vertexShader: `
          varying vec2 vP;
          void main(){
            vP = (modelMatrix * vec4(position,1.0)).xz;
            gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position,1.0);
          }`,
        fragmentShader: `
          varying vec2 vP;
          uniform float uTime; uniform vec3 uColor; uniform float uSize; uniform float uAlpha; uniform float uScale;
          float line(float v, float w){ float d = abs(fract(v - 0.5) - 0.5) / fwidth(v); return 1.0 - min(d / w, 1.0); }
          void main(){
            float r = length(vP);
            float fade = 1.0 - smoothstep(uSize * 0.35, uSize, r);
            vec2 q = vP * uScale;
            float g = max(line(q.x * 2.0, 1.0), line(q.y * 2.0, 1.0)) * 0.35
                    + max(line(q.x * 0.5, 1.2), line(q.y * 0.5, 1.2)) * 0.5;
            float wave = fract(uTime * 0.18);
            float ring = exp(-pow((r - wave * uSize) * (2.2 / max(uSize * 0.125, 0.05)), 2.0)) * (1.0 - wave);
            float a = (g * 0.5 + ring * 0.6 + g * ring * 1.2) * fade * uAlpha;
            if (a < 0.003) discard;
            gl_FragColor = vec4(uColor, a);
          }`,
      });
      const grid = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), gridMat);
      grid.rotation.x = -Math.PI / 2;
      grid.position.y = 0.001;
      grid.renderOrder = -1;
      grid.visible = studio;
      scene.add(grid);
      const fitShadow = (root: import('three').Object3D) => {
        const bb = new THREE.Box3().setFromObject(root);
        const size = bb.getSize(new THREE.Vector3());
        const c = bb.getCenter(new THREE.Vector3());
        ground.scale.set(size.x * 1.35 + 0.3, size.z * 1.6 + 0.4, 1);
        const r = Math.max(size.x, size.y, size.z) * 0.9 + 0.2;
        catcher.position.set(c.x, 0.008, c.z);
        catcher.scale.set(r * 3, r * 3, 1);
        grid.scale.setScalar(r * 6);
        grid.position.set(c.x, 0.001, c.z);
        gridMat.uniforms.uSize.value = r * 3;
        gridMat.uniforms.uScale.value = 8 / Math.max(r * 3, 0.2);
        key.target.position.copy(c);
        key.position.copy(c).add(new THREE.Vector3(r * 1.2, r * 2.2, r * 1.5));
        const sc = key.shadow.camera;
        sc.left = sc.bottom = -r * 1.4;
        sc.right = sc.top = r * 1.4;
        sc.near = 0.05;
        sc.far = r * 8;
        sc.updateProjectionMatrix();
        root.traverse((o) => {
          const m = o as import('three').Mesh;
          if (m.isMesh) {
            m.castShadow = true;
            m.receiveShadow = false;
          }
        });
      };
      const glowTex = (() => {
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        const g = c.getContext('2d')!;
        const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
        grd.addColorStop(0, 'rgba(110,213,54,0.55)');
        grd.addColorStop(1, 'rgba(110,213,54,0)');
        g.fillStyle = grd;
        g.fillRect(0, 0, 256, 256);
        return new THREE.CanvasTexture(c);
      })();
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(7, 7),
        new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false })
      );
      glow.rotation.x = -Math.PI / 2;
      glow.position.y = 0.002;
      scene.add(glow);

      let showroom: import('./showroom').Showroom | null = null;
      const shadowMat = ground.material as import('three').MeshBasicMaterial;
      const glowMat = glow.material as import('three').MeshBasicMaterial;
      const applyViewerTheme = (t: 'light' | 'dark') => {
        const isLight = t === 'light';
        fill.color.set(isLight ? '#ffffff' : '#d3eacd');
        fill.groundColor.set(isLight ? '#dcead4' : '#0c140b');
        fill.intensity = isLight ? 1.1 : 0.6;
        rim.intensity = isLight ? 1.4 : 2.2;
        shadowMat.opacity = isLight ? 0.3 : 0.6;
        glowMat.opacity = isLight ? 0.55 : 1;
        gridMat.uniforms.uColor.value.set(isLight ? '#439e27' : '#6ed536');
        gridMat.uniforms.uAlpha.value = isLight ? 0.4 : 0.55;
        renderer.toneMappingExposure = isLight ? 1.0 : 1.05;
      };
      applyViewerTheme(getTheme());
      const offTheme = onThemeChange((t) => {
        applyViewerTheme(t);
        flows.forEach((f) => f.setTheme(t === 'light'));
        showroom?.setTheme(t === 'light');
      });

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.enablePan = false;
      controls.minPolarAngle = 0.25;
      controls.maxPolarAngle = Math.PI / 2 - 0.05;
      controls.autoRotate = !reduce;
      controls.autoRotateSpeed = variant === 'hero' ? 1.1 : 0.7;
      controls.enableZoom = variant === 'full';
      let idleTimer = 0;
      controls.addEventListener('start', () => {
        controls.autoRotate = false;
        window.clearTimeout(idleTimer);
      });
      controls.addEventListener('end', () => {
        if (reduce) return;
        idleTimer = window.setTimeout(() => (controls.autoRotate = true), 4000);
      });

      if (studio) {
        const { createShowroom } = await import('./showroom');
        showroom = await createShowroom(THREE, renderer, scene, camera, {
          post: false,
        });
        showroom.setTheme(getTheme() === 'light');
      }
      if (disposed) {
        showroom?.dispose();
        return;
      }

      const M = createMaterials();
      type Built = ReturnType<(typeof MODEL_FACTORIES)['scr']>;
      let model: Built | null = null;
      const built = new Map<ModelKey, Built>();
      const build = (k: ModelKey) => {
        let m = built.get(k);
        if (!m) {
          m = MODEL_FACTORIES[k](M);
          built.set(k, m);
        }
        return m;
      };
      await breathe();
      build(wantRef.current.model);
      await breathe();
      const flowScale = () =>
        (host.clientHeight * renderer.getPixelRatio()) /
        (2 * Math.tan((camera.fov * Math.PI) / 360));
      type Flow = ReturnType<typeof createFlow>;
      const flows = new Map<ModelKey, Flow>();
      let flow: Flow | null = null;
      let flowWanted = wantRef.current.flow;
      let xrayOn = false;
      const xrayMats = new Map<import('three').Material, import('three').Material>();
      const xrayOf = (m: import('three').Material, opacity: number) => {
        let x = xrayMats.get(m);
        if (!x) {
          x = m.clone();
          x.transparent = true;
          x.opacity = opacity;
          x.depthWrite = false;
          xrayMats.set(m, x);
        }
        return x;
      };
      const applyXray = (on: boolean) => {
        if (!model?.flow || on === xrayOn) return;
        xrayOn = on;
        const shells = new Set(model.flow.xray);
        const cores = new Set(model.flow.xrayCore);
        model.parts.forEach((p) => {
          const id = (p.userData.part as PartInfo).id;
          const level = shells.has(id) ? 0.2 : cores.has(id) ? 0.4 : 0;
          if (!level) return;
          p.traverse((o) => {
            const m = o as import('three').Mesh;
            if (!m.isMesh || m.userData.origMat) return;
            if (on) {
              m.userData.solidMat = m.userData.solidMat || m.material;
              m.material = xrayOf(m.userData.solidMat as import('three').Material, level);
            } else if (m.userData.solidMat) {
              m.material = m.userData.solidMat;
              delete m.userData.solidMat;
            }
          });
        });
      };
      const flowFor = (k: ModelKey) => {
        if (!model?.flow || !model.offset) return null;
        let f = flows.get(k);
        if (!f) {
          f = createFlow(model.flow, model.offset);
          f.group.visible = false;
          f.setTheme(getTheme() === 'light');
          f.setScale(flowScale());
          flows.set(k, f);
          model.root.add(f.group);
        }
        return f;
      };
      let explodeTarget = wantRef.current.explode;
      let explodeNow = explodeTarget;
      let selectedPart: import('three').Group | null = null;
      const highlight = new THREE.Color('#32701c');

      const HOME_DIR = new THREE.Vector3(1.1, 0.55, 1.35).normalize();
      const UP = new THREE.Vector3(0, 1, 0);
      const frameModel = (resetView = false) => {
        if (!model) return;
        const r = model.radius * (1 + explodeNow * 0.8);
        const dist =
          (r / Math.sin((camera.fov * Math.PI) / 360)) *
          (variant === 'hero' ? 0.95 : studio ? 0.8 : 1.05);
        const dir = resetView
          ? HOME_DIR.clone()
          : camera.position.clone().sub(controls.target).normalize();
        controls.target.set(
          0,
          (model.focusY ?? model.radius * 0.45) + model.radius * explodeNow * 0.35,
          0
        );
        camera.position.copy(controls.target).addScaledVector(dir, dist);
        controls.minDistance = dist * (studio ? 0.12 : 0.55);
        controls.maxDistance = dist * (studio ? 2.4 : 1.8);
      };

      const setEmissive = (g: import('three').Group | null, on: boolean) => {
        g?.traverse((o) => {
          const m = o as import('three').Mesh;
          if (!m.isMesh) return;
          if (on) {
            m.userData.origMat = m.userData.origMat || m.material;
            const mat = (m.userData.origMat as import('three').MeshStandardMaterial).clone();
            if ('emissive' in mat) {
              mat.emissive = highlight;
              mat.emissiveIntensity = 0.9;
            }
            m.material = mat;
          } else if (m.userData.origMat) {
            (m.material as import('three').Material).dispose();
            m.material = m.userData.origMat;
            delete m.userData.origMat;
            if (!xrayOn && m.userData.solidMat) {
              m.material = m.userData.solidMat;
              delete m.userData.solidMat;
            }
          }
        });
      };

      const focusTarget = new THREE.Vector3();
      const focusPos = new THREE.Vector3();
      let focusing = false;
      const focusOn = (g: import('three').Group | null) => {
        if (!studio || !model) return;
        const dir = camera.position.clone().sub(controls.target).normalize();
        if (g) {
          const box = new THREE.Box3().setFromObject(g);
          const sphere = box.getBoundingSphere(new THREE.Sphere());
          const d = Math.max(
            (sphere.radius / Math.sin((camera.fov * Math.PI) / 360)) * 1.35,
            model.radius * 0.5
          );
          focusTarget.copy(sphere.center);
          focusPos.copy(sphere.center).addScaledVector(dir, d);
        } else {
          const r = model.radius * (1 + explodeNow * 0.8);
          const d = (r / Math.sin((camera.fov * Math.PI) / 360)) * 0.8;
          focusTarget.set(0, model.radius * (0.45 + explodeNow * 0.35), 0);
          focusPos.copy(focusTarget).addScaledVector(dir, d);
        }
        controls.autoRotate = false;
        homing = false;
        focusing = true;
      };

      const select = (id: string | null) => {
        setEmissive(selectedPart, false);
        selectedPart =
          id && model ? (model.parts.find((p) => p.userData.part.id === id) ?? null) : null;
        setEmissive(selectedPart, true);
        setSelected(selectedPart ? (selectedPart.userData.part as PartInfo) : null);
        focusOn(selectedPart);
      };

      const glbDone = new Set<ModelKey>();
      const glbGeos: import('three').BufferGeometry[] = [];
      let pendingUpgrade: Promise<void> = Promise.resolve();
      const upgrade = (k: ModelKey) => {
        const url = (studio ? GLB_HD_URLS : GLB_URLS)[k];
        if (!url || glbDone.has(k)) return;
        glbDone.add(k);
        pendingUpgrade = loadPartMeshes(url)
          .then((src) => {
            const target = built.get(k);
            if (disposed || !target) return;
            const active = model === target;
            const wasXray = xrayOn;
            const sel = selectedPart ? (selectedPart.userData.part as PartInfo).id : null;
            if (active) {
              select(null);
              applyXray(false);
            }
            glbGeos.push(...swapPartMeshes(target, src, M));
            if (active) {
              applyXray(wasXray);
              if (sel) select(sel);
              fitShadow(target.root);
            }
          })
          .catch(() => {});
      };

      const setModel = (k: ModelKey) => {
        if (model) {
          select(null);
          applyXray(false);
          if (flow) flow.group.visible = false;
          scene.remove(model.root);
        }
        model = build(k);
        scene.add(model.root);
        fitShadow(model.root);
        if (showroom) {
          const bb = new THREE.Box3().setFromObject(model.root);
          const sz = bb.getSize(new THREE.Vector3());
          showroom.setBounds(bb.getCenter(new THREE.Vector3()), Math.max(sz.x, sz.z) * 0.5);
          showroom.attachModel(model);
        }
        flow = flowFor(k);
        setFlowNote(model.flow?.note ?? null);
        setHasFlow(!!model.flow);
        setParts(model.parts.map((p) => p.userData.part as PartInfo));
        explodeNow = explodeTarget;
        model.parts.forEach((p) =>
          p.position.copy(p.userData.base).addScaledVector(p.userData.explode, explodeNow)
        );
        frameModel(true);
        focusing = false;
        upgrade(k);
      };

      const ray = new THREE.Raycaster();
      const ptr = new THREE.Vector2();
      let downAt = { x: 0, y: 0 };
      const onDown = (e: PointerEvent) => (downAt = { x: e.clientX, y: e.clientY });
      const onUp = (e: PointerEvent) => {
        if (variant !== 'full' || !model) return;
        if (Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) return;
        const r = renderer.domElement.getBoundingClientRect();
        ptr.set(
          ((e.clientX - r.left) / r.width) * 2 - 1,
          -((e.clientY - r.top) / r.height) * 2 + 1
        );
        ray.setFromCamera(ptr, camera);
        const hit = ray.intersectObject(model.root, true)[0];
        let o: import('three').Object3D | null = hit?.object ?? null;
        while (o && !o.userData.part) o = o.parent;
        select(o ? (o.userData.part as PartInfo).id : null);
      };
      renderer.domElement.addEventListener('pointerdown', onDown);
      renderer.domElement.addEventListener('pointerup', onUp);

      let engaged = false;
      let turnQueue = 0;
      let homing = false;
      const homePos = new THREE.Vector3();
      const engage = () => {
        engaged = true;
        host.setAttribute('data-lenis-prevent', '');
      };
      const disengage = () => {
        engaged = false;
        if (!studio) host.removeAttribute('data-lenis-prevent');
      };
      const onWheelGate = (e: WheelEvent) => {
        controls.enableZoom = variant === 'full' && (studio || engaged || e.ctrlKey);
        if (studio) focusing = false;
      };
      if (studio) host.setAttribute('data-lenis-prevent', '');
      const zoomBy = (f: number) => {
        const off = camera.position.clone().sub(controls.target);
        const len = Math.min(
          controls.maxDistance,
          Math.max(controls.minDistance, off.length() * f)
        );
        camera.position.copy(controls.target).addScaledVector(off.normalize(), len);
        controls.autoRotate = false;
      };
      const goHome = () => {
        if (!model) return;
        const r = model.radius * (1 + explodeNow * 0.8);
        const dist =
          (r / Math.sin((camera.fov * Math.PI) / 360)) *
          (variant === 'hero' ? 0.95 : studio ? 0.8 : 1.05);
        homePos.copy(controls.target).addScaledVector(HOME_DIR, dist);
        homing = true;
        turnQueue = 0;
      };
      host.addEventListener('wheel', onWheelGate, { capture: true, passive: true });
      host.addEventListener('pointerdown', engage);
      host.addEventListener('pointerleave', disengage);
      renderer.domElement.addEventListener('dblclick', goHome);

      const resize = () => {
        const w = host.clientWidth;
        const h = host.clientHeight;
        renderer.setSize(w, h, false);
        showroom?.resize(w, h, renderer.getPixelRatio());
        flows.forEach((f) => f.setScale(flowScale()));
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        camera.aspect = w / Math.max(1, h);
        camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(host);
      resize();

      let visible = true;
      const wakeLoop = () => {
        if (raf || disposed || !visible || document.hidden) return;
        clock.getDelta();
        raf = requestAnimationFrame(loop);
      };
      const io = new IntersectionObserver(
        ([e]) => {
          visible = e.isIntersecting;
          wakeLoop();
        },
        { threshold: 0 }
      );
      io.observe(host);
      document.addEventListener('visibilitychange', wakeLoop);

      const clock = new THREE.Clock();
      let shadowAge = 0;
      let raf = 0;
      const loop = () => {
        if (!visible || document.hidden) {
          raf = 0;
          return;
        }
        raf = requestAnimationFrame(loop);
        const dt = Math.min(clock.getDelta(), 0.05);
        if (!model) return;
        const prev = explodeNow;
        explodeNow += (explodeTarget - explodeNow) * (reduce ? 1 : 0.12);
        if (Math.abs(explodeNow - prev) > 1e-4) {
          const e = explodeNow;
          model.parts.forEach((p) =>
            p.position.copy(p.userData.base).addScaledVector(p.userData.explode, e)
          );
          const r = model.radius * (1 + e * 0.8);
          const dist =
            (r / Math.sin((camera.fov * Math.PI) / 360)) *
            (variant === 'hero' ? 0.95 : studio ? 0.8 : 1.05);
          const ty = model.radius * (0.45 + e * 0.35);
          const dy = ty - controls.target.y;
          controls.target.y += dy;
          camera.position.y += dy;
          const cur = camera.position.distanceTo(controls.target);
          if (cur < dist * 0.9)
            camera.position
              .sub(controls.target)
              .setLength(cur + (dist - cur) * 0.08)
              .add(controls.target);
        }
        model.tick?.(reduce ? 0 : dt);
        if (studio && !reduce) gridMat.uniforms.uTime.value += dt;
        const showFlow = flowWanted && explodeNow < 0.03 && !!flow;
        applyXray(showFlow);
        if (flow) {
          flow.group.visible = showFlow;
          if (showFlow) flow.update(reduce ? 0 : dt);
        }
        if (turnQueue !== 0) {
          const step =
            Math.abs(turnQueue) < 0.002 ? turnQueue : turnQueue * (1 - Math.exp(-dt * 4.2));
          turnQueue -= step;
          camera.position.sub(controls.target).applyAxisAngle(UP, step).add(controls.target);
        }
        if (homing) {
          camera.position.lerp(homePos, 1 - Math.exp(-dt * 6));
          if (camera.position.distanceTo(homePos) < 0.002) homing = false;
        }
        if (focusing) {
          const a = 1 - Math.exp(-dt * 4.5);
          controls.target.lerp(focusTarget, a);
          camera.position.lerp(focusPos, a);
          if (camera.position.distanceTo(focusPos) < 0.003) focusing = false;
        }
        if (Math.abs(explodeNow - prev) > 1e-4 || ++shadowAge >= 20) {
          renderer.shadowMap.needsUpdate = true;
          shadowAge = 0;
        }
        controls.update();
        showroom?.updateGuides(explodeNow);
        if (showroom) showroom.render();
        else renderer.render(scene, camera);

        if (dt < 0.05) slowAvg = slowAvg * 0.9 + dt * 0.1;
        if (++frames > 90 && slowAvg > 1 / 30 && showroom?.post) {
          showroom.degrade();
          frames = 0;
        } else if (++frames > 90 && slowAvg > 1 / 30 && dpr > minDpr) {
          dpr = Math.max(minDpr, dpr - 0.25);
          renderer.setPixelRatio(dpr);
          resize();
          frames = 0;
        } else if (frames > 240 && slowAvg < 1 / 55 && dpr < maxDpr) {
          dpr = Math.min(maxDpr, dpr + 0.25);
          renderer.setPixelRatio(dpr);
          resize();
          frames = 0;
        }
      };
      let slowAvg = 1 / 60;
      let frames = 0;

      apiRef.current = {
        setModel,
        setExplode: (v) => (explodeTarget = v),
        select,
        setFlow: (on) => (flowWanted = on),
        zoom: zoomBy,
        turn: (deg) => {
          controls.autoRotate = false;
          homing = false;
          turnQueue += (deg * Math.PI) / 180;
        },
        reset: goHome,
      };

      cleanup = () => {
        cancelAnimationFrame(raf);
        document.removeEventListener('visibilitychange', wakeLoop);
        host.removeEventListener('wheel', onWheelGate, { capture: true });
        host.removeEventListener('pointerdown', engage);
        host.removeEventListener('pointerleave', disengage);
        renderer.domElement.removeEventListener('dblclick', goHome);
        offTheme();
        window.clearTimeout(idleTimer);
        ro.disconnect();
        io.disconnect();
        renderer.domElement.removeEventListener('pointerdown', onDown);
        renderer.domElement.removeEventListener('pointerup', onUp);
        controls.dispose();
        built.forEach((m) => scene.remove(m.root));
        built.clear();
        glbGeos.forEach((g) => g.dispose());
        flows.forEach((f) => f.dispose());
        flows.clear();
        xrayMats.forEach((m) => m.dispose());
        shadowTex.dispose();
        disposeModelGeometry();
        M.dispose();
        envTex.dispose();
        pmrem.dispose();
        glowTex.dispose();
        ground.geometry.dispose();
        grid.geometry.dispose();
        gridMat.dispose();
        catcher.geometry.dispose();
        (catcher.material as import('three').Material).dispose();
        key.shadow.map?.dispose();
        showroom?.dispose();
        glow.geometry.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
      if (disposed) {
        cleanup();
        return;
      }

      setModel(wantRef.current.model);
      if (wantRef.current.select) select(wantRef.current.select);
      const flow0 = flow as Flow | null;
      const flowNow = flowWanted && explodeNow < 0.03 && !!flow0;
      applyXray(flowNow);
      if (flow0) flow0.group.visible = true;
      try {
        await renderer.compileAsync(scene, camera);
      } catch {}
      if (flow0) flow0.group.visible = flowNow;
      if (disposed) return;
      controls.update();
      if (showroom) showroom.render();
      else renderer.render(scene, camera);
      setStatus('ready');
      window.dispatchEvent(new Event('mx-3d-ready'));
      loop();
      void pendingUpgrade.then(async () => {
        if (disposed) return;
        try {
          await renderer.compileAsync(scene, camera);
        } catch {}
        requestAnimationFrame(() =>
          requestAnimationFrame(() => window.dispatchEvent(new Event('mx-3d-settled')))
        );
      });
    };

    let started = false;
    let idle = 0;
    const wrap = host.parentElement ?? host;
    const ric = (
      window as Window & {
        requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      }
    ).requestIdleCallback;
    const prefetch = () => {
      void import('three');
      void import('three/examples/jsm/controls/OrbitControls.js');
      void import('./models');
      void import('./materials');
      void import('./flow');
    };
    if (ric) ric(prefetch, { timeout: 2500 });
    else window.setTimeout(prefetch, 1500);
    const onIntent = () => start();
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || idle) return;
        idle = ric ? ric(start, { timeout: 600 }) : window.setTimeout(start, 120);
      },
      { rootMargin: '1400px 0px' }
    );
    const teardown = () => {
      near.disconnect();
      window.removeEventListener('mx-preload', onPreload);
      wrap.removeEventListener('pointerenter', onIntent);
      wrap.removeEventListener('touchstart', onIntent);
      wrap.removeEventListener('focusin', onIntent);
    };
    function start() {
      if (started || disposed) return;
      started = true;
      teardown();
      void init();
    }
    near.observe(host);
    function onPreload() {
      start();
    }
    window.addEventListener('mx-preload', onPreload);
    wrap.addEventListener('pointerenter', onIntent);
    wrap.addEventListener('touchstart', onIntent, { passive: true });
    wrap.addEventListener('focusin', onIntent);
    startRef.current = start;

    return () => {
      disposed = true;
      teardown();
      cleanup();
      apiRef.current = null;
      startRef.current = null;
    };
  }, []);

  const choose = (k: ModelKey) => {
    startRef.current?.();
    setActive(k);
    setSelected(null);
    wantRef.current.model = k;
    wantRef.current.select = null;
    apiRef.current?.setModel(k);
    onModelChange?.(k);
  };
  const chooseRef = useRef(choose);
  chooseRef.current = choose;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    if (!controlRef) return;
    controlRef.current = {
      choose: (k) => chooseRef.current(k),
      select: (id) => {
        startRef.current?.();
        wantRef.current.select = id;
        apiRef.current?.select(id);
      },
    };
    return () => {
      controlRef.current = null;
    };
  }, [controlRef]);

  useEffect(() => {
    onSelectRef.current?.(selected?.id ?? null);
  }, [selected]);
  const setFlowState = (next: boolean) => {
    setFlowOn(next);
    wantRef.current.flow = next;
    apiRef.current?.setFlow(next);
  };
  const onExplode = (v: number) => {
    setExplode(v);
    wantRef.current.explode = v;
    apiRef.current?.setExplode(v);
    if (v > 0.03 && flowOn) setFlowState(false);
  };
  const onExplodeRef = useRef(onExplode);
  onExplodeRef.current = onExplode;
  const [autoExplode, setAutoExplode] = useState(false);
  const [calm, setCalm] = useState(false);

  useEffect(() => {
    setCalm(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  useEffect(() => {
    if (!autoExplode) return;
    let raf = 0;
    let t0 = 0;
    let last = 0;
    const loop = (now: number) => {
      if (!t0) t0 = now;
      if (now - last > 33) {
        last = now;
        const v = (1 - Math.cos(((now - t0) / 5200) * Math.PI * 2)) / 2;
        onExplodeRef.current(Math.round(v * 100) / 100);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [autoExplode]);

  const preset = (v: number) => {
    setAutoExplode(false);
    onExplode(v);
  };

  const toggleFlow = () => {
    setAutoExplode(false);
    const next = !flowOn;
    if (next && explode > 0) {
      setExplode(0);
      wantRef.current.explode = 0;
      apiRef.current?.setExplode(0);
    }
    setFlowState(next);
  };

  const meta = VIEWER_MODELS.find((m) => m.key === active);

  return (
    <div
      ref={rootRef}
      className={`mx-fs relative ${variant === 'full' ? 'flex flex-col md:block' : ''} ${className}`}
    >
      <div
        ref={hostRef}
        data-viewer3d
        data-cursor-label={variant === 'full' ? 'Drag' : undefined}
        className={`mx-fs-fill relative w-full ${
          variant === 'full'
            ? `${studio ? 'h-[64vh]' : 'h-[min(58vh,380px)]'} md:h-full cursor-grab active:cursor-grabbing`
            : 'h-full'
        }`}
        role="img"
        aria-label={`Interactive 3D model of the ${meta?.label ?? 'product'}. Drag to rotate${variant === 'full' ? `, ${studio ? 'scroll' : 'hold Ctrl and scroll'} to zoom, double-click to reset, click a part for details` : ''}.`}
      />
      {meta && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 overflow-hidden transition-opacity duration-700 ${
            status === 'ready' ? 'opacity-0' : 'opacity-100'
          } ${variant === 'full' ? (studio ? 'h-[64vh] md:h-full' : 'h-[min(58vh,380px)] md:h-full') : 'h-full'}`}
        >
          <img
            src={`/media/${meta.poster}.webp`}
            alt=""
            loading="lazy"
            decoding="async"
            className="viewer-poster-dark absolute inset-0 h-full w-full object-cover"
          />
          <img
            src={`/media/light/${meta.poster}.webp`}
            alt=""
            loading="lazy"
            decoding="async"
            className="viewer-poster-light absolute inset-0 h-full w-full object-cover"
          />
          {status === 'loading' && (
            <span className="absolute left-1/2 bottom-6 -translate-x-1/2 whitespace-nowrap rounded-full bg-canvas/70 px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-ink/70">
              Loading 3D
            </span>
          )}
        </div>
      )}
      {status === 'unsupported' && (
        <div className="absolute inset-0 grid place-items-center text-sm text-ink/60">
          3D view needs WebGL, which this browser has turned off.
        </div>
      )}

      {variant === 'full' && (
        <>
          <div
            className="absolute left-4 top-[112px] z-10 hidden md:grid gap-2"
            role="toolbar"
            aria-label="View controls"
          >
            {[
              {
                label: 'Zoom in',
                d: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14ZM20 20l-4-4M11 8v6M8 11h6',
                run: () => apiRef.current?.zoom(0.8),
              },
              {
                label: 'Zoom out',
                d: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14ZM20 20l-4-4M8 11h6',
                run: () => apiRef.current?.zoom(1.25),
              },
              {
                label: 'Reset view',
                d: 'M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4',
                run: () => apiRef.current?.reset(),
              },
            ].map((b) => (
              <button
                key={b.label}
                type="button"
                aria-label={b.label}
                title={b.label}
                onClick={() => {
                  startRef.current?.();
                  b.run();
                }}
                className="liquid-glass grid h-10 w-10 place-items-center rounded-full text-ink/80 transition-transform hover:text-ink active:scale-90"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-[17px] w-[17px]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={b.d} />
                </svg>
              </button>
            ))}
          </div>

          {models.length > 1 && (
            <div
              className="order-first flex flex-wrap gap-2 px-4 pt-4 md:absolute md:left-4 md:top-4 md:p-0"
              role="tablist"
              aria-label="Choose a product"
            >
              {models.map((k) => {
                const m = VIEWER_MODELS.find((v) => v.key === k)!;
                return (
                  <button
                    key={k}
                    type="button"
                    role="tab"
                    aria-selected={active === k}
                    onClick={() => choose(k)}
                    className={`liquid-glass relative rounded-full px-4 py-2 text-xs md:text-sm transition-colors ${
                      active === k ? 'text-[#071305] font-semibold' : 'text-ink/85 hover:text-ink'
                    }`}
                  >
                    {active === k && (
                      <motion.span
                        layoutId="viewer-tab"
                        className="absolute inset-0 rounded-full bg-[#6ed536]"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      />
                    )}
                    <span className="relative">{m.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {fs.active && fsOverlay}
          {fs.supported && (
            <button
              type="button"
              onClick={fs.toggle}
              aria-label={fs.active ? 'Exit full screen' : 'Full screen'}
              title={fs.active ? 'Exit full screen' : 'Full screen'}
              className="absolute left-4 top-4 z-20 grid h-11 w-11 place-items-center rounded-full liquid-glass text-ink transition-transform active:scale-90"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.7}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={fs.active ? FS_ICON.exit : FS_ICON.enter} />
              </svg>
            </button>
          )}
          {hasFlow && !lean && (
            <div className="px-4 pt-3 md:absolute md:right-4 md:top-4 md:p-0 flex flex-col items-start md:items-end gap-2 pointer-events-none">
              <button
                type="button"
                onClick={toggleFlow}
                aria-pressed={flowOn}
                className={`pointer-events-auto liquid-glass rounded-full px-4 py-2 text-xs md:text-sm transition-colors ${
                  flowOn ? 'text-ink' : 'text-ink/70 hover:text-ink'
                }`}
              >
                <span
                  className={`mr-2 inline-block h-2 w-2 rounded-full align-middle ${flowOn ? 'bg-[#99ec65]' : 'bg-ink/30'}`}
                />
                Gas flow {flowOn ? 'on' : 'off'}
              </button>
              {flowOn && explode < 0.03 && (
                <div className="liquid-glass rounded-[1rem] px-3 py-2 text-[11px] leading-relaxed text-ink/85 md:max-w-[19rem]">
                  {(['in', 'out'] as const).map((side) => (
                    <p
                      key={side}
                      className={`flex flex-wrap items-center gap-x-3 gap-y-1 ${side === 'out' ? 'mt-1' : ''}`}
                    >
                      <span className="text-ink/55 uppercase tracking-[0.14em]">{side}</span>
                      {(LEGEND[active] ?? LEGEND.scr)[side].map(([label, dot]) => (
                        <span key={label}>
                          <i
                            className={`mr-1 inline-block h-2 w-2 rounded-full align-middle ${dot}`}
                          />
                          {label}
                        </span>
                      ))}
                    </p>
                  ))}
                  {flowNote && <p className="mt-1 text-ink/60">{flowNote}</p>}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col gap-3 px-4 pb-4 md:absolute md:left-4 md:right-24 md:bottom-4 md:flex-row md:items-end md:p-0 md:pointer-events-none">
            <div className="liquid-glass rounded-[1.1rem] px-4 py-3 md:w-72 md:shrink-0 pointer-events-auto">
              <>
              <label
                htmlFor="explode-range"
                className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-ink/60"
              >
                <span>Assembled</span>
                <span>Exploded</span>
              </label>
              <input
                id="explode-range"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explode}
                onChange={(e) => {
                  setAutoExplode(false);
                  onExplode(parseFloat(e.target.value));
                }}
                className="mx-range mt-3 w-full"
                style={{ ['--v' as string]: `${explode * 100}%` }}
                aria-label="Explode the model into its parts"
              />
              <div
                className="mt-3 flex flex-nowrap gap-1.5"
                role="group"
                aria-label="Explode presets"
              >
                {(
                  [
                    ['Assembled', 0],
                    ['Half', 0.5],
                    ['Full', 1],
                  ] as const
                ).map(([label, v]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => preset(v)}
                    aria-pressed={!autoExplode && Math.abs(explode - v) < 0.02}
                    className="min-h-[32px] whitespace-nowrap rounded-full border border-ink/15 px-2.5 text-[11px] font-medium text-ink/80 transition-colors hover:border-brand hover:text-brand aria-pressed:border-brand aria-pressed:bg-brand/10 aria-pressed:text-brand"
                  >
                    {label}
                  </button>
                ))}
                {!calm && (
                  <button
                    type="button"
                    onClick={() => setAutoExplode((a) => !a)}
                    aria-pressed={autoExplode}
                    className="min-h-[32px] whitespace-nowrap rounded-full border border-ink/15 px-2.5 text-[11px] font-medium text-ink/80 transition-colors hover:border-brand hover:text-brand aria-pressed:border-brand aria-pressed:bg-brand/10 aria-pressed:text-brand"
                  >
                    {autoExplode ? 'Stop' : 'Auto'}
                  </button>
                )}
              </div>
              </>
              <p className="mt-2 text-[11px] text-ink/50">{meta?.caption}</p>
              {!lean && explode > 0.03 && (
                <p className="mt-1 text-[11px] text-brand">
                  Gas flow pauses while exploded. Turn it on to reassemble.
                </p>
              )}
              <div className="mt-3 hidden md:flex items-center justify-between border-t border-ink/10 pt-2">
                <span className="text-[11px] uppercase tracking-[0.16em] text-ink/60">Turn</span>
                <div className="flex items-center gap-1 text-[13px] text-ink/85">
                  <button
                    type="button"
                    aria-label="Turn left 90 degrees"
                    onClick={() => {
                      apiRef.current?.turn(-90);
                    }}
                    className="grid h-8 w-8 place-items-center rounded-full hover:bg-ink/10"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      apiRef.current?.turn(360);
                    }}
                    className="rounded-full px-2 py-1 font-mono text-xs hover:bg-ink/10"
                  >
                    360°
                  </button>
                  <button
                    type="button"
                    aria-label="Turn right 90 degrees"
                    onClick={() => {
                      apiRef.current?.turn(90);
                    }}
                    className="grid h-8 w-8 place-items-center rounded-full hover:bg-ink/10"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4 -scale-x-100"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            <div
              className="liquid-glass rounded-[1.1rem] px-4 py-3 md:ml-auto md:min-w-0 md:flex-1 md:max-w-sm min-h-[84px] max-h-[40vh] md:max-h-[168px] overflow-y-auto pointer-events-auto"
              aria-live="polite"
            >
              {selected ? (
                <>
                  {GENERATED.parts[`${active}/${selected.id}`] && (
                    <img
                      key={`${active}/${selected.id}`}
                      src={GENERATED.parts[`${active}/${selected.id}`]}
                      alt={`${selected.name} close-up`}
                      width={384}
                      height={216}
                      decoding="async"
                      className="mb-3 aspect-video w-full rounded-[0.8rem] object-cover"
                    />
                  )}
                  <p className="font-instrument italic text-2xl leading-none text-ink">
                    {selected.name}
                  </p>
                  <p className="mt-2 text-sm font-light leading-snug text-ink/80">
                    {selected.description}
                  </p>
                  <button
                    type="button"
                    onClick={() => apiRef.current?.select(null)}
                    className="mt-3 text-xs text-brand underline-offset-2 hover:underline md:hidden"
                  >
                    ← All parts
                  </button>
                </>
              ) : (
                <>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-ink/60">
                    {parts.length} parts
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {parts.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => apiRef.current?.select(p.id)}
                        className="rounded-full border border-ink/15 px-2.5 py-1 text-[11px] text-ink/80 hover:border-brand hover:text-ink"
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
          {selected && (
            <button
              type="button"
              onClick={() => apiRef.current?.select(null)}
              className="absolute left-4 top-16 hidden md:block liquid-glass rounded-full px-4 py-2 text-xs text-ink/85 hover:text-ink"
            >
              Clear selection
            </button>
          )}
        </>
      )}
    </div>
  );
}
