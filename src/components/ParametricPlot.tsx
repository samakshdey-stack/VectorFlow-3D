import React, { useMemo } from 'react';
import * as THREE from 'three';
import { compileScalarSafe } from '../services/math';

export interface ParametricSurfaceDef {
  xExpr: string;
  yExpr: string;
  zExpr: string;
  uRange: [number, number];
  vRange: [number, number];
  resolution?: number;
}

export interface ParametricCurveDef {
  xExpr: string;
  yExpr: string;
  zExpr: string;
  tRange: [number, number];
  samples?: number;
  showTangents?: boolean;
}

export const ParametricSurfacePlot: React.FC<{
  def: ParametricSurfaceDef;
  color?: string;
  constants: Record<string, number>;
  wireframe?: boolean;
  opacity?: number;
}> = ({ def, color = '#a855f7', constants, wireframe = false, opacity = 0.85 }) => {
  const geometry = useMemo(() => {
    const fnX = compileScalarSafe(def.xExpr).fn;
    const fnY = compileScalarSafe(def.yExpr).fn;
    const fnZ = compileScalarSafe(def.zExpr).fn;

    if (!fnX || !fnY || !fnZ) return null;

    const res = def.resolution || 45;
    const [uMin, uMax] = def.uRange;
    const [vMin, vMax] = def.vRange;

    const vertices: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= res; i++) {
      const u = uMin + (i / res) * (uMax - uMin);
      for (let j = 0; j <= res; j++) {
        const v = vMin + (j / res) * (vMax - vMin);
        // Important: u and v must override any conflicting constant names
        const scope = { ...constants, u, v, x: u, y: v };

        const x = fnX(scope).val || 0;
        const y = fnY(scope).val || 0;
        const z = fnZ(scope).val || 0;

        vertices.push(x, y, z);
      }
    }

    for (let i = 0; i < res; i++) {
      for (let j = 0; j < res; j++) {
        const a = i * (res + 1) + j;
        const b = (i + 1) * (res + 1) + j;
        const c = (i + 1) * (res + 1) + (j + 1);
        const d = i * (res + 1) + (j + 1);

        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    return geo;
  }, [def, constants]);

  if (!geometry) return null;

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial
        color={color}
        roughness={0.3}
        metalness={0.2}
        transparent={opacity < 1}
        opacity={opacity}
        side={THREE.DoubleSide}
        wireframe={wireframe}
      />
    </mesh>
  );
};

export const ParametricCurvePlot: React.FC<{
  def: ParametricCurveDef;
  color?: string;
  constants: Record<string, number>;
}> = ({ def, color = '#ec4899', constants }) => {
  const { tubeGeometry, lineGeometry, tangentArrows } = useMemo(() => {
    const fnX = compileScalarSafe(def.xExpr).fn;
    const fnY = compileScalarSafe(def.yExpr).fn;
    const fnZ = compileScalarSafe(def.zExpr).fn;

    if (!fnX || !fnY || !fnZ) {
      return { tubeGeometry: null, lineGeometry: null, tangentArrows: [] };
    }

    const samples = def.samples || 250;
    const [tMin, tMax] = def.tRange;
    const points: THREE.Vector3[] = [];
    const arrows: { origin: [number, number, number]; dir: [number, number, number] }[] = [];

    const step = (tMax - tMin) / Math.max(1, samples);
    for (let i = 0; i <= samples; i++) {
      const t = tMin + i * step;
      // Guarantee loop parameter t is NOT overridden by global animated time constant
      const scope = { ...constants, t, t_anim: constants.t ?? 0 };
      const x = fnX(scope).val || 0;
      const y = fnY(scope).val || 0;
      const z = fnZ(scope).val || 0;

      if (!isNaN(x) && !isNaN(y) && !isNaN(z) && isFinite(x) && isFinite(y) && isFinite(z)) {
        points.push(new THREE.Vector3(x, y, z));
      }

      // Calculate sample tangent velocity vectors
      if (def.showTangents && i % Math.max(1, Math.floor(samples / 8)) === 0 && i < samples) {
        const dt = 0.005;
        const scopeNext = { ...constants, t: t + dt, t_anim: constants.t ?? 0 };
        const dx = ((fnX(scopeNext).val || 0) - x) / dt;
        const dy = ((fnY(scopeNext).val || 0) - y) / dt;
        const dz = ((fnZ(scopeNext).val || 0) - z) / dt;
        const mag = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (mag > 1e-4) {
          arrows.push({ origin: [x, y, z], dir: [dx, dy, dz] });
        }
      }
    }

    if (points.length < 2) {
      return { tubeGeometry: null, lineGeometry: null, tangentArrows: [] };
    }

    // Create smooth CatmullRom curve for 3D tube geometry
    let tubeGeo: THREE.TubeGeometry | null = null;
    try {
      const curvePath = new THREE.CatmullRomCurve3(points);
      tubeGeo = new THREE.TubeGeometry(curvePath, points.length, 0.08, 8, false);
    } catch {
      tubeGeo = null;
    }

    const lineGeo = new THREE.BufferGeometry().setFromPoints(points);

    return { tubeGeometry: tubeGeo, lineGeometry: lineGeo, tangentArrows: arrows };
  }, [def, constants]);

  if (!tubeGeometry && !lineGeometry) return null;

  return (
    <group>
      {tubeGeometry ? (
        <mesh geometry={tubeGeometry} castShadow receiveShadow>
          <meshStandardMaterial
            color={color}
            roughness={0.25}
            metalness={0.4}
            emissive={color}
            emissiveIntensity={0.15}
          />
        </mesh>
      ) : lineGeometry ? (
        <primitive
          object={
            new THREE.Line(
              lineGeometry,
              new THREE.LineBasicMaterial({ color })
            )
          }
        />
      ) : null}

      {tangentArrows.map((arr, idx) => {
        const dir = new THREE.Vector3(...arr.dir).normalize();
        const origin = new THREE.Vector3(...arr.origin);
        return (
          <primitive
            key={idx}
            object={new THREE.ArrowHelper(dir, origin, 1.4, '#facc15', 0.35, 0.18)}
          />
        );
      })}
    </group>
  );
};
