/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Settings,
  Calculator,
  Layers,
  Activity,
  ChevronRight,
  ChevronDown,
  Info,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Compass,
  Zap,
  Sliders,
  Share2,
  Box,
  Spline,
  BookOpen,
  CheckCircle2,
  Send,
  PanelLeftClose,
  PanelLeftOpen,
  PanelTopClose,
  PanelTopOpen,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import Scene, { SceneLayer } from './components/Scene';
import { CalculusWorkbench } from './components/CalculusWorkbench';
import { MathAiAgent } from './components/MathAiAgent';
import {
  VectorField,
  Constant,
  ComplexMode,
  calculateCurl,
  calculateDivergence,
  calculateGradient,
  differentiate,
  compileScalarSafe,
  compileVectorSafe,
  vectorDot,
  vectorCross,
  vectorMagnitude,
  vectorAngleDegrees,
} from './services/math';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Preset Library for rich exploration across Complex analysis, PDFs, Heavy Calculus, Parametric Curves & Surfaces
const PRESETS = [
  {
    name: 'Bivariate Gaussian PDF',
    description: '2D Correlated Normal Probability Density Function',
    layers: [
      {
        id: 'p_pdf_1',
        name: 'Bivariate Normal (ρ = 0.5)',
        type: 'scalar' as const,
        expr: 'gaussian2d(x, y, 0, 0, 1.8, 1.2, 0.5) * 12',
        color: '#10b981',
        colormap: 'turbo' as const,
        visible: true,
        expanded: true,
        opacity: 0.9,
      },
    ],
  },
  {
    name: '3D Gaussian Bell',
    description: 'Symmetric Gaussian potential / bell curve',
    layers: [
      {
        id: 'p_bell',
        name: 'Gaussian Bell exp(-(x²+y²)/4)',
        type: 'scalar' as const,
        expr: 'exp(-(x^2 + y^2)/4) * 6',
        color: '#06b6d4',
        colormap: 'viridis' as const,
        visible: true,
        expanded: true,
        opacity: 0.9,
      },
    ],
  },
  {
    name: 'Helicoil + Tangent Vectors',
    description: 'Parametric 3D spiral curve with velocity vectors',
    layers: [
      {
        id: 'p_helix',
        name: 'Helix 3D Curve',
        type: 'parametric_curve' as const,
        parametricCurve: {
          xExpr: '3 * cos(t)',
          yExpr: 't / 2 - 4',
          zExpr: '3 * sin(t)',
          tRange: [0, 16] as [number, number],
          showTangents: true,
        },
        color: '#facc15',
        visible: true,
        expanded: true,
      },
    ],
  },
  {
    name: 'Complex Riemann (z³ - 1)',
    description: 'Complex polynomial with domain phase coloring',
    layers: [
      {
        id: 'p_complex_1',
        name: 'Riemann Surface (x + iy)³ - 1',
        type: 'scalar' as const,
        expr: '(x + i*y)^3 - 1',
        color: '#a855f7',
        complexMode: 'phase_color' as ComplexMode,
        colormap: 'phase' as const,
        visible: true,
        expanded: true,
        opacity: 0.95,
      },
    ],
  },
  {
    name: 'Complex Exponential (e^(iz))',
    description: "Euler's identity analytic extension to 3D complex plane",
    layers: [
      {
        id: 'p_complex_exp',
        name: 'e^(i*(x + i*y))',
        type: 'scalar' as const,
        expr: 'exp(i * (x + i*y))',
        color: '#06b6d4',
        complexMode: 'phase_color' as ComplexMode,
        colormap: 'phase' as const,
        visible: true,
        expanded: true,
        opacity: 0.9,
      },
    ],
  },
  {
    name: 'Bessel Wave J₀(r)',
    description: 'Circular drumhead vibration Bessel function with time t',
    layers: [
      {
        id: 'p_bessel',
        name: 'Bessel J₀(r) · cos(t)',
        type: 'scalar' as const,
        expr: 'j0(sqrt(x^2 + y^2)) * 4 * cos(t)',
        color: '#3b82f6',
        colormap: 'spectral' as const,
        visible: true,
        expanded: true,
        opacity: 0.85,
      },
    ],
  },
  {
    name: 'Quantum Harmonic Oscillator',
    description: 'Wavefunction product ψ₂(x) · ψ₁(y)',
    layers: [
      {
        id: 'p_qho',
        name: 'QHO ψ₂(x) · ψ₁(y)',
        type: 'scalar' as const,
        expr: 'harmonic_oscillator(2, x) * harmonic_oscillator(1, y) * 4',
        color: '#ec4899',
        colormap: 'viridis' as const,
        visible: true,
        expanded: true,
        opacity: 0.85,
      },
    ],
  },
  {
    name: 'LogSumExp (Multivariate)',
    description: 'Smooth maximum / Log-Sum-Exp activation function',
    layers: [
      {
        id: 'p_lse',
        name: 'LogSumExp(x, y)',
        type: 'scalar' as const,
        expr: 'lse(x, y)',
        color: '#8b5cf6',
        colormap: 'turbo' as const,
        visible: true,
        expanded: true,
        opacity: 0.85,
      },
    ],
  },
  {
    name: 'Torus (Parametric Surface)',
    description: '3D parametric donut surface',
    layers: [
      {
        id: 'p_torus',
        name: 'Parametric Torus',
        type: 'parametric_surface' as const,
        parametricSurface: {
          xExpr: '(3 + cos(v)) * cos(u)',
          yExpr: 'sin(v)',
          zExpr: '(3 + cos(v)) * sin(u)',
          uRange: [0, 6.283] as [number, number],
          vRange: [0, 6.283] as [number, number],
        },
        color: '#ec4899',
        visible: true,
        expanded: true,
      },
    ],
  },
  {
    name: 'Möbius Strip (Parametric)',
    description: 'One-sided non-orientable 3D manifold',
    layers: [
      {
        id: 'p_mobius',
        name: 'Möbius Strip',
        type: 'parametric_surface' as const,
        parametricSurface: {
          xExpr: '(2 + v * cos(u / 2)) * cos(u)',
          yExpr: 'v * sin(u / 2)',
          zExpr: '(2 + v * cos(u / 2)) * sin(u)',
          uRange: [0, 6.283] as [number, number],
          vRange: [-1, 1] as [number, number],
        },
        color: '#f59e0b',
        visible: true,
        expanded: true,
      },
    ],
  },
  {
    name: 'Vortex / Whirlpool (Curl ≠ 0)',
    description: 'Swirling vector field demonstrating non-zero curl',
    layers: [
      {
        id: 'p_vortex',
        name: 'Vortex Field',
        type: 'vector' as const,
        field: { P: '-y / (sqrt(x^2 + y^2) + 0.5)', Q: 'x / (sqrt(x^2 + y^2) + 0.5)', R: '0.2 * z' },
        color: '#06b6d4',
        visible: true,
        expanded: true,
        showParticles: true,
        gridDensity: 6,
      },
    ],
  },
  {
    name: 'Point Source (Divergence ≠ 0)',
    description: 'Radial outward flux demonstrating non-zero divergence',
    layers: [
      {
        id: 'p_source',
        name: 'Radial Outflow',
        type: 'vector' as const,
        field: { P: 'x / (x^2 + y^2 + z^2 + 1)', Q: 'y / (x^2 + y^2 + z^2 + 1)', R: 'z / (x^2 + y^2 + z^2 + 1)' },
        color: '#f59e0b',
        visible: true,
        expanded: true,
        showParticles: true,
        gridDensity: 6,
      },
    ],
  },
  {
    name: 'Saddle + Gradient ∇f',
    description: 'Hyperbolic paraboloid z = x^2 - y^2 with ∇f',
    layers: [
      {
        id: 'p_saddle',
        name: 'Monkey Saddle',
        type: 'scalar' as const,
        expr: '(x^2 - y^2) / 4',
        color: '#8b5cf6',
        visible: true,
        expanded: true,
      },
      {
        id: 'p_saddle_grad',
        name: 'Gradient ∇f',
        type: 'vector' as const,
        field: { P: 'x / 2', Q: '-y / 2', R: '0' },
        color: '#f43f5e',
        visible: true,
        expanded: false,
        gridDensity: 5,
      },
    ],
  },
];

