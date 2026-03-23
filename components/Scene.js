"use client";

import "./scene.css";
import * as THREE from "three";
import {
  useRef,
  useState,
  useMemo,
  useEffect,
  Suspense,
  forwardRef,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useControls, Leva } from "leva";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { OBJExporter } from "three/examples/jsm/exporters/OBJExporter.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import SquareBoxModel from "./SquareBoxModel";
import BottleModel from "./BottleModel";
import PouchModel from "./PouchModel";
import CanModel from "./CanModel";

/* ═══════════════════════════════════════════
   EASING
════════════════════════════════════════════ */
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

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/* ═══════════════════════════════════════════
   MERGE GEOMETRIES
════════════════════════════════════════════ */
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
════════════════════════════════════════════ */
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

/* ═══════════════════════════════════════════
   LIGHT HOLDER
════════════════════════════════════════════ */
function LightHolder() {
  const ref = useRef();
  const { camera } = useThree();

  useFrame(() => {
    if (ref.current) ref.current.quaternion.copy(camera.quaternion);
  });

  return (
    <group ref={ref}>
      <pointLight position={[-30, 300, 0]} intensity={0.35} />
      <pointLight position={[50, 0, 150]} intensity={0.45} />
      <directionalLight position={[80, 120, 60]} intensity={0.45} />
    </group>
  );
}

function Floor() {
  return null;
}

/* ═══════════════════════════════════════════
   UI
════════════════════════════════════════════ */
function SectionCard({ title, children, right }) {
  return (
    <div className="sectionCard">
      <div className="sectionCardHeader">
        <div className="sectionCardTitle">{title}</div>
        {right}
      </div>
      {children}
    </div>
  );
}

function ToolButton({ icon, label, onClick, active = false }) {
  return (
    <button
      onClick={onClick}
      className={`toolButton ${active ? "toolButtonActive" : ""}`}
      type="button"
    >
      <span className="toolButtonIcon">{icon}</span>
      <span>{label}</span>
    </button>
  );
}

function ActionButton({
  children,
  onClick,
  bg = "#2a2a2a",
  color = "#fff",
  flex = 1,
  disabled = false,
  type = "button",
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`actionButton ${disabled ? "actionButtonDisabled" : ""}`}
      style={{
        background: disabled ? undefined : bg,
        color: disabled ? undefined : color,
        flex,
      }}
    >
      {children}
    </button>
  );
}

function MiniInput({ label, value, onChange, step = 1, min, max }) {
  return (
    <label className="miniInputLabel">
      <span className="miniInputText">{label}</span>
      <input
        className="miniInputField"
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={onChange}
      />
    </label>
  );
}

function Toast({ toast }) {
  if (!toast) return null;

  return (
    <div
      className={`toast ${
        toast.type === "error" ? "toastError" : "toastSuccess"
      }`}
    >
      {toast.message}
    </div>
  );
}

