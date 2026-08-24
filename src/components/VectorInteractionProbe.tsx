import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import {
  VectorField,
  compileVectorSafe,
  compileScalarSafe,
  calculateCurl,
  calculateDivergence,
  vectorDot,
  vectorCross,
  vectorMagnitude,
  vectorAngleDegrees,
  traceStreamline,
} from '../services/math';

interface VectorInteractionProbeProps {
  mode: 'field_probe' | 'two_vectors';
  probePosition: [number, number, number];
  activeField?: VectorField;
  vectorA?: [number, number, number];
  vectorB?: [number, number, number];
  showStreamline?: boolean;
  showParallelogram?: boolean;
  constants: Record<string, number>;
  range: [number, number];
}

// Arrow helper component using cylinder + cone
const SingleArrow: React.FC<{
  origin: [number, number, number];
  direction: [number, number, number];
  color: string;
  label?: string;
  thickness?: number;
}> = ({ origin, direction, color, label, thickness = 0.08 }) => {
  const mag = vectorMagnitude(direction);
  if (mag < 0.01) return null;

  const dir = new THREE.Vector3(direction[0], direction[1], direction[2]).normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const quat = new THREE.Quaternion().setFromUnitVectors(up, dir);

  const headLength = Math.min(0.5, mag * 0.35);
  const shaftLength = Math.max(0.01, mag - headLength);
  const headRadius = thickness * 2.5;

  const shaftPos = new THREE.Vector3(...origin).addScaledVector(dir, shaftLength / 2);
  const headPos = new THREE.Vector3(...origin).addScaledVector(dir, shaftLength + headLength / 2);

  const labelPos = new THREE.Vector3(...origin).addScaledVector(dir, mag + 0.3);

  return (
    <group>
      {/* Shaft */}
      <mesh position={shaftPos} quaternion={quat}>
        <cylinderGeometry args={[thickness, thickness, shaftLength, 16]} />
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.4} />
      </mesh>

      {/* Head */}
      <mesh position={headPos} quaternion={quat}>
        <coneGeometry args={[headRadius, headLength, 16]} />
        <meshStandardMaterial color={color} roughness={0.2} metalness={0.5} />
      </mesh>

      {label && (
        <Html position={labelPos} center distanceFactor={15}>
          <div className="bg-slate-900/90 text-white font-mono text-xs px-2 py-0.5 rounded shadow-lg border border-slate-700 pointer-events-none whitespace-nowrap">
            {label} ({mag.toFixed(2)})
          </div>
        </Html>
      )}
    </group>
  );
};

