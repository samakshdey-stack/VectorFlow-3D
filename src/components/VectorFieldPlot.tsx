import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { VectorField, compileVectorSafe } from '../services/math';

interface VectorFieldPlotProps {
  field: VectorField;
  range: [number, number];
  gridDensity?: number; // e.g. 7 means 7x7x7 = 343 vectors
  color?: string;
  scale?: number;
  normalizeLength?: boolean;
  colorByMagnitude?: boolean;
  constants: Record<string, number>;
}

const VectorFieldPlot: React.FC<VectorFieldPlotProps> = ({
  field,
  range,
  gridDensity = 6,
  color = '#3b82f6',
  scale = 0.6,
  normalizeLength = false,
  colorByMagnitude = true,
  constants,
}) => {
  const shaftMeshRef = useRef<THREE.InstancedMesh>(null);
  const headMeshRef = useRef<THREE.InstancedMesh>(null);

  const { vectorData, maxMagnitude } = useMemo(() => {
    const { fn, error } = compileVectorSafe(field);
    if (!fn || error) {
      return { vectorData: [], maxMagnitude: 1 };
    }

    const data: {
      origin: [number, number, number];
      direction: [number, number, number];
      magnitude: number;
    }[] = [];

    const min = range[0];
    const max = range[1];
    const step = (max - min) / Math.max(1, gridDensity - 1);

    let maxMag = 0.0001;

    for (let x = min; x <= max + 0.001; x += step) {
      for (let y = min; y <= max + 0.001; y += step) {
        for (let z = min; z <= max + 0.001; z += step) {
          const [vx, vy, vz] = fn({ x, y, z, ...constants });
          const mag = Math.sqrt(vx * vx + vy * vy + vz * vz);
          if (!isNaN(mag) && isFinite(mag) && mag > 1e-5) {
            data.push({
              origin: [x, y, z],
              direction: [vx, vy, vz],
              magnitude: mag,
            });
            if (mag > maxMag) maxMag = mag;
          }
        }
      }
    }

    return { vectorData: data, maxMagnitude: maxMag };
  }, [field, range, gridDensity, constants]);

  const count = vectorData.length;

  useEffect(() => {
    if (!shaftMeshRef.current || !headMeshRef.current || count === 0) return;

    const dummy = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    const dirVec = new THREE.Vector3();
    const posVec = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();

    const baseColor = new THREE.Color(color);
    const tempColor = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const { origin, direction, magnitude } = vectorData[i];
      dirVec.set(direction[0], direction[1], direction[2]).normalize();
      posVec.set(origin[0], origin[1], origin[2]);

      // Calculate arrow length
      let totalLength: number;
      if (normalizeLength) {
        totalLength = scale * 1.5;
      } else {
        const normMag = Math.min(2.5, magnitude / maxMagnitude);
        totalLength = Math.max(0.2, normMag * scale * 2.5);
      }

      const headLength = Math.min(0.35 * totalLength, 0.4);
      const shaftLength = Math.max(0.01, totalLength - headLength);
      const shaftRadius = 0.035 * scale;
      const headRadius = 0.09 * scale;

      // Rotation from default Y-axis
      quaternion.setFromUnitVectors(up, dirVec);

      // 1. Shaft transform
      // Center of cylinder is at origin + dirVec * (shaftLength / 2)
      const shaftCenter = posVec.clone().addScaledVector(dirVec, shaftLength / 2);
      dummy.position.copy(shaftCenter);
      dummy.quaternion.copy(quaternion);
      dummy.scale.set(shaftRadius, shaftLength, shaftRadius);
      dummy.updateMatrix();
      shaftMeshRef.current.setMatrixAt(i, dummy.matrix);

      // 2. Head transform (cone)
      // Cone base starts at origin + dirVec * shaftLength, center is at + (headLength / 2)
      const headCenter = posVec.clone().addScaledVector(dirVec, shaftLength + headLength / 2);
      dummy.position.copy(headCenter);
      dummy.quaternion.copy(quaternion);
      dummy.scale.set(headRadius, headLength, headRadius);
      dummy.updateMatrix();
      headMeshRef.current.setMatrixAt(i, dummy.matrix);

      // 3. Color mapping
      if (colorByMagnitude) {
        const t = Math.min(1, Math.max(0, magnitude / maxMagnitude));
        // Hue shift from cyan (0.55) to yellow/red (0.0)
        tempColor.setHSL(0.55 * (1 - t), 0.9, 0.5);
      } else {
        tempColor.copy(baseColor);
      }

      shaftMeshRef.current.setColorAt(i, tempColor);
      headMeshRef.current.setColorAt(i, tempColor);
    }

    shaftMeshRef.current.instanceMatrix.needsUpdate = true;
    headMeshRef.current.instanceMatrix.needsUpdate = true;
    if (shaftMeshRef.current.instanceColor) shaftMeshRef.current.instanceColor.needsUpdate = true;
    if (headMeshRef.current.instanceColor) headMeshRef.current.instanceColor.needsUpdate = true;
  }, [vectorData, count, scale, normalizeLength, colorByMagnitude, maxMagnitude, color]);

  if (count === 0) return null;

  return (
    <group>
      {/* Arrow Shafts */}
      <instancedMesh
        ref={shaftMeshRef}
        args={[undefined, undefined, count]}
        castShadow
      >
        <cylinderGeometry args={[1, 1, 1, 8]} />
        <meshStandardMaterial roughness={0.3} metalness={0.2} />
      </instancedMesh>

      {/* Arrow Cones */}
      <instancedMesh
        ref={headMeshRef}
        args={[undefined, undefined, count]}
        castShadow
      >
        <coneGeometry args={[1, 1, 12]} />
        <meshStandardMaterial roughness={0.2} metalness={0.3} />
      </instancedMesh>
    </group>
  );
};

export default VectorFieldPlot;
