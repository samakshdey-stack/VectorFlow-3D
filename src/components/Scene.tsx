import React, { Suspense, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import {
  OrbitControls,
  Grid,
  PerspectiveCamera,
  Stars,
  Text,
  Center,
  GizmoHelper,
  GizmoViewport,
} from '@react-three/drei';
import * as THREE from 'three';
import SurfacePlot from './SurfacePlot';
import VectorFieldPlot from './VectorFieldPlot';
import ParticleFlow from './ParticleFlow';
import VectorInteractionProbe from './VectorInteractionProbe';
import { ParametricSurfacePlot, ParametricCurvePlot } from './ParametricPlot';
import { VectorField, Constant, ComplexMode } from '../services/math';

export interface SceneLayer {
  id: string;
  name: string;
  type: 'scalar' | 'vector' | 'curl' | 'divergence' | 'gradient' | 'parametric_surface' | 'parametric_curve';
  expr?: string;
  complexMode?: ComplexMode;
  colormap?: 'solid' | 'turbo' | 'viridis' | 'spectral' | 'phase';
  field?: VectorField;
  parametricSurface?: {
    xExpr: string;
    yExpr: string;
    zExpr: string;
    uRange: [number, number];
    vRange: [number, number];
  };
  parametricCurve?: {
    xExpr: string;
    yExpr: string;
    zExpr: string;
    tRange: [number, number];
    showTangents?: boolean;
  };
  color: string;
  visible: boolean;
  expanded?: boolean;
  wireframe?: boolean;
  opacity?: number;
  showParticles?: boolean;
  gridDensity?: number;
}

interface SceneProps {
  layers: SceneLayer[];
  constants: Constant[];
  range: [number, number];
  probeMode?: 'none' | 'field_probe' | 'two_vectors';
  probePos?: [number, number, number];
  vectorA?: [number, number, number];
  vectorB?: [number, number, number];
  showGrid?: boolean;
  showAxes?: boolean;
  showStars?: boolean;
}

// Axis with clear 3D labels and directional arrows
const AxisLabels: React.FC<{ range: [number, number] }> = ({ range }) => {
  const max = Math.max(Math.abs(range[0]), Math.abs(range[1])) * 1.1;

  return (
    <group>
      {/* X Axis (Red) */}
      <mesh position={[0, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <cylinderGeometry args={[0.03, 0.03, max * 2, 8]} />
        <meshBasicMaterial color="#ef4444" transparent opacity={0.6} />
      </mesh>
      <mesh position={[max, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.12, 0.3, 12]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>
      <Text position={[max + 0.8, 0, 0]} fontSize={0.6} color="#ef4444" anchorX="center">
        +X
      </Text>

      {/* Y Axis (Green) */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.03, 0.03, max * 2, 8]} />
        <meshBasicMaterial color="#22c55e" transparent opacity={0.6} />
      </mesh>
      <mesh position={[0, max, 0]}>
        <coneGeometry args={[0.12, 0.3, 12]} />
        <meshBasicMaterial color="#22c55e" />
      </mesh>
      <Text position={[0, max + 0.8, 0]} fontSize={0.6} color="#22c55e" anchorX="center">
        +Y
      </Text>

      {/* Z Axis (Blue) */}
      <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.03, 0.03, max * 2, 8]} />
        <meshBasicMaterial color="#3b82f6" transparent opacity={0.6} />
      </mesh>
      <mesh position={[0, 0, max]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.12, 0.3, 12]} />
        <meshBasicMaterial color="#3b82f6" />
      </mesh>
      <Text position={[0, 0, max + 0.8]} fontSize={0.6} color="#3b82f6" anchorX="center">
        +Z
      </Text>
    </group>
  );
};