const VectorInteractionProbe: React.FC<VectorInteractionProbeProps> = ({
  mode,
  probePosition,
  activeField,
  vectorA = [3, 2, 0],
  vectorB = [0, 4, 1],
  showStreamline = true,
  showParallelogram = true,
  constants,
  range,
}) => {
  // 1. Calculations for Two Vectors mode
  const twoVectorCalcs = useMemo(() => {
    if (mode !== 'two_vectors') return null;

    const sum: [number, number, number] = [
      vectorA[0] + vectorB[0],
      vectorA[1] + vectorB[1],
      vectorA[2] + vectorB[2],
    ];

    const cross = vectorCross(vectorA, vectorB);
    const dot = vectorDot(vectorA, vectorB);
    const angle = vectorAngleDegrees(vectorA, vectorB);

    // Parallelogram geometry lines
    const linePoints = [
      new THREE.Vector3(...probePosition),
      new THREE.Vector3(probePosition[0] + vectorA[0], probePosition[1] + vectorA[1], probePosition[2] + vectorA[2]),
      new THREE.Vector3(probePosition[0] + sum[0], probePosition[1] + sum[1], probePosition[2] + sum[2]),
      new THREE.Vector3(probePosition[0] + vectorB[0], probePosition[1] + vectorB[1], probePosition[2] + vectorB[2]),
      new THREE.Vector3(...probePosition),
    ];
    const paraGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
    const paraMat = new THREE.LineDashedMaterial({ color: '#94a3b8', dashSize: 0.2, gapSize: 0.1 });
    const paraLine = new THREE.Line(paraGeo, paraMat);
    paraLine.computeLineDistances();

    return { sum, cross, dot, angle, paraLine };
  }, [mode, vectorA, vectorB, probePosition]);

  // 2. Calculations for Field Probe mode
  const fieldProbeCalcs = useMemo(() => {
    if (mode !== 'field_probe' || !activeField) return null;

    const { fn: fieldFn } = compileVectorSafe(activeField);
    if (!fieldFn) return null;

    const [x, y, z] = probePosition;
    const scope = { x, y, z, ...constants };
    const fVec = fieldFn(scope);

    // Curl
    const curlField = calculateCurl(activeField);
    const { fn: curlFn } = compileVectorSafe(curlField);
    const curlVec = curlFn ? curlFn(scope) : ([0, 0, 0] as [number, number, number]);

    // Divergence
    const divExpr = calculateDivergence(activeField);
    const { fn: divFn } = compileScalarSafe(divExpr);
    const divVal = divFn ? divFn(scope).val : 0;

    // Streamline path through probe point
    const streamlinePoints = showStreamline
      ? traceStreamline(
          (sx, sy, sz) => fieldFn({ x: sx, y: sy, z: sz, ...constants }),
          probePosition,
          0.1,
          60,
          range
        ).map((p) => new THREE.Vector3(...p))
      : [];

    let streamlineLine: THREE.Line | null = null;
    if (streamlinePoints.length > 1) {
      const sGeo = new THREE.BufferGeometry().setFromPoints(streamlinePoints);
      const sMat = new THREE.LineBasicMaterial({ color: '#38bdf8', linewidth: 2 });
      streamlineLine = new THREE.Line(sGeo, sMat);
    }

    return { fVec, curlVec, divVal, streamlineLine };
  }, [mode, activeField, probePosition, constants, showStreamline, range]);

  return (
    <group>
      {/* Probe location marker */}
      <mesh position={probePosition}>
        <sphereGeometry args={[0.2, 16, 16]} />
        <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.6} />
      </mesh>

      {/* TWO VECTORS INTERACTION MODE */}
      {mode === 'two_vectors' && twoVectorCalcs && (
        <group>
          {/* Vector A */}
          <SingleArrow
            origin={probePosition}
            direction={vectorA}
            color="#38bdf8"
            label="Vector A"
            thickness={0.07}
          />

          {/* Vector B */}
          <SingleArrow
            origin={probePosition}
            direction={vectorB}
            color="#a855f7"
            label="Vector B"
            thickness={0.07}
          />

          {/* Vector Sum A + B */}
          <SingleArrow
            origin={probePosition}
            direction={twoVectorCalcs.sum}
            color="#22c55e"
            label="A + B"
            thickness={0.09}
          />

          {/* Cross Product A × B */}
          <SingleArrow
            origin={probePosition}
            direction={twoVectorCalcs.cross}
            color="#ef4444"
            label="A × B (Cross)"
            thickness={0.09}
          />

          {/* Parallelogram dashed lines */}
          {showParallelogram && twoVectorCalcs.paraLine && (
            <primitive object={twoVectorCalcs.paraLine} />
          )}
        </group>
      )}

      {/* FIELD PROBE MODE */}
      {mode === 'field_probe' && fieldProbeCalcs && (
        <group>
          {/* Field Vector F */}
          <SingleArrow
            origin={probePosition}
            direction={fieldProbeCalcs.fVec}
            color="#06b6d4"
            label="F(r)"
            thickness={0.08}
          />

          {/* Curl Vector ∇×F */}
          <SingleArrow
            origin={probePosition}
            direction={fieldProbeCalcs.curlVec}
            color="#f43f5e"
            label="∇×F (Curl)"
            thickness={0.08}
          />

          {/* Streamline through probe */}
          {fieldProbeCalcs.streamlineLine && (
            <primitive object={fieldProbeCalcs.streamlineLine} />
          )}

          {/* Divergence sphere indicator */}
          <mesh position={probePosition}>
            <sphereGeometry
              args={[Math.min(1.5, Math.max(0.3, Math.abs(fieldProbeCalcs.divVal) * 0.3)), 16, 16]}
            />
            <meshStandardMaterial
              color={fieldProbeCalcs.divVal >= 0 ? '#10b981' : '#f59e0b'}
              transparent
              opacity={0.3}
              wireframe
            />
          </mesh>
        </group>
      )}
    </group>
  );
};

export default VectorInteractionProbe;
