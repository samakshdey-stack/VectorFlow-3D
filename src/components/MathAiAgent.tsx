import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  X,
  Send,
  Loader2,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  HelpCircle,
  Copy,
  Check,
  Zap,
  BookOpen,
  Compass,
  Layers,
  ArrowUpRight,
  Maximize2,
  Minimize2,
  Bot,
  Table as TableIcon,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import { SceneLayer } from './Scene';
import { Constant } from '../services/math';

interface MathAiAgentProps {
  layers: SceneLayer[];
  activeLayerId?: string;
  constants: Constant[];
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}

/**
 * Preprocesses markdown text to ensure LaTeX math blocks and inline formulas
 * like \[ ... \] and \( ... \) are standardized for remark-math / KaTeX.
 */
function preprocessMarkdownForKaTeX(text: string): string {
  if (!text) return '';

  let processed = text;

  // If the model wrapped response in ```json ... ``` or output raw metadata, extract text
  if (processed.trim().startsWith('```json') && processed.includes('"text":')) {
    try {
      const jsonStr = processed.replace(/^```json\s*/, '').replace(/```\s*$/, '');
      const parsed = JSON.parse(jsonStr);
      if (parsed.text) processed = parsed.text;
    } catch {
      // ignore
    }
  }

  // Convert \[ ... \] display math to $$ ... $$
  processed = processed.replace(/\\\[([\s\S]*?)\\\]/g, (_, math) => `\n$$\n${math.trim()}\n$$\n`);

  // Convert \( ... \) inline math to $ ... $
  processed = processed.replace(/\\\(([\s\S]*?)\\\)/g, (_, math) => `$${math.trim()}$`);

  return processed;
}

