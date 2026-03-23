import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from "@react-three/fiber";

export default function SquareBoxModel({ params, progress, boxColor, wireframe, designTexture, exportRef }) {
  // Square box forces width and length to be the same, but we don't want to enforce it via UI if they can just select it.
  // So we use length and length.
  const size = params.length || 60;
  const height = params.depth || 40;
  
  const mat = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      color: new THREE.Color(boxColor),
      map: designTexture || null,
      wireframe,
      side: THREE.FrontSide
    });
  }, [boxColor, designTexture, wireframe]);

  useEffect(() => {
    mat.needsUpdate = true;
    return () => mat.dispose();
  }, [mat]);

  return (
    <group ref={exportRef}>
      <mesh material={mat}>
         {/* Using box geometry for simplified demo */}
        <boxGeometry args={[size, height, size]} />
      </mesh>
    </group>
  );
}
