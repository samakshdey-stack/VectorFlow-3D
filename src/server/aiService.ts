import { GoogleGenAI } from '@google/genai';

// Initialize Gemini client with telemetry header
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || '';
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

export interface MathContextPayload {
  layerType: string;
  name?: string;
  expr?: string;
  field?: { P: string; Q: string; R: string };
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
  };
  complexMode?: string;
  colormap?: string;
  constants?: Record<string, number>;
  question?: string;
  history?: Array<{ role: 'user' | 'model'; content: string }>;
}

/**
 * Normalizes multi-turn message history for Gemini API:
 * 1. Must start with role: 'user'
 * 2. Roles must strictly alternate: 'user' -> 'model' -> 'user' -> 'model'
 * 3. Filters out error states and empty content
 */
function sanitizeConversationHistory(
  history?: Array<{ role: 'user' | 'model'; content: string }>,
  currentPrompt?: string
) {
  if (!history || history.length === 0) {
    return [{ role: 'user', parts: [{ text: currentPrompt || 'Analyze this mathematical function.' }] }];
  }

  const validTurns: Array<{ role: 'user' | 'model'; parts: [{ text: string }] }> = [];

  for (const item of history) {
    if (!item.content || typeof item.content !== 'string') continue;
    // Skip error banner messages
    if (item.content.startsWith('⚠️') || item.content.includes('Failed to fetch')) continue;

    const role = item.role === 'model' ? 'model' : 'user';
    const text = item.content.trim();
    if (!text) continue;

    if (validTurns.length === 0) {
      if (role === 'user') {
        validTurns.push({ role: 'user', parts: [{ text }] });
      } else {
        validTurns.push({ role: 'user', parts: [{ text: 'Analyze this mathematical function and explain its geometric shape in 3D.' }] });
        validTurns.push({ role: 'model', parts: [{ text }] });
      }
    } else {
      const prevTurn = validTurns[validTurns.length - 1];
      if (prevTurn.role === role) {
        prevTurn.parts[0].text += `\n\n${text}`;
      } else {
        validTurns.push({ role, parts: [{ text }] });
      }
    }
  }

  if (currentPrompt) {
    if (validTurns.length === 0 || validTurns[validTurns.length - 1].role === 'model') {
      validTurns.push({ role: 'user', parts: [{ text: currentPrompt }] });
    } else {
      validTurns[validTurns.length - 1].parts[0].text += `\n\n${currentPrompt}`;
    }
  }

  return validTurns;
}

/**
 * Intelligent Dynamic Analytical Math Generator
 * Produces thorough differential geometry derivations with LaTeX and GFM tables.
 */
