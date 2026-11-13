type Three = typeof import('three');
type Mesh = import('three').Mesh;
type Group = import('three').Group;

export type ShowroomModel = {
  root: Group;
  parts: Group[];
};

type Options = {
  post: boolean;
  pedestal?: boolean;
};

export async function createShowroom(
  THREE: Three,
  renderer: import('three').WebGLRenderer,
  scene: import('three').Scene,
  camera: import('three').PerspectiveCamera,
  opts: Options
) {
  const { RectAreaLightUniformsLib } =
    await import('three/examples/jsm/lights/RectAreaLightUniformsLib.js');
  RectAreaLightUniformsLib.init();

  let composer:
    import('three/examples/jsm/postprocessing/EffectComposer.js').EffectComposer | null = null;
  let ao: import('three/examples/jsm/postprocessing/GTAOPass.js').GTAOPass | null = null;
  if (opts.post) {
    const [{ EffectComposer }, { RenderPass }, { GTAOPass }, { OutputPass }] = await Promise.all([
      import('three/examples/jsm/postprocessing/EffectComposer.js'),
      import('three/examples/jsm/postprocessing/RenderPass.js'),
      import('three/examples/jsm/postprocessing/GTAOPass.js'),
      import('three/examples/jsm/postprocessing/OutputPass.js'),
    ]);
    const size = renderer.getSize(new THREE.Vector2());
    const target = new THREE.WebGLRenderTarget(size.x || 640, size.y || 480, {
      type: THREE.HalfFloatType,
      samples: 4,
    });
    composer = new EffectComposer(renderer, target);
    composer.addPass(new RenderPass(scene, camera));
    ao = new GTAOPass(scene, camera, size.x || 640, size.y || 480);
    ao.output = GTAOPass.OUTPUT.Default;
    ao.updateGtaoMaterial({
      radius: 0.35,
      distanceExponent: 1.4,
      thickness: 1.2,
      scale: 1,
      samples: 8,
      distanceFallOff: 1,
      screenSpaceRadius: false,
    });
    ao.blendIntensity = 0.85;
    composer.addPass(ao);
    composer.addPass(new OutputPass());
  }

  const rig = new THREE.Group();
  rig.name = 'showroom';
  scene.add(rig);

  const overhead = new THREE.RectAreaLight('#e2fdda', 6, 1, 1);
  rig.add(overhead);
  const warmEdge = new THREE.SpotLight('#ffb878', 1, 0, 0.55, 0.7, 2);
  rig.add(warmEdge);
  rig.add(warmEdge.target);
  const warmEdgeB = new THREE.SpotLight('#ffcf9e', 1, 0, 0.5, 0.8, 2);
  rig.add(warmEdgeB);
  rig.add(warmEdgeB.target);
  const uplight = new THREE.PointLight('#97ec44', 1, 0, 2);
  rig.add(uplight);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#12210d',
    metalness: 0.2,
    roughness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    transmission: 0.3,
    thickness: 0.5,
    ior: 1.52,
    transparent: true,
    opacity: 0.9,
    envMapIntensity: 1.6,
  });
  const ledMat = new THREE.MeshBasicMaterial({ color: '#97ec44', toneMapped: false });
  ledMat.color.multiplyScalar(7);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.02, 0.12, 128), glassMat);
  disc.position.y = -0.07;
  const ledTop = new THREE.Mesh(new THREE.TorusGeometry(1.005, 0.012, 10, 192), ledMat);
  ledTop.rotation.x = Math.PI / 2;
  ledTop.position.y = -0.012;
  const ledBottom = new THREE.Mesh(new THREE.TorusGeometry(1.025, 0.012, 10, 192), ledMat);
  ledBottom.rotation.x = Math.PI / 2;
  ledBottom.position.y = -0.128;
  const pedestal = new THREE.Group();
  pedestal.add(disc, ledTop, ledBottom);
  pedestal.name = 'pedestal';
  if (opts.pedestal !== false) rig.add(pedestal);

  const guideMat = new THREE.LineBasicMaterial({
    color: '#b1ea95',
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  let guides: import('three').LineSegments | null = null;
  let guided: ShowroomModel | null = null;

  const detach = () => {
    if (!guides) return;
    guides.parent?.remove(guides);
    guides.geometry.dispose();
    guides = null;
    guided = null;
  };

  const attachModel = (model: ShowroomModel) => {
    detach();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(model.parts.length * 6), 3)
    );
    guides = new THREE.LineSegments(geo, guideMat);
    guides.frustumCulled = false;
    guides.renderOrder = 3;
    guides.visible = false;
    model.root.add(guides);
    guided = model;
  };

  const updateGuides = (explode: number) => {
    if (!guides || !guided) return;
    if (explode < 0.04) {
      guides.visible = false;
      return;
    }
    guides.visible = true;
    guideMat.opacity = Math.min(0.75, explode * 1.6);
    const attr = guides.geometry.getAttribute('position') as import('three').BufferAttribute;
    guided.parts.forEach((p, i) => {
      const base = p.userData.base as import('three').Vector3;
      attr.setXYZ(i * 2, base.x, base.y, base.z);
      attr.setXYZ(i * 2 + 1, p.position.x, p.position.y, p.position.z);
    });
    attr.needsUpdate = true;
  };

  const setBounds = (center: import('three').Vector3, radius: number) => {
    const r = Math.max(radius, 0.2);
    pedestal.position.set(center.x, 0, center.z);
    pedestal.scale.set(r * 1.25, 1, r * 1.25);
    overhead.width = r * 2.4;
    overhead.height = r * 2.4;
    overhead.position.set(center.x, r * 3.4, center.z);
    overhead.lookAt(center.x, center.y, center.z);
    const unit = r * r * 9;
    warmEdge.position.set(center.x - r * 2.6, r * 1.6, center.z - r * 2.4);
    warmEdge.target.position.copy(center);
    warmEdge.intensity = 0.4 * unit;
    warmEdge.distance = r * 12;
    warmEdgeB.position.set(center.x + r * 2.8, r * 1.1, center.z - r * 2.6);
    warmEdgeB.target.position.copy(center);
    warmEdgeB.intensity = 0.22 * unit;
    warmEdgeB.distance = r * 12;
    uplight.position.set(center.x, -0.04, center.z);
    uplight.intensity = 0.04 * unit;
    uplight.distance = r * 5;
    if (ao) ao.updateGtaoMaterial({ radius: Math.max(0.12, r * 0.22) });
  };

  const setTheme = (light: boolean) => {
    overhead.intensity = light ? 0.7 : 0.9;
    warmEdge.visible = !light;
    warmEdgeB.visible = !light;
    uplight.visible = !light;
    glassMat.color.set(light ? '#e5f3e0' : '#12210d');
    glassMat.opacity = light ? 0.75 : 0.9;
  };

  const resize = (w: number, h: number, dpr: number) => {
    if (!composer) return;
    composer.setPixelRatio(Math.min(dpr, 1.25));
    composer.setSize(w, h);
  };

  const render = () => {
    if (composer) composer.render();
    else renderer.render(scene, camera);
  };

  const degrade = () => {
    if (!composer) return;
    composer.dispose();
    composer = null;
    ao = null;
  };

  const dispose = () => {
    detach();
    composer?.dispose();
    composer = null;
    scene.remove(rig);
    overhead.dispose();
    warmEdge.dispose();
    warmEdgeB.dispose();
    [disc, ledTop, ledBottom].forEach((m: Mesh) => m.geometry.dispose());
    glassMat.dispose();
    ledMat.dispose();
    guideMat.dispose();
  };

  return {
    attachModel,
    updateGuides,
    setBounds,
    setTheme,
    resize,
    render,
    degrade,
    dispose,
    get post() {
      return composer !== null;
    },
  };
}

export type Showroom = Awaited<ReturnType<typeof createShowroom>>;