/* ═══════════════════════════════════════════
   UPLOADED MODEL VIEW
════════════════════════════════════════════ */
const UploadedModelView = forwardRef(function UploadedModelView(
  {
    modelUrl,
    wireframe,
    designTexture,
    uploadedColor,
    uploadedColorEnabled,
    onLoaded,
    onError,
  },
  ref
) {
  const [object, setObject] = useState(null);

  useEffect(() => {
    if (!modelUrl) {
      setObject(null);
      return;
    }

    let cancelled = false;
    let currentObject = null;

    const lower = modelUrl.toLowerCase();
    const isObj = lower.endsWith(".obj");
    const isGltf = lower.endsWith(".glb") || lower.endsWith(".gltf");

    if (!isObj && !isGltf) {
      setObject(null);
      onError?.("Unsupported model format");
      return;
    }

    const loader = isObj ? new OBJLoader() : new GLTFLoader();

    loader.load(
      modelUrl,
      (loaded) => {
        if (cancelled) return;

        const obj = loaded?.scene ? loaded.scene.clone(true) : loaded.clone(true);

        obj.traverse((child) => {
          if (!child.isMesh) return;

          child.castShadow = true;
          child.receiveShadow = true;

          if (!child.geometry.attributes.uv) {
            const pos = child.geometry.attributes.position;
            if (pos) {
              const uv = new Float32Array(pos.count * 2);
              const bbox = new THREE.Box3().setFromBufferAttribute(pos);
              const size = new THREE.Vector3();
              bbox.getSize(size);

              for (let i = 0; i < pos.count; i++) {
                const x = pos.getX(i);
                const y = pos.getY(i);
                const u = size.x !== 0 ? (x - bbox.min.x) / size.x : 0;
                const v = size.y !== 0 ? (y - bbox.min.y) / size.y : 0;
                uv[i * 2] = u;
                uv[i * 2 + 1] = v;
              }

              child.geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
              child.geometry.attributes.uv.needsUpdate = true;
            }
          }

          const applyToMaterial = (mat) => {
            const material =
              mat?.clone?.() ||
              new THREE.MeshStandardMaterial({
                color: "#ffffff",
              });

            material.userData.originalColor =
              material.color?.clone?.() || new THREE.Color("#ffffff");
            material.userData.originalMap = material.map || null;

            material.wireframe = !!wireframe;
            material.side = THREE.DoubleSide;

            if (material.map) {
              material.map.colorSpace = THREE.SRGBColorSpace;
              material.map.anisotropy = 16;
              material.map.needsUpdate = true;
            }

            material.needsUpdate = true;
            return material;
          };

          if (Array.isArray(child.material)) {
            child.material = child.material.map((mat) => applyToMaterial(mat));
          } else {
            child.material = applyToMaterial(child.material);
          }
        });

        const box = new THREE.Box3().setFromObject(obj);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();

        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z);
        const scale = maxDim > 0 ? 60 / maxDim : 1;

        obj.scale.setScalar(scale);
        obj.position.set(
          -center.x * scale,
          -center.y * scale,
          -center.z * scale
        );

        currentObject = obj;
        setObject(obj);
        onLoaded?.();
      },
      undefined,
      (error) => {
        console.error("Uploaded model load error:", error);
        if (!cancelled) {
          setObject(null);
          onError?.("Failed to load uploaded model");
        }
      }
    );

    return () => {
      cancelled = true;

      if (currentObject) {
        currentObject.traverse((node) => {
          if (node.geometry) node.geometry.dispose?.();
          if (node.material) {
            if (Array.isArray(node.material)) {
              node.material.forEach((m) => m?.dispose?.());
            } else {
              node.material.dispose?.();
            }
          }
        });
      }
    };
  }, [modelUrl, onLoaded, onError]);

  useEffect(() => {
    if (!object) return;

    object.traverse((child) => {
      if (!child.isMesh) return;

      const materials = Array.isArray(child.material)
        ? child.material
        : [child.material];

      materials.forEach((mat) => {
        if (!mat) return;

        mat.wireframe = !!wireframe;
        mat.side = THREE.DoubleSide;

        if (designTexture) {
          mat.map = designTexture;
          mat.color = new THREE.Color("#ffffff");
        } else {
          mat.map = mat.userData.originalMap || null;

          if (uploadedColorEnabled) {
            mat.color = new THREE.Color(uploadedColor || "#ffffff");
          } else if (mat.userData.originalColor) {
            mat.color.copy(mat.userData.originalColor);
          }
        }

        if (mat.map) {
          mat.map.colorSpace = THREE.SRGBColorSpace;
          mat.map.anisotropy = 16;
          mat.map.needsUpdate = true;
        }

        mat.needsUpdate = true;
      });
    });
  }, [object, wireframe, designTexture, uploadedColor, uploadedColorEnabled]);

  if (!object) return null;

  return <primitive ref={ref} object={object} />;
});

