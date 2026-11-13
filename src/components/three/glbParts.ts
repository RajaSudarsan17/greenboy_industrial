import * as THREE from 'three';
import type { BuiltModel, ModelKey } from './models';
import type { MaterialSet } from './materials';

export const GLB_URLS: Partial<Record<ModelKey, string>> = {};

export const GLB_HD_URLS: Partial<Record<ModelKey, string>> = {};

const KEEP = new Set([
  'substrate',
  'scrSubstrate',
  'dpfSubstrate',
  'mat',
  'plateScr',
  'plateDpf',
  'plateDosing',
  'tankLabel',
  'plateBrand',
  'screen',
  'hazard',
]);

export async function loadPartMeshes(url: string): Promise<THREE.Object3D> {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/libs/meshopt_decoder.module.js'),
  ]);
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(url);
  gltf.scene.updateMatrixWorld(true);
  return gltf.scene;
}

export function swapPartMeshes(
  model: BuiltModel,
  src: THREE.Object3D,
  M: MaterialSet
): THREE.BufferGeometry[] {
  const lib = M as unknown as Record<string, THREE.Material>;
  const keyOf = new Map<THREE.Material, string>();
  Object.entries(lib).forEach(([k, v]) => {
    if (v instanceof THREE.Material) keyOf.set(v, k);
  });
  const added: THREE.BufferGeometry[] = [];
  model.parts.forEach((p) => {
    const node = src.getObjectByName(p.name);
    if (!node) return;
    const meshes: THREE.Mesh[] = [];
    node.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) meshes.push(m);
    });
    if (!meshes.length) return;
    [...p.children].forEach((ch) => {
      const m = ch as THREE.Mesh;
      if (!m.isMesh) return;
      const key = keyOf.get(m.material as THREE.Material);
      if (key && KEEP.has(key)) return;
      p.remove(m);
    });
    meshes.forEach((m) => {
      const name = (m.material as THREE.Material).name;
      const next = new THREE.Mesh(m.geometry, lib[name] ?? M.stainless);
      next.name = m.name;
      m.matrixWorld.decompose(next.position, next.quaternion, next.scale);
      next.userData.fromBlender = true;
      p.add(next);
      added.push(m.geometry);
    });
  });
  return added;
}
