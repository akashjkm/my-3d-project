import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';

export default function PouchModel({ params, progress, boxColor, wireframe, designTexture, exportRef }) {
  const { width, length, depth } = params;

  const pouchWidth = length || 60;
  const pouchHeight = depth * 1.5 || 80;
  const pouchDepth = width * 0.3 || 10;

  const mat = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      color: new THREE.Color(boxColor),
      map: designTexture || null,
      wireframe,
      side: THREE.DoubleSide
    });
  }, [boxColor, designTexture, wireframe]);

  useEffect(() => {
    mat.needsUpdate = true;
    return () => mat.dispose();
  }, [mat]);

  return (
    <group ref={exportRef}>
      <mesh material={mat} position={[0, parseInt(pouchHeight)/2, 0]}>
        <boxGeometry args={[pouchWidth, pouchHeight, pouchDepth]} />
      </mesh>
    </group>
  );
}