const MATH_SNIPPETS = [
  { label: 'Bivariate Gaussian PDF', expr: 'gaussian2d(x, y, 0, 0, 1.8, 1.2, 0.5) * 12' },
  { label: '3D Gaussian Bell', expr: 'exp(-(x^2 + y^2)/4) * 6' },
  { label: 'Complex Riemann (z³ - 1)', expr: '(x + i*y)^3 - 1' },
  { label: 'Complex Exp e^(iz)', expr: 'exp(i * (x + i*y))' },
  { label: 'Bessel Wave J₀(r)', expr: 'j0(sqrt(x^2 + y^2)) * 4 * cos(t)' },
  { label: 'Quantum ψ₂(x)ψ₁(y)', expr: 'harmonic_oscillator(2, x) * harmonic_oscillator(1, y) * 4' },
  { label: 'Sinc Sombrero Wave', expr: 'sinc(sqrt(x^2 + y^2)/2) * 5' },
  { label: 'Error Func erf(x)erf(y)', expr: 'erf(x) * erf(y) * 3' },
  { label: 'LogSumExp (Softmax)', expr: 'lse(x, y)' },
  { label: 'Multi-Poly x⁴-2x²y²+y⁴', expr: '(x^4 - 2*x^2*y^2 + y^4) / 20' },
  { label: 'Ripple Wave sin(r - t)', expr: 'sin(sqrt(x^2 + y^2) - t) * 3' },
];

