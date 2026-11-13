'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { blurInView } from '@/components/cinematic/motion';
import { FS_ICON, useFullscreen } from '@/hooks/useFullscreen';

type Three = typeof import('three');

const STATIONS = [
  {
    id: 'engine',
    x: -9,
    t: 'Engine assembly',
    d: 'Blocks, heads, turbochargers and common-rail injection are assembled on the engine line, with torque and leak checks at every step.',
    n: '10–1000 kW engines',
  },
  {
    id: 'dyno',
    x: -4.5,
    t: 'Dynamometer test',
    d: 'Every engine runs on the dynamometer to full load. Power, fuel use and emissions are logged against the family limits before it moves on.',
    n: 'Full-load run per engine',
  },
  {
    id: 'set',
    x: 0,
    t: 'Genset assembly',
    d: 'The tested engine meets its alternator, radiator and base frame, then the acoustic canopy and control panel are fitted and wired.',
    n: '25–1250 kVA sets',
  },
  {
    id: 'load',
    x: 4.5,
    t: 'Load-bank and emission lab',
    d: 'The finished set is loaded on the load bank to prove capacity and transient response, and exhaust is analysed against CPCB IV+.',
    n: 'Capacity and CPCB IV+',
  },
  {
    id: 'ship',
    x: 9,
    t: 'Paint, pack and dispatch',
    d: 'Sets are inspected, painted, documented and loaded for dispatch with their test report and commissioning checklist.',
    n: 'Traceable to the day it ships',
  },
];