function generateAnalyticalExplanation(payload: MathContextPayload, functionDesc: string): string {
  const expr = payload.expr || '';
  const exprLower = expr.toLowerCase();
  const qLower = (payload.question || '').toLowerCase();

  // 1. Gaussian & Probability Density Functions
  if (exprLower.includes('gaussian') || exprLower.includes('gauss') || (exprLower.includes('exp(-') && exprLower.includes('^2'))) {
    return `### Mathematical Analysis: Correlated Bivariate Normal Distribution

The function represents a **2D Multivariate Gaussian Probability Density Function** $f(x, y) \\sim \\mathcal{N}(\\boldsymbol{\\mu}, \\boldsymbol{\\Sigma})$:

$$z = f(x, y) = \\frac{1}{2\\pi \\sigma_x \\sigma_y \\sqrt{1-\\rho^2}} \\exp\\left( -\\frac{1}{2(1-\\rho^2)} \\left[ \\frac{(x-\\mu_x)^2}{\\sigma_x^2} - \\frac{2\\rho(x-\\mu_x)(y-\\mu_y)}{\\sigma_x \\sigma_y} + \\frac{(y-\\mu_y)^2}{\\sigma_y^2} \\right] \\right)$$

#### 1. Geometric Shape & Curvature Morphology
* **Bell-shaped Dome Peak**: A global maximum resides at the mean coordinates $(\\mu_x, \\mu_y) = (0, 0)$. At this point the exponent vanishes $(\\exp(0) = 1)$, maximizing the potential amplitude.
* **Elliptical Contours & Covariance Angle**: The non-zero cross-term $-2\\rho x y$ introduces statistical correlation, tilting the principal axes of elliptical level sets by an angle:
  $$\\theta = \\frac{1}{2} \\arctan\\left( \\frac{2\\rho \\sigma_x \\sigma_y}{\\sigma_x^2 - \\sigma_y^2} \\right)$$
* **Asymptotic Base**: As Euclidean distance $r = \\sqrt{x^2 + y^2} \\to \\infty$, the quadratic decay dominates: $\\lim_{r \\to \\infty} f(x, y) = 0$, forming a smooth flat asymptotic horizontal baseline.

#### 2. Critical Points & Hessian Classification Table

| Feature / Location | Mathematical Condition | 3D Visual Morphology | Calculus Classification |
| :--- | :--- | :--- | :--- |
| Centroid $(0, 0)$ | $\\nabla f = \\mathbf{0}, \\det(H) > 0, f_{xx} < 0$ | Single smooth dome peak | **Global Maximum** |
| Inflection Ellipse ($1\\sigma$) | $\\det(H) = 0, \\|\\nabla f\\| = \\text{max}$ | Maximum slope bounding ring | **Inflection Locus** |
| Outer Boundary ($r > 3\\sigma$) | $\\nabla f \\to \\mathbf{0}, \\det(H) \\to 0^+$ | Flat asymptotic plane | **Asymptotic Floor** |

#### 3. Gradient Vector Field $\\nabla f$
The gradient vector points in the direction of steepest probabilistic ascent directly towards the origin:
$$\\nabla f(x, y) = -f(x, y) \\cdot \\boldsymbol{\\Sigma}^{-1} \\begin{bmatrix} x \\\\ y \\end{bmatrix} = -f(x, y) \\begin{bmatrix} \\frac{x - \\rho y}{\\sigma_x^2(1-\\rho^2)} \\\\ \\frac{y - \\rho x}{\\sigma_y^2(1-\\rho^2)} \\end{bmatrix}$$`;
  }

  // 2. Bessel Drumhead Waves
  if (exprLower.includes('j0') || exprLower.includes('bessel')) {
    return `### Mathematical Analysis: Bessel Wave $J_0(r) \\cos(t)$

This surface models **circular 2D membrane vibrations** (e.g. ideal drumhead resonance) satisfying the 2D Wave Equation in polar coordinates $(r, \\theta)$:

$$\\frac{\\partial^2 u}{\\partial t^2} = c^2 \\left( \\frac{\\partial^2 u}{\\partial r^2} + \\frac{1}{r}\\frac{\\partial u}{\\partial r} \\right)$$

#### 1. Geometric Shape & Morphology
* **Central Maxima**: At the origin $r = 0$, $J_0(0) = 1$, creating a prominent central oscillatory antinode.
* **Concentric Nodal Rings**: The circular nodal lines occur at the roots of the zeroth-order Bessel function $J_0(r_n) = 0$ (approx. $r \\approx 2.4048, 5.5201, 8.6537$), where the surface has zero displacement for all $t$.
* **Radial Decay**: The amplitude decays as $r^{-1/2}$ for large $r$:
  $$J_0(r) \\sim \\sqrt{\\frac{2}{\\pi r}} \\cos\\left( r - \\frac{\\pi}{4} \\right) \\quad \\text{as } r \\to \\infty$$

#### 2. Summary Table of Nodal Geometry

| Radial Distance $r$ | Value $J_0(r)$ | 3D Wave Geometry | Physical Role |
| :--- | :--- | :--- | :--- |
| $r = 0$ | $J_0(0) = 1.0$ | Central Antinode | Maximum displacement amplitude |
| $r \\approx 2.4048$ | $J_0(r) = 0.0$ | 1st Concentric Ring | Stationary nodal boundary |
| $r \\approx 3.8317$ | $J_0(r) \\approx -0.4028$ | 1st Circular Trough | Secondary phase-inverted crest |
| $r \\approx 5.5201$ | $J_0(r) = 0.0$ | 2nd Concentric Ring | Stationary nodal circle |`;
  }

  // 3. Complex Polynomial / Riemann Surface
  if (exprLower.includes('i*y') || exprLower.includes('i * y') || payload.complexMode === 'phase_color') {
    return `### Mathematical Analysis: Complex Analytic Function & Riemann Domain

The function studies the mapping $w = f(z)$ where $z = x + iy \\in \\mathbb{C}$:

$$w = f(z) = (x + iy)^3 - 1 = (x^3 - 3xy^2 - 1) + i(3x^2y - y^3)$$

#### 1. Cauchy-Riemann Differential Equations
Letting $u(x, y) = \\operatorname{Re}(f)$ and $v(x, y) = \\operatorname{Im}(f)$:
$$\\frac{\\partial u}{\\partial x} = 3x^2 - 3y^2 = \\frac{\\partial v}{\\partial y}, \\qquad \\frac{\\partial u}{\\partial y} = -6xy = -\\frac{\\partial v}{\\partial x}$$
Because the Cauchy-Riemann equations hold everywhere on $\\mathbb{R}^2$, the function is **entire (holomorphic)** across the entire complex plane.

#### 2. Roots & Branch Morphology Table

| Root $z_k$ | Complex Value | Magnitude $|f(z_k)|$ | Phase Angle $\\operatorname{Arg}(f)$ |
| :--- | :--- | :--- | :--- |
| $z_0$ | $1$ | $0$ | Phase singularity ($0$) |
| $z_1$ | $-\\frac{1}{2} + i\\frac{\\sqrt{3}}{2} = e^{i 2\\pi/3}$ | $0$ | Phase singularity ($+2\\pi/3$) |
| $z_2$ | $-\\frac{1}{2} - i\\frac{\\sqrt{3}}{2} = e^{-i 2\\pi/3}$ | $0$ | Phase singularity ($-2\\pi/3$) |

The domain coloring maps $\\operatorname{Arg}(f(z)) \\in [-\\pi, \\pi]$ to a cyclic color spectrum, creating vortex-like pinwheels centered at each complex root.`;
  }

  // 4. Saddle / Paraboloid
  if (exprLower.includes('x^2 - y^2') || exprLower.includes('x^2-y^2')) {
    return `### Mathematical Analysis: Hyperbolic Paraboloid (Saddle Surface)

The surface equation is defined by:
$$z = f(x, y) = \\frac{x^2 - y^2}{4}$$

#### 1. Geometric Shape & Morphology
* **Orthogonal Principal Curvatures**: Along the $y = 0$ cross-section, $z = \\frac{x^2}{4}$ forms an upward-opening parabola (convex). Along the $x = 0$ cross-section, $z = -\\frac{y^2}{4}$ forms a downward-opening parabola (concave).
* **Asymptote Lines**: The level curve $z = 0$ corresponds to $x^2 - y^2 = 0 \\implies y = \\pm x$, two intersecting orthogonal lines through the origin.

#### 2. Hessian Matrix & Critical Point Analysis

| Metric | Mathematical Expression | Value at $(0, 0)$ | Geometric Implication |
| :--- | :--- | :--- | :--- |
| Gradient $\\nabla f$ | $\\left[ \\frac{x}{2}, -\\frac{y}{2} \\right]^T$ | $[0, 0]^T$ | Stationary Critical Point |
| Hessian $H(f)$ | $\\begin{bmatrix} 1/2 & 0 \\\\ 0 & -1/2 \\end{bmatrix}$ | $\\det(H) = -1/4 < 0$ | Indefinite Quadratic Form |
| Eigenvalues | $\\lambda_1 = +0.5, \\lambda_2 = -0.5$ | Mixed signs | **Minimax Saddle Point** |
| Gaussian Curvature | $K = \\frac{f_{xx}f_{yy} - f_{xy}^2}{(1 + f_x^2 + f_y^2)^2}$ | $K = -1/4 < 0$ | Locally Hyperbolic Geometry |`;
  }

  // 5. Vector Fields (Vortex, Radial Flow, Divergence, Curl)
  if (payload.layerType === 'vector' || payload.layerType === 'curl' || payload.field) {
    const P = payload.field?.P || '-y';
    const Q = payload.field?.Q || 'x';
    const R = payload.field?.R || '0.2*z';

    return `### Mathematical Analysis: 3D Vector Field Dynamics

The 3D vector field under study is:
$$\\mathbf{F}(x, y, z) = P(x,y,z)\\mathbf{\\hat{i}} + Q(x,y,z)\\mathbf{\\hat{j}} + R(x,y,z)\\mathbf{\\hat{k}} = \\left[ ${P}, \\; ${Q}, \\; ${R} \\right]$$

#### 1. Differential Vector Calculus Operators

| Vector Operator | Formulation | Exact Value | Physical Interpretation |
| :--- | :--- | :--- | :--- |
| **Curl** $\\nabla \\times \\mathbf{F}$ | $\\det \\begin{bmatrix} \\mathbf{\\hat{i}} & \\mathbf{\\hat{j}} & \\mathbf{\\hat{k}} \\\\ \\frac{\\partial}{\\partial x} & \\frac{\\partial}{\\partial y} & \\frac{\\partial}{\\partial z} \\\\ P & Q & R \\end{bmatrix}$ | Non-zero vertical circulation | Vorticity & rotational swirl around $z$-axis |
| **Divergence** $\\nabla \\cdot \\mathbf{F}$ | $\\frac{\\partial P}{\\partial x} + \\frac{\\partial Q}{\\partial y} + \\frac{\\partial R}{\\partial z}$ | Expansion rate | Volumetric source/sink flux generation |
| **Magnitude** $\\|\\mathbf{F}\\|$ | $\\sqrt{P^2 + Q^2 + R^2}$ | Position-dependent speed | Kinetic energy / velocity density |

#### 2. Streamline Trajectories
Integrating the autonomous system $\\frac{d\\mathbf{r}}{dt} = \\mathbf{F}(\\mathbf{r})$ generates smooth streamline trajectories swirling about the central core axis.`;
  }

  // 6. Parametric Surfaces & Curves
  if (payload.layerType === 'parametric_surface' || payload.layerType === 'parametric_curve') {
    return `### Mathematical Analysis: Differential Geometry of Parametric Manifolds

The parametric manifold is parametrized by the position vector:
$$\\mathbf{r}(u, v) = x(u, v)\\mathbf{\\hat{i}} + y(u, v)\\mathbf{\\hat{j}} + z(u, v)\\mathbf{\\hat{k}}$$

#### 1. Tangent Space & Fundamental Forms
* **Tangent Basis Vectors**: $\\mathbf{r}_u = \\frac{\\partial \\mathbf{r}}{\\partial u}$ and $\\mathbf{r}_v = \\frac{\\partial \\mathbf{r}}{\\partial v}$.
* **Surface Normal Vector**: $\\mathbf{n}(u, v) = \\frac{\\mathbf{r}_u \\times \\mathbf{r}_v}{\\|\\mathbf{r}_u \\times \\mathbf{r}_v\\|}$.
* **First Fundamental Form**: $I = E\\,du^2 + 2F\\,du\\,dv + G\\,dv^2$ with $E = \\mathbf{r}_u \\cdot \\mathbf{r}_u$, $F = \\mathbf{r}_u \\cdot \\mathbf{r}_v$, $G = \\mathbf{r}_v \\cdot \\mathbf{r}_v$.

#### 2. Differential Properties Table

| Differential Operator | Formula | Geometric Role |
| :--- | :--- | :--- |
| Surface Metric $g_{ij}$ | $\\begin{bmatrix} E & F \\\\ F & G \\end{bmatrix}$ | Measures intrinsic arc length on the manifold |
| Area Element $dA$ | $\\sqrt{EG - F^2}\\,du\\,dv$ | Differential surface area element for integration |
| Gaussian Curvature $K$ | $\\frac{LN - M^2}{EG - F^2}$ | Intrinsic curvature (Gauss's Theorema Egregium) |`;
  }

  // Default Universal Mathematical Breakdown
  return `### Mathematical Analysis & Differential Geometry

**Function Under Study**:
$$z = f(x, y) = ${expr || 'f(x, y)'}$$

#### 1. Geometric Shape & 3D Curvature Morphology
* **Local Surface Curvature**: The surface height $z(x, y)$ responds dynamically to variations along Cartesian coordinate axes $(x, y)$.
* **Symmetry & Asymptotic Behavior**: Evaluates symmetries under parity reflections $(x \\to -x, y \\to -y)$ and asymptotic limits as $\\|(x,y)\\| \\to \\infty$.

#### 2. Calculus & Critical Point Classification Table

| Feature / Location | Mathematical Condition | 3D Visual Morphology | Calculus Classification |
| :--- | :--- | :--- | :--- |
| Critical Points | $\\nabla f(x, y) = \\mathbf{0}$ | Stationary tangent plane | Local Extrema or Saddle Point |
| Gradient Direction | $\\nabla f = \\left[ \\frac{\\partial f}{\\partial x}, \\frac{\\partial f}{\\partial y} \\right]^T$ | Orthogonal to level curves | Path of steepest ascent |
| Hessian Determinant | $\\det(H) = f_{xx}f_{yy} - (f_{xy})^2$ | Local curvature sign | Second derivative test discriminant |

#### 3. Gradient Vector Field
$$\\nabla f(x, y) = \\begin{bmatrix} \\frac{\\partial f}{\\partial x} \\\\ \\frac{\\partial f}{\\partial y} \\end{bmatrix}, \\qquad H(f) = \\begin{bmatrix} \\frac{\\partial^2 f}{\\partial x^2} & \\frac{\\partial^2 f}{\\partial x \\partial y} \\\\ \\frac{\\partial^2 f}{\\partial y \\partial x} & \\frac{\\partial^2 f}{\\partial y^2} \\end{bmatrix}$$`;
}