export default function App() {
  const [layers, setLayers] = useState<SceneLayer[]>([
    {
      id: '1',
      name: 'Custom Surface f(x, y)',
      type: 'scalar',
      expr: '',
      color: '#10b981',
      colormap: 'turbo',
      visible: true,
      expanded: true,
      opacity: 0.9,
    },
  ]);

  const [constants, setConstants] = useState<Constant[]>([
    { name: 'a', value: 1.5, min: -5, max: 5, step: 0.1 },
    { name: 'b', value: 1.0, min: -5, max: 5, step: 0.1 },
    { name: 't', value: 0, min: 0, max: 20, step: 0.05, isAnimated: true },
  ]);

  const [range, setRange] = useState<[number, number]>([-8, 8]);
  const [activeTab, setActiveTab] = useState<'layers' | 'calculus' | 'vectors' | 'constants' | 'cheat_sheet' | 'settings'>('layers');
  const [showSidebar, setShowSidebar] = useState(true);
  const [showTopBar, setShowTopBar] = useState(true);

  // Implemented feedback tracking per layer
  const [implementedLayers, setImplementedLayers] = useState<Record<string, boolean>>({});

  // Animation engine for time constant 't'
  const [isPlaying, setIsPlaying] = useState(false);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isPlaying) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    let lastTime = performance.now();
    const animate = (now: number) => {
      const delta = (now - lastTime) / 1000;
      lastTime = now;

      setConstants((prev) =>
        prev.map((c) => {
          if (c.name === 't') {
            const nextVal = c.value + delta * 2.0;
            return { ...c, value: nextVal > 50 ? 0 : nextVal };
          }
          return c;
        })
      );

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying]);

  // Vector Interaction Hub State
  const [probeMode, setProbeMode] = useState<'none' | 'field_probe' | 'two_vectors'>('two_vectors');
  const [probePos, setProbePos] = useState<[number, number, number]>([0, 0, 0]);
  const [vectorA, setVectorA] = useState<[number, number, number]>([3, 2, 1]);
  const [vectorB, setVectorB] = useState<[number, number, number]>([-1, 3, 2]);

  // Scene toggles
  const [showGrid, setShowGrid] = useState(true);
  const [showAxes, setShowAxes] = useState(true);
  const [showStars, setShowStars] = useState(true);

  // Trigger Implement Action for a layer
  const handleImplementLayer = (layerId: string) => {
    setLayers((prev) =>
      prev.map((l) => {
        if (l.id === layerId) {
          return { ...l, visible: true };
        }
        return l;
      })
    );

    setImplementedLayers((prev) => ({ ...prev, [layerId]: true }));
    setTimeout(() => {
      setImplementedLayers((prev) => ({ ...prev, [layerId]: false }));
    }, 2200);
  };

  // Layer manipulation helpers
  const addLayer = (type: SceneLayer['type']) => {
    const randomColors = ['#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#3b82f6'];
    const color = randomColors[Math.floor(Math.random() * randomColors.length)];

    const newLayer: SceneLayer = {
      id: Math.random().toString(36).substr(2, 9),
      name: `New ${type.replace('_', ' ').toUpperCase()}`,
      type,
      color,
      visible: true,
      expanded: true,
      expr: type === 'scalar' ? '' : undefined,
      complexMode: 're',
      colormap: 'turbo',
      field: type === 'vector' ? { P: '-y', Q: 'x', R: '0' } : undefined,
      parametricSurface:
        type === 'parametric_surface'
          ? {
              xExpr: '(3 + cos(v)) * cos(u)',
              yExpr: 'sin(v)',
              zExpr: '(3 + cos(v)) * sin(u)',
              uRange: [0, 6.283],
              vRange: [0, 6.283],
            }
          : undefined,
      parametricCurve:
        type === 'parametric_curve'
          ? {
              xExpr: '3 * cos(t)',
              yExpr: 't / 2 - 4',
              zExpr: '3 * sin(t)',
              tRange: [0, 16],
              showTangents: true,
            }
          : undefined,
    };
    setLayers([...layers, newLayer]);
  };

  const removeLayer = (id: string) => {
    setLayers(layers.filter((l) => l.id !== id));
  };

  const updateLayer = (id: string, updates: Partial<SceneLayer>) => {
    setLayers(layers.map((l) => (l.id === id ? { ...l, ...updates } : l)));
  };

  const addConstant = () => {
    const letters = ['c', 'k', 'm', 'n', 'w', 'p', 's', 'r'];
    const existing = new Set(constants.map((c) => c.name));
    const nextLetter = letters.find((l) => !existing.has(l)) || `c${constants.length}`;
    setConstants([...constants, { name: nextLetter, value: 1, min: -10, max: 10, step: 0.1 }]);
  };

  const updateConstant = (index: number, updates: Partial<Constant>) => {
    const newConstants = [...constants];
    newConstants[index] = { ...newConstants[index], ...updates };
    setConstants(newConstants);
  };

  const removeConstant = (index: number) => {
    setConstants(constants.filter((_, i) => i !== index));
  };

  // Quick Calculus Operations
  const handleCalculus = (
    layer: SceneLayer,
    operation: 'curl' | 'divergence' | 'gradient' | 'derivative'
  ) => {
    if (layer.type === 'vector' && layer.field) {
      if (operation === 'curl') {
        const curlField = calculateCurl(layer.field);
        setLayers([
          ...layers,
          {
            id: Math.random().toString(36).substr(2, 9),
            name: `Curl ∇×(${layer.name})`,
            type: 'curl',
            field: curlField,
            color: '#f43f5e',
            visible: true,
            expanded: true,
            gridDensity: 6,
          },
        ]);
      } else if (operation === 'divergence') {
        const divExpr = calculateDivergence(layer.field);
        setLayers([
          ...layers,
          {
            id: Math.random().toString(36).substr(2, 9),
            name: `Div ∇·(${layer.name})`,
            type: 'divergence',
            expr: divExpr,
            color: '#eab308',
            visible: true,
            expanded: true,
            colormap: 'turbo',
          },
        ]);
      }
    } else if (layer.type === 'scalar' && layer.expr) {
      if (operation === 'gradient') {
        const gradField = calculateGradient(layer.expr);
        setLayers([
          ...layers,
          {
            id: Math.random().toString(36).substr(2, 9),
            name: `Gradient ∇(${layer.name})`,
            type: 'gradient',
            field: gradField,
            color: '#a855f7',
            visible: true,
            expanded: true,
            gridDensity: 6,
          },
        ]);
      } else if (operation === 'derivative') {
        const dExpr = differentiate(layer.expr, 'x');
        setLayers([
          ...layers,
          {
            id: Math.random().toString(36).substr(2, 9),
            name: `∂(${layer.name})/∂x`,
            type: 'scalar',
            expr: dExpr,
            color: '#3b82f6',
            visible: true,
            expanded: true,
            colormap: 'spectral',
          },
        ]);
      }
    }
  };

  const firstScalarLayer = layers.find((l) => l.type === 'scalar' || l.type === 'divergence');
  const firstVectorLayer = layers.find((l) => l.type === 'vector' || l.type === 'curl');

  return (
    <div className="relative h-screen w-screen bg-slate-950 text-slate-100 font-sans overflow-hidden select-none">
      {/* 3D Background Viewport - Clearly visible through all transparent cards, top bar, and sidebar */}
      <div className="absolute inset-0 w-full h-full z-0">
        <Scene
          layers={layers}
          constants={constants}
          range={range}
          probeMode={probeMode}
          probePos={probePos}
          vectorA={vectorA}
          vectorB={vectorB}
          showGrid={showGrid}
          showAxes={showAxes}
          showStars={showStars}
        />
      </div>

      {/* Transparent HUD UI Overlay Layer */}
      <div className="relative z-10 flex flex-col h-full w-full pointer-events-none">
        {/* Floating Top Bar Navigation */}
        {showTopBar ? (
          <header className="mx-4 mt-3.5 mb-1 h-14 bg-transparent border border-cyan-500/30 rounded-2xl px-4 flex items-center justify-between z-30 shrink-0 select-none pointer-events-auto hud-card shadow-[0_0_25px_rgba(6,182,212,0.12)]">
            {/* Brand Zone: Exactly 1 text wordmark with cyan HUD glow */}
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center shadow-[0_0_12px_rgba(6,182,212,0.4)]">
                <Activity className="text-cyan-300" size={18} />
              </div>
              <span className="text-base font-bold tracking-wider text-cyan-100 font-sans hud-glow-cyan">
                VectorFlow 3D
              </span>
            </div>

            {/* Nav / Presets Zone */}
            <div className="hidden lg:flex items-center gap-1.5 overflow-x-auto max-w-2xl custom-scrollbar py-1">
              <span className="text-[10px] uppercase font-bold text-cyan-400 mr-1 tracking-wider whitespace-nowrap hud-glow-text">
                Presets:
              </span>
              {PRESETS.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => setLayers(p.layers)}
                  className="px-2.5 py-1 rounded-xl text-xs font-mono font-medium hud-btn border border-cyan-500/30 hover:border-cyan-400/60 shadow-[0_0_8px_rgba(6,182,212,0.1)] hud-glow-text transition-all whitespace-nowrap"
                >
                  {p.name.split(' (')[0]}
                </button>
              ))}
            </div>

            {/* Actions Zone */}
            <div className="flex items-center gap-2">
              {/* Toggle Sidebar Action */}
              <button
                onClick={() => setShowSidebar(!showSidebar)}
                className={cn(
                  'px-2.5 py-1.5 rounded-xl text-xs font-mono font-medium transition-all flex items-center gap-1.5',
                  showSidebar
                    ? 'hud-btn border-cyan-400/50 hud-glow-cyan shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                    : 'hud-card text-slate-400 hover:text-cyan-200'
                )}
                title={showSidebar ? 'Hide Functions Sidebar' : 'Show Functions Sidebar'}
              >
                {showSidebar ? <PanelLeftClose size={14} /> : <PanelLeftOpen size={14} />}
                <span className="hidden sm:inline">Sidebar</span>
              </button>

              {/* Time animation player */}
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-1.5 shadow-sm',
                  isPlaying
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50 hud-glow-amber shadow-[0_0_12px_rgba(245,158,11,0.25)]'
                    : 'hud-btn border-cyan-400/50 hud-glow-cyan shadow-[0_0_12px_rgba(6,182,212,0.25)]'
                )}
              >
                {isPlaying ? <Pause size={14} /> : <Play size={14} />}
                <span>{isPlaying ? 'Pause t' : 'Animate t'}</span>
              </button>

              <button
                onClick={() => {
                  setLayers([
                    {
                      id: '1',
                      name: 'Custom Surface f(x, y)',
                      type: 'scalar',
                      expr: '',
                      color: '#10b981',
                      colormap: 'turbo',
                      visible: true,
                      expanded: true,
                      opacity: 0.9,
                    },
                  ]);
                  setProbeMode('two_vectors');
                }}
                title="Reset to blank custom function"
                className="p-1.5 text-cyan-300 hover:text-white hud-btn rounded-xl border border-cyan-500/30 shadow-[0_0_8px_rgba(6,182,212,0.1)]"
              >
                <RotateCcw size={15} />
              </button>

              {/* Minimize Top Bar */}
              <button
                onClick={() => setShowTopBar(false)}
                title="Hide Top Bar"
                className="p-1.5 text-cyan-400/80 hover:text-cyan-200 hud-btn rounded-xl border border-cyan-500/30 shadow-[0_0_8px_rgba(6,182,212,0.1)]"
              >
                <PanelTopClose size={15} />
              </button>
            </div>
          </header>
        ) : (
          /* Floating Top Bar Restore Trigger */
          <div className="absolute top-3.5 left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex items-center gap-2">
            <button
              onClick={() => setShowTopBar(true)}
              className="hud-card border border-cyan-500/40 px-3.5 py-1.5 rounded-full text-xs font-mono font-bold text-cyan-200 hover:text-white flex items-center gap-2 shadow-[0_0_20px_rgba(6,182,212,0.25)] transition-all hover:scale-105"
              title="Show Navigation Bar"
            >
              <PanelTopOpen size={14} className="text-cyan-400" />
              <span className="hud-glow-cyan tracking-wide">VectorFlow 3D</span>
            </button>
          </div>
        )}

        {/* Main Studio Body */}
        <div className="flex flex-1 overflow-hidden relative pointer-events-none">
          {/* Floating Sidebar Card */}
          {showSidebar ? (
            <aside
              className={cn(
                'absolute left-4 z-20 w-[420px] max-w-[calc(100vw-2rem)] rounded-2xl border border-cyan-500/30 hud-card flex flex-col shadow-[0_0_30px_rgba(6,182,212,0.15)] overflow-hidden pointer-events-auto transition-all duration-300 ease-out',
                showTopBar ? 'top-1.5 bottom-4' : 'top-4 bottom-4'
              )}
            >
              {/* Header with Rounded Tabs & Close Button */}
              <div className="flex items-center justify-between border-b border-cyan-500/20 px-2.5 py-2 bg-transparent shrink-0">
                <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar flex-1 mr-1.5">
                  {[
                    { id: 'layers', icon: Layers, label: 'Layers' },
                    { id: 'calculus', icon: Calculator, label: 'Calculus' },
                    { id: 'vectors', icon: Compass, label: 'Vectors' },
                    { id: 'constants', icon: Sliders, label: 'Vars' },
                    { id: 'cheat_sheet', icon: BookOpen, label: 'Cheat' },
                    { id: 'settings', icon: Settings, label: 'Scene' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={cn(
                        'px-2.5 py-1.5 rounded-xl flex items-center gap-1 text-[11px] font-bold font-mono transition-all whitespace-nowrap',
                        activeTab === tab.id
                          ? 'text-cyan-100 hud-glow-cyan bg-cyan-500/25 border border-cyan-400/60 shadow-[0_0_12px_rgba(6,182,212,0.25)]'
                          : 'text-slate-400 hover:text-cyan-200 hover:bg-cyan-500/10'
                      )}
                    >
                      <tab.icon size={13} />
                      <span>{tab.label}</span>
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setShowSidebar(false)}
                  className="p-1.5 text-cyan-400/80 hover:text-rose-300 hover:bg-rose-500/20 rounded-xl transition-colors shrink-0"
                  title="Minimize sidebar panel"
                >
                  <PanelLeftClose size={15} />
                </button>
              </div>

              {/* Tab Content */}
              <div className="flex-1 overflow-y-auto custom-scrollbar p-3.5 space-y-3.5 bg-transparent">
              {/* 1. LAYERS TAB */}
              {activeTab === 'layers' && (
                <div className="space-y-3.5">
                  {/* Add Layer Actions */}
                  <div className="grid grid-cols-4 gap-1.5">
                    <button
                      onClick={() => addLayer('scalar')}
                      className="hud-btn text-[11px] font-bold py-2 rounded-xl transition-all flex items-center justify-center gap-1"
                    >
                      <Plus size={12} /> Surface
                    </button>
                    <button
                      onClick={() => addLayer('vector')}
                      className="hud-btn text-[11px] font-bold py-2 rounded-xl transition-all flex items-center justify-center gap-1"
                    >
                      <Plus size={12} /> Vector
                    </button>
                    <button
                      onClick={() => addLayer('parametric_surface')}
                      className="hud-btn text-[11px] font-bold py-2 rounded-xl transition-all flex items-center justify-center gap-1"
                    >
                      <Plus size={12} /> Param. Surf
                    </button>
                    <button
                      onClick={() => addLayer('parametric_curve')}
                      className="hud-btn text-[11px] font-bold py-2 rounded-xl transition-all flex items-center justify-center gap-1"
                    >
                      <Plus size={12} /> 3D Curve
                    </button>
                  </div>

                  {/* Layer Cards */}
                  <div className="space-y-3">
                    {layers.map((layer) => {
                      const scalarComp = layer.expr ? compileScalarSafe(layer.expr) : null;
                      const vectorComp = layer.field ? compileVectorSafe(layer.field) : null;
                      const isImplemented = implementedLayers[layer.id];
                      const errorMsg = scalarComp?.error || vectorComp?.error;

                      return (
                        <div
                          key={layer.id}
                          className={cn(
                            'hud-card rounded-2xl overflow-hidden transition-all border border-cyan-500/25',
                            errorMsg ? 'border-amber-500/50' : ''
                          )}
                        >
                          {/* Header */}
                          <div className="p-3 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              <button
                                onClick={() => updateLayer(layer.id, { expanded: !layer.expanded })}
                                className="text-cyan-400 hover:text-cyan-200"
                              >
                                {layer.expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                              </button>
                              <input
                                type="color"
                                value={layer.color}
                                onChange={(e) => updateLayer(layer.id, { color: e.target.value })}
                                className="w-4 h-4 rounded-full border-0 p-0 cursor-pointer bg-transparent"
                              />
                              <input
                                value={layer.name}
                                onChange={(e) => updateLayer(layer.id, { name: e.target.value })}
                                className="bg-transparent border-none focus:ring-0 text-xs font-bold text-cyan-200 hud-glow-text w-full p-0"
                              />
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => updateLayer(layer.id, { visible: !layer.visible })}
                                className="p-1 text-cyan-400 hover:text-cyan-200"
                              >
                                {layer.visible ? <Eye size={15} /> : <EyeOff size={15} />}
                              </button>
                              <button
                                onClick={() => removeLayer(layer.id)}
                                className="p-1 text-slate-400 hover:text-rose-400"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>

                          {/* Expanded details */}
                          {layer.expanded && (
                            <div className="p-3 pt-0 space-y-3 border-t border-cyan-500/20 mt-1">
                              {/* 1. Scalar Expr */}
                              {(layer.type === 'scalar' || layer.type === 'divergence') && (
                                <div className="space-y-2">
                                  <div className="flex justify-between items-center">
                                    <label className="text-[10px] font-bold text-cyan-300 uppercase tracking-wider hud-glow-text">
                                      Expression: z = f(x, y)
                                    </label>
                                    <span className="text-[10px] font-mono text-cyan-400">
                                      Case & space insensitive
                                    </span>
                                  </div>
                                  <input
                                    value={layer.expr || ''}
                                    onChange={(e) => updateLayer(layer.id, { expr: e.target.value })}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') handleImplementLayer(layer.id);
                                    }}
                                    className="w-full hud-input rounded-xl px-3.5 py-2.5 text-xs font-mono placeholder:text-cyan-600/50"
                                    placeholder="Type any function: e.g. sin(x)*cos(y), x^2 - y^2, exp(-(x^2+y^2)), or pick a preset..."
                                  />

                                  {!layer.expr && (
                                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                      <span className="text-[10px] text-cyan-400 font-medium hud-glow-text">Quick Insert:</span>
                                      {[
                                        { label: 'sin(x)cos(y)', code: 'sin(x) * cos(y)' },
                                        { label: 'Saddle x²-y²', code: '(x^2 - y^2) / 4' },
                                        { label: 'Gaussian Bell', code: 'exp(-(x^2 + y^2)/4) * 6' },
                                        { label: 'Sombrero', code: 'sinc(sqrt(x^2 + y^2)/2) * 5' },
                                        { label: 'Complex (z³-1)', code: '(x + i*y)^3 - 1' },
                                      ].map((chip) => (
                                        <button
                                          key={chip.label}
                                          type="button"
                                          onClick={() => {
                                            updateLayer(layer.id, { expr: chip.code });
                                            handleImplementLayer(layer.id);
                                          }}
                                          className="px-2.5 py-1 rounded-lg text-[10px] font-mono bg-cyan-950/30 hover:bg-cyan-900/50 text-cyan-300 hover:text-cyan-100 border border-cyan-500/30 hover:border-cyan-400/50 transition-colors hud-glow-text"
                                        >
                                          {chip.label}
                                        </button>
                                      ))}
                                    </div>
                                  )}

                                  {/* Dedicated "Implement" Button under the function input window */}
                                  <button
                                    type="button"
                                    onClick={() => handleImplementLayer(layer.id)}
                                    className={cn(
                                      'w-full py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm',
                                      isImplemented
                                        ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 hud-glow-emerald shadow-[0_0_14px_rgba(16,185,129,0.3)]'
                                        : 'hud-btn border-cyan-400/50 hud-glow-cyan shadow-[0_0_14px_rgba(6,182,212,0.25)]'
                                    )}
                                  >
                                    {isImplemented ? (
                                      <>
                                        <CheckCircle2 size={15} className="text-emerald-300 animate-pulse" />
                                        <span>Implemented & Plotted!</span>
                                      </>
                                    ) : (
                                      <>
                                        <Play size={14} className="fill-cyan-200" />
                                        <span>Implement Function</span>
                                        <span className="text-[10px] font-normal opacity-75 font-mono ml-1">
                                          (Enter ↵)
                                        </span>
                                      </>
                                    )}
                                  </button>

                                  {/* Complex Component Selection */}
                                  <div className="space-y-1 pt-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                      Component Mode / Complex Display
                                    </label>
                                    <div className="grid grid-cols-5 gap-1 text-[10px] font-mono font-bold">
                                      {[
                                        { id: 're', label: 'Re(f)' },
                                        { id: 'im', label: 'Im(f)' },
                                        { id: 'abs', label: '|f|' },
                                        { id: 'arg', label: 'Arg' },
                                        { id: 'phase_color', label: 'Phase 🎨' },
                                      ].map((mode) => (
                                        <button
                                          key={mode.id}
                                          type="button"
                                          onClick={() =>
                                            updateLayer(layer.id, {
                                              complexMode: mode.id as ComplexMode,
                                              colormap: mode.id === 'phase_color' ? 'phase' : (layer.colormap || 'turbo'),
                                            })
                                          }
                                          className={cn(
                                            'py-1 rounded-lg border transition-all text-center',
                                            (layer.complexMode || 're') === mode.id
                                              ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/60 hud-glow-cyan shadow-[0_0_10px_rgba(6,182,212,0.25)]'
                                              : 'hud-btn border-cyan-500/20 text-slate-400 hover:text-cyan-200'
                                          )}
                                        >
                                          {mode.label}
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  {/* Colormap selector */}
                                  <div className="space-y-1 pt-1">
                                    <label className="text-[10px] font-bold text-cyan-300 uppercase tracking-wider block hud-glow-text">
                                      Colormap Palette
                                    </label>
                                    <div className="grid grid-cols-5 gap-1 text-[10px] font-mono font-bold">
                                      {['turbo', 'viridis', 'spectral', 'phase', 'solid'].map((mapName) => (
                                        <button
                                          key={mapName}
                                          type="button"
                                          onClick={() =>
                                            updateLayer(layer.id, {
                                              colormap: mapName as any,
                                            })
                                          }
                                          className={cn(
                                            'py-1 rounded-lg border transition-all text-center capitalize',
                                            (layer.colormap || 'turbo') === mapName
                                              ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/60 hud-glow-emerald shadow-[0_0_10px_rgba(16,185,129,0.25)]'
                                              : 'hud-btn border-cyan-500/20 text-slate-400 hover:text-cyan-200'
                                          )}
                                        >
                                          {mapName}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* 2. Vector Field Inputs */}
                              {(layer.type === 'vector' || layer.type === 'curl' || layer.type === 'gradient') && layer.field && (
                                <div className="space-y-2">
                                  <label className="text-[10px] font-bold text-cyan-300 uppercase tracking-wider hud-glow-text">
                                    Vector Field F = [P, Q, R]
                                  </label>
                                  <div className="grid grid-cols-3 gap-1.5 font-mono text-xs">
                                    <input
                                      value={layer.field.P}
                                      onChange={(e) =>
                                        updateLayer(layer.id, {
                                          field: { ...layer.field!, P: e.target.value },
                                        })
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleImplementLayer(layer.id);
                                      }}
                                      placeholder="P(x,y,z)"
                                      className="hud-input rounded-xl px-2.5 py-1.5 text-cyan-300 hud-glow-cyan outline-none"
                                    />
                                    <input
                                      value={layer.field.Q}
                                      onChange={(e) =>
                                        updateLayer(layer.id, {
                                          field: { ...layer.field!, Q: e.target.value },
                                        })
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleImplementLayer(layer.id);
                                      }}
                                      placeholder="Q(x,y,z)"
                                      className="hud-input rounded-xl px-2.5 py-1.5 text-emerald-300 hud-glow-emerald outline-none"
                                    />
                                    <input
                                      value={layer.field.R}
                                      onChange={(e) =>
                                        updateLayer(layer.id, {
                                          field: { ...layer.field!, R: e.target.value },
                                        })
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleImplementLayer(layer.id);
                                      }}
                                      placeholder="R(x,y,z)"
                                      className="hud-input rounded-xl px-2.5 py-1.5 text-purple-300 hud-glow-purple outline-none"
                                    />
                                  </div>

                                  {/* Implement Vector Field Button */}
                                  <button
                                    type="button"
                                    onClick={() => handleImplementLayer(layer.id)}
                                    className={cn(
                                      'w-full py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm',
                                      isImplemented
                                        ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 hud-glow-emerald shadow-[0_0_14px_rgba(16,185,129,0.3)]'
                                        : 'hud-btn border-cyan-400/50 hud-glow-cyan shadow-[0_0_14px_rgba(6,182,212,0.25)]'
                                    )}
                                  >
                                    {isImplemented ? (
                                      <>
                                        <CheckCircle2 size={15} className="text-emerald-300 animate-pulse" />
                                        <span>Vector Field Implemented!</span>
                                      </>
                                    ) : (
                                      <>
                                        <Play size={14} className="fill-cyan-200" />
                                        <span>Implement Vector Field</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              )}

                              {/* 3. Parametric Surface Inputs */}
                              {layer.type === 'parametric_surface' && layer.parametricSurface && (
                                <div className="space-y-2">
                                  <label className="text-[10px] font-bold text-cyan-300 uppercase tracking-wider hud-glow-text">
                                    r(u, v) = [x, y, z]
                                  </label>
                                  <div className="space-y-1 font-mono text-xs">
                                    <input
                                      value={layer.parametricSurface.xExpr}
                                      onChange={(e) =>
                                        updateLayer(layer.id, {
                                          parametricSurface: {
                                            ...layer.parametricSurface!,
                                            xExpr: e.target.value,
                                          },
                                        })
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleImplementLayer(layer.id);
                                      }}
                                      placeholder="x(u,v)"
                                      className="w-full hud-input rounded-xl px-3 py-1.5"
                                    />
                                    <input
                                      value={layer.parametricSurface.yExpr}
                                      onChange={(e) =>
                                        updateLayer(layer.id, {
                                          parametricSurface: {
                                            ...layer.parametricSurface!,
                                            yExpr: e.target.value,
                                          },
                                        })
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleImplementLayer(layer.id);
                                      }}
                                      placeholder="y(u,v)"
                                      className="w-full hud-input rounded-xl px-3 py-1.5"
                                    />
                                    <input
                                      value={layer.parametricSurface.zExpr}
                                      onChange={(e) =>
                                        updateLayer(layer.id, {
                                          parametricSurface: {
                                            ...layer.parametricSurface!,
                                            zExpr: e.target.value,
                                          },
                                        })
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleImplementLayer(layer.id);
                                      }}
                                      placeholder="z(u,v)"
                                      className="w-full hud-input rounded-xl px-3 py-1.5"
                                    />
                                  </div>

                                  <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                                    <div className="space-y-0.5">
                                      <span className="text-cyan-400 font-bold hud-glow-text">u Range [min, max]:</span>
                                      <div className="flex gap-1">
                                        <input
                                          type="number"
                                          value={layer.parametricSurface.uRange[0]}
                                          onChange={(e) =>
                                            updateLayer(layer.id, {
                                              parametricSurface: {
                                                ...layer.parametricSurface!,
                                                uRange: [parseFloat(e.target.value) || 0, layer.parametricSurface!.uRange[1]],
                                              },
                                            })
                                          }
                                          className="w-1/2 hud-input rounded-lg px-1 py-1 text-center"
                                        />
                                        <input
                                          type="number"
                                          value={layer.parametricSurface.uRange[1]}
                                          onChange={(e) =>
                                            updateLayer(layer.id, {
                                              parametricSurface: {
                                                ...layer.parametricSurface!,
                                                uRange: [layer.parametricSurface!.uRange[0], parseFloat(e.target.value) || 0],
                                              },
                                            })
                                          }
                                          className="w-1/2 hud-input rounded-lg px-1 py-1 text-center"
                                        />
                                      </div>
                                    </div>
                                    <div className="space-y-0.5">
                                      <span className="text-cyan-400 font-bold hud-glow-text">v Range [min, max]:</span>
                                      <div className="flex gap-1">
                                        <input
                                          type="number"
                                          value={layer.parametricSurface.vRange[0]}
                                          onChange={(e) =>
                                            updateLayer(layer.id, {
                                              parametricSurface: {
                                                ...layer.parametricSurface!,
                                                vRange: [parseFloat(e.target.value) || 0, layer.parametricSurface!.vRange[1]],
                                              },
                                            })
                                          }
                                          className="w-1/2 hud-input rounded-lg px-1 py-1 text-center"
                                        />
                                        <input
                                          type="number"
                                          value={layer.parametricSurface.vRange[1]}
                                          onChange={(e) =>
                                            updateLayer(layer.id, {
                                              parametricSurface: {
                                                ...layer.parametricSurface!,
                                                vRange: [layer.parametricSurface!.vRange[0], parseFloat(e.target.value) || 0],
                                              },
                                            })
                                          }
                                          className="w-1/2 hud-input rounded-lg px-1 py-1 text-center"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* 4. Parametric Curve Inputs */}
                              {layer.type === 'parametric_curve' && layer.parametricCurve && (
                                <div className="space-y-2">
                                  <label className="text-[10px] font-bold text-cyan-300 uppercase tracking-wider hud-glow-text">
                                    Trajectory r(t) = [x, y, z]
                                  </label>
                                  <div className="space-y-1 font-mono text-xs">
                                    <input
                                      value={layer.parametricCurve.xExpr}
                                      onChange={(e) =>
                                        updateLayer(layer.id, {
                                          parametricCurve: {
                                            ...layer.parametricCurve!,
                                            xExpr: e.target.value,
                                          },
                                        })
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleImplementLayer(layer.id);
                                      }}
                                      placeholder="x(t)"
                                      className="w-full hud-input rounded-xl px-3 py-1.5"
                                    />
                                    <input
                                      value={layer.parametricCurve.yExpr}
                                      onChange={(e) =>
                                        updateLayer(layer.id, {
                                          parametricCurve: {
                                            ...layer.parametricCurve!,
                                            yExpr: e.target.value,
                                          },
                                        })
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleImplementLayer(layer.id);
                                      }}
                                      placeholder="y(t)"
                                      className="w-full hud-input rounded-xl px-3 py-1.5"
                                    />
                                    <input
                                      value={layer.parametricCurve.zExpr}
                                      onChange={(e) =>
                                        updateLayer(layer.id, {
                                          parametricCurve: {
                                            ...layer.parametricCurve!,
                                            zExpr: e.target.value,
                                          },
                                        })
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleImplementLayer(layer.id);
                                      }}
                                      placeholder="z(t)"
                                      className="w-full hud-input rounded-xl px-3 py-1.5"
                                    />
                                  </div>

                                  <div className="space-y-0.5 text-[10px] font-mono">
                                    <span className="text-cyan-400 font-bold hud-glow-text">t Range [min, max]:</span>
                                    <div className="flex gap-1">
                                      <input
                                        type="number"
                                        value={layer.parametricCurve.tRange[0]}
                                        onChange={(e) =>
                                          updateLayer(layer.id, {
                                            parametricCurve: {
                                              ...layer.parametricCurve!,
                                              tRange: [parseFloat(e.target.value) || 0, layer.parametricCurve!.tRange[1]],
                                            },
                                          })
                                        }
                                        className="w-1/2 hud-input rounded-lg px-1 py-1 text-center"
                                      />
                                      <input
                                        type="number"
                                        value={layer.parametricCurve.tRange[1]}
                                        onChange={(e) =>
                                          updateLayer(layer.id, {
                                            parametricCurve: {
                                              ...layer.parametricCurve!,
                                              tRange: [layer.parametricCurve!.tRange[0], parseFloat(e.target.value) || 0],
                                            },
                                          })
                                        }
                                        className="w-1/2 hud-input rounded-lg px-1 py-1 text-center"
                                      />
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* Quick Calculus Operations for this layer */}
                              <div className="pt-2 border-t border-cyan-500/20">
                                <span className="text-[10px] font-bold text-cyan-300 uppercase tracking-wider block mb-1 hud-glow-text">
                                  Quick Calculus Derivations:
                                </span>
                                <div className="flex flex-wrap gap-1">
                                  {layer.type === 'scalar' && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleCalculus(layer, 'gradient')}
                                        className="hud-btn px-2.5 py-1 rounded-lg text-[10px] font-mono flex items-center gap-1"
                                      >
                                        <Zap size={10} className="text-purple-400" />
                                        <span>+ Gradient ∇f</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleCalculus(layer, 'derivative')}
                                        className="hud-btn px-2.5 py-1 rounded-lg text-[10px] font-mono flex items-center gap-1"
                                      >
                                        <Calculator size={10} className="text-cyan-400" />
                                        <span>+ ∂f/∂x</span>
                                      </button>
                                    </>
                                  )}
                                  {layer.type === 'vector' && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleCalculus(layer, 'curl')}
                                        className="hud-btn px-2.5 py-1 rounded-lg text-[10px] font-mono flex items-center gap-1"
                                      >
                                        <RotateCcw size={10} className="text-rose-400" />
                                        <span>+ Curl ∇×F</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleCalculus(layer, 'divergence')}
                                        className="hud-btn px-2.5 py-1 rounded-lg text-[10px] font-mono flex items-center gap-1"
                                      >
                                        <Activity size={10} className="text-amber-400" />
                                        <span>+ Div ∇·F</span>
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            {/* 2. CALCULUS WORKBENCH TAB */}
            {activeTab === 'calculus' && (
              <CalculusWorkbench
                constants={constants}
                activeScalarExpr={firstScalarLayer?.expr || 'gaussian2d(x, y, 0, 0, 1.8, 1.2, 0.5) * 12'}
                activeVectorField={
                  firstVectorLayer?.field || { P: '-y', Q: 'x', R: '0.2*z' }
                }
                onAddLayer={(newLayer) => setLayers([...layers, newLayer])}
              />
            )}

            {/* 3. VECTOR INTERACTION HUB TAB */}
            {activeTab === 'vectors' && (
              <div className="space-y-4">
                {/* Mode Selector */}
                <div className="flex bg-slate-950/50 p-1 rounded-xl border border-cyan-500/20">
                  <button
                    onClick={() => setProbeMode('two_vectors')}
                    className={cn(
                      'flex-1 py-1.5 text-xs font-bold rounded-lg transition-all',
                      probeMode === 'two_vectors'
                        ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50 hud-glow-cyan shadow-[0_0_10px_rgba(6,182,212,0.25)]'
                        : 'text-slate-400 hover:text-cyan-200'
                    )}
                  >
                    Interacting Vectors (A & B)
                  </button>
                  <button
                    onClick={() => setProbeMode('field_probe')}
                    className={cn(
                      'flex-1 py-1.5 text-xs font-bold rounded-lg transition-all',
                      probeMode === 'field_probe'
                        ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50 hud-glow-cyan shadow-[0_0_10px_rgba(6,182,212,0.25)]'
                        : 'text-slate-400 hover:text-cyan-200'
                    )}
                  >
                    Field Point Probe
                  </button>
                </div>

                {probeMode === 'two_vectors' && (
                  <div className="space-y-3 hud-card p-3.5 rounded-xl border border-cyan-500/25">
                    {/* Vector A Input */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-bold text-cyan-300 hud-glow-cyan">Vector A = [x, y, z]</span>
                        <span className="font-mono text-cyan-400/80">
                          |A| = {vectorMagnitude(vectorA).toFixed(2)}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 font-mono text-xs">
                        {[0, 1, 2].map((idx) => (
                          <input
                            key={idx}
                            type="number"
                            value={vectorA[idx]}
                            onChange={(e) => {
                              const newA = [...vectorA] as [number, number, number];
                              newA[idx] = parseFloat(e.target.value) || 0;
                              setVectorA(newA);
                            }}
                            className="hud-input rounded px-2 py-1 text-center"
                          />
                        ))}
                      </div>
                    </div>

                    {/* Vector B Input */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-bold text-purple-300 hud-glow-purple">Vector B = [x, y, z]</span>
                        <span className="font-mono text-purple-400/80">
                          |B| = {vectorMagnitude(vectorB).toFixed(2)}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 font-mono text-xs">
                        {[0, 1, 2].map((idx) => (
                          <input
                            key={idx}
                            type="number"
                            value={vectorB[idx]}
                            onChange={(e) => {
                              const newB = [...vectorB] as [number, number, number];
                              newB[idx] = parseFloat(e.target.value) || 0;
                              setVectorB(newB);
                            }}
                            className="hud-input rounded px-2 py-1 text-center"
                          />
                        ))}
                      </div>
                    </div>

                    {/* Interaction Outcomes */}
                    <div className="pt-2 border-t border-cyan-500/20 space-y-2 text-xs">
                      <div className="p-2 bg-emerald-500/15 border border-emerald-400/30 rounded flex justify-between items-center">
                        <span className="font-bold text-emerald-300 hud-glow-emerald">Vector Sum (A + B)</span>
                        <span className="font-mono font-bold text-emerald-200 hud-glow-emerald">
                          [{[vectorA[0] + vectorB[0], vectorA[1] + vectorB[1], vectorA[2] + vectorB[2]].map((v) => v.toFixed(1)).join(', ')}]
                        </span>
                      </div>

                      <div className="p-2 bg-rose-500/15 border border-rose-400/30 rounded flex justify-between items-center">
                        <span className="font-bold text-rose-300 hud-glow-rose">Cross Product (A × B)</span>
                        <span className="font-mono font-bold text-rose-200 hud-glow-rose">
                          [{vectorCross(vectorA, vectorB).map((v) => v.toFixed(1)).join(', ')}]
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="p-2 hud-card rounded border border-cyan-500/20">
                          <span className="text-[10px] uppercase font-bold text-cyan-400 hud-glow-text">
                            Dot Product (A · B)
                          </span>
                          <div className="text-base font-mono font-bold text-cyan-200 hud-glow-cyan mt-0.5">
                            {vectorDot(vectorA, vectorB).toFixed(2)}
                          </div>
                        </div>

                        <div className="p-2 hud-card rounded border border-amber-500/20">
                          <span className="text-[10px] uppercase font-bold text-amber-400 hud-glow-text">
                            Angle θ (deg)
                          </span>
                          <div className="text-base font-mono font-bold text-amber-300 hud-glow-amber mt-0.5">
                            {vectorAngleDegrees(vectorA, vectorB).toFixed(1)}°
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {probeMode === 'field_probe' && (
                  <div className="space-y-3 hud-card p-3.5 rounded-xl border border-cyan-500/25">
                    <span className="text-[10px] font-bold text-cyan-300 uppercase tracking-wider hud-glow-text">
                      Probe Coordinates (x0, y0, z0)
                    </span>
                    <div className="grid grid-cols-3 gap-1.5 font-mono text-xs">
                      {[0, 1, 2].map((idx) => (
                        <input
                          key={idx}
                          type="number"
                          value={probePos[idx]}
                          onChange={(e) => {
                            const newPos = [...probePos] as [number, number, number];
                            newPos[idx] = parseFloat(e.target.value) || 0;
                            setProbePos(newPos);
                          }}
                          className="hud-input rounded px-2 py-1 text-center"
                        />
                      ))}
                    </div>
                    <p className="text-xs text-cyan-300/80 leading-relaxed font-sans">
                      Measures the active vector field, computes local Curl vector, Divergence expansion, and generates real-time streamline passing through this 3D point.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* 4. CONSTANTS TAB */}
            {activeTab === 'constants' && (
              <div className="space-y-4">
                <button
                  onClick={addConstant}
                  className="w-full hud-btn text-cyan-200 text-xs font-bold py-2.5 rounded-lg border-cyan-400/50 shadow-[0_0_14px_rgba(6,182,212,0.25)] hud-glow-cyan transition-all flex items-center justify-center gap-2"
                >
                  <Plus size={14} /> Add New Constant
                </button>

                <div className="space-y-2.5">
                  {constants.map((c, i) => (
                    <div
                      key={i}
                      className="hud-card p-3 rounded-xl border border-cyan-500/25 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          value={c.name}
                          onChange={(e) => updateConstant(i, { name: e.target.value })}
                          className="w-12 hud-input rounded px-2 py-1 text-xs font-mono font-bold text-center text-cyan-300 hud-glow-cyan"
                        />
                        <span className="text-cyan-500 font-mono">=</span>
                        <input
                          type="number"
                          step={c.step || 0.1}
                          value={c.value}
                          onChange={(e) =>
                            updateConstant(i, { value: parseFloat(e.target.value) || 0 })
                          }
                          className="flex-1 hud-input rounded px-2 py-1 text-xs font-mono"
                        />
                        {c.name !== 't' && (
                          <button
                            onClick={() => removeConstant(i)}
                            className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>

                      {/* Slider */}
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={c.min ?? -10}
                          max={c.max ?? 10}
                          step={c.step ?? 0.05}
                          value={c.value}
                          onChange={(e) =>
                            updateConstant(i, { value: parseFloat(e.target.value) })
                          }
                          className="flex-1 accent-cyan-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
                        />
                        <span className="text-[10px] font-mono text-cyan-300 hud-glow-text w-8 text-right">
                          {c.value.toFixed(1)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 5. CHEAT SHEET / MATH LIBRARY FUNCTIONS TAB */}
            {activeTab === 'cheat_sheet' && (
              <div className="space-y-4">
                <div className="p-3 bg-cyan-500/10 border border-cyan-400/30 rounded-xl space-y-1 hud-card">
                  <div className="text-xs font-bold text-cyan-200 hud-glow-cyan">Intelligent Math Engine</div>
                  <p className="text-[11px] text-cyan-300/80 leading-relaxed">
                    Case-insensitive, space-free, supports complex numbers, multivariate distributions, polynomials, and physics wavefunctions.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider hud-glow-text">
                    Quick Insertion Snippets
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {MATH_SNIPPETS.map((snip, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          if (firstScalarLayer) {
                            updateLayer(firstScalarLayer.id, { expr: snip.expr });
                            handleImplementLayer(firstScalarLayer.id);
                            setActiveTab('layers');
                          } else {
                            addLayer('scalar');
                          }
                        }}
                        className="text-left p-2 hud-card hover:bg-cyan-950/30 border border-cyan-500/25 hover:border-cyan-400/50 rounded-lg transition-all text-xs flex justify-between items-center group"
                      >
                        <span className="font-bold text-cyan-200 group-hover:text-white hud-glow-text">
                          {snip.label}
                        </span>
                        <span className="font-mono text-[10px] text-cyan-400 truncate max-w-[140px]">
                          {snip.expr}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 text-xs text-slate-300 pt-2 border-t border-cyan-500/20">
                  <div>
                    <span className="font-bold text-cyan-300 hud-glow-cyan">Complex Numbers & Analysis:</span>
                    <p className="text-[11px] font-mono text-cyan-400/75 mt-0.5">
                      i, j, (x + i*y)^3, exp(i*x), sqrt(x+iy), re(z), im(z), abs(z), arg(z), phase(z)
                    </p>
                  </div>

                  <div>
                    <span className="font-bold text-emerald-300 hud-glow-emerald">Probability Distributions:</span>
                    <p className="text-[11px] font-mono text-emerald-400/75 mt-0.5">
                      gaussian2d(x,y,mux,muy,sx,sy,rho), normpdf(x,mu,s), cauchy(x,x0,g), laplace(x), student_t(x,nu), weibull(x,k,lam)
                    </p>
                  </div>

                  <div>
                    <span className="font-bold text-purple-300 hud-glow-purple">Special & Physics Functions:</span>
                    <p className="text-[11px] font-mono text-purple-400/75 mt-0.5">
                      harmonic_oscillator(n,x), erf(x), erfc(x), gamma(x), j0(x), j1(x), sinc(x), hermite(n,x), legendre(n,x)
                    </p>
                  </div>

                  <div>
                    <span className="font-bold text-amber-300 hud-glow-amber">Multivariate Exponentials & ML:</span>
                    <p className="text-[11px] font-mono text-amber-400/75 mt-0.5">
                      lse(x,y), logsumexp(x,y), sigmoid(x), softplus(x), relu(x), gelu(x), elu(x), heaviside(x), clamp(x,min,max)
                    </p>
                  </div>

                  <div>
                    <span className="font-bold text-rose-300 hud-glow-rose">Polynomials & Trigonometry:</span>
                    <p className="text-[11px] font-mono text-rose-400/75 mt-0.5">
                      sin, cos, tan, sec, csc, cot, sinh, cosh, tanh, asin, acos, atan, atan2, log, log10, sqrt, cbrt
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 6. SETTINGS TAB */}
            {activeTab === 'settings' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-cyan-300 uppercase tracking-wider hud-glow-text">
                    Graph Bounds [-L, +L]
                  </label>
                  <div className="flex gap-2 font-mono text-xs">
                    <input
                      type="number"
                      value={range[0]}
                      onChange={(e) => setRange([parseFloat(e.target.value) || -1, range[1]])}
                      className="w-1/2 hud-input rounded px-2 py-1.5 text-center"
                    />
                    <input
                      type="number"
                      value={range[1]}
                      onChange={(e) => setRange([range[0], parseFloat(e.target.value) || 1])}
                      className="w-1/2 hud-input rounded px-2 py-1.5 text-center"
                    />
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-cyan-500/20 text-xs">
                  <span className="text-[10px] font-bold text-cyan-300 uppercase tracking-wider hud-glow-text">
                    Viewport Elements
                  </span>
                  {[
                    { label: '3D Grid & Ground', val: showGrid, setVal: setShowGrid },
                    { label: 'XYZ Axes & Coordinates', val: showAxes, setVal: setShowAxes },
                    { label: 'Cosmic Starfield', val: showStars, setVal: setShowStars },
                  ].map((elem, idx) => (
                    <label
                      key={idx}
                      className="flex items-center justify-between p-2 hud-card rounded-lg cursor-pointer hover:border-cyan-400/50"
                    >
                      <span className="text-cyan-200 hud-glow-text">{elem.label}</span>
                      <input
                        type="checkbox"
                        checked={elem.val}
                        onChange={(e) => elem.setVal(e.target.checked)}
                        className="accent-cyan-400 rounded"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      ) : (
        /* Floating Sidebar Toggle Button when minimized */
        <div
          className={cn(
            'absolute left-4 z-20 pointer-events-auto transition-all duration-300',
            showTopBar ? 'top-1.5' : 'top-4'
          )}
        >
          <button
            onClick={() => setShowSidebar(true)}
            className="hud-card border border-cyan-500/40 px-3.5 py-2.5 rounded-2xl text-xs font-mono font-bold text-cyan-200 hover:text-white flex items-center gap-2.5 shadow-[0_0_20px_rgba(6,182,212,0.25)] group transition-all hover:scale-105"
          >
            <PanelLeftOpen size={16} className="text-cyan-400 group-hover:scale-110 transition-transform" />
            <span className="hud-glow-cyan tracking-wider">FUNCTIONS & CONTROLS</span>
          </button>
        </div>
      )}

        {/* HUD Interactive Overlay Area */}
        <main className="flex-1 h-full relative pointer-events-none">
          {/* Floating HUD status indicator */}
          <div className="absolute top-4 right-4 pointer-events-none flex flex-col items-end gap-2">
            <div className="hud-card border border-cyan-500/30 px-3.5 py-2 rounded-xl shadow-[0_0_20px_rgba(6,182,212,0.15)] pointer-events-auto">
              <div className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider hud-glow-text">
                Viewport Status
              </div>
              <div className="text-xs font-mono text-cyan-200 font-bold mt-0.5 hud-glow-cyan">
                {layers.filter((l) => l.visible).length} Active Layers • Range [{range[0]}, {range[1]}]
              </div>
            </div>
          </div>

          {/* AI Mathematical Analyst Agent in bottom right */}
          <div className="pointer-events-auto">
            <MathAiAgent
              layers={layers}
              activeLayerId={layers.find((l) => l.expanded)?.id || layers[0]?.id}
              constants={constants}
            />
          </div>
        </main>
      </div>
    </div>
  </div>
  );
}
