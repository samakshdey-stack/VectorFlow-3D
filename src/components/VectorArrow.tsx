import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Vector3 } from 'three';

interface VectorArrowProps {
  origin: [number, number, number];
  direction: [number, number, number];
  color?: string;
  scale?: number;
}

const VectorArrow: React.FC<VectorArrowProps> = ({
  origin,
  direction,
  color = '#3b82f6',
  scale = 1,
}) => {
  const dir = useMemo(() => new Vector3(...direction).normalize(), [direction]);
  const length = useMemo(() => new Vector3(...direction).length() * scale, [direction, scale]);
  const start = useMemo(() => new Vector3(...origin), [origin]);

  if (length < 0.01) return null;

  return (
    <primitive
      object={new THREE.ArrowHelper(dir, start, length, color, 0.2, 0.1)}
    />
  );
};

export default VectorArrow;
