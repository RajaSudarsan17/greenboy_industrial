'use client';

import { useEffect, useRef, useState, type MutableRefObject } from 'react';

export interface FitSpec {
  L: number;
  W: number;
  H: number;
}

export interface FitState {
  spec: FitSpec;
  open: boolean;
  phase: number;
  running: boolean;
  load: number;
}

type Three = typeof import('three');

const BASE = { canopy: [3.5, 1.3, 1.71], open: [3.5, 1.3, 1.62] } as const;
const PARTICLES = 220;

export default function GensetFitScene({
  stateRef,
  className = '',
}: {
  stateRef: MutableRefObject<FitState>;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unsupported'>('loading');

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE: Three = await import('three');
      const [{ OrbitControls }, { createMaterials }, models] = await Promise.all([
        import('three/examples/jsm/controls/OrbitControls.js'),
        import('./materials'),
        import('./models'),
      ]);
      if (disposed) return;
      let renderer: import('three').WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      } catch {
        setStatus('unsupported');
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      el.appendChild(renderer.domElement);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.enablePan = false;
      controls.maxPolarAngle = Math.PI / 2 - 0.04;
      controls.minDistance = 3;
      controls.maxDistance = 30;

      scene.add(new THREE.HemisphereLight('#f0fbe9', '#1c2a18', 1.0));
      const sun = new THREE.DirectionalLight('#ffffff', 2.4);
      sun.position.set(6, 10, 5);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -10;
      sun.shadow.camera.right = 10;
      sun.shadow.camera.top = 10;
      sun.shadow.camera.bottom = -10;
      scene.add(sun);
      const fill = new THREE.PointLight('#97ec44', 18, 14, 2);
      fill.position.set(-4, 2.5, 3);
      scene.add(fill);

      const floorTex = (() => {
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        const g = c.getContext('2d')!;
        g.fillStyle = '#c9ccc6';
        g.fillRect(0, 0, 256, 256);
        g.strokeStyle = 'rgba(40,60,36,0.25)';
        g.lineWidth = 2;
        g.strokeRect(1, 1, 254, 254);
        const t = new THREE.CanvasTexture(c);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(30, 30);
        return t;
      })();
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(60, 60),
        new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.95, metalness: 0 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);

      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(60, 6, 0.3),
        new THREE.MeshStandardMaterial({ color: '#dfe6da', roughness: 0.9 })
      );
      wall.position.set(0, 3, -4.2);
      wall.receiveShadow = true;
      scene.add(wall);
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 1.9, 0.25),
        new THREE.MeshStandardMaterial({ color: '#2f3a2b', roughness: 0.5, metalness: 0.4 })
      );
      panel.position.set(3.4, 0.95, -3.95);
      scene.add(panel);
      const panelLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.12, 0.04),
        new THREE.MeshBasicMaterial({ color: '#3a4a36' })
      );
      panelLed.position.set(3.4, 1.55, -3.8);
      scene.add(panelLed);

      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(1, 0.16, 1),
        new THREE.MeshStandardMaterial({ color: '#a6aba3', roughness: 1 })
      );
      pad.receiveShadow = true;
      scene.add(pad);

      const person = new THREE.Group();
      const pm = new THREE.MeshStandardMaterial({ color: '#ffb02e', roughness: 0.7 });
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.0, 6, 12), pm);
      body.position.y = 0.85;
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 16, 12),
        new THREE.MeshStandardMaterial({ color: '#e8c9a8', roughness: 0.8 })
      );
      head.position.y = 1.62;
      const hat = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })
      );
      hat.position.y = 1.67;
      person.add(body, head, hat);
      person.traverse((o) => ((o as import('three').Mesh).castShadow = true));
      scene.add(person);

      const hook = new THREE.Group();
      const rope = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, 1, 6),
        new THREE.MeshStandardMaterial({ color: '#222a20' })
      );
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.25, 0.3),
        new THREE.MeshStandardMaterial({ color: '#f2b705', roughness: 0.5, metalness: 0.4 })
      );
      hook.add(rope, block);
      scene.add(hook);

      const dimMat = new THREE.LineBasicMaterial({ color: '#6ed536' });
      const dims = new THREE.Group();
      scene.add(dims);
      const line = (a: number[], b: number[]) => {
        const g = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(...a),
          new THREE.Vector3(...b),
        ]);
        dims.add(new THREE.Line(g, dimMat));
      };

      const cable = new THREE.Group();
      scene.add(cable);
      const cableMat = new THREE.MeshStandardMaterial({ color: '#202820', roughness: 0.6 });
      const fuelMat = new THREE.MeshStandardMaterial({ color: '#d9a40f', roughness: 0.4, metalness: 0.5 });

      const smokeGeo = new THREE.BufferGeometry();
      const sp = new Float32Array(PARTICLES * 3);
      const sv = new Float32Array(PARTICLES);
      smokeGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
      const smoke = new THREE.Points(
        smokeGeo,
        new THREE.PointsMaterial({
          color: '#cfd6cb',
          size: 0.14,
          transparent: true,
          opacity: 0.35,
          depthWrite: false,
          sizeAttenuation: true,
        })
      );
      smoke.frustumCulled = false;
      scene.add(smoke);

      const M = createMaterials();
      const built = {
        canopy: models.createGensetCanopy(M),
        open: models.createGensetOpen(M),
      };
      const gen = new THREE.Group();
      scene.add(gen);
      (['canopy', 'open'] as const).forEach((k) => {
        built[k].root.traverse((o) => {
          const m = o as import('three').Mesh;
          if (m.isMesh) m.castShadow = true;
        });
        built[k].root.visible = false;
        gen.add(built[k].root);
      });

      let sig = '';
      let stackX = 0;
      let stackY = 0;
      const rebuild = (s: FitState) => {
        const k = s.open ? 'open' : 'canopy';
        const [bl, bw, bh] = BASE[k];
        built.canopy.root.visible = k === 'canopy';
        built.open.root.visible = k === 'open';
        gen.scale.set(s.spec.L / bl, s.spec.H / bh, s.spec.W / bw);
        const L = s.spec.L;
        const W = s.spec.W;
        const H = s.spec.H;
        pad.scale.set(L + 0.8, 1, W + 0.8);
        pad.position.y = 0.08;
        dims.clear();
        const y = 0.2;
        line([-L / 2, y, W / 2 + 0.35], [L / 2, y, W / 2 + 0.35]);
        line([-L / 2, y, W / 2 + 0.25], [-L / 2, y, W / 2 + 0.45]);
        line([L / 2, y, W / 2 + 0.25], [L / 2, y, W / 2 + 0.45]);
        line([L / 2 + 0.4, 0.16, W / 2], [L / 2 + 0.4, 0.16, -W / 2]);
        line([L / 2 + 0.4, 0.16, W / 2 + 0.1], [L / 2 + 0.4, 0.16, W / 2 - 0.1]);
        line([L / 2 + 0.4, 0.16, -W / 2 + 0.1], [L / 2 + 0.4, 0.16, -W / 2 - 0.1]);
        line([-L / 2 - 0.4, 0.16, W / 2], [-L / 2 - 0.4, H + 0.16, W / 2]);
        person.position.set(-L / 2 - 1.2, 0.16, W / 2 + 0.9);
        stackX = -L * 0.3;
        stackY = H + 0.2;
        cable.clear();
        const hoseTo = new THREE.Vector3(3.4, 0.2, -3.7);
        const from = new THREE.Vector3(L / 2 - 0.1, 0.45, -W / 2);
        const mid = new THREE.Vector3((from.x + hoseTo.x) / 2, 0.08, -W / 2 - 1.0);
        const path = new THREE.CatmullRomCurve3([from, mid, hoseTo]);
        cable.add(new THREE.Mesh(new THREE.TubeGeometry(path, 24, 0.05, 8), cableMat));
        const fFrom = new THREE.Vector3(L / 2 - 0.1, 0.3, -W / 2 + 0.2);
        const fTo = new THREE.Vector3(L / 2 + 1.2, 0.1, -3.6);
        const fPath = new THREE.CatmullRomCurve3([
          fFrom,
          new THREE.Vector3(L / 2 + 0.5, 0.12, -W / 2 - 0.6),
          fTo,
        ]);
        cable.add(new THREE.Mesh(new THREE.TubeGeometry(fPath, 24, 0.035, 8), fuelMat));
        const r = Math.max(L, H * 1.8) * 1.15;
        camera.position.set(r * 0.9, r * 0.55, r * 0.9);
        controls.target.set(0, H * 0.4, 0);
        controls.update();
        for (let i = 0; i < PARTICLES; i++) {
          sv[i] = Math.random();
        }
      };

      const resize = () => {
        const w = el.clientWidth || 640;
        const h = el.clientHeight || 400;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(el);
      resize();

      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let phaseNow = stateRef.current.phase;
      let last = performance.now();
      let raf = 0;
      let visible = true;
      const io = new IntersectionObserver((e) => (visible = e[0]?.isIntersecting ?? true));
      io.observe(el);
      const ease = (a: number, b: number, x: number) => {
        const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
        return t * t * (3 - 2 * t);
      };

      const loop = (now: number) => {
        raf = requestAnimationFrame(loop);
        if (!visible) {
          last = now;
          return;
        }
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const s = stateRef.current;
        const k = `${s.spec.L}|${s.spec.W}|${s.spec.H}|${s.open}`;
        if (k !== sig) {
          sig = k;
          rebuild(s);
        }
        phaseNow += (s.phase - phaseNow) * (reduce ? 1 : Math.min(1, dt * 3));
        const p = phaseNow;
        const drop = 1 - ease(0.12, 0.45, p);
        const slide = 1 - ease(0.45, 0.6, p);
        gen.position.set(slide * 0.6, drop * 7.5, 0);
        gen.position.y += 0.16;
        hook.visible = p < 0.62;
        hook.position.set(slide * 0.6, gen.position.y + 0.1 + (s.spec.H) + 0.9, 0);
        rope.scale.y = 6;
        rope.position.y = 3;
        block.position.y = 0.1;
        pad.visible = p > 0.02;
        cable.visible = p > 0.62;
        dims.visible = p > 0.5;
        const run = s.running && p > 0.95;
        (panelLed.material as import('three').MeshBasicMaterial).color.set(
          run ? '#6ed536' : p > 0.8 ? '#f2b705' : '#3a4a36'
        );
        smoke.visible = run;
        if (run) {
          const a = smokeGeo.getAttribute('position') as import('three').BufferAttribute;
          for (let i = 0; i < PARTICLES; i++) {
            sv[i] += dt * (0.25 + s.load * 0.3);
            if (sv[i] > 1) sv[i] -= 1;
            const t = sv[i];
            a.setXYZ(
              i,
              stackX + Math.sin(i * 12.9898) * 0.05 * (1 + t * 6) + t * 0.9,
              stackY + t * 2.6,
              Math.cos(i * 78.233) * 0.05 * (1 + t * 6)
            );
          }
          a.needsUpdate = true;
          (smoke.material as import('three').PointsMaterial).opacity = 0.16 + s.load * 0.22;
        }
        const active = s.open ? built.open : built.canopy;
        if (run && active.tick) active.tick(dt);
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
        renderer.dispose();
        floorTex.dispose();
        models.disposeModelGeometry();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [stateRef]);

  return (
    <div
      ref={host}
      className={`relative ${className}`}
      role="img"
      aria-label="Interactive 3D view of a Green Boy genset being fitted on site. Drag to rotate, scroll to zoom."
    >
      {status === 'loading' && (
        <div className="absolute inset-0 grid place-items-center text-sm text-ink/60">
          Loading 3D view…
        </div>
      )}
      {status === 'unsupported' && (
        <div className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-ink/70">
          3D is not available on this device.
        </div>
      )}
    </div>
  );
}
