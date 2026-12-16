import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Fusionne plusieurs meshes statiques (même matériau) en un seul, transformations « cuites »
 * dans la géométrie → un seul draw call au lieu de N.
 * Les meshes d'origine sont retirés de la scène ; le mesh fusionné est ajouté à `into`.
 */
export function bakeMerge(meshes: THREE.Mesh[], into: THREE.Object3D, material: THREE.Material): THREE.Mesh {
  into.updateMatrixWorld(true);
  const inv = into.matrixWorld.clone().invert();
  const m = new THREE.Matrix4();
  const geos = meshes.map((mesh) => {
    mesh.updateMatrixWorld(true);
    const g = mesh.geometry.index ? mesh.geometry.clone() : mesh.geometry.clone();
    g.applyMatrix4(m.multiplyMatrices(inv, mesh.matrixWorld));
    mesh.removeFromParent();
    return g;
  });
  const merged = new THREE.Mesh(mergeGeometries(geos)!, material);
  into.add(merged);
  return merged;
}

/** Faces d'une BoxGeometry, dans l'ordre de ses groupes. */
export const BOX_FACE = { px: 0, nx: 1, py: 2, ny: 3, pz: 4, nz: 5 } as const;

/**
 * Retire d'une BoxGeometry des faces qu'on ne voit jamais (cachées par un autre objet, ou tournées
 * vers le bas alors que la caméra reste au-dessus du sol) : moins de pixels à calculer pour rien.
 */
export function dropBoxFaces(box: THREE.BoxGeometry, drop: number[]): THREE.BoxGeometry {
  const index = box.index!;
  const keep: number[] = [];
  for (const g of box.groups) {
    if (drop.includes(g.materialIndex ?? 0)) continue;
    for (let i = g.start; i < g.start + g.count; i++) keep.push(index.getX(i));
  }
  box.setIndex(keep);
  box.clearGroups();
  return box;
}
