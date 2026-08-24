import React, { useState } from 'react';
import {
  Calculator,
  Sigma,
  GitCommit,
  Layers,
  ArrowRight,
  Check,
  Plus,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  VectorField,
  Constant,
  compileScalarSafe,
  compileVectorSafe,
  differentiate,
  calculateGradient,
  calculateDivergence,
  calculateCurl,
  calculateLaplacian,
  integrate1D,
  integrate2D,
  integrate3D,
  integrateLineIntegral,
  calculateFluxThroughPlane,
} from '../services/math';

interface CalculusWorkbenchProps {
  constants: Constant[];
  activeScalarExpr: string;
  activeVectorField: VectorField;
  onAddLayer: (layer: any) => void;
}

export const CalculusWorkbench: React.FC<CalculusWorkbenchProps> = ({
  constants,
  activeScalarExpr,
  activeVectorField,
  onAddLayer,
}) => {
  const [activeTab, setActiveTab] = useState<'integral' | 'derivative' | 'vector_calc'>('integral');

  const constantMap = constants.reduce((acc, c) => ({ ...acc, [c.name]: c.value }), {});

  // 1. Integration State
  const [integralType, setIntegralType] = useState<'1d' | '2d' | '3d' | 'line' | 'flux'>('2d');
  const [intExpr, setIntExpr] = useState(activeScalarExpr || 'sin(x) * cos(y)');
  const [xLimits, setXLimits] = useState<[number, number]>([0, Math.PI]);
  const [yLimits, setYLimits] = useState<[number, number]>([0, Math.PI]);
  const [zLimits, setZLimits] = useState<[number, number]>([0, 2]);
  const [integralResult, setIntegralResult] = useState<number | null>(null);

  // Line Integral params
  const [lineCurve, setLineCurve] = useState<{ x: string; y: string; z: string; tMin: number; tMax: number }>({
    x: 'cos(t)',
    y: 'sin(t)',
    z: 't / 5',
    tMin: 0,
    tMax: 6.283,
  });

  // 2. Differentiation State
  const [diffExpr, setDiffExpr] = useState(activeScalarExpr || 'x^2 * y + sin(x*z)');
  const [diffVar, setDiffVar] = useState<'x' | 'y' | 'z'>('x');

  // Vector Field for Vector Calc
  const [vf, setVf] = useState<VectorField>(activeVectorField || { P: '-y', Q: 'x', R: 'z/2' });

  // Compute Definite Integrals
  const computeIntegral = () => {
    const { fn: scalarFn } = compileScalarSafe(intExpr);
    if (!scalarFn) {
      setIntegralResult(null);
      return;
    }

    if (integralType === '1d') {
      const res = integrate1D(
        (x) => scalarFn({ x, y: 0, z: 0, ...constantMap }).val,
        xLimits[0],
        xLimits[1],
        200
      );
      setIntegralResult(res);
    } else if (integralType === '2d') {
      const res = integrate2D(
        (x, y) => scalarFn({ x, y, z: 0, ...constantMap }).val,
        xLimits[0],
        xLimits[1],
        yLimits[0],
        yLimits[1],
        50
      );
      setIntegralResult(res);
    } else if (integralType === '3d') {
      const res = integrate3D(
        (x, y, z) => scalarFn({ x, y, z, ...constantMap }).val,
        xLimits[0],
        xLimits[1],
        yLimits[0],
        yLimits[1],
        zLimits[0],
        zLimits[1],
        25
      );
      setIntegralResult(res);
    } else if (integralType === 'line') {
      const { fn: vecFn } = compileVectorSafe(vf);
      const fnX = compileScalarSafe(lineCurve.x).fn;
      const fnY = compileScalarSafe(lineCurve.y).fn;
      const fnZ = compileScalarSafe(lineCurve.z).fn;

      if (vecFn && fnX && fnY && fnZ) {
        const { work } = integrateLineIntegral(
          (x, y, z) => vecFn({ x, y, z, ...constantMap }),
          (t) => [
            fnX({ t, ...constantMap }).val,
            fnY({ t, ...constantMap }).val,
            fnZ({ t, ...constantMap }).val,
          ],
          lineCurve.tMin,
          lineCurve.tMax,
          200
        );
        setIntegralResult(work);
      }
    } else if (integralType === 'flux') {
      const { fn: vecFn } = compileVectorSafe(vf);
      if (vecFn) {
        const flux = calculateFluxThroughPlane(
          (x, y, z) => vecFn({ x, y, z, ...constantMap }),
          zLimits[0],
          xLimits[0],
          xLimits[1],
          yLimits[0],
          yLimits[1],
          40
        );
        setIntegralResult(flux);
      }
    }
  };

  // Quick action: Plot integral accumulation as a scalar surface layer
  const plotIntegralSurface = () => {
    // For 2D surface accumulation: sin(x)*cos(y) -> -cos(x)*sin(y)
    onAddLayer({
      id: Math.random().toString(36).substr(2, 9),
      name: `∫∫ (${intExpr})`,
      type: 'scalar',
      expr: intExpr,
      color: '#06b6d4',
      visible: true,
      expanded: true,
    });
  };

  // Calculus results
  const d_dx = differentiate(diffExpr, 'x');
  const d_dy = differentiate(diffExpr, 'y');
  const d_dz = differentiate(diffExpr, 'z');
  const laplacian = calculateLaplacian(diffExpr);

  const curlField = calculateCurl(vf);
  const divExpr = calculateDivergence(vf);

  return (
    <div className="space-y-4">
      {/* Sub Navigation */}
      <div className="flex bg-transparent p-1 rounded-xl border border-cyan-500/20">
        <button
          onClick={() => setActiveTab('integral')}
          className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'integral'
              ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50 hud-glow-cyan shadow-[0_0_12px_rgba(6,182,212,0.25)]'
              : 'text-slate-400 hover:text-cyan-200'
          }`}
        >
          <Sigma size={14} /> Integration
        </button>
        <button
          onClick={() => setActiveTab('derivative')}
          className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'derivative'
              ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50 hud-glow-cyan shadow-[0_0_12px_rgba(6,182,212,0.25)]'
              : 'text-slate-400 hover:text-cyan-200'
          }`}
        >
          <GitCommit size={14} /> Derivatives
        </button>
        <button
          onClick={() => setActiveTab('vector_calc')}
          className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'vector_calc'
              ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50 hud-glow-cyan shadow-[0_0_12px_rgba(6,182,212,0.25)]'
              : 'text-slate-400 hover:text-cyan-200'
          }`}
        >
          <Calculator size={14} /> Curl & Div
        </button>
      </div>

      {/* 1. INTEGRATION TAB */}
      {activeTab === 'integral' && (
        <div className="space-y-3 hud-card p-4 rounded-xl border border-cyan-500/25">
          <div className="flex gap-1.5">
            {[
              { id: '1d', label: 'Single ∫' },
              { id: '2d', label: 'Double ∬' },
              { id: '3d', label: 'Triple ∭' },
              { id: 'line', label: 'Line ∫_C' },
              { id: 'flux', label: 'Flux ∬_S' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setIntegralType(t.id as any);
                  setIntegralResult(null);
                }}
                className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg transition-all border ${
                  integralType === t.id
                    ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-200 hud-glow-cyan shadow-[0_0_10px_rgba(6,182,212,0.25)]'
                    : 'hud-btn border-cyan-500/20 text-slate-400 hover:text-cyan-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Integrand Input */}
          {(integralType === '1d' || integralType === '2d' || integralType === '3d') && (
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-cyan-300 uppercase tracking-wider hud-glow-text">
                Integrand Function f(x, y, z)
              </label>
              <input
                value={intExpr}
                onChange={(e) => setIntExpr(e.target.value)}
                className="w-full hud-input rounded-lg px-3 py-2 text-sm font-mono text-cyan-200 hud-glow-cyan outline-none"
                placeholder="e.g. sin(x) * cos(y)"
              />
            </div>
          )}

          {/* Bounds */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-[10px] text-cyan-400 uppercase font-bold hud-glow-text">x limits [a, b]</span>
              <div className="flex gap-1 mt-0.5">
                <input
                  type="number"
                  value={xLimits[0]}
                  onChange={(e) => setXLimits([parseFloat(e.target.value) || 0, xLimits[1]])}
                  className="w-1/2 hud-input rounded px-2 py-1 font-mono text-center"
                />
                <input
                  type="number"
                  value={xLimits[1]}
                  onChange={(e) => setXLimits([xLimits[0], parseFloat(e.target.value) || 0])}
                  className="w-1/2 hud-input rounded px-2 py-1 font-mono text-center"
                />
              </div>
            </div>

            {(integralType === '2d' || integralType === '3d' || integralType === 'flux') && (
              <div>
                <span className="text-[10px] text-cyan-400 uppercase font-bold hud-glow-text">y limits [c, d]</span>
                <div className="flex gap-1 mt-0.5">
                  <input
                    type="number"
                    value={yLimits[0]}
                    onChange={(e) => setYLimits([parseFloat(e.target.value) || 0, yLimits[1]])}
                    className="w-1/2 hud-input rounded px-2 py-1 font-mono text-center"
                  />
                  <input
                    type="number"
                    value={yLimits[1]}
                    onChange={(e) => setYLimits([yLimits[0], parseFloat(e.target.value) || 0])}
                    className="w-1/2 hud-input rounded px-2 py-1 font-mono text-center"
                  />
                </div>
              </div>
            )}

            {integralType === '3d' && (
              <div>
                <span className="text-[10px] text-cyan-400 uppercase font-bold hud-glow-text">z limits [e, f]</span>
                <div className="flex gap-1 mt-0.5">
                  <input
                    type="number"
                    value={zLimits[0]}
                    onChange={(e) => setZLimits([parseFloat(e.target.value) || 0, zLimits[1]])}
                    className="w-1/2 hud-input rounded px-2 py-1 font-mono text-center"
                  />
                  <input
                    type="number"
                    value={zLimits[1]}
                    onChange={(e) => setZLimits([zLimits[0], parseFloat(e.target.value) || 0])}
                    className="w-1/2 hud-input rounded px-2 py-1 font-mono text-center"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <button
              onClick={computeIntegral}
              className="flex-1 hud-btn text-cyan-200 font-bold py-2 rounded-lg text-xs transition-all flex items-center justify-center gap-2 border-cyan-400/50 shadow-[0_0_14px_rgba(6,182,212,0.25)] hud-glow-cyan"
            >
              <Play size={14} /> Calculate Definite Integral
            </button>
            <button
              onClick={plotIntegralSurface}
              title="Add as 3D Graph Surface Layer"
              className="p-2 hud-btn text-cyan-300 hover:text-white rounded-lg border border-cyan-500/30"
            >
              <Plus size={16} />
            </button>
          </div>

          {integralResult !== null && (
            <div className="p-3 bg-emerald-500/15 border border-emerald-400/40 rounded-lg text-center shadow-[0_0_14px_rgba(16,185,129,0.2)]">
              <span className="text-[10px] uppercase font-bold text-emerald-300 tracking-wider hud-glow-emerald">
                Computed Value
              </span>
              <div className="text-xl font-mono font-bold text-emerald-200 hud-glow-emerald mt-0.5">
                {integralResult.toFixed(6)}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. DIFFERENTIATION TAB */}
      {activeTab === 'derivative' && (
        <div className="space-y-3 hud-card p-4 rounded-xl border border-cyan-500/25">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-cyan-300 uppercase tracking-wider hud-glow-text">
              Function f(x, y, z)
            </label>
            <input
              value={diffExpr}
              onChange={(e) => setDiffExpr(e.target.value)}
              className="w-full hud-input rounded-lg px-3 py-2 text-sm font-mono text-cyan-200 hud-glow-cyan outline-none"
            />
          </div>

          <div className="space-y-2 pt-2">
            <div className="p-2.5 hud-card border border-cyan-500/20 rounded-lg flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-cyan-400 uppercase hud-glow-text">∂f / ∂x</span>
                <div className="text-xs font-mono text-cyan-300 font-bold hud-glow-cyan">{d_dx}</div>
              </div>
              <button
                onClick={() =>
                  onAddLayer({
                    id: Math.random().toString(36).substr(2, 9),
                    name: `∂f/∂x`,
                    type: 'scalar',
                    expr: d_dx,
                    color: '#38bdf8',
                    visible: true,
                    expanded: true,
                  })
                }
                className="px-2 py-1 bg-cyan-500/20 text-cyan-300 text-[10px] font-bold rounded border border-cyan-500/30 hover:bg-cyan-500/30 hud-glow-cyan"
              >
                + Plot 3D
              </button>
            </div>

            <div className="p-2.5 hud-card border border-emerald-500/20 rounded-lg flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-emerald-400 uppercase hud-glow-text">∂f / ∂y</span>
                <div className="text-xs font-mono text-emerald-300 font-bold hud-glow-emerald">{d_dy}</div>
              </div>
              <button
                onClick={() =>
                  onAddLayer({
                    id: Math.random().toString(36).substr(2, 9),
                    name: `∂f/∂y`,
                    type: 'scalar',
                    expr: d_dy,
                    color: '#10b981',
                    visible: true,
                    expanded: true,
                  })
                }
                className="px-2 py-1 bg-emerald-500/20 text-emerald-300 text-[10px] font-bold rounded border border-emerald-500/30 hover:bg-emerald-500/30 hud-glow-emerald"
              >
                + Plot 3D
              </button>
            </div>

            <div className="p-2.5 hud-card border border-purple-500/20 rounded-lg flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-purple-400 uppercase hud-glow-text">Gradient ∇f (Vector Field)</span>
                <div className="text-[11px] font-mono text-purple-300 hud-glow-purple truncate max-w-[180px]">
                  [{d_dx}, {d_dy}, {d_dz}]
                </div>
              </div>
              <button
                onClick={() =>
                  onAddLayer({
                    id: Math.random().toString(36).substr(2, 9),
                    name: `∇(${diffExpr})`,
                    type: 'vector',
                    field: { P: d_dx, Q: d_dy, R: d_dz },
                    color: '#a855f7',
                    visible: true,
                    expanded: true,
                  })
                }
                className="px-2 py-1 bg-purple-500/20 text-purple-300 text-[10px] font-bold rounded border border-purple-500/30 hover:bg-purple-500/30 hud-glow-purple"
              >
                + Plot ∇f
              </button>
            </div>

            <div className="p-2.5 hud-card border border-amber-500/20 rounded-lg flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-amber-400 uppercase hud-glow-text">Laplacian ∇²f</span>
                <div className="text-xs font-mono text-amber-300 font-bold hud-glow-amber truncate max-w-[180px]">{laplacian}</div>
              </div>
              <button
                onClick={() =>
                  onAddLayer({
                    id: Math.random().toString(36).substr(2, 9),
                    name: `∇²f`,
                    type: 'scalar',
                    expr: laplacian,
                    color: '#f59e0b',
                    visible: true,
                    expanded: true,
                  })
                }
                className="px-2 py-1 bg-amber-500/20 text-amber-300 text-[10px] font-bold rounded border border-amber-500/30 hover:bg-amber-500/30 hud-glow-amber"
              >
                + Plot ∇²
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. VECTOR CALCULUS (CURL & DIVERGENCE) TAB */}
      {activeTab === 'vector_calc' && (
        <div className="space-y-3 hud-card p-4 rounded-xl border border-cyan-500/25">
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-cyan-300 uppercase tracking-wider hud-glow-text">
              Target Vector Field F = [P, Q, R]
            </span>
            <div className="grid grid-cols-3 gap-1.5 font-mono text-xs">
              <input
                value={vf.P}
                onChange={(e) => setVf({ ...vf, P: e.target.value })}
                placeholder="P"
                className="hud-input rounded px-2 py-1.5 text-center"
              />
              <input
                value={vf.Q}
                onChange={(e) => setVf({ ...vf, Q: e.target.value })}
                placeholder="Q"
                className="hud-input rounded px-2 py-1.5 text-center"
              />
              <input
                value={vf.R}
                onChange={(e) => setVf({ ...vf, R: e.target.value })}
                placeholder="R"
                className="hud-input rounded px-2 py-1.5 text-center"
              />
            </div>
          </div>

          {/* CURL SECTION */}
          <div className="p-3 bg-rose-500/10 border border-rose-400/30 rounded-xl space-y-2 hud-card">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-rose-400 shadow-[0_0_8px_#f43f5e]" />
                <span className="text-xs font-bold text-rose-300 hud-glow-rose">Curl (∇ × F)</span>
              </div>
              <button
                onClick={() =>
                  onAddLayer({
                    id: Math.random().toString(36).substr(2, 9),
                    name: `Curl ∇×F`,
                    type: 'vector',
                    field: curlField,
                    color: '#f43f5e',
                    visible: true,
                    expanded: true,
                  })
                }
                className="px-2.5 py-1 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-bold text-[10px] rounded-lg border border-rose-400/40 transition-all hud-glow-rose"
              >
                + Plot Curl Graph
              </button>
            </div>
            <div className="font-mono text-[11px] text-rose-200 bg-transparent p-2 rounded border border-rose-500/20 space-y-1">
              <div><span className="text-rose-400">i:</span> {curlField.P}</div>
              <div><span className="text-rose-400">j:</span> {curlField.Q}</div>
              <div><span className="text-rose-400">k:</span> {curlField.R}</div>
            </div>
          </div>

          {/* DIVERGENCE SECTION */}
          <div className="p-3 bg-amber-500/10 border border-amber-400/30 rounded-xl space-y-2 hud-card">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b]" />
                <span className="text-xs font-bold text-amber-300 hud-glow-amber">Divergence (∇ · F)</span>
              </div>
              <button
                onClick={() =>
                  onAddLayer({
                    id: Math.random().toString(36).substr(2, 9),
                    name: `Div ∇·F`,
                    type: 'scalar',
                    expr: divExpr,
                    color: '#f59e0b',
                    visible: true,
                    expanded: true,
                  })
                }
                className="px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-[10px] rounded-lg border border-amber-400/40 transition-all hud-glow-amber"
              >
                + Plot Div Graph
              </button>
            </div>
            <div className="font-mono text-[11px] text-amber-200 bg-transparent p-2 rounded border border-amber-500/20">
              {divExpr}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