export default function FactoryWorld() {
  const host = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const fs = useFullscreen(root);
  const [active, setActive] = useState(0);
  const [tour, setTour] = useState(true);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unsupported'>('loading');
  const want = useRef({ station: 0, tour: true, manual: 0 });
  want.current.tour = tour;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE: Three = await import('three');
      const [{ OrbitControls }, { createMaterials }, models] = await Promise.all([
        import('three/examples/jsm/controls/OrbitControls.js'),
        import('@/components/three/materials'),
        import('@/components/three/models'),
      ]);
      if (disposed) return;
      let renderer: import('three').WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      } catch {
        setStatus('unsupported');
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      el.appendChild(renderer.domElement);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#d8e2d3');
      scene.fog = new THREE.Fog('#d8e2d3', 28, 70);
      const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 150);
      camera.position.set(-14, 7, 13);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.maxPolarAngle = Math.PI / 2 - 0.05;
      controls.minDistance = 4;
      controls.maxDistance = 40;
      controls.target.set(-9, 1, 0);

      scene.add(new THREE.HemisphereLight('#ffffff', '#6b7a66', 1.1));
      const sun = new THREE.DirectionalLight('#ffffff', 2.2);
      sun.position.set(8, 16, 10);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.left = -20;
      sun.shadow.camera.right = 20;
      sun.shadow.camera.top = 12;
      sun.shadow.camera.bottom = -12;
      scene.add(sun);

      const std = (color: string, rough = 0.8, metal = 0) =>
        new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
      const add = (g: import('three').BufferGeometry, m: import('three').Material, x: number, y: number, z: number, shadow = true) => {
        const mesh = new THREE.Mesh(g, m);
        mesh.position.set(x, y, z);
        mesh.castShadow = shadow;
        mesh.receiveShadow = true;
        scene.add(mesh);
        return mesh;
      };

      const floorCanvas = document.createElement('canvas');
      floorCanvas.width = floorCanvas.height = 256;
      const fg = floorCanvas.getContext('2d')!;
      fg.fillStyle = '#b9bdb5';
      fg.fillRect(0, 0, 256, 256);
      fg.strokeStyle = 'rgba(40,50,38,0.22)';
      fg.lineWidth = 2;
      fg.strokeRect(1, 1, 254, 254);
      const floorTex = new THREE.CanvasTexture(floorCanvas);
      floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
      floorTex.repeat.set(16, 8);
      const floor = add(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9 }), 0, 0, 0, false);
      floor.rotation.x = -Math.PI / 2;

      const yellow = std('#f2c200', 0.7);
      [-3.2, 3.2].forEach((z) => add(new THREE.BoxGeometry(40, 0.01, 0.12), yellow, 0, 0.006, z, false));
      add(new THREE.BoxGeometry(44, 5.6, 0.3), std('#e5ebe1', 0.95), 0, 2.8, -10, false);
      add(new THREE.BoxGeometry(0.3, 5.6, 20), std('#e5ebe1', 0.95), -22, 2.8, 0, false);
      [-18, -9, 0, 9, 18].forEach((x) => {
        add(new THREE.BoxGeometry(0.35, 5.6, 0.35), std('#6f7c69', 0.6, 0.4), x, 2.8, -9.8);
      });
      const lightMat = new THREE.MeshBasicMaterial({ color: '#f4ffe9' });
      [-16, -8, 0, 8, 16].forEach((x) => {
        add(new THREE.BoxGeometry(0.4, 0.2, 14), std('#56635a', 0.6, 0.4), x, 5.5, 0, false);
        add(new THREE.BoxGeometry(0.2, 0.08, 12), lightMat, x, 5.38, 0, false);
      });

      const belt = add(new THREE.BoxGeometry(22, 0.3, 2.1), std('#2f362d', 0.7, 0.3), 0, 0.15, 0);
      belt.castShadow = false;
      const beltTex = (() => {
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 8;
        const g = c.getContext('2d')!;
        g.fillStyle = '#3a4337';
        g.fillRect(0, 0, 64, 8);
        g.fillStyle = '#6ed536';
        g.fillRect(0, 0, 4, 8);
        const t = new THREE.CanvasTexture(c);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(60, 1);
        return t;
      })();
      const beltTop = add(new THREE.PlaneGeometry(22, 1.9), new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.8 }), 0, 0.305, 0, false);
      beltTop.rotation.x = -Math.PI / 2;

      const spinners: import('three').Object3D[] = [];
      const blinkers: import('three').Mesh[] = [];
      const gantry = (x: number, color: string) => {
        const m = std('#7d8a77', 0.5, 0.5);
        add(new THREE.BoxGeometry(0.25, 3.6, 0.25), m, x, 1.8, -2.4);
        add(new THREE.BoxGeometry(0.25, 3.6, 0.25), m, x, 1.8, 2.4);
        add(new THREE.BoxGeometry(0.3, 0.3, 5.1), m, x, 3.6, 0);
        const lamp = add(new THREE.SphereGeometry(0.18, 16, 12), new THREE.MeshBasicMaterial({ color }), x, 3.95, 0, false);
        blinkers.push(lamp);
      };
      gantry(-9, '#6ed536');
      gantry(-4.5, '#f2b705');
      gantry(0, '#6ed536');
      gantry(4.5, '#f2b705');
      gantry(9, '#6ed536');

      const dynoShaft = add(new THREE.CylinderGeometry(0.2, 0.2, 2.6, 16), std('#a9b0a6', 0.3, 0.9), -4.5, 0.9, 0);
      dynoShaft.rotation.x = Math.PI / 2;
      spinners.push(dynoShaft);
      add(new THREE.CylinderGeometry(0.6, 0.6, 0.9, 24), std('#3e4a3a', 0.5, 0.5), -4.5, 0.75, -2.7);
      for (let i = 0; i < 4; i++) {
        const b = add(new THREE.BoxGeometry(0.9, 1.1, 1.3), std('#44503f', 0.6, 0.5), 4.5 + (i - 1.5) * 1.0, 0.55, -3.8);
        const led = add(new THREE.BoxGeometry(0.1, 0.1, 0.05), new THREE.MeshBasicMaterial({ color: '#6ed536' }), b.position.x, 0.95, -3.12, false);
        blinkers.push(led);
      }
      const arm = new THREE.Group();
      arm.position.set(0, 0, -3.9);
      const armBase = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.5, 20), std('#303a2d', 0.5, 0.6));
      armBase.position.y = 0.25;
      const lower = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.2, 0.28), std('#f2b705', 0.5, 0.3));
      lower.position.y = 1.4;
      const upperPivot = new THREE.Group();
      upperPivot.position.y = 2.5;
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.9, 0.24), std('#f2b705', 0.5, 0.3));
      upper.position.y = 0.95;
      const tool = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.4), std('#222a20', 0.5, 0.5));
      tool.position.y = 1.95;
      upperPivot.add(upper, tool);
      arm.add(armBase, lower, upperPivot);
      scene.add(arm);
      const truck = new THREE.Group();
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.4, 2.3), std('#f1f3ee', 0.6));
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.7, 2.2), std('#6ed536', 0.5));
      cab.position.set(3, -0.35, 0);
      truck.add(cargo, cab);
      truck.position.set(12.6, 1.5, 3.2);
      truck.traverse((o) => ((o as import('three').Mesh).castShadow = true));
      scene.add(truck);

      const M = createMaterials();
      const makers = [models.createGensetCanopy, models.createGensetOpen, models.createMarineEngine];
      const sizes = [3.2, 3.2, 2.6];
      type Item = { eng: import('three').Group; set: import('three').Group; group: import('three').Group; offset: number };
      const items: Item[] = [];
      const N = 6;
      for (let i = 0; i < N; i++) {
        const kind = i % 2;
        const set = makers[kind](M);
        const eng = makers[2](M);
        const s1 = sizes[kind] / (kind === 0 ? 3.5 : 3.5);
        const s2 = sizes[2] / 5.8;
        set.root.scale.setScalar(s1);
        eng.root.scale.setScalar(s2);
        const group = new THREE.Group();
        group.add(set.root, eng.root);
        group.traverse((o) => {
          const m = o as import('three').Mesh;
          if (m.isMesh) m.castShadow = true;
        });
        group.position.y = 0.31;
        scene.add(group);
        items.push({ eng: eng.root, set: set.root, group, offset: (i / N) * 22 });
      }

      const resize = () => {
        const w = el.clientWidth || 640;
        const h = el.clientHeight || 420;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(el);
      resize();

      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let visible = true;
      const io = new IntersectionObserver((e) => (visible = e[0]?.isIntersecting ?? true));
      io.observe(el);

      const camTarget = new THREE.Vector3();
      const camPos = new THREE.Vector3();
      let userTouch = 0;
      let lastStation = -1;
      controls.addEventListener('start', () => {
        userTouch = performance.now();
        want.current.tour = false;
        setTour(false);
      });

      let last = performance.now();
      let clock = 0;
      let raf = 0;
      const loop = (now: number) => {
        raf = requestAnimationFrame(loop);
        if (!visible) {
          last = now;
          return;
        }
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        clock += dt;
        const speed = reduce ? 0 : 0.9;
        beltTex.offset.x -= dt * speed * 0.08;
        items.forEach((it) => {
          it.offset = (it.offset + dt * speed) % 22;
          const x = it.offset - 11;
          it.group.position.x = x;
          const built = x > -2.2;
          it.eng.visible = !built;
          it.set.visible = built;
        });
        spinners.forEach((s) => (s.rotation.y += dt * 9));
        blinkers.forEach((b, i) => {
          const on = Math.sin(clock * 3 + i) > -0.2;
          (b.material as import('three').MeshBasicMaterial).opacity = on ? 1 : 0.25;
          (b.material as import('three').MeshBasicMaterial).transparent = true;
        });
        arm.rotation.y = Math.sin(clock * 0.8) * 0.9;
        upperPivot.rotation.z = Math.sin(clock * 1.3) * 0.6 + 0.3;
        truck.position.x = 12.6 + Math.sin(clock * 0.3) * 0.15;

        const w = want.current;
        if (w.tour && now - userTouch > 1500) {
          const idx = Math.floor(clock / 6.5) % STATIONS.length;
          if (idx !== w.station) w.station = idx;
        }
        if (w.station !== lastStation) {
          lastStation = w.station;
          setActive(w.station);
        }
        if (w.tour || w.manual) {
          const sx = STATIONS[w.station].x;
          camTarget.set(sx, 1.2, 0);
          camPos.set(sx - 5.5, 4.2, 8.5);
          if (w.tour) {
            camPos.x += Math.sin(clock * 0.3) * 1.4;
          }
          camera.position.lerp(camPos, 1 - Math.pow(0.001, dt));
          controls.target.lerp(camTarget, 1 - Math.pow(0.001, dt));
          if (!w.tour && camera.position.distanceTo(camPos) < 0.15) w.manual = 0;
        }
        controls.update();
        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(loop);
      setStatus('ready');

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        controls.dispose();
        floorTex.dispose();
        beltTex.dispose();
        models.disposeModelGeometry();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  const go = (i: number) => {
    want.current.station = i;
    want.current.manual = 1;
    want.current.tour = false;
    setTour(false);
    setActive(i);
  };

  return (
    <>
      <section className="relative overflow-hidden px-6 pb-8 pt-32 md:px-16 md:pt-40 lg:px-20">
        <div aria-hidden="true" className="explorer-glow absolute inset-0" />
        <motion.div {...blurInView()} className="relative z-10 max-w-3xl">
          <p className="text-sm text-ink/70">▪ Factory world</p>
          <h1 className="mt-5 font-instrument text-5xl italic leading-[0.92] tracking-[-2px] text-ink md:text-6xl lg:text-7xl">
            Walk the Green Boy <em>production line</em>
          </h1>
          <p className="mt-6 max-w-2xl text-base font-light leading-relaxed text-ink/80 md:text-lg">
            Follow an engine from the first bolt to the dispatch bay. See it tested on the
            dynamometer, built into a genset, proven on the load bank and loaded for the customer.
          </p>
        </motion.div>
      </section>

      <section className="px-3 md:px-10 lg:px-14" data-no-reveal>
        <div ref={root} className="mx-fs liquid-glass relative overflow-hidden rounded-[1.5rem]">
          <div
            ref={host}
            className="h-[420px] w-full md:h-[620px] lg:h-[700px]"
            role="img"
            aria-label="Interactive 3D view of the Green Boy production line. Drag to look around."
          >
            {status === 'loading' && (
              <div className="grid h-full place-items-center text-sm text-ink/60">Building the factory…</div>
            )}
            {status === 'unsupported' && (
              <div className="grid h-full place-items-center px-6 text-center text-sm text-ink/70">
                3D is not available on this device.
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={fs.toggle}
            aria-label={fs.active ? 'Exit full screen' : 'Full screen'}
            className="absolute left-3 top-3 z-20 grid h-11 w-11 place-items-center rounded-full bg-card/80 backdrop-blur"
          >
            {fs.active ? FS_ICON.exit : FS_ICON.enter}
          </button>
          <div className="absolute inset-x-3 bottom-3 z-20 flex flex-wrap items-center gap-2">
            {STATIONS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => go(i)}
                aria-pressed={active === i}
                className={`min-h-11 rounded-full px-4 text-xs backdrop-blur transition-colors md:text-sm ${
                  active === i ? 'bg-brand text-canvas' : 'bg-card/80 text-ink/80 hover:text-ink'
                }`}
              >
                {i + 1}. {s.t}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                want.current.tour = !tour;
                setTour(!tour);
              }}
              aria-pressed={tour}
              className="ml-auto min-h-11 rounded-full bg-ink px-4 text-xs font-semibold text-canvas md:text-sm"
            >
              {tour ? 'Pause tour' : 'Start tour'}
            </button>
          </div>
        </div>
        <p className="mt-3 px-3 text-xs text-ink/60">
          Drag to look around · scroll to zoom · tap a station to fly there.
        </p>
      </section>

      <section className="px-6 py-14 md:px-16 lg:px-20">
        <motion.div
          key={active}
          {...blurInView()}
          className="liquid-glass grid gap-6 rounded-[1.5rem] p-6 md:grid-cols-[auto_1fr] md:p-10"
        >
          <span className="font-instrument text-7xl italic leading-none text-brand">
            {String(active + 1).padStart(2, '0')}
          </span>
          <div>
            <h2 className="font-instrument text-3xl italic text-ink md:text-4xl">
              {STATIONS[active].t}
            </h2>
            <p className="mt-3 max-w-2xl text-base font-light leading-relaxed text-ink/80">
              {STATIONS[active].d}
            </p>
            <p className="mt-4 font-mono text-xs uppercase tracking-[0.14em] text-brand">
              {STATIONS[active].n}
            </p>
          </div>
        </motion.div>
      </section>
    </>
  );
}