export const MathAiAgent: React.FC<MathAiAgentProps> = ({
  layers,
  activeLayerId,
  constants,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedLayerId, setSelectedLayerId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputQuestion, setInputQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Default to active layer or first available layer
  useEffect(() => {
    if (activeLayerId && layers.some((l) => l.id === activeLayerId)) {
      setSelectedLayerId(activeLayerId);
    } else if (layers.length > 0 && !selectedLayerId) {
      setSelectedLayerId(layers[0].id);
    }
  }, [activeLayerId, layers]);

  const selectedLayer = layers.find((l) => l.id === selectedLayerId) || layers[0];

  const constantMap = constants.reduce(
    (acc, c) => ({ ...acc, [c.name]: c.value }),
    {} as Record<string, number>
  );

  const getFunctionSummary = (layer?: SceneLayer) => {
    if (!layer) return 'f(x, y) = 0';
    if (layer.type === 'scalar' || layer.type === 'divergence') {
      return `z = ${layer.expr || '0'}${layer.complexMode && layer.complexMode !== 're' ? ` (${layer.complexMode.toUpperCase()})` : ''}`;
    }
    if (layer.type === 'vector' || layer.type === 'curl' || layer.type === 'gradient') {
      return `F = [${layer.field?.P || '0'}, ${layer.field?.Q || '0'}, ${layer.field?.R || '0'}]`;
    }
    if (layer.type === 'parametric_surface') {
      return `r(u,v) = [${layer.parametricSurface?.xExpr}, ${layer.parametricSurface?.yExpr}, ${layer.parametricSurface?.zExpr}]`;
    }
    if (layer.type === 'parametric_curve') {
      return `r(t) = [${layer.parametricCurve?.xExpr}, ${layer.parametricCurve?.yExpr}, ${layer.parametricCurve?.zExpr}]`;
    }
    return layer.name;
  };

  const handleExplain = async (customPrompt?: string) => {
    if (!selectedLayer) return;
    setIsLoading(true);

    const userQ = customPrompt || inputQuestion.trim();
    if (userQ) {
      setMessages((prev) => [
        ...prev,
        {
          id: Math.random().toString(36).substr(2, 9),
          role: 'user',
          content: userQ,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setInputQuestion('');
    }

    try {
      const payload = {
        layerType: selectedLayer.type,
        name: selectedLayer.name,
        expr: selectedLayer.expr,
        field: selectedLayer.field,
        parametricSurface: selectedLayer.parametricSurface,
        parametricCurve: selectedLayer.parametricCurve,
        complexMode: selectedLayer.complexMode,
        colormap: selectedLayer.colormap,
        constants: constantMap,
        question: userQ || undefined,
        history: messages.map((m) => ({ role: m.role, content: m.content })),
      };

      const res = await fetch('/api/explain-math', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(`Server returned status ${res.status}`);
      }

      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: Math.random().toString(36).substr(2, 9),
          role: 'model',
          content: data.text || 'Unable to generate analysis for this function.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: Math.random().toString(36).substr(2, 9),
          role: 'model',
          content: `⚠️ Failed to fetch mathematical explanation: ${err?.message || 'Check server connection.'}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Initial trigger when user opens the agent if empty
  const handleOpenToggle = () => {
    const nextState = !isOpen;
    setIsOpen(nextState);
    if (nextState && messages.length === 0 && selectedLayer) {
      handleExplain();
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const QUICK_PROMPTS = [
    { label: 'Why this 3D shape?', query: 'Explain in detail why this 3D graph has this specific shape, curvature, and geometry. Include a term-by-term morphology table.' },
    { label: 'Critical Points & Hessian Table', query: 'Calculate the critical points, gradient ∇f = 0, Hessian matrix eigenvalues, and present a classification table of local extrema and saddle points.' },
    { label: 'Limits & Asymptotics Table', query: 'Analyze the asymptotic behavior, limits as (x, y) → ±∞, and growth bounds with a summary table.' },
    { label: 'Vector Calculus: ∇, ∇×F, ∇·F', query: 'Calculate the gradient ∇f, curl ∇×F, and divergence ∇·F with exact LaTeX expressions and physical interpretation.' },
    { label: 'Physical System Analogy', query: 'What real-world physical or engineering phenomena (e.g. potential wells, fluid flows, heat dissipation, quantum states) is modeled by this exact mathematical form?' },
  ];

  return (
    <>
      {/* Floating Bottom Right Agent Trigger Button */}
      {!isOpen && (
        <div className="fixed bottom-6 right-6 z-40">
          <button
            onClick={handleOpenToggle}
            className="group flex items-center gap-2.5 px-4 py-3 hud-card hover:bg-cyan-950/30 text-white rounded-2xl border border-cyan-400/40 shadow-[0_0_20px_rgba(6,182,212,0.25)] transition-all active:scale-95"
            title="Open AI Mathematical Analyst"
          >
            <div className="relative flex items-center justify-center w-7 h-7 rounded-xl bg-cyan-500/30 border border-cyan-400/60 text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.4)] group-hover:scale-105 transition-transform">
              <Sparkles size={16} />
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-400"></span>
              </span>
            </div>
            <div className="flex flex-col text-left">
              <span className="text-xs font-bold tracking-tight text-cyan-200 hud-glow-cyan flex items-center gap-1">
                AI Math Analyst
              </span>
              <span className="text-[10px] text-cyan-300 font-mono truncate max-w-[140px]">
                {getFunctionSummary(selectedLayer)}
              </span>
            </div>
          </button>
        </div>
      )}

      {/* Floating AI Math Analyst Panel */}
      {isOpen && (
        <div
          className={`fixed z-40 hud-card border border-cyan-500/30 shadow-[0_0_30px_rgba(6,182,212,0.25)] rounded-2xl flex flex-col transition-all duration-200 ${
            isExpanded
              ? 'bottom-4 right-4 w-[calc(100vw-2rem)] md:w-[720px] h-[calc(100vh-2rem)] max-h-[880px]'
              : 'bottom-6 right-6 w-[calc(100vw-3rem)] sm:w-[500px] h-[620px]'
          }`}
        >
          {/* Panel Header */}
          <div className="p-3.5 border-b border-cyan-500/20 flex items-center justify-between gap-2 shrink-0 bg-transparent rounded-t-2xl">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-xl bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-200 shadow-[0_0_10px_rgba(6,182,212,0.3)] shrink-0">
                <Sparkles size={15} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-cyan-100 hud-glow-cyan tracking-tight">
                    AI Mathematical Analyst
                  </h3>
                  <span className="px-1.5 py-0.2 text-[9px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 rounded uppercase tracking-wider hud-glow-cyan">
                    KaTeX & Differential Geometry
                  </span>
                </div>
                <p className="text-[10px] text-cyan-300/80 truncate font-mono">
                  Explains graph morphology, behavior, LaTeX calculus & morphology tables
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1.5 text-cyan-400/80 hover:text-cyan-200 hover:bg-cyan-500/20 rounded-lg transition-colors"
                title={isExpanded ? 'Collapse size' : 'Expand panel'}
              >
                {isExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-cyan-400/80 hover:text-rose-400 hover:bg-rose-500/20 rounded-lg transition-colors"
                title="Close Analyst"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Active Target Layer Selector */}
          <div className="px-3.5 py-2 bg-transparent border-b border-cyan-500/20 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 text-cyan-300 text-xs shrink-0">
              <Layers size={13} className="text-cyan-400" />
              <span className="text-[10px] font-bold uppercase tracking-wider hud-glow-text">Target:</span>
            </div>

            <select
              value={selectedLayerId}
              onChange={(e) => {
                setSelectedLayerId(e.target.value);
              }}
              className="hud-input rounded-lg px-2 py-1 text-xs font-mono text-cyan-200 max-w-[260px] truncate bg-transparent"
            >
              {layers.map((layer) => (
                <option key={layer.id} value={layer.id} className="bg-slate-950 text-cyan-200">
                  {layer.name} ({getFunctionSummary(layer)})
                </option>
              ))}
            </select>

            <button
              onClick={() => handleExplain()}
              disabled={isLoading}
              className="px-2.5 py-1 hud-btn disabled:opacity-50 text-cyan-200 text-[11px] font-bold rounded-lg transition-all flex items-center gap-1 shrink-0 hud-glow-cyan shadow-[0_0_10px_rgba(6,182,212,0.2)]"
              title="Regenerate analysis for current target"
            >
              <RefreshCw size={11} className={isLoading ? 'animate-spin' : ''} />
              <span>Explain</span>
            </button>
          </div>

          {/* Quick Inquiry Chips */}
          <div className="px-3 py-1.5 bg-transparent border-b border-cyan-500/15 overflow-x-auto custom-scrollbar flex items-center gap-1.5 shrink-0">
            {QUICK_PROMPTS.map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => handleExplain(prompt.query)}
                disabled={isLoading}
                className="px-2.5 py-1 rounded-md text-[10px] font-medium hud-card hover:bg-cyan-500/20 text-cyan-300 hover:text-cyan-100 border border-cyan-500/20 whitespace-nowrap transition-all flex items-center gap-1"
              >
                <ArrowUpRight size={10} className="text-cyan-400" />
                <span>{prompt.label}</span>
              </button>
            ))}
          </div>

          {/* Chat Messages Body */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-3.5 space-y-3.5 text-xs bg-transparent">
            {messages.length === 0 && !isLoading && (
              <div className="flex flex-col items-center justify-center h-full text-center p-6 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
                  <Bot size={24} />
                </div>
                <div className="space-y-1 max-w-xs">
                  <p className="font-bold text-sm text-cyan-100 hud-glow-cyan">
                    Mathematical Shape & Calculus Analyst
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Click <span className="text-cyan-300 font-semibold hud-glow-cyan">Explain</span> above or choose a prompt to understand morphology with real <span className="text-cyan-300 font-mono">KaTeX LaTeX</span> and <span className="text-emerald-300 font-mono">tables</span>.
                  </p>
                </div>
              </div>
            )}

            {messages.map((msg) => {
              const formattedContent = preprocessMarkdownForKaTeX(msg.content);

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col space-y-1 ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div className="flex items-center gap-1.5 px-1">
                    <span className="text-[10px] font-bold text-cyan-400 hud-glow-text">
                      {msg.role === 'user' ? 'You' : 'AI Math Analyst'}
                    </span>
                    <span className="text-[9px] text-slate-500 font-mono">{msg.timestamp}</span>
                  </div>

                  <div
                    className={`p-3.5 rounded-2xl max-w-[96%] relative group transition-all text-xs leading-relaxed overflow-hidden ${
                      msg.role === 'user'
                        ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-100 hud-glow-cyan rounded-br-none shadow-[0_0_12px_rgba(6,182,212,0.2)]'
                        : 'hud-card text-slate-200 border border-cyan-500/25 rounded-bl-none shadow-lg'
                    }`}
                  >
                    {/* Rich Markdown with KaTeX & GFM Tables Rendering */}
                    <div className="ai-markdown-content text-xs leading-relaxed font-sans overflow-x-auto">
                      <ReactMarkdown
                        remarkPlugins={[remarkMath, remarkGfm]}
                        rehypePlugins={[rehypeKatex]}
                        components={{
                          table: ({ node, ...props }) => (
                            <div className="my-3 overflow-x-auto rounded-lg border border-cyan-500/30 bg-transparent shadow-md">
                              <table className="w-full text-left text-xs border-collapse min-w-[340px]" {...props} />
                            </div>
                          ),
                          thead: ({ node, ...props }) => (
                            <thead className="bg-cyan-950/40 border-b border-cyan-500/30 text-cyan-300 font-bold uppercase tracking-wider text-[10px] hud-glow-cyan" {...props} />
                          ),
                          th: ({ node, ...props }) => (
                            <th className="px-3 py-2 border-r border-cyan-500/20 last:border-r-0 text-cyan-200 font-semibold" {...props} />
                          ),
                          tbody: ({ node, ...props }) => (
                            <tbody className="divide-y divide-cyan-500/20 text-slate-200 text-xs" {...props} />
                          ),
                          tr: ({ node, ...props }) => (
                            <tr className="hover:bg-cyan-500/10 transition-colors" {...props} />
                          ),
                          td: ({ node, ...props }) => (
                            <td className="px-3 py-2 border-r border-cyan-500/20 last:border-r-0 align-top text-slate-200" {...props} />
                          ),
                          h1: ({ node, ...props }) => (
                            <h1 className="text-sm font-bold text-cyan-200 hud-glow-cyan mt-3 mb-1.5 border-b border-cyan-500/30 pb-1" {...props} />
                          ),
                          h2: ({ node, ...props }) => (
                            <h2 className="text-xs font-bold text-cyan-300 hud-glow-cyan mt-2.5 mb-1 flex items-center gap-1.5" {...props} />
                          ),
                          h3: ({ node, ...props }) => (
                            <h3 className="text-xs font-bold text-cyan-400 hud-glow-text mt-2 mb-1" {...props} />
                          ),
                          h4: ({ node, ...props }) => (
                            <h4 className="text-xs font-semibold text-slate-200 mt-1.5 mb-0.5" {...props} />
                          ),
                          p: ({ node, ...props }) => (
                            <p className="my-1.5 leading-relaxed text-slate-200" {...props} />
                          ),
                          ul: ({ node, ...props }) => (
                            <ul className="list-disc pl-4 my-1.5 space-y-1 text-slate-300" {...props} />
                          ),
                          ol: ({ node, ...props }) => (
                            <ol className="list-decimal pl-4 my-1.5 space-y-1 text-slate-300" {...props} />
                          ),
                          li: ({ node, ...props }) => (
                            <li className="leading-relaxed" {...props} />
                          ),
                          code: ({ node, className, children, ...props }: any) => {
                            const isInline = !className?.includes('language-');
                            if (isInline) {
                              return (
                                <code
                                  className="px-1.5 py-0.5 rounded bg-transparent border border-cyan-500/30 text-cyan-200 font-mono text-[11px] hud-glow-cyan"
                                  {...props}
                                >
                                  {children}
                                </code>
                              );
                            }
                            return (
                              <div className="my-2 rounded-lg bg-transparent border border-cyan-500/30 p-2.5 overflow-x-auto font-mono text-[11px] text-cyan-200">
                                <code className={className} {...props}>
                                  {children}
                                </code>
                              </div>
                            );
                          },
                          blockquote: ({ node, ...props }) => (
                            <blockquote
                              className="border-l-2 border-cyan-400 bg-cyan-500/10 px-3 py-1.5 my-2 rounded-r text-slate-300 text-xs italic"
                              {...props}
                            />
                          ),
                          strong: ({ node, ...props }) => (
                            <strong className="font-bold text-cyan-100 hud-glow-cyan" {...props} />
                          ),
                        }}
                      >
                        {formattedContent}
                      </ReactMarkdown>
                    </div>

                    {/* Copy Button */}
                    {msg.role === 'model' && (
                      <button
                        onClick={() => copyToClipboard(msg.content, msg.id)}
                        className="absolute top-2 right-2 p-1 text-slate-400 hover:text-cyan-200 bg-transparent rounded border border-cyan-500/30 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Copy markdown text"
                      >
                        {copiedId === msg.id ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Loading Indicator */}
            {isLoading && (
              <div className="flex items-start gap-2 text-slate-400">
                <div className="w-6 h-6 rounded-lg bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shrink-0">
                  <Loader2 size={13} className="animate-spin" />
                </div>
                <div className="p-3 hud-card border border-cyan-500/30 rounded-2xl rounded-bl-none text-xs space-y-1.5 w-64 shadow-[0_0_12px_rgba(6,182,212,0.15)]">
                  <div className="flex items-center gap-2 text-cyan-300 font-bold text-[11px] hud-glow-cyan">
                    <span>Formulating LaTeX equations & geometry table...</span>
                  </div>
                  <div className="h-2 bg-cyan-500/20 rounded animate-pulse w-full"></div>
                  <div className="h-2 bg-cyan-500/20 rounded animate-pulse w-4/5"></div>
                  <div className="h-2 bg-cyan-500/20 rounded animate-pulse w-2/3"></div>
                </div>
              </div>
            )}

            <div ref={chatBottomRef} />
          </div>

          {/* User Question Input Box */}
          <div className="p-3 border-t border-cyan-500/20 bg-transparent rounded-b-2xl shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleExplain();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={inputQuestion}
                onChange={(e) => setInputQuestion(e.target.value)}
                placeholder="Ask about this graph (e.g. 'Show critical points table & Hessian eigenvalues')"
                disabled={isLoading}
                className="flex-1 hud-input rounded-xl px-3.5 py-2 text-xs text-cyan-100 placeholder-slate-500 outline-none bg-transparent"
              />
              <button
                type="submit"
                disabled={isLoading || !inputQuestion.trim()}
                className="p-2 hud-btn disabled:opacity-40 text-cyan-200 rounded-xl transition-all shadow-[0_0_10px_rgba(6,182,212,0.25)] flex items-center justify-center"
                title="Send question"
              >
                <Send size={14} />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
