import React, { useMemo } from 'react';
import * as THREE from 'three';
import { compileScalarSafe, ComplexMode } from '../services/math';

interface SurfacePlotProps {
  expr: string;
  range: [number, number];
  resolution?: number;
  color?: string;
  opacity?: number;
  wireframe?: boolean;
  constants: Record<string, number>;
  colormap?: 'solid' | 'turbo' | 'viridis' | 'spectral' | 'phase';
  complexMode?: ComplexMode;
}

const getTurboColor = (t: number): THREE.Color => {
  const clamped = Math.max(0, Math.min(1, t));
  const r = Math.sin(clamped * Math.PI * 0.9 + 0.1);
  const g = Math.sin(clamped * Math.PI);
  const b = Math.cos(clamped * Math.PI * 0.85);
  return new THREE.Color(
    Math.max(0, Math.min(1, 0.1 + 0.9 * Math.max(0, r))),
    Math.max(0, Math.min(1, 0.1 + 0.9 * Math.max(0, g))),
    Math.max(0, Math.min(1, 0.1 + 0.9 * Math.max(0, b)))
  );
};

// Phase color mapping (standard domain coloring for complex functions: arg in [-pi, pi])
const getPhaseColor = (arg: number): THREE.Color => {
  const hue = ((arg + Math.PI) / (2 * Math.PI)) % 1;
  const color = new THREE.Color();
  color.setHSL(hue, 0.9, 0.5);
  return color;
};

const SurfacePlot: React.FC<SurfacePlotProps> = ({
  expr,
  range,
  resolution = 60,
  color = '#10b981',
  opacity = 0.85,
  wireframe = false,
  constants,
  colormap = 'turbo',
  complexMode = 're',
}) => {
  const { geometry, hasError } = useMemo(() => {
    if (!expr || !expr.trim()) {
      return { geometry: null, hasError: false };
    }

    const { fn, error } = compileScalarSafe(expr);
    if (!fn || error) {
      return { geometry: null, hasError: true };
    }

    const width = range[1] - range[0];
    const geo = new THREE.PlaneGeometry(width, width, resolution, resolution);
    const pos = geo.attributes.position;
    const count = pos.count;
    const colors = new Float32Array(count * 3);

    let minZ = Infinity;
    let maxZ = -Infinity;
    const zValues = new Float32Array(count);
    const argValues = new Float32Array(count);

    // Coordinate mapping: PlaneGeometry is in XY plane.
    for (let i = 0; i < count; i++) {
      const u = pos.getX(i);
      const v = pos.getY(i);
      const x = u + (range[0] + range[1]) / 2;
      const y = -v + (range[0] + range[1]) / 2;

      const evalRes = fn({ x, y, z: 0, ...constants }, complexMode);
      let z = evalRes.val;
      if (isNaN(z) || !isFinite(z)) z = 0;

      // Clamp extreme spikes for clean visualization
      const maxBound = Math.max(Math.abs(range[0]), Math.abs(range[1])) * 3.5;
      z = Math.max(-maxBound, Math.min(maxBound, z));

      zValues[i] = z;
      argValues[i] = evalRes.arg;
      pos.setZ(i, z);

      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }

    // Apply vertex colors if colormapped or phase-colored
    const rangeZ = maxZ - minZ || 1;
    const baseColor = new THREE.Color(color);

    const isPhaseMapping = colormap === 'phase' || complexMode === 'phase_color';

    for (let i = 0; i < count; i++) {
      const normZ = (zValues[i] - minZ) / rangeZ;
      let vertexColor: THREE.Color;

      if (isPhaseMapping) {
        vertexColor = getPhaseColor(argValues[i]);
      } else if (colormap === 'turbo') {
        vertexColor = getTurboColor(normZ);
      } else if (colormap === 'viridis') {
        vertexColor = new THREE.Color().setHSL(0.7 - 0.7 * normZ, 0.85, 0.35 + 0.3 * normZ);
      } else if (colormap === 'spectral') {
        vertexColor = new THREE.Color().setHSL(normZ * 0.8, 0.85, 0.5);
      } else {
        vertexColor = baseColor.clone().multiplyScalar(0.6 + 0.6 * normZ);
      }

      colors[i * 3] = vertexColor.r;
      colors[i * 3 + 1] = vertexColor.g;
      colors[i * 3 + 2] = vertexColor.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    return { geometry: geo, hasError: false };
  }, [expr, range, resolution, constants, colormap, color, complexMode]);

  if (hasError || !geometry) return null;

  const isColormapped = colormap !== 'solid' || complexMode === 'phase_color';

  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
      <meshStandardMaterial
        color={isColormapped ? '#ffffff' : color}
        vertexColors={isColormapped}
        transparent={opacity < 1}
        opacity={opacity}
        roughness={0.35}
        metalness={0.15}
        side={THREE.DoubleSide}
        wireframe={wireframe}
      />
    </mesh>
  );
};

export default SurfacePlot;
