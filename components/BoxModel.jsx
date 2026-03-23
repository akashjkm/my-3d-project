import React, { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

/* ═══════════════════════════════════════════
   EASING
═══════════════════════════════════════════ */
function power1InOut(t) {
  t = Math.max(0, Math.min(1, t));
  return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
}

function backIn(t, s = 3) {
  t = Math.max(0, Math.min(1, t));
  return t * t * ((s + 1) * t - s);
}

function remap(v, a, b) {
  if (a === b) return 0;
  return Math.max(0, Math.min(1, (v - a) / (b - a)));
}

function remapEase(v, a, b, fn = power1InOut) {
  return fn(remap(v, a, b));
}

function remapBack(v, a, b, s = 3) {
  return backIn(remap(v, a, b), s);
}

/* ═══════════════════════════════════════════
   MERGE GEOMETRIES
═══════════════════════════════════════════ */
function mergeGeos(geos) {
  let vCount = 0;
  let iCount = 0;

  for (const g of geos) {
    vCount += g.attributes.position.count;
    iCount += g.index ? g.index.count : 0;
  }

  const pos = new Float32Array(vCount * 3);
  const nor = new Float32Array(vCount * 3);
  const uv = new Float32Array(vCount * 2);
  const idx = new Uint32Array(iCount);

  let vi = 0;
  let ii = 0;
  let base = 0;

  for (const g of geos) {
    const pa = g.attributes.position.array;
    const na = g.attributes.normal?.array;
    const ua = g.attributes.uv?.array;

    pos.set(pa, vi * 3);
    if (na) nor.set(na, vi * 3);
    if (ua) uv.set(ua, vi * 2);

    if (g.index) {
      const ia = g.index.array;
      for (let k = 0; k < ia.length; k++) {
        idx[ii + k] = ia[k] + base;
      }
      ii += ia.length;
    }

    base += g.attributes.position.count;
    vi += g.attributes.position.count;
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeVertexNormals();
  out.computeBoundingSphere();

  return out;
}

/* ═══════════════════════════════════════════
   CARDBOARD GEOMETRY
═══════════════════════════════════════════ */
function buildCardboardGeo(width, height, thickness, fluteFreq, folds, hasMiddle) {
  const segsX = Math.max(2, Math.floor(5 * width));
  const segsY = Math.max(2, Math.floor(0.2 * height));

  function modifier(c, s) {
    return 1 - Math.pow(Math.abs(c) / (0.5 * s), 10);
  }

  function applyFolds(x, y, z) {
    if ((x > 0 && folds[1]) || (x < 0 && folds[3])) z *= modifier(x, width);
    if ((y > 0 && folds[0]) || (y < 0 && folds[2])) z *= modifier(y, height);
    return z;
  }

  function makeLayer(zFn) {
    const geo = new THREE.PlaneGeometry(width, height, segsX, segsY);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      let z = pos.getZ(i) + zFn(x);
      z = applyFolds(x, y, z);
      pos.setXYZ(i, x, y, z);
    }

    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  const layers = [
    makeLayer((x) => -0.5 * thickness + 0.01 * Math.sin(fluteFreq * x)),
    makeLayer((x) => 0.5 * thickness + 0.01 * Math.sin(fluteFreq * x)),
  ];

  if (hasMiddle) {
    layers.push(makeLayer((x) => 0.5 * thickness * Math.sin(fluteFreq * x)));
  }

  const merged = mergeGeos(layers);
  layers.forEach((g) => g.dispose());
  merged.computeVertexNormals();

  return merged;
}

export default function BoxModel({
  params,
  progress,
  boxColor,
  wireframe,
  designTexture,
  exportRef,
}) {
  const { width, length, depth, thickness, fluteFreq, flapGap } = params;

  const fwSide = useRef();
  const bwSide = useRef();
  const flSide = useRef();
  const blSide = useRef();

  const fwTop = useRef();
  const fwBot = useRef();
  const bwTop = useRef();
  const bwBot = useRef();
  const flTop = useRef();
  const flBot = useRef();
  const blTop = useRef();
  const blBot = useRef();

  const widthFlapWidth = Math.max(1, width - 2 * flapGap);
  const widthFlapHeight = Math.max(1, width * 0.7);

  const lengthFlapWidth = Math.max(1, length - 2 * flapGap);
  const lengthFlapHeight = Math.max(1, width * 0.5);

  const sideGeoW = useMemo(
    () => buildCardboardGeo(width, depth, thickness, fluteFreq, [true, true, true, true], false),
    [width, depth, thickness, fluteFreq]
  );

  const sideGeoL = useMemo(
    () => buildCardboardGeo(length, depth, thickness, fluteFreq, [true, true, true, true], false),
    [length, depth, thickness, fluteFreq]
  );

  const topGeoW = useMemo(() => {
    const g = buildCardboardGeo(
      widthFlapWidth,
      widthFlapHeight,
      thickness,
      fluteFreq,
      [false, false, true, false],
      true
    );
    g.translate(0, 0.5 * widthFlapHeight, 0);
    return g;
  }, [widthFlapWidth, widthFlapHeight, thickness, fluteFreq]);

  const botGeoW = useMemo(() => {
    const g = buildCardboardGeo(
      widthFlapWidth,
      widthFlapHeight,
      thickness,
      fluteFreq,
      [true, false, false, false],
      true
    );
    g.translate(0, -0.5 * widthFlapHeight, 0);
    return g;
  }, [widthFlapWidth, widthFlapHeight, thickness, fluteFreq]);

  const topGeoL = useMemo(() => {
    const g = buildCardboardGeo(
      lengthFlapWidth,
      lengthFlapHeight,
      thickness,
      fluteFreq,
      [false, false, true, false],
      true
    );
    g.translate(0, 0.5 * lengthFlapHeight, 0);
    return g;
  }, [lengthFlapWidth, lengthFlapHeight, thickness, fluteFreq]);

  const botGeoL = useMemo(() => {
    const g = buildCardboardGeo(
      lengthFlapWidth,
      lengthFlapHeight,
      thickness,
      fluteFreq,
      [true, false, false, false],
      true
    );
    g.translate(0, -0.5 * lengthFlapHeight, 0);
    return g;
  }, [lengthFlapWidth, lengthFlapHeight, thickness, fluteFreq]);

  useEffect(() => {
    return () => {
      sideGeoW.dispose();
      sideGeoL.dispose();
      topGeoW.dispose();
      botGeoW.dispose();
      topGeoL.dispose();
      botGeoL.dispose();
    };
  }, [sideGeoW, sideGeoL, topGeoW, botGeoW, topGeoL, botGeoL]);

  const mat = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      color: new THREE.Color(boxColor),
      side: THREE.DoubleSide,
      map: designTexture || null,
      wireframe,
    });
  }, [boxColor, designTexture, wireframe]);

  useEffect(() => {
    mat.needsUpdate = true;
    return () => mat.dispose();
  }, [mat]);

  useFrame(() => {
    const openP = remapEase(progress, 0.0, 0.38, power1InOut);
    const openingAngle = 0.02 * Math.PI + openP * (0.48 * Math.PI);

    const cos = Math.cos(openingAngle);
    const sin = Math.sin(openingAngle);

    if (fwSide.current) {
      fwSide.current.position.set(0.5 * length, 0, 0);
      fwSide.current.rotation.y = openingAngle;
    }

    if (bwSide.current) {
      bwSide.current.position.set(-0.5 * length, 0, 0);
      bwSide.current.rotation.y = openingAngle;
    }

    if (flSide.current) {
      flSide.current.position.set(-0.5 * cos * width, 0, 0.5 * sin * width);
    }

    if (blSide.current) {
      blSide.current.position.set(0.5 * cos * width, 0, -0.5 * sin * width);
    }

    const T = 2.7;

    const botWidthAngle = remapBack(progress, 0.9 / T, (0.9 + 0.6) / T, 3) * 0.5 * Math.PI;
    const botBlAngle = remapBack(progress, 1.1 / T, (1.1 + 0.7) / T, 2) * 0.5 * Math.PI;
    const botFlAngle = remapBack(progress, 1.4 / T, (1.4 + 0.8) / T, 3) * 0.5 * Math.PI;
    const topWidthAngle = remapBack(progress, 1.4 / T, (1.4 + 0.6) / T, 3) * 0.5 * Math.PI;
    const topBlAngle = remapBack(progress, 1.7 / T, (1.7 + 0.7) / T, 3) * 0.5 * Math.PI;
    const topFlAngle = remapBack(progress, 1.8 / T, (1.8 + 0.9) / T, 4) * 0.5 * Math.PI;

    if (fwTop.current) fwTop.current.rotation.x = -topWidthAngle;
    if (fwBot.current) fwBot.current.rotation.x = botWidthAngle;
    if (bwTop.current) bwTop.current.rotation.x = topWidthAngle;
    if (bwBot.current) bwBot.current.rotation.x = -botWidthAngle;

    if (flTop.current) flTop.current.rotation.x = -topFlAngle;
    if (flBot.current) flBot.current.rotation.x = botFlAngle;
    if (blTop.current) blTop.current.rotation.x = topBlAngle;
    if (blBot.current) blBot.current.rotation.x = -botBlAngle;
  });

  const halfD = depth * 0.5;

  return (
    <group ref={exportRef}>
      <group ref={fwSide}>
        <mesh geometry={sideGeoW} material={mat} />
        <group ref={fwTop} position={[0, halfD, 0]}>
          <mesh geometry={topGeoW} material={mat} />
        </group>
        <group ref={fwBot} position={[0, -halfD, 0]}>
          <mesh geometry={botGeoW} material={mat} />
        </group>
      </group>

      <group ref={bwSide}>
        <mesh geometry={sideGeoW} material={mat} />
        <group ref={bwTop} position={[0, halfD, 0]}>
          <mesh geometry={topGeoW} material={mat} />
        </group>
        <group ref={bwBot} position={[0, -halfD, 0]}>
          <mesh geometry={botGeoW} material={mat} />
        </group>
      </group>

      <group ref={flSide}>
        <mesh geometry={sideGeoL} material={mat} />
        <group ref={flTop} position={[0, halfD, 0]}>
          <mesh geometry={topGeoL} material={mat} />
        </group>
        <group ref={flBot} position={[0, -halfD, 0]}>
          <mesh geometry={botGeoL} material={mat} />
        </group>
      </group>

      <group ref={blSide}>
        <mesh geometry={sideGeoL} material={mat} />
        <group ref={blTop} position={[0, halfD, 0]}>
          <mesh geometry={topGeoL} material={mat} />
        </group>
        <group ref={blBot} position={[0, -halfD, 0]}>
          <mesh geometry={botGeoL} material={mat} />
        </group>
      </group>
    </group>
  );
}