/* ═══════════════════════════════════════════
   BOX MODEL
════════════════════════════════════════════ */
function BoxModel({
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
    () =>
      buildCardboardGeo(
        width,
        depth,
        thickness,
        fluteFreq,
        [true, true, true, true],
        false
      ),
    [width, depth, thickness, fluteFreq]
  );

  const sideGeoL = useMemo(
    () =>
      buildCardboardGeo(
        length,
        depth,
        thickness,
        fluteFreq,
        [true, true, true, true],
        false
      ),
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
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(boxColor),
      roughness: 0.9,
      metalness: 0,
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

    const botWidthAngle =
      remapBack(progress, 0.9 / T, (0.9 + 0.6) / T, 3) * 0.5 * Math.PI;
    const botBlAngle =
      remapBack(progress, 1.1 / T, (1.1 + 0.7) / T, 2) * 0.5 * Math.PI;
    const botFlAngle =
      remapBack(progress, 1.4 / T, (1.4 + 0.8) / T, 3) * 0.5 * Math.PI;
    const topWidthAngle =
      remapBack(progress, 1.4 / T, (1.4 + 0.6) / T, 3) * 0.5 * Math.PI;
    const topBlAngle =
      remapBack(progress, 1.7 / T, (1.7 + 0.7) / T, 3) * 0.5 * Math.PI;
    const topFlAngle =
      remapBack(progress, 1.8 / T, (1.8 + 0.9) / T, 4) * 0.5 * Math.PI;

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

/* ═══════════════════════════════════════════
   MAIN SCENE
════════════════════════════════════════════ */
export default function Scene({ modelId }) {
  const controlsRef = useRef(null);
  const exportRef = useRef(null);
  const uploadInputRef = useRef(null);
  const loadProjectInputRef = useRef(null);
  const colorInputRef = useRef(null);
  const glRef = useRef(null);
  const exportDropdownRef = useRef(null);

  const [model, setModel] = useState(null);
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [shapeType, setShapeType] = useState("box");
  const [showExportMenu, setShowExportMenu] = useState(false);

  const [params, setParams] = useState({
    width: 27,
    length: 80,
    depth: 45,
    thickness: 0.6,
    fluteFreq: 5,
    flapGap: 1,
  });

  const [boxColor, setBoxColor] = useState("#b69d7c");
  const [uploadedColorEnabled, setUploadedColorEnabled] = useState(false);
  const [wireframe, setWireframe] = useState(false);

  const [designUrl, setDesignUrl] = useState(null);
  const [designTexture, setDesignTexture] = useState(null);
  const [textureLoading, setTextureLoading] = useState(false);

  const [toast, setToast] = useState(null);

  const [textureControls, setTextureControls] = useState({
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    offsetX: 0,
    offsetY: 0,
  });

  const showToast = (message, type = "success") => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        exportDropdownRef.current &&
        !exportDropdownRef.current.contains(event.target)
      ) {
        setShowExportMenu(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (!modelId) {
      setModel(null);
      return;
    }

    fetch("/api/files")
      .then((res) => res.json())
      .then((data) => {
        const found = Array.isArray(data)
          ? data.find((m) => String(m.id) === String(modelId))
          : null;

        setModel(found || null);
      })
      .catch((error) => {
        console.error("Fetch model error:", error);
        setModel(null);
      });
  }, [modelId]);

  const modelUrl = useMemo(() => {
    if (!model?.name) return null;
    return `/uploads/${encodeURIComponent(model.name)}`;
  }, [model]);

  const isUploadedModel = useMemo(() => {
    if (!modelUrl) return false;
    const lower = modelUrl.toLowerCase();
    return (
      lower.endsWith(".obj") ||
      lower.endsWith(".glb") ||
      lower.endsWith(".gltf")
    );
  }, [modelUrl]);

  useEffect(() => {
    if (isUploadedModel) {
      setShapeType("uploaded");
    } else if (!modelId) {
      setShapeType("box");
    }
  }, [isUploadedModel, modelId]);

  useControls("Box Params", {
    width: {
      value: params.width,
      min: 15,
      max: 70,
      step: 1,
      onChange: (v) => setParams((p) => ({ ...p, width: Number(v) })),
    },
    length: {
      value: params.length,
      min: 40,
      max: 120,
      step: 1,
      onChange: (v) => setParams((p) => ({ ...p, length: Number(v) })),
    },
    depth: {
      value: params.depth,
      min: 15,
      max: 70,
      step: 1,
      onChange: (v) => setParams((p) => ({ ...p, depth: Number(v) })),
    },
    thickness: {
      value: params.thickness,
      min: 0.1,
      max: 1,
      step: 0.05,
      onChange: (v) => setParams((p) => ({ ...p, thickness: Number(v) })),
    },
    fluteFreq: {
      value: params.fluteFreq,
      min: 3,
      max: 8,
      step: 1,
      label: "flute",
      onChange: (v) => setParams((p) => ({ ...p, fluteFreq: Number(v) })),
    },
    flapGap: {
      value: params.flapGap,
      min: 0.5,
      max: 3,
      step: 0.25,
      onChange: (v) => setParams((p) => ({ ...p, flapGap: Number(v) })),
    },
  });

  useEffect(() => {
    if (!designUrl) {
      setDesignTexture((prev) => {
        prev?.dispose?.();
        return null;
      });
      setTextureLoading(false);
      return;
    }

    let disposed = false;
    const loader = new THREE.TextureLoader();

    setTextureLoading(true);

    loader.load(
      designUrl,
      (texture) => {
        if (disposed) {
          texture.dispose();
          return;
        }

        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.center.set(0.5, 0.5);
        texture.anisotropy = 16;

        setDesignTexture((prev) => {
          prev?.dispose?.();
          return texture;
        });

        setTextureLoading(false);
        showToast("Design uploaded successfully");
      },
      undefined,
      () => {
        setDesignTexture((prev) => {
          prev?.dispose?.();
          return null;
        });
        setTextureLoading(false);
        showToast("Failed to load design", "error");
      }
    );

    return () => {
      disposed = true;
    };
  }, [designUrl]);

  useEffect(() => {
    if (!designTexture) return;

    designTexture.rotation = THREE.MathUtils.degToRad(textureControls.rotation);
    designTexture.repeat.set(
      Math.max(0.01, textureControls.scaleX),
      Math.max(0.01, textureControls.scaleY)
    );
    designTexture.offset.set(textureControls.offsetX, textureControls.offsetY);
    designTexture.center.set(0.5, 0.5);
    designTexture.wrapS = THREE.RepeatWrapping;
    designTexture.wrapT = THREE.RepeatWrapping;
    designTexture.anisotropy = 16;
    designTexture.needsUpdate = true;
  }, [designTexture, textureControls]);

  useEffect(() => {
    if (!isPlaying) return;

    const id = setInterval(() => {
      setProgress((prev) => {
        const next = prev + 0.004;
        if (next >= 1) {
          setIsPlaying(false);
          return 1;
        }
        return next;
      });
    }, 16);

    return () => clearInterval(id);
  }, [isPlaying]);

  const stageLabel =
    shapeType === "uploaded"
      ? "📦 Uploaded Model"
      : progress < 0.02
        ? "📦 Flat"
        : progress < 0.4
          ? "🔄 Opening..."
          : progress < 0.65
            ? "📐 Bottom flaps closing..."
            : progress < 0.88
              ? "🔒 Top flaps closing..."
              : "✅ Sealed";

  const updateParam = (key, value) => {
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return;
    setParams((prev) => ({ ...prev, [key]: numeric }));
  };

  const applyPreset = (preset) => {
    if (preset === "small") {
      setParams((p) => ({
        ...p,
        width: 22,
        length: 55,
        depth: 30,
        thickness: 0.45,
      }));
    }
    if (preset === "medium") {
      setParams((p) => ({
        ...p,
        width: 27,
        length: 80,
        depth: 45,
        thickness: 0.6,
      }));
    }
    if (preset === "large") {
      setParams((p) => ({
        ...p,
        width: 40,
        length: 105,
        depth: 60,
        thickness: 0.8,
      }));
    }
    showToast(`Preset applied: ${preset}`);
  };

  const handleUploadDesign = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!/^image\/(png|jpeg|jpg)$/.test(file.type)) {
      showToast("Please upload a PNG or JPG image", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setDesignUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const resetDesign = () => {
    setDesignUrl(null);
    setDesignTexture((prev) => {
      prev?.dispose?.();
      return null;
    });
    setTextureLoading(false);
    setTextureControls({
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      offsetX: 0,
      offsetY: 0,
    });
    setUploadedColorEnabled(false);
    setBoxColor("#b69d7c");

    if (uploadInputRef.current) {
      uploadInputRef.current.value = "";
    }

    showToast("Design and color reset");
  };

  const zoomIn = () => {
    controlsRef.current?.dollyIn(1.2);
    controlsRef.current?.update();
  };

  const zoomOut = () => {
    controlsRef.current?.dollyOut(1.2);
    controlsRef.current?.update();
  };

  const resetView = () => {
    controlsRef.current?.reset();
    controlsRef.current?.update();
    showToast("View reset");
  };

  const exportGLB = () => {
    if (!exportRef.current) {
      showToast("Nothing to export", "error");
      return;
    }

    exportRef.current.updateWorldMatrix?.(true, true);

    const exporter = new GLTFExporter();

    exporter.parse(
      exportRef.current,
      (result) => {
        downloadBlob(
          new Blob([result], { type: "model/gltf-binary" }),
          "model.glb"
        );
        showToast("GLB exported");
      },
      (error) => {
        console.error(error);
        showToast("Export failed", "error");
      },
      { binary: true }
    );
  };

  const exportOBJ = () => {
    if (!exportRef.current) {
      showToast("Nothing to export", "error");
      return;
    }

    try {
      exportRef.current.updateWorldMatrix?.(true, true);
      const exporter = new OBJExporter();
      const objText = exporter.parse(exportRef.current);
      downloadBlob(new Blob([objText], { type: "text/plain" }), "model.obj");
      showToast("OBJ exported");
    } catch (error) {
      console.error(error);
      showToast("OBJ export failed", "error");
    }
  };

  const exportPNG = () => {
    const canvas = glRef.current?.domElement;
    if (!canvas) {
      showToast("PNG export failed", "error");
      return;
    }

    canvas.toBlob((blob) => {
      if (!blob) {
        showToast("PNG export failed", "error");
        return;
      }
      downloadBlob(blob, "box-preview.png");
      showToast("PNG screenshot exported");
    }, "image/png");
  };

  const handleShare = async () => {
    const shareUrl =
      typeof window !== "undefined"
        ? window.location.origin
        : "";

    try {
      if (navigator.share) {
        await navigator.share({
          title: "3D Packaging Preview",
          text: "",
          url: shareUrl,
        });
        return;
      }

      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        showToast("Link copied");
        return;
      }

      showToast("Share not supported", "error");
    } catch (error) {
      console.error(error);
      showToast("Share failed", "error");
    }
  };

  const saveProject = () => {
    const project = {
      params,
      progress,
      boxColor,
      uploadedColorEnabled,
      wireframe,
      designUrl,
      textureControls,
      shapeType,
      modelId,
      modelUrl,
    };

    downloadBlob(
      new Blob([JSON.stringify(project, null, 2)], {
        type: "application/json",
      }),
      "box-project.json"
    );

    showToast("Project saved");
  };

  const handleLoadProject = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (data.params) setParams(data.params);
        if (typeof data.progress === "number") setProgress(data.progress);
        if (typeof data.boxColor === "string") setBoxColor(data.boxColor);
        if (typeof data.uploadedColorEnabled === "boolean") {
          setUploadedColorEnabled(data.uploadedColorEnabled);
        }
        if (typeof data.wireframe === "boolean") setWireframe(data.wireframe);
        if (typeof data.designUrl === "string" || data.designUrl === null) {
          setDesignUrl(data.designUrl);
        }
        if (data.textureControls) setTextureControls(data.textureControls);
        if (typeof data.shapeType === "string" && data.shapeType !== "uploaded") {
          setShapeType(data.shapeType);
        }
        showToast("Project loaded");
      } catch (error) {
        console.error(error);
        showToast("Invalid project file", "error");
      }
    };
    reader.readAsText(file);
  };

  const volume = useMemo(() => {
    return (params.width * params.length * params.depth).toFixed(0);
  }, [params]);

  return (
    <div className="mainContainer">
      <Toast toast={toast} />

      <input
        ref={uploadInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,image/png,image/jpeg"
        onChange={handleUploadDesign}
        className="hiddenInput"
      />

      <input
        ref={loadProjectInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleLoadProject}
        className="hiddenInput"
      />

      <input
        ref={colorInputRef}
        type="color"
        value={boxColor}
        onChange={(e) => {
          const newColor = e.target.value;
          setBoxColor(newColor);

          if (shapeType === "uploaded") {
            setUploadedColorEnabled(true);
            showToast("Uploaded model color applied");
          } else {
            showToast("Box color updated");
          }
        }}
        className="hiddenInput"
      />

      <div className="toolsSidebar">
        <div className="toolsLabel">TOOLS</div>

        <ToolButton
          icon="🖼️"
          label="Upload"
          onClick={() => uploadInputRef.current?.click()}
        />
        <ToolButton icon="♻️" label="Reset" onClick={resetDesign} />
        <ToolButton
          icon="🎨"
          label="Color"
          onClick={() => colorInputRef.current?.click()}
        />
        <ToolButton
          icon={wireframe ? "🟦" : "⬜"}
          label="Wire"
          active={wireframe}
          onClick={() => {
            setWireframe((v) => !v);
            showToast(`Wireframe ${wireframe ? "disabled" : "enabled"}`);
          }}
        />
        <ToolButton icon="💾" label="Save" onClick={saveProject} />
        <ToolButton
          icon="📂"
          label="Load"
          onClick={() => loadProjectInputRef.current?.click()}
        />
      </div>

      <div className="leftPanel">
        <div className="heroCard">
          <div className="heroTitle">📦 Packaging Designer</div>
          <div className="heroSubtitle">
            Professional 3D packaging preview, texture upload, export and project
            save.
          </div>
        </div>

        <SectionCard title="Template Shape">
          <select
            className="admin-select"
            value={shapeType}
            onChange={(e) => setShapeType(e.target.value)}
            style={{
              width: "100%",
              padding: "12px",
              background: "#2a2a2a",
              color: "#fff",
              border: "1px solid #444",
              borderRadius: "8px",
              fontSize: "16px",
            }}
          >
            <option value="uploaded" disabled={!isUploadedModel}>
              📁 Uploaded Model
            </option>
            <option value="box">📦 Standard Box</option>
            <option value="square_box">🔲 Square Box</option>
            <option value="rectangle_box">▭ Rectangle Box</option>
            <option value="bottle">🍾 Bottle</option>
            <option value="pouch">🛍️ Pouch</option>
            <option value="can">🥫 Can</option>
          </select>
        </SectionCard>

        <SectionCard title="Live Controls">
          <div className="levaWrap">
            <Leva fill flat titleBar={false} />
          </div>
        </SectionCard>

        <SectionCard
          title="Design Upload"
          right={
            <span
              className={`uploadStatus ${
                textureLoading ? "uploadStatusLoading" : ""
              }`}
            >
              {textureLoading ? "Loading..." : designUrl ? "Loaded" : "Empty"}
            </span>
          }
        >
          <div className="rowFlex">
            <ActionButton onClick={() => uploadInputRef.current?.click()} bg="#2563eb">
              Upload PNG / JPG
            </ActionButton>
            <ActionButton onClick={resetDesign}>Reset</ActionButton>
          </div>

          <div className="statusText">
            {designUrl ? "Design applied on model surfaces." : "No design uploaded yet."}
          </div>
        </SectionCard>

        <SectionCard title="Editable Dimensions">
          <div className="gridTwo">
            <MiniInput
              label="Width"
              value={params.width}
              onChange={(e) => updateParam("width", e.target.value)}
            />
            <MiniInput
              label="Length"
              value={params.length}
              onChange={(e) => updateParam("length", e.target.value)}
            />
            <MiniInput
              label="Depth"
              value={params.depth}
              onChange={(e) => updateParam("depth", e.target.value)}
            />
            <MiniInput
              label="Thickness"
              step={0.05}
              value={params.thickness}
              onChange={(e) => updateParam("thickness", e.target.value)}
            />
          </div>
        </SectionCard>

        <SectionCard title="Presets">
          <div className="gridThree">
            <ActionButton onClick={() => applyPreset("small")}>Small</ActionButton>
            <ActionButton onClick={() => applyPreset("medium")}>Medium</ActionButton>
            <ActionButton onClick={() => applyPreset("large")}>Large</ActionButton>
          </div>
        </SectionCard>

        <SectionCard title="Texture Controls">
          <div className="gridTwo">
            <MiniInput
              label="Rotate (deg)"
              value={textureControls.rotation}
              onChange={(e) =>
                setTextureControls((t) => ({ ...t, rotation: Number(e.target.value) }))
              }
            />
            <MiniInput
              label="Scale X"
              step={0.1}
              value={textureControls.scaleX}
              onChange={(e) =>
                setTextureControls((t) => ({ ...t, scaleX: Number(e.target.value) }))
              }
            />
            <MiniInput
              label="Scale Y"
              step={0.1}
              value={textureControls.scaleY}
              onChange={(e) =>
                setTextureControls((t) => ({ ...t, scaleY: Number(e.target.value) }))
              }
            />
            <MiniInput
              label="Offset X"
              step={0.05}
              value={textureControls.offsetX}
              onChange={(e) =>
                setTextureControls((t) => ({ ...t, offsetX: Number(e.target.value) }))
              }
            />
            <MiniInput
              label="Offset Y"
              step={0.05}
              value={textureControls.offsetY}
              onChange={(e) =>
                setTextureControls((t) => ({ ...t, offsetY: Number(e.target.value) }))
              }
            />
          </div>
        </SectionCard>

        <SectionCard title="Animation">
          <div className="rowFlex">
            <ActionButton
              onClick={() => {
                if (progress >= 1) setProgress(0);
                setIsPlaying((p) => !p);
              }}
              bg={isPlaying ? "#dc2626" : "#16a34a"}
              disabled={shapeType === "uploaded"}
            >
              {isPlaying ? "Pause" : "Play"}
            </ActionButton>
            <ActionButton
              onClick={() => {
                setIsPlaying(false);
                setProgress(0);
                showToast("Animation reset");
              }}
              disabled={shapeType === "uploaded"}
            >
              Reset
            </ActionButton>
          </div>

          <div className="gridTwoTight">
            {[
              { label: "Flat", val: 0.0 },
              { label: "Open", val: 0.38 },
              { label: "Flaps", val: 0.7 },
              { label: "Sealed", val: 1.0 },
            ].map(({ label, val }) => (
              <ActionButton
                key={label}
                onClick={() => {
                  setProgress(val);
                  showToast(`Jumped to ${label}`);
                }}
                bg={Math.abs(progress - val) < 0.05 ? "#2563eb" : "#2a2a2a"}
                disabled={shapeType === "uploaded"}
              >
                {label}
              </ActionButton>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="View Tools">
          <div className="rowFlex">
            <ActionButton onClick={zoomIn}>+</ActionButton>
            <ActionButton onClick={zoomOut}>−</ActionButton>
            <ActionButton onClick={resetView}>↻</ActionButton>
          </div>
        </SectionCard>

        <SectionCard title="Project Stats">
          <div className="statsGrid">
            <div className="statCard">
              <div className="statLabel">Stage</div>
              <div className="statValue">{stageLabel}</div>
            </div>

            <div className="statCard">
              <div className="statLabel">Progress</div>
              <div className="statValue">{Math.round(progress * 100)}%</div>
            </div>

            <div className="statCard">
              <div className="statLabel">Volume</div>
              <div className="statValue">{volume} cm³</div>
            </div>

            <div className="statCard">
              <div className="statLabel">Texture</div>
              <div className="statValue">{designUrl ? "Applied" : "None"}</div>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="previewArea">
        <div className="previewTopBar">
          <div className="previewInfoCard">
            <div className="previewTitle">3D Preview</div>
            <div className="previewSubtitle">Rotate with mouse • Scroll to zoom</div>
          </div>

          <div className="previewTopActions">
            <div ref={exportDropdownRef} className="exportDropdownWrap">
              <button
                className="exportMainBtn"
                type="button"
                onClick={() => setShowExportMenu((prev) => !prev)}
              >
                <span className="exportMainBtnText">Export</span>
                <span className={`exportChevron ${showExportMenu ? "open" : ""}`}>
                  ⌄
                </span>
              </button>

              {showExportMenu && (
                <div className="exportDropdownMenu">
                  <div className="exportMenuLabel">Export Options</div>

                  <button
                    type="button"
                    className="exportMenuItem"
                    onClick={() => {
                      exportGLB();
                      setShowExportMenu(false);
                    }}
                  >
                    <span className="exportMenuIcon">🧊</span>
                    <span className="exportMenuText">Export GLB</span>
                  </button>

                  <button
                    type="button"
                    className="exportMenuItem"
                    onClick={() => {
                      exportOBJ();
                      setShowExportMenu(false);
                    }}
                  >
                    <span className="exportMenuIcon">📦</span>
                    <span className="exportMenuText">Export OBJ</span>
                  </button>

                  <button
                    type="button"
                    className="exportMenuItem"
                    onClick={() => {
                      exportPNG();
                      setShowExportMenu(false);
                    }}
                  >
                    <span className="exportMenuIcon">🖼️</span>
                    <span className="exportMenuText">Export PNG</span>
                  </button>

                  <div className="exportDivider" />

                  <button
                    type="button"
                    className="exportMenuItem"
                    onClick={() => {
                      saveProject();
                      setShowExportMenu(false);
                    }}
                  >
                    <span className="exportMenuIcon">💾</span>
                    <span className="exportMenuText">Save JSON</span>
                  </button>
                </div>
              )}
            </div>

            <button
              className="topActionBtn"
              onClick={handleShare}
              type="button"
            >
              Share
            </button>
          </div>
        </div>

        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [40, 90, 110], fov: 45, near: 0.1, far: 1000 }}
          onCreated={({ camera, gl }) => {
            camera.lookAt(0, 0, 0);
            gl.outputColorSpace = THREE.SRGBColorSpace;
            glRef.current = gl;
          }}
          gl={{ antialias: true, preserveDrawingBuffer: true }}
        >
          <color attach="background" args={["#e5e7eb"]} />

          <ambientLight intensity={1.05} />
          <directionalLight
            position={[35, 45, 28]}
            intensity={1.2}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
          />
          <directionalLight position={[-25, 30, -20]} intensity={0.55} />
          <LightHolder />
          <Floor />

          <Suspense fallback={null}>
            {shapeType === "uploaded" ? (
              <UploadedModelView
                ref={exportRef}
                modelUrl={modelUrl}
                wireframe={wireframe}
                designTexture={designTexture}
                uploadedColor={boxColor}
                uploadedColorEnabled={uploadedColorEnabled}
                onError={(message) => showToast(message, "error")}
              />
            ) : shapeType === "box" || shapeType === "rectangle_box" ? (
              <BoxModel
                params={params}
                progress={progress}
                boxColor={boxColor}
                wireframe={wireframe}
                designTexture={designTexture}
                exportRef={exportRef}
              />
            ) : shapeType === "square_box" ? (
              <SquareBoxModel
                params={params}
                progress={progress}
                boxColor={boxColor}
                wireframe={wireframe}
                designTexture={designTexture}
                exportRef={exportRef}
              />
            ) : shapeType === "bottle" ? (
              <BottleModel
                params={params}
                progress={progress}
                boxColor={boxColor}
                wireframe={wireframe}
                designTexture={designTexture}
                exportRef={exportRef}
              />
            ) : shapeType === "pouch" ? (
              <PouchModel
                params={params}
                progress={progress}
                boxColor={boxColor}
                wireframe={wireframe}
                designTexture={designTexture}
                exportRef={exportRef}
              />
            ) : shapeType === "can" ? (
              <CanModel
                params={params}
                progress={progress}
                boxColor={boxColor}
                wireframe={wireframe}
                designTexture={designTexture}
                exportRef={exportRef}
              />
            ) : null}
          </Suspense>

          <OrbitControls
            ref={controlsRef}
            target={[0, 0, 0]}
            enableZoom={true}
            enablePan={false}
            enableDamping={true}
            dampingFactor={0.06}
            autoRotate={false}
            minDistance={20}
            maxDistance={240}
          />
        </Canvas>

        {shapeType !== "uploaded" && (
          <div className="sliderBar">
            <span className="sliderLabel">Flat</span>

            <input
              className="sliderInput"
              type="range"
              min="0"
              max="1"
              step="0.004"
              value={progress}
              onChange={(e) => {
                setIsPlaying(false);
                setProgress(parseFloat(e.target.value));
              }}
            />

            <span className="sliderLabel">Sealed</span>

            <div className="progressBadge">{Math.round(progress * 100)}%</div>
          </div>
        )}
      </div>
    </div>
  );
}