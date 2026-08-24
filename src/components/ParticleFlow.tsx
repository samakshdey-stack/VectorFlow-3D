import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { VectorField, compileVectorSafe } from '../services/math';

interface ParticleFlowProps {
  field: VectorField;
  range: [number, number];
  count?: number;
  speed?: number;
  color?: string;
  constants: Record<string, number>;
}

const ParticleFlow: React.FC<ParticleFlowProps> = ({
  field,
  range,
  count = 400,
  speed = 0.08,
  color = '#38bdf8',
  constants,
}) => {
  const pointsRef = useRef<THREE.Points>(null);

  const { fn } = useMemo(() => compileVectorSafe(field), [field]);

  const [positions, initialPositions] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const init = new Float32Array(count * 3);
    const min = range[0];
    const max = range[1];

    for (let i = 0; i < count; i++) {
      const x = min + Math.random() * (max - min);
      const y = min + Math.random() * (max - min);
      const z = min + Math.random() * (max - min);

      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      init[i * 3] = x;
      init[i * 3 + 1] = y;
      init[i * 3 + 2] = z;
    }

    return [pos, init];
  }, [count, range]);

  useFrame(() => {
    if (!pointsRef.current || !fn) return;

    const geo = pointsRef.current.geometry;
    const posAttr = geo.attributes.position;
    const posArray = posAttr.array as Float32Array;
    const min = range[0] - 2;
    const max = range[1] + 2;

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      let x = posArray[idx];
      let y = posArray[idx + 1];
      let z = posArray[idx + 2];

      const [vx, vy, vz] = fn({ x, y, z, ...constants });
      const mag = Math.sqrt(vx * vx + vy * vy + vz * vz);

      if (mag > 1e-6) {
        // Step with normalized velocity scaled by speed
        x += (vx / mag) * speed;
        y += (vy / mag) * speed;
        z += (vz / mag) * speed;
      }

      // Reset if out of bounds or stagnant
      if (x < min || x > max || y < min || y > max || z < min || z > max || mag < 1e-6) {
        x = range[0] + Math.random() * (range[1] - range[0]);
        y = range[0] + Math.random() * (range[1] - range[0]);
        z = range[0] + Math.random() * (range[1] - range[0]);
      }

      posArray[idx] = x;
      posArray[idx + 1] = y;
      posArray[idx + 2] = z;
    }

    posAttr.needsUpdate = true;
  });

  if (!fn) return null;

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.18}
        color={color}
        transparent
        opacity={0.85}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
};

export default ParticleFlow;
