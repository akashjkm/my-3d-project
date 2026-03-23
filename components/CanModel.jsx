import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';

export default function CanModel({ params, progress, boxColor, wireframe, designTexture, exportRef }) {
  const { width, length, depth } = params;
  
  const radius = Math.max(width, length) ? Math.max(width, length) * 0.4 : 20;
  const height = depth ? depth * 1.5 : 60;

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
      <mesh material={mat} position={[0, height/2, 0]}>
        <cylinderGeometry args={[radius, radius, height, 32]} />
      </mesh>
    </group>
  );
}