const Scene: React.FC<SceneProps> = ({
  layers,
  constants,
  range,
  probeMode = 'none',
  probePos = [0, 0, 0],
  vectorA = [3, 2, 1],
  vectorB = [-1, 3, 2],
  showGrid = true,
  showAxes = true,
  showStars = true,
}) => {
  const constantMap = constants.reduce((acc, c) => ({ ...acc, [c.name]: c.value }), {});

  // Find first active vector field for probing
  const activeVectorFieldLayer = layers.find(
    (l) => l.visible && (l.type === 'vector' || l.type === 'curl' || l.type === 'gradient') && l.field
  );

  return (
    <div className="w-full h-full bg-slate-950 select-none">
      <Canvas
        shadows={{ enabled: true, type: THREE.PCFShadowMap }}
        dpr={[1, 2]}
        camera={{ position: [14, 12, 14], fov: 45 }}
      >
        <PerspectiveCamera makeDefault position={[14, 12, 14]} fov={45} />
        <OrbitControls makeDefault enableDamping dampingFactor={0.05} />

        <ambientLight intensity={0.6} />
        <directionalLight position={[15, 20, 15]} intensity={1.2} castShadow />
        <pointLight position={[-15, -10, -15]} intensity={0.5} color="#818cf8" />

        {showStars && (
          <Stars radius={90} depth={40} count={3000} factor={3} saturation={0} fade speed={1} />
        )}

        {/* 3D Coordinate Grid */}
        {showGrid && (
          <Grid
            infiniteGrid
            fadeDistance={45}
            fadeStrength={4}
            cellSize={1}
            sectionSize={5}
            sectionThickness={1.5}
            sectionColor="#334155"
            cellColor="#1e293b"
            position={[0, -0.01, 0]}
          />
        )}

        {/* Axes and Labels */}
        {showAxes && <AxisLabels range={range} />}

        {/* Gizmo Viewport for orientation */}
        <GizmoHelper alignment="bottom-right" margin={[70, 70]}>
          <GizmoViewport axisColors={['#ef4444', '#22c55e', '#3b82f6']} labelColor="#ffffff" />
        </GizmoHelper>

        <Suspense fallback={null}>
          {layers.map((layer) => {
            if (!layer.visible) return null;

            switch (layer.type) {
              case 'scalar':
              case 'divergence':
                return layer.expr ? (
                  <SurfacePlot
                    key={layer.id}
                    expr={layer.expr}
                    range={range}
                    resolution={55}
                    color={layer.color}
                    opacity={layer.opacity ?? 0.85}
                    wireframe={layer.wireframe ?? false}
                    constants={constantMap}
                    colormap={layer.colormap ?? 'turbo'}
                    complexMode={layer.complexMode ?? 're'}
                  />
                ) : null;

              case 'vector':
              case 'curl':
              case 'gradient':
                return layer.field ? (
                  <group key={layer.id}>
                    <VectorFieldPlot
                      field={layer.field}
                      range={range}
                      gridDensity={layer.gridDensity ?? 6}
                      color={layer.color}
                      scale={0.55}
                      constants={constantMap}
                    />
                    {layer.showParticles && (
                      <ParticleFlow
                        field={layer.field}
                        range={range}
                        count={350}
                        color={layer.color}
                        constants={constantMap}
                      />
                    )}
                  </group>
                ) : null;

              case 'parametric_surface':
                return layer.parametricSurface ? (
                  <ParametricSurfacePlot
                    key={layer.id}
                    def={layer.parametricSurface}
                    color={layer.color}
                    opacity={layer.opacity ?? 0.85}
                    wireframe={layer.wireframe ?? false}
                    constants={constantMap}
                  />
                ) : null;

              case 'parametric_curve':
                return layer.parametricCurve ? (
                  <ParametricCurvePlot
                    key={layer.id}
                    def={layer.parametricCurve}
                    color={layer.color}
                    constants={constantMap}
                  />
                ) : null;

              default:
                return null;
            }
          })}

          {/* Interactive Vector Interaction Probe */}
          {probeMode !== 'none' && (
            <VectorInteractionProbe
              mode={probeMode}
              probePosition={probePos}
              activeField={activeVectorFieldLayer?.field}
              vectorA={vectorA}
              vectorB={vectorB}
              constants={constantMap}
              range={range}
            />
          )}
        </Suspense>
      </Canvas>
    </div>
  );
};

export default Scene;