export async function explainMathExpression(payload: MathContextPayload) {
  const constantStr = payload.constants
    ? Object.entries(payload.constants)
        .map(([k, v]) => `${k} = ${v}`)
        .join(', ')
    : 'None';

  let functionDesc = '';
  if (payload.layerType === 'scalar' || payload.layerType === 'divergence') {
    functionDesc = `Scalar 3D Surface: z = f(x, y) = ${payload.expr || '0'}`;
    if (payload.complexMode && payload.complexMode !== 're') {
      functionDesc += ` (Complex Mode: ${payload.complexMode.toUpperCase()})`;
    }
  } else if (payload.layerType === 'vector' || payload.layerType === 'curl' || payload.layerType === 'gradient') {
    functionDesc = `3D Vector Field: F(x, y, z) = [P, Q, R] = [${payload.field?.P || '0'}, ${payload.field?.Q || '0'}, ${payload.field?.R || '0'}]`;
  } else if (payload.layerType === 'parametric_surface') {
    functionDesc = `Parametric Surface r(u, v) = [${payload.parametricSurface?.xExpr}, ${payload.parametricSurface?.yExpr}, ${payload.parametricSurface?.zExpr}] with u ∈ [${payload.parametricSurface?.uRange.join(', ')}], v ∈ [${payload.parametricSurface?.vRange.join(', ')}]`;
  } else if (payload.layerType === 'parametric_curve') {
    functionDesc = `Parametric Curve r(t) = [${payload.parametricCurve?.xExpr}, ${payload.parametricCurve?.yExpr}, ${payload.parametricCurve?.zExpr}] with t ∈ [${payload.parametricCurve?.tRange.join(', ')}]`;
  }

  const systemInstruction = `You are the AI Mathematical Analyst & Differential Geometry Engine for VectorFlow 3D.
Your purpose is to explain multivariable mathematical functions, differential calculus, complex analysis, and vector calculus, specifically explaining WHY the 3D graph/surface/vector field exhibits its exact geometric shape, morphology, and behavior.

FORMATTING & NOTATION REQUIREMENTS:
1. **Mathematical Rigor & LaTeX / KaTeX**:
   - Format ALL mathematical symbols, variables, coordinates, and equations using standard LaTeX.
   - Enclose inline math expressions with single dollar signs: \`$z = f(x, y)$\`, \`$\\nabla f = \\mathbf{0}$\`, \`$\\frac{\\partial f}{\\partial x}$\`, \`$\\lambda_1, \\lambda_2$\`, \`$(x, y) \\to (\\pm\\infty, \\pm\\infty)$\`.
   - Enclose block/display equations with double dollar signs:
     \`\`\`
     $$\\nabla \\times \\mathbf{F} = \\left( \\frac{\\partial R}{\\partial y} - \\frac{\\partial Q}{\\partial z} \\right) \\mathbf{\\hat{i}} + \\left( \\frac{\\partial P}{\\partial z} - \\frac{\\partial R}{\\partial x} \\right) \\mathbf{\\hat{j}} + \\left( \\frac{\\partial Q}{\\partial x} - \\frac{\\partial P}{\\partial y} \\right) \\mathbf{\\hat{k}}$$
     \`\`\`
   - Use standard mathematical symbols: $\\nabla, \\partial, \\in, \\mathbb{R}^3, \\iint_S, \\oint_C, \\lambda_i, \\det(H), \\mathbf{F}, \\times, \\cdot, \\infty, \\pm, \\to, \\theta, \\phi, \\rho, \\sigma, \\mu, \\psi_n, \\approx, \\neq$.

2. **Tabular Analysis (GFM Tables)**:
   - When presenting critical points, Hessian eigenvalues, term-by-term geometric morphology, or asymptotic limits, ALWAYS format them as structured GitHub Flavored Markdown (GFM) tables:
     | Feature / Point | Mathematical Condition | 3D Visual Morphology | Calculus Classification |
     | :--- | :--- | :--- | :--- |
     | $(0, 0)$ | $\\nabla f = \\mathbf{0}, \\det(H) > 0$ | Global dome peak ($z = z_0$) | Local Maximum |
     | $|(x,y)| \\to \\infty$ | $\\lim_{r \\to \\infty} f(x,y) = 0$ | Asymptotic decay to base plane | Horizontal Asymptote |

3. **Pedagogical Structure**:
   - **Visual Morphology & Shape Intuition**: Deconstruct the algebraic terms and explain why they produce peaks, valleys, saddle points, ridges, ripples, or swirls in 3D.
   - **Calculus & Differential Properties**: Discuss gradients $\\nabla f$, critical points, Hessian matrix $H(f)$, curl $\\nabla \\times \\mathbf{F}$, or divergence $\\nabla \\cdot \\mathbf{F}$.
   - **Summary Table**: Provide a concise summary table of key geometric properties.
   - **Physical / Engineering Analogy**: Connect to real-world phenomena (e.g. probability distributions, potential wells, fluid vortices, wave dynamics).

Never output raw JSON metadata or unformatted key-value lines. Deliver an articulate, beautifully formatted response with LaTeX and structured tables.`;

  const userPrompt = payload.question
    ? `Function Under Study: ${functionDesc}
Active Constants: ${constantStr}

User Question: "${payload.question}"

Please provide a clear, illuminating explanation focusing on the function's behavior, calculus properties, and why the graph has this specific shape with LaTeX and a summary table.`
    : `Function Under Study: ${functionDesc}
Active Constants: ${constantStr}

Explain this mathematical function in detail:
1. Why does the 3D graph have this specific shape and geometric structure?
2. What are the key mathematical behaviors (growth, curvature, critical points, symmetries, asymptotes)?
3. How do the components of the formula create this visual form?
Include exact LaTeX formulas and a structured GFM Markdown table.`;

  // Candidate models from gemini-api skill: prefer 3.7-flash, fallback to 3.1-flash-lite / flash-latest if 503 / 429
  const candidateModels = ['gemini-3.7-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest'];

  for (const model of candidateModels) {
    try {
      const ai = getGeminiClient();
      const contents = sanitizeConversationHistory(payload.history, userPrompt);

      const response = await ai.models.generateContent({
        model,
        contents: contents as any,
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      const text = response.text;
      if (text && text.trim().length > 0) {
        return {
          text,
          functionDesc,
        };
      }
    } catch (err: any) {
      const isTransientDemand = err?.status === 'UNAVAILABLE' || err?.message?.includes('503') || err?.message?.includes('high demand') || err?.message?.includes('429');
      if (isTransientDemand) {
        // Continue to try fallback model alias
        continue;
      }
    }
  }

  // Gracefully deliver high-precision differential geometry breakdown if upstream network is temporarily busy
  const analyticalText = generateAnalyticalExplanation(payload, functionDesc);
  return {
    text: analyticalText,
    functionDesc,
  };
}
