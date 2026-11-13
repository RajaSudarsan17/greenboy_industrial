const DATA: string[] = [];

let running: Promise<void> | null = null;
let urgent = false;
let ratio = 0;
const listeners = new Set<(r: number) => void>();

export function onPreloadProgress(cb: (r: number) => void) {
  listeners.add(cb);
  cb(ratio);
  return () => listeners.delete(cb);
}

export function canPreload() {
  if (typeof navigator === 'undefined') return false;
  const conn = (
    navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
  ).connection;
  return !(conn?.saveData || /2g/.test(conn?.effectiveType ?? ''));
}

const calm = () =>
  new Promise<void>((resolve) => {
    const go = () => {
      const sched = (navigator as Navigator & { scheduling?: { isInputPending?: () => boolean } })
        .scheduling;
      if (sched?.isInputPending?.()) window.setTimeout(go, 120);
      else resolve();
    };
    if (typeof window.requestIdleCallback === 'function')
      window.requestIdleCallback(go, { timeout: 2500 });
    else window.setTimeout(go, 200);
  });

export function preloadAll(opts: { gentle?: boolean } = {}): Promise<void> {
  if (!opts.gentle) urgent = true;
  if (running) return running;
  running = (async () => {
    const modules: (() => Promise<unknown>)[] = [
      () => import('three'),
      () => import('three/examples/jsm/loaders/GLTFLoader.js'),
      () => import('three/examples/jsm/libs/meshopt_decoder.module.js'),
      () => import('three/examples/jsm/controls/OrbitControls.js'),
      () => import('three/examples/jsm/environments/RoomEnvironment.js'),
      () => import('@/components/three/materials'),
      () => import('@/components/three/models'),
      () => import('@/components/three/flow'),
      () => import('@/components/three/ProductViewer3D'),
      () => import('@/components/three/GensetFitScene'),
      () => import('gsap'),
      () => import('gsap/ScrollTrigger'),
      () => import('@/components/hud/DatasheetDrawer'),
    ];
    const { GLB_URLS } = await import('@/components/three/glbParts');
    const { VIEWER_MODELS } = await import('@/components/three/ProductViewer3D');
    const { EXPLORER_MODELS } = await import('@/app/3d-explorer/explorerData');
    const pics = new Set<string>();
    const { MEDIA } = await import('@/components/cinematic/media');
    const { PRODUCT_LINES } = await import('@/components/cinematic/data');
    PRODUCT_LINES.forEach((l) => pics.add(l.image));
    [
      MEDIA.detailMixer,
      MEDIA.detailHoneycomb,
      MEDIA.canningWelding,
      MEDIA.detailEcuConnector,
      MEDIA.testLab,
      MEDIA.fieldService,
    ].forEach((s) => pics.add(s));
    VIEWER_MODELS.forEach((m) => pics.add(`/media/${m.poster}.webp`));
    EXPLORER_MODELS.forEach((m) => {
      m.views.forEach((v) => pics.add(v.image));
      m.parts.forEach((p) => {
        pics.add(p.image);
        if (p.detail) pics.add(p.detail);
      });
    });
    const urls = [...Object.values(GLB_URLS), ...DATA, ...pics] as string[];
    const total = modules.length + urls.length;
    let done = 0;
    const bump = () => {
      done++;
      ratio = done / total;
      listeners.forEach((l) => l(ratio));
    };
    const fetchOne = (u: string) =>
      fetch(u, { priority: 'low' } as RequestInit)
        .then((r) => r.blob())
        .catch(() => {})
        .finally(bump);
    const pool = async (items: string[], n: number) => {
      const queue = [...items];
      await Promise.all(
        Array.from({ length: n }, async () => {
          while (queue.length) {
            if (!urgent) await calm();
            await fetchOne(queue.shift()!);
          }
        })
      );
    };
    await Promise.all([
      (async () => {
        for (const m of modules) {
          if (!urgent) await calm();
          await m()
            .catch(() => {})
            .finally(bump);
        }
      })(),
      pool(urls, opts.gentle && !urgent ? 3 : 6),
    ]);
    ratio = 1;
    listeners.forEach((l) => l(1));
  })();
  return running;
}

let heavy: Promise<void> | null = null;

export function preloadHeavy(): Promise<void> {
  if (heavy) return heavy;
  heavy = (async () => {
    const { GLB_HD_URLS } = await import('@/components/three/glbParts');
    await Promise.all([
      import('@/components/three/showroom').catch(() => {}),
      import('three/examples/jsm/lights/RectAreaLightUniformsLib.js').catch(() => {}),
      ...Object.values(GLB_HD_URLS).map((u) =>
        fetch(u as string, { priority: 'low' } as RequestInit)
          .then((r) => r.arrayBuffer())
          .catch(() => {})
      ),
    ]);
  })();
  return heavy;
}
