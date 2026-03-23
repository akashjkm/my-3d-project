import React, { useMemo, useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function BottleModel({ params, progress, boxColor, wireframe, designTexture, exportRef }) {
  const { width, length, depth } = params;
  
  const topRadius = params.width ? params.width * 0.2 : 5;
  const bodyRadius = params.length ? params.length * 0.4 : 20;
  const height = params.depth ? params.depth * 1.5 : 80;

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
      <mesh material={mat} position={[0, -height*0.2, 0]}>
        <cylinderGeometry args={[bodyRadius, bodyRadius, height * 0.6, 32]} />
      </mesh>
      <mesh material={mat} position={[0, height*0.1+height*0.05, 0]}>
        <cylinderGeometry args={[topRadius, bodyRadius, height * 0.2, 32]} />
      </mesh>
      <mesh material={mat} position={[0, height*0.3+height*0.05, 0]}>
        <cylinderGeometry args={[topRadius, topRadius, height * 0.2, 32]} />
      </mesh>
    </group>
  );
}
