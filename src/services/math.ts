import { all, create } from 'mathjs';

const math = create(all);

// -------------------------------------------------------------
// Special Mathematical, Statistical, Activation & Complex Functions
// -------------------------------------------------------------

// Error function erf(x) approximation (Abramowitz and Stegun 7.1.26, error < 1.5e-7)
function erfReal(x: number): number {
  if (isNaN(x)) return 0;
  if (!isFinite(x)) return x > 0 ? 1 : -1;
  const sign = x < 0 ? -1 : 1;
  const absX = Math.abs(x);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  const t = 1.0 / (1.0 + p * absX);
  const y = 1.0 - (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t) * Math.exp(-absX * absX);
  return sign * y;
}

function erfcReal(x: number): number {
  return 1.0 - erfReal(x);
}

// Lanczos approximation for the Gamma function
function gammaLanczos(z: number): number {
  if (isNaN(z)) return NaN;
  if (z < 0.5) {
    // Reflection formula: Gamma(1-z)*Gamma(z) = pi / sin(pi*z)
    const sinPiZ = Math.sin(Math.PI * z);
    if (sinPiZ === 0) return Infinity;
    return Math.PI / (sinPiZ * gammaLanczos(1 - z));
  }
  z -= 1;
  const p = [
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  const g = 7;
  let x = 0.99999999999980993;
  for (let i = 0; i < p.length; i++) {
    x += p[i] / (z + i + 1);
  }
  const t = z + g + 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
}

// Log Gamma
function lgammaReal(z: number): number {
  return Math.log(Math.abs(gammaLanczos(z)));
}

// Bessel J0(x) polynomial approximation
function besselJ0(x: number): number {
  if (isNaN(x)) return 0;
  const ax = Math.abs(x);
  if (ax < 3.75) {
    const y = (x / 3.75) * (x / 3.75);
    return (
      1.0 +
      y *
        (3.5156229 +
          y *
            (3.0899424 +
              y * (1.2067492 + y * (0.2659732 + y * (0.0360768 + y * 0.0045813)))))
    );
  } else {
    const y = 3.75 / ax;
    const f0 =
      0.79788456 +
      y *
        (-0.00000077 +
          y *
            (-0.0055274 +
              y * (0.00009512 + y * (0.00137237 + y * (-0.00072805 + y * 0.00014476)))));
    const theta0 =
      ax -
      0.78539816 +
      y *
        (-0.04166397 +
          y *
            (-0.00003954 +
              y * (0.00262573 + y * (-0.00054125 + y * (-0.00029333 + y * 0.00013558)))));
    return (1.0 / Math.sqrt(ax)) * f0 * Math.cos(theta0);
  }
}

// Bessel J1(x) polynomial approximation
function besselJ1(x: number): number {
  if (isNaN(x)) return 0;
  const ax = Math.abs(x);
  if (ax < 3.75) {
    const y = (x / 3.75) * (x / 3.75);
    const ans =
      ax *
      (0.5 +
        y *
          (0.87890594 +
            y *
              (0.51498869 +
                y * (0.15084934 + y * (0.02658733 + y * (0.00301532 + y * 0.00032411))))));
    return x < 0 ? -ans : ans;
  } else {
    const y = 3.75 / ax;
    const f1 =
      0.79788456 +
      y *
        (0.00000156 +
          y *
            (0.01659667 +
              y * (0.00017105 + y * (-0.00249511 + y * (0.00113653 + y * -0.00020033)))));
    const theta1 =
      ax -
      2.35619449 +
      y *
        (0.04166397 +
          y *
            (-0.00003954 +
              y * (-0.00262573 + y * (-0.00054125 + y * (0.00029333 + y * 0.00013558)))));
    const ans = (1.0 / Math.sqrt(ax)) * f1 * Math.cos(theta1);
    return x < 0 ? -ans : ans;
  }
}

// Hermite polynomial H_n(x)
function hermitePoly(n: number, x: number): number {
  const intN = Math.max(0, Math.floor(n));
  if (intN === 0) return 1;
  if (intN === 1) return 2 * x;
  let h0 = 1;
  let h1 = 2 * x;
  let hn = h1;
  for (let i = 2; i <= intN; i++) {
    hn = 2 * x * h1 - 2 * (i - 1) * h0;
    h0 = h1;
    h1 = hn;
  }
  return hn;
}

// Legendre polynomial P_n(x)
function legendrePoly(n: number, x: number): number {
  const intN = Math.max(0, Math.floor(n));
  if (intN === 0) return 1;
  if (intN === 1) return x;
  let p0 = 1;
  let p1 = x;
  let pn = p1;
  for (let i = 2; i <= intN; i++) {
    pn = ((2 * i - 1) * x * p1 - (i - 1) * p0) / i;
    p0 = p1;
    p1 = pn;
  }
  return pn;
}

// Chebyshev polynomial T_n(x)
function chebyshevPoly(n: number, x: number): number {
  const intN = Math.max(0, Math.floor(n));
  if (intN === 0) return 1;
  if (intN === 1) return x;
  let t0 = 1;
  let t1 = x;
  let tn = t1;
  for (let i = 2; i <= intN; i++) {
    tn = 2 * x * t1 - t0;
    t0 = t1;
    t1 = tn;
  }
  return tn;
}

// Quantum Harmonic Oscillator Wavefunction psi_n(x)
function quantumHarmonicOscillator(n: number, x: number): number {
  const intN = Math.max(0, Math.floor(n));
  let factorial = 1;
  for (let i = 2; i <= intN; i++) factorial *= i;
  const norm = 1 / Math.sqrt(Math.pow(2, intN) * factorial * Math.sqrt(Math.PI));
  return norm * Math.exp(-0.5 * x * x) * hermitePoly(intN, x);
}

// Helper to extract real value from number or complex
function toReal(v: any): number {
  if (typeof v === 'number') return isNaN(v) ? 0 : v;
  if (typeof v === 'object' && v !== null && 're' in v) return isNaN(v.re) ? 0 : v.re;
  return 0;
}

// Register all extended functions to mathjs
math.import(
  {
    // Special functions
    erf: (x: any) => erfReal(toReal(x)),
    erfc: (x: any) => erfcReal(toReal(x)),
    gamma: (z: any) => gammaLanczos(toReal(z)),
    lgamma: (z: any) => lgammaReal(toReal(z)),
    loggamma: (z: any) => lgammaReal(toReal(z)),
    j0: (x: any) => besselJ0(toReal(x)),
    j1: (x: any) => besselJ1(toReal(x)),
    besselj0: (x: any) => besselJ0(toReal(x)),
    besselj1: (x: any) => besselJ1(toReal(x)),
    besselj: (n: any, x: any) => {
      const ord = Math.round(toReal(n));
      return ord === 1 ? besselJ1(toReal(x)) : besselJ0(toReal(x));
    },
    sinc: (x: any) => {
      const v = toReal(x);
      return v === 0 ? 1 : Math.sin(Math.PI * v) / (Math.PI * v);
    },
    sinc_rad: (x: any) => {
      const v = toReal(x);
      return v === 0 ? 1 : Math.sin(v) / v;
    },

    // Polynomials & Physics
    hermite: (n: any, x: any) => hermitePoly(toReal(n), toReal(x)),
    legendre: (n: any, x: any) => legendrePoly(toReal(n), toReal(x)),
    chebyshev: (n: any, x: any) => chebyshevPoly(toReal(n), toReal(x)),
    harmonic_oscillator: (n: any, x: any) => quantumHarmonicOscillator(toReal(n), toReal(x)),
    qho: (n: any, x: any) => quantumHarmonicOscillator(toReal(n), toReal(x)),

    // Machine Learning / Activation functions
    sigmoid: (x: any) => {
      const v = toReal(x);
      return 1 / (1 + Math.exp(-Math.max(-50, Math.min(50, v))));
    },
    softplus: (x: any) => {
      const v = toReal(x);
      return v > 30 ? v : Math.log(1 + Math.exp(v));
    },
    relu: (x: any) => Math.max(0, toReal(x)),
    leaky_relu: (x: any, alpha = 0.01) => {
      const v = toReal(x);
      return v > 0 ? v : toReal(alpha) * v;
    },
    elu: (x: any, alpha = 1.0) => {
      const v = toReal(x);
      const a = toReal(alpha);
      return v > 0 ? v : a * (Math.exp(v) - 1);
    },
    gelu: (x: any) => {
      const v = toReal(x);
      return 0.5 * v * (1 + erfReal(v / Math.SQRT2));
    },
    heaviside: (x: any) => {
      const v = toReal(x);
      return v > 0 ? 1 : v < 0 ? 0 : 0.5;
    },
    step: (x: any) => (toReal(x) >= 0 ? 1 : 0),
    clamp: (x: any, minVal: any, maxVal: any) =>
      Math.max(toReal(minVal), Math.min(toReal(maxVal), toReal(x))),
    lse: (a: any, b: any) => {
      const va = toReal(a);
      const vb = toReal(b);
      const maxV = Math.max(va, vb);
      return maxV + Math.log(1 + Math.exp(-Math.abs(va - vb)));
    },
    logsumexp: (a: any, b: any) => {
      const va = toReal(a);
      const vb = toReal(b);
      const maxV = Math.max(va, vb);
      return maxV + Math.log(1 + Math.exp(-Math.abs(va - vb)));
    },

    // Probability Density Functions (1D, 2D, Bivariate Normal, Gaussian, Bell)
    gaussian: (...rawArgs: any[]) => {
      const args = rawArgs.map(toReal);
      if (args.length <= 1) {
        const x = args[0] || 0;
        return (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-0.5 * x * x);
      }
      if (args.length === 2) {
        const [x, y] = args;
        return (1 / (2 * Math.PI)) * Math.exp(-0.5 * (x * x + y * y));
      }
      if (args.length === 3) {
        const [x, mu, sigma] = args;
        const s = Math.max(1e-6, sigma);
        const z = (x - mu) / s;
        return (1 / (s * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * z * z);
      }
      const [x, y, mux = 0, muy = 0, sigx = 1, sigy = 1, rho = 0] = args;
      const sx = Math.max(1e-6, sigx);
      const sy = Math.max(1e-6, sigy);
      const r = Math.max(-0.999, Math.min(0.999, rho));
      const zx = (x - mux) / sx;
      const zy = (y - muy) / sy;
      const q = (zx * zx - 2 * r * zx * zy + zy * zy) / (1 - r * r);
      const norm = 1 / (2 * Math.PI * sx * sy * Math.sqrt(1 - r * r));
      return norm * Math.exp(-0.5 * q);
    },
    gauss: (...rawArgs: any[]) => {
      const args = rawArgs.map(toReal);
      if (args.length <= 1) {
        const x = args[0] || 0;
        return (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-0.5 * x * x);
      }
      if (args.length === 2) {
        const [x, y] = args;
        return (1 / (2 * Math.PI)) * Math.exp(-0.5 * (x * x + y * y));
      }
      const [x, y, mux = 0, muy = 0, sigx = 1, sigy = 1, rho = 0] = args;
      const sx = Math.max(1e-6, sigx);
      const sy = Math.max(1e-6, sigy);
      const r = Math.max(-0.999, Math.min(0.999, rho));
      const zx = (x - mux) / sx;
      const zy = (y - muy) / sy;
      const q = (zx * zx - 2 * r * zx * zy + zy * zy) / (1 - r * r);
      const norm = 1 / (2 * Math.PI * sx * sy * Math.sqrt(1 - r * r));
      return norm * Math.exp(-0.5 * q);
    },
    gaussian2d: (
      rawX: any,
      rawY: any,
      rawMux = 0,
      rawMuy = 0,
      rawSigx = 1,
      rawSigy = 1,
      rawRho = 0
    ) => {
      const x = toReal(rawX);
      const y = toReal(rawY);
      const mux = toReal(rawMux);
      const muy = toReal(rawMuy);
      const sigx = toReal(rawSigx) || 1;
      const sigy = toReal(rawSigy) || 1;
      const rho = toReal(rawRho);

      const sx = Math.max(1e-6, sigx);
      const sy = Math.max(1e-6, sigy);
      const r = Math.max(-0.999, Math.min(0.999, rho));
      const zx = (x - mux) / sx;
      const zy = (y - muy) / sy;
      const q = (zx * zx - 2 * r * zx * zy + zy * zy) / (1 - r * r);
      const norm = 1 / (2 * Math.PI * sx * sy * Math.sqrt(1 - r * r));
      return norm * Math.exp(-0.5 * q);
    },
    gauss2d: (rawX: any, rawY: any, rawMux = 0, rawMuy = 0, rawSigx = 1, rawSigy = 1, rawRho = 0) => {
      const x = toReal(rawX);
      const y = toReal(rawY);
      const mux = toReal(rawMux);
      const muy = toReal(rawMuy);
      const sigx = toReal(rawSigx) || 1;
      const sigy = toReal(rawSigy) || 1;
      const rho = toReal(rawRho);

      const sx = Math.max(1e-6, sigx);
      const sy = Math.max(1e-6, sigy);
      const r = Math.max(-0.999, Math.min(0.999, rho));
      const zx = (x - mux) / sx;
      const zy = (y - muy) / sy;
      const q = (zx * zx - 2 * r * zx * zy + zy * zy) / (1 - r * r);
      const norm = 1 / (2 * Math.PI * sx * sy * Math.sqrt(1 - r * r));
      return norm * Math.exp(-0.5 * q);
    },
    bivariate_normal: (
      rawX: any,
      rawY: any,
      rawMux = 0,
      rawMuy = 0,
      rawSigx = 1,
      rawSigy = 1,
      rawRho = 0
    ) => {
      const x = toReal(rawX);
      const y = toReal(rawY);
      const mux = toReal(rawMux);
      const muy = toReal(rawMuy);
      const sigx = toReal(rawSigx) || 1;
      const sigy = toReal(rawSigy) || 1;
      const rho = toReal(rawRho);

      const sx = Math.max(1e-6, sigx);
      const sy = Math.max(1e-6, sigy);
      const r = Math.max(-0.999, Math.min(0.999, rho));
      const zx = (x - mux) / sx;
      const zy = (y - muy) / sy;
      const q = (zx * zx - 2 * r * zx * zy + zy * zy) / (1 - r * r);
      const norm = 1 / (2 * Math.PI * sx * sy * Math.sqrt(1 - r * r));
      return norm * Math.exp(-0.5 * q);
    },
    normpdf: (rawX: any, rawMu = 0, rawSigma = 1) => {
      const x = toReal(rawX);
      const mu = toReal(rawMu);
      const sigma = toReal(rawSigma);
      const s = Math.max(1e-6, sigma);
      const z = (x - mu) / s;
      return (1 / (s * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * z * z);
    },
    bell: (rawX: any, rawY = 0, rawS = 1) => {
      const x = toReal(rawX);
      const y = toReal(rawY);
      const s = Math.max(1e-6, toReal(rawS) || 1);
      return Math.exp(-(x * x + y * y) / (2 * s * s));
    },
    cauchy: (rawX: any, rawX0 = 0, rawGammaVal = 1) => {
      const x = toReal(rawX);
      const x0 = toReal(rawX0);
      const g = Math.max(1e-6, toReal(rawGammaVal) || 1);
      const z = (x - x0) / g;
      return 1 / (Math.PI * g * (1 + z * z));
    },
    lorentzian: (rawX: any, rawX0 = 0, rawGammaVal = 1) => {
      const x = toReal(rawX);
      const x0 = toReal(rawX0);
      const g = Math.max(1e-6, toReal(rawGammaVal) || 1);
      const z = (x - x0) / g;
      return 1 / (Math.PI * g * (1 + z * z));
    },
    laplace: (rawX: any, rawMu = 0, rawB = 1) => {
      const x = toReal(rawX);
      const mu = toReal(rawMu);
      const scale = Math.max(1e-6, toReal(rawB) || 1);
      return (1 / (2 * scale)) * Math.exp(-Math.abs(x - mu) / scale);
    },
    exponential: (rawX: any, rawRate = 1) => {
      const x = toReal(rawX);
      if (x < 0) return 0;
      const lam = Math.max(1e-6, toReal(rawRate) || 1);
      return lam * Math.exp(-lam * x);
    },
    exppdf: (rawX: any, rawRate = 1) => {
      const x = toReal(rawX);
      if (x < 0) return 0;
      const lam = Math.max(1e-6, toReal(rawRate) || 1);
      return lam * Math.exp(-lam * x);
    },
    weibull: (rawX: any, rawK = 1, rawLambdaVal = 1) => {
      const x = toReal(rawX);
      if (x < 0) return 0;
      const kval = Math.max(1e-6, toReal(rawK) || 1);
      const lam = Math.max(1e-6, toReal(rawLambdaVal) || 1);
      return (kval / lam) * Math.pow(x / lam, kval - 1) * Math.exp(-Math.pow(x / lam, kval));
    },
    student_t: (rawX: any, rawNu = 1) => {
      const x = toReal(rawX);
      const nuVal = Math.max(0.1, toReal(rawNu) || 1);
      const gamma1 = gammaLanczos((nuVal + 1) / 2);
      const gamma2 = gammaLanczos(nuVal / 2);
      const factor = gamma1 / (Math.sqrt(nuVal * Math.PI) * gamma2);
      return factor * Math.pow(1 + (x * x) / nuVal, -(nuVal + 1) / 2);
    },
    logistic_pdf: (rawX: any, rawMu = 0, rawS = 1) => {
      const x = toReal(rawX);
      const mu = toReal(rawMu);
      const sVal = Math.max(1e-6, toReal(rawS) || 1);
      const z = (x - mu) / sVal;
      const expZ = Math.exp(-z);
      return expZ / (sVal * Math.pow(1 + expZ, 2));
    },
    maxwell: (rawV: any, rawA = 1) => {
      const v = toReal(rawV);
      if (v < 0) return 0;
      const aVal = Math.max(1e-6, toReal(rawA) || 1);
      return (
        Math.sqrt(2 / Math.PI) *
        ((v * v * Math.exp(-(v * v) / (2 * aVal * aVal))) / Math.pow(aVal, 3))
      );
    },

    // Coordinate & Geometry Utilities
    dist: (...rawCoords: any[]) => {
      const coords = rawCoords.map(toReal);
      let sum = 0;
      for (const c of coords) sum += c * c;
      return Math.sqrt(sum);
    },
    sqr: (x: any) => {
      const v = toReal(x);
      return v * v;
    },

    // Complex Helpers
    re: (z: any) => (typeof z === 'object' && z && 're' in z ? z.re : typeof z === 'number' ? z : 0),
    im: (z: any) => (typeof z === 'object' && z && 'im' in z ? z.im : 0),
    real: (z: any) => (typeof z === 'object' && z && 're' in z ? z.re : typeof z === 'number' ? z : 0),
    imag: (z: any) => (typeof z === 'object' && z && 'im' in z ? z.im : 0),
    arg: (z: any) => {
      if (typeof z === 'object' && z && 're' in z) return Math.atan2(z.im, z.re);
      if (typeof z === 'number') return z >= 0 ? 0 : Math.PI;
      return 0;
    },
    angle: (z: any) => {
      if (typeof z === 'object' && z && 're' in z) return Math.atan2(z.im, z.re);
      if (typeof z === 'number') return z >= 0 ? 0 : Math.PI;
      return 0;
    },
    phase: (z: any) => {
      if (typeof z === 'object' && z && 're' in z) return Math.atan2(z.im, z.re);
      if (typeof z === 'number') return z >= 0 ? 0 : Math.PI;
      return 0;
    },
    mod: (z: any) => {
      if (typeof z === 'object' && z && 're' in z) return Math.sqrt(z.re * z.re + z.im * z.im);
      if (typeof z === 'number') return Math.abs(z);
      return 0;
    },
    mag: (z: any) => {
      if (typeof z === 'object' && z && 're' in z) return Math.sqrt(z.re * z.re + z.im * z.im);
      if (typeof z === 'number') return Math.abs(z);
      return 0;
    },
  },
  { override: true }
);

export interface VectorField {
  P: string;
  Q: string;
  R: string;
}

export interface Constant {
  name: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  isAnimated?: boolean;
}

// -------------------------------------------------------------
// Ultimate Math Sanitizer & Auto-Detection Engine
// -------------------------------------------------------------
// Preprocesses raw human/LaTeX/multivariate math expressions into valid, executable mathjs syntax.
// Handles case-insensitivity, whitespace tolerance, implicit multiplication, complex numbers,
// powers, probability distributions, polynomials, and special calculus notations.
export const sanitizeExpression = (expr: string): string => {
  if (!expr || typeof expr !== 'string') return '0';
  let cleaned = expr.trim();
  if (!cleaned) return '0';

  // 1. Normalize case to lower while preserving standard syntax
  cleaned = cleaned.toLowerCase();

  // 2. Normalize Unicode symbols and LaTeX notation
  cleaned = cleaned
    .replace(/\\left\(/g, '(')
    .replace(/\\right\)/g, ')')
    .replace(/\\left\[/g, '(')
    .replace(/\\right\]/g, ')')
    .replace(/\\cdot/g, '*')
    .replace(/\\times/g, '*')
    .replace(/\\div/g, '/')
    .replace(/\\pi/g, 'pi')
    .replace(/\\theta/g, 'theta')
    .replace(/\\phi/g, 'phi')
    .replace(/\\mu/g, 'mu')
    .replace(/\\sigma/g, 'sigma')
    .replace(/\\lambda/g, 'lambda')
    .replace(/\\alpha/g, 'alpha')
    .replace(/\\beta/g, 'beta')
    .replace(/\\gamma/g, 'gamma')
    .replace(/\\rho/g, 'rho')
    .replace(/\\nu/g, 'nu')
    .replace(/\\omega/g, 'omega')
    .replace(/\\sin/g, 'sin')
    .replace(/\\cos/g, 'cos')
    .replace(/\\tan/g, 'tan')
    .replace(/\\sinh/g, 'sinh')
    .replace(/\\cosh/g, 'cosh')
    .replace(/\\tanh/g, 'tanh')
    .replace(/\\exp/g, 'exp')
    .replace(/\\ln/g, 'log')
    .replace(/\\log/g, 'log')
    .replace(/\\sqrt\{([^}]+)\}/g, 'sqrt($1)')
    .replace(/\\sqrt/g, 'sqrt')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '(($1)/($2))')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/–/g, '-')
    .replace(/π/g, 'pi')
    .replace(/∞/g, 'Infinity')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4');

  // 3. Absolute value notation |expr| -> abs(expr)
  cleaned = cleaned.replace(/\|([^|]+)\|/g, 'abs($1)');

  // 4. Power operators: Python style ** -> ^
  cleaned = cleaned.replace(/\*\*/g, '^');

  // 5. Trigonometric powers: sin^2(x) -> (sin(x))^2, cos^3(y) -> (cos(y))^3
  cleaned = cleaned.replace(
    /\b(sin|cos|tan|sec|csc|cot|sinh|cosh|tanh|asin|acos|atan)\s*\^\s*(\d+)\s*\(([^)]+)\)/g,
    '($1($3))^$2'
  );

  // 6. Common abbreviations and aliases
  cleaned = cleaned.replace(/\bln\s*\(/g, 'log(');
  cleaned = cleaned.replace(/\btg\s*\(/g, 'tan(');
  cleaned = cleaned.replace(/\bctg\s*\(/g, 'cot(');
  cleaned = cleaned.replace(/\barcsin\s*\(/g, 'asin(');
  cleaned = cleaned.replace(/\barccos\s*\(/g, 'acos(');
  cleaned = cleaned.replace(/\barctan\s*\(/g, 'atan(');
  cleaned = cleaned.replace(/\bsh\s*\(/g, 'sinh(');
  cleaned = cleaned.replace(/\bch\s*\(/g, 'cosh(');
  cleaned = cleaned.replace(/\bth\s*\(/g, 'tanh(');

  // 7. Natural exponential: e^(...) or e^x -> exp(...)
  cleaned = cleaned.replace(/\be\s*\^\s*\(([^)]+)\)/g, 'exp($1)');
  cleaned = cleaned.replace(/\be\s*\^\s*([a-zA-Z0-9_.]+)/g, 'exp($1)');

  // 8. Imaginary unit notation: convert 3j -> 3*i, (j) -> (i)
  cleaned = cleaned.replace(/(\d+)\s*j\b/g, '$1*i');
  cleaned = cleaned.replace(/(?<![a-zA-Z0-9_])j(?![a-zA-Z0-9_])/g, 'i');

  // 9. Safe Implicit Multiplication:
  // (a) Standalone number followed by letter: 2x -> 2*x, 3.5y -> 3.5*y, 3sin(x) -> 3*sin(x)
  // BUT do NOT match if digit is preceded by a letter (e.g. gaussian2d, j0, j1, log10, atan2)
  cleaned = cleaned.replace(/(?<![a-zA-Z_])(\d+(?:\.\d+)?)\s*([a-zA-Z])/g, '$1*$2');

  // (b) Standalone number followed by opening parenthesis: 2(x+1) -> 2*(x+1)
  // BUT do NOT match if digit is preceded by a letter (e.g. j0(x), j1(x), log10(x), atan2(y,x))
  cleaned = cleaned.replace(/(?<![a-zA-Z_])(\d+(?:\.\d+)?)\s*\(/g, '$1*(');

  // (c) Closing parenthesis followed by opening paren, digit, or variable: (x+1)(y+1) -> (x+1)*(y+1), )x -> )*x
  cleaned = cleaned.replace(/\)\s*([a-zA-Z0-9(])/g, ')*$1');

  // Known mathematical function list to distinguish from variables
  const knownFunctions = [
    'sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'asin', 'acos', 'atan', 'atan2',
    'sinh', 'cosh', 'tanh', 'sech', 'csch', 'coth', 'asinh', 'acosh', 'atanh',
    'exp', 'log', 'log10', 'log2', 'sqrt', 'cbrt', 'abs', 'sign', 'floor', 'ceil',
    'round', 'erf', 'erfc', 'gamma', 'lgamma', 'loggamma', 'sinc', 'sinc_rad', 'j0', 'j1',
    'besselj', 'besselj0', 'besselj1', 'hermite', 'legendre', 'chebyshev', 'qho', 'harmonic_oscillator',
    'sigmoid', 'softplus', 'relu', 'leaky_relu', 'elu', 'gelu', 'heaviside', 'step',
    'clamp', 'lse', 'logsumexp', 'normpdf', 'gaussian', 'gauss', 'gaussian2d', 'gauss2d',
    'bivariate_normal', 'bell', 'dist', 'sqr', 'cauchy', 'lorentzian', 'laplace', 'exponential',
    'exppdf', 'weibull', 'student_t', 'logistic_pdf', 'maxwell', 're', 'im', 'real', 'imag',
    'arg', 'angle', 'phase', 'mod', 'mag'
  ];

  // (d) Variable followed by function: e.g. xsin(y) -> x*sin(y), yexp(x) -> y*exp(x)
  for (const fn of knownFunctions) {
    const regex = new RegExp(`\\b([xyzuvtr])\\s*(${fn})\\b`, 'g');
    cleaned = cleaned.replace(regex, '$1*$2');
  }

  // (e) Consecutive single variables separated by space: x y -> x*y, x y z -> x*y*z
  cleaned = cleaned.replace(/\b([xyzuvtr])\s+([xyzuvtr])\b/g, '$1*$2');
  cleaned = cleaned.replace(/\b([xyzuvtr])\s+([xyzuvtr])\b/g, '$1*$2');

  // (f) Single variables x, y, z, u, v followed by opening paren: x(y+1) -> x*(y+1)
  // (r and t can also be functions in some contexts, but when followed by paren with expression without commas, treat safely)
  cleaned = cleaned.replace(/\b([xyzuv])\s*\(/g, '$1*(');

  // (g) Constant constants implicit multiplication: pi x -> pi*x, 2 pi -> 2*pi
  cleaned = cleaned.replace(/\b(pi)\s*([xyzuvtr(])/g, '$1*$2');

  return cleaned;
};

// -------------------------------------------------------------
// Detailed Scalar & Complex Evaluation Structure
// -------------------------------------------------------------
export interface ScalarEvaluation {
  val: number;        // Primary scalar height value based on selected component mode
  re: number;         // Real part
  im: number;         // Imaginary part
  abs: number;        // Modulus/Magnitude
  arg: number;        // Phase angle in [-pi, pi]
  isComplex: boolean; // Flag indicating if computation involved complex result
}

export type ComplexMode = 're' | 'im' | 'abs' | 'arg' | 'phase_color';

export type CompiledScalarFn = (
  scope: Record<string, number>,
  mode?: ComplexMode
) => ScalarEvaluation;

export interface CompilationResult<T> {
  fn: T | null;
  error: string | null;
}

// Compile a scalar expression with caching, complex number support, and error tolerance
const scalarCache = new Map<string, { compiled: any; error: string | null }>();

export const compileScalarSafe = (expr: string): CompilationResult<CompiledScalarFn> => {
  const sanitized = sanitizeExpression(expr);
  const cacheKey = sanitized;

  const makeEvalFunction = (compiled: any): CompiledScalarFn => {
    return (scope: Record<string, number>, mode: ComplexMode = 're'): ScalarEvaluation => {
      try {
        const xVal = scope.x ?? 0;
        const yVal = scope.y ?? 0;
        const zVal = scope.z ?? 0;
        const rVal = Math.sqrt(xVal * xVal + yVal * yVal);
        const thetaVal = Math.atan2(yVal, xVal || 1e-9);

        const fullScope = {
          i: math.complex(0, 1),
          j: math.complex(0, 1),
          e: Math.E,
          pi: Math.PI,
          PI: Math.PI,
          E: Math.E,
          r: rVal,
          theta: thetaVal,
          ...scope,
        };

        const res = compiled.evaluate(fullScope);

        let re = 0;
        let im = 0;
        let isComplex = false;

        if (typeof res === 'number') {
          if (!isNaN(res) && isFinite(res)) {
            re = res;
          }
        } else if (typeof res === 'object' && res !== null) {
          if ('re' in res && 'im' in res) {
            re = isNaN(res.re) || !isFinite(res.re) ? 0 : res.re;
            im = isNaN(res.im) || !isFinite(res.im) ? 0 : res.im;
            isComplex = Math.abs(im) > 1e-12;
          } else if ('value' in res && typeof res.value === 'number') {
            re = res.value;
          }
        } else if (typeof res === 'boolean') {
          re = res ? 1 : 0;
        }

        const abs = Math.sqrt(re * re + im * im);
        const arg = Math.atan2(im, re);

        let val = re;
        if (mode === 'im') val = im;
        else if (mode === 'abs') val = abs;
        else if (mode === 'arg') val = arg;
        else if (mode === 'phase_color') val = isComplex ? abs : re;

        return {
          val,
          re,
          im,
          abs,
          arg,
          isComplex,
        };
      } catch {
        return { val: 0, re: 0, im: 0, abs: 0, arg: 0, isComplex: false };
      }
    };
  };

  if (scalarCache.has(cacheKey)) {
    const cached = scalarCache.get(cacheKey)!;
    if (cached.error) {
      return { fn: null, error: cached.error };
    }
    return {
      fn: makeEvalFunction(cached.compiled),
      error: null,
    };
  }

  try {
    const node = math.parse(sanitized);
    const compiled = node.compile();

    // Test evaluation with safe defaults
    const testScope = {
      x: 1,
      y: 1,
      z: 1,
      u: 0.5,
      v: 0.5,
      t: 0.5,
      r: 1.414,
      theta: 0.785,
      phi: 0.615,
      a: 1.5,
      b: 1.0,
      c: 1.0,
      i: math.complex(0, 1),
      j: math.complex(0, 1),
      e: Math.E,
      pi: Math.PI,
      PI: Math.PI,
      E: Math.E,
    };
    compiled.evaluate(testScope);

    scalarCache.set(cacheKey, { compiled, error: null });
    return {
      fn: makeEvalFunction(compiled),
      error: null,
    };
  } catch (err: any) {
    const errorMsg = err?.message || 'Invalid mathematical expression';
    scalarCache.set(cacheKey, { compiled: null, error: errorMsg });
    return { fn: null, error: errorMsg };
  }
};

// -------------------------------------------------------------
// Vector Field Compilation & Evaluation
// -------------------------------------------------------------
export type CompiledVectorFn = (
  scope: Record<string, number>
) => [number, number, number];

export const compileVectorSafe = (field: VectorField): CompilationResult<CompiledVectorFn> => {
  const resP = compileScalarSafe(field.P || '0');
  const resQ = compileScalarSafe(field.Q || '0');
  const resR = compileScalarSafe(field.R || '0');

  if (resP.error || resQ.error || resR.error) {
    const error = resP.error || resQ.error || resR.error;
    return { fn: null, error };
  }

  const fnP = resP.fn || (() => ({ val: 0, re: 0, im: 0, abs: 0, arg: 0, isComplex: false }));
  const fnQ = resQ.fn || (() => ({ val: 0, re: 0, im: 0, abs: 0, arg: 0, isComplex: false }));
  const fnR = resR.fn || (() => ({ val: 0, re: 0, im: 0, abs: 0, arg: 0, isComplex: false }));

  return {
    fn: (scope: Record<string, number>) => [
      fnP(scope).val,
      fnQ(scope).val,
      fnR(scope).val,
    ],
    error: null,
  };
};

export const evaluateScalar = (
  expr: string,
  scope: Record<string, number>,
  mode: ComplexMode = 're'
): number => {
  const { fn } = compileScalarSafe(expr);
  if (!fn) return 0;
  return fn(scope, mode).val;
};

export const evaluateVector = (
  field: VectorField,
  scope: Record<string, number>
): [number, number, number] => {
  const { fn } = compileVectorSafe(field);
  if (!fn) return [0, 0, 0];
  return fn(scope);
};

// -------------------------------------------------------------
// Calculus Engine: Differentiation, Gradient, Curl, Divergence, Laplacian
// -------------------------------------------------------------

// Safe symbolic & numerical differentiation
export const differentiate = (expr: string, variable: string): string => {
  try {
    const sanitized = sanitizeExpression(expr);
    const d = math.derivative(sanitized, variable);
    return math.simplify(d).toString();
  } catch {
    try {
      return math.derivative(expr, variable).toString();
    } catch {
      return `0`;
    }
  }
};

// Gradient vector field: ∇f = [∂f/∂x, ∂f/∂y, ∂f/∂z]
export const calculateGradient = (expr: string): VectorField => {
  return {
    P: differentiate(expr, 'x'),
    Q: differentiate(expr, 'y'),
    R: differentiate(expr, 'z'),
  };
};

// Divergence: ∇·F = ∂P/∂x + ∂Q/∂y + ∂R/∂z
export const calculateDivergence = (field: VectorField): string => {
  const dPdx = differentiate(field.P || '0', 'x');
  const dQdy = differentiate(field.Q || '0', 'y');
  const dRdz = differentiate(field.R || '0', 'z');
  try {
    const combined = `(${dPdx}) + (${dQdy}) + (${dRdz})`;
    return math.simplify(combined).toString();
  } catch {
    return `(${dPdx}) + (${dQdy}) + (${dRdz})`;
  }
};

// Curl: ∇×F = [∂R/∂y - ∂Q/∂z, ∂P/∂z - ∂R/∂x, ∂Q/∂x - ∂P/∂y]
export const calculateCurl = (field: VectorField): VectorField => {
  const dRdy = differentiate(field.R || '0', 'y');
  const dQdz = differentiate(field.Q || '0', 'z');
  const dPdz = differentiate(field.P || '0', 'z');
  const dRdx = differentiate(field.R || '0', 'x');
  const dQdx = differentiate(field.Q || '0', 'x');
  const dPdy = differentiate(field.P || '0', 'y');

  const simplifySafe = (e: string) => {
    try {
      return math.simplify(e).toString();
    } catch {
      return e;
    }
  };

  return {
    P: simplifySafe(`(${dRdy}) - (${dQdz})`),
    Q: simplifySafe(`(${dPdz}) - (${dRdx})`),
    R: simplifySafe(`(${dQdx}) - (${dPdy})`),
  };
};

// Laplacian: ∇²f = ∂²f/∂x² + ∂²f/∂y² + ∂²f/∂z²
export const calculateLaplacian = (expr: string): string => {
  const d2fdx2 = differentiate(differentiate(expr, 'x'), 'x');
  const d2fdy2 = differentiate(differentiate(expr, 'y'), 'y');
  const d2fdz2 = differentiate(differentiate(expr, 'z'), 'z');
  try {
    return math.simplify(`(${d2fdx2}) + (${d2fdy2}) + (${d2fdz2})`).toString();
  } catch {
    return `(${d2fdx2}) + (${d2fdy2}) + (${d2fdz2})`;
  }
};

// -------------------------------------------------------------
// Numerical Integration Engine (Single, Double, Triple, Line, Flux)
// -------------------------------------------------------------

// 1D numerical integration (Simpson's adaptive rule)
export const integrate1D = (
  fn: (x: number) => number,
  a: number,
  b: number,
  steps = 100
): number => {
  if (a === b) return 0;
  const n = Math.max(10, steps % 2 === 0 ? steps : steps + 1);
  const h = (b - a) / n;
  let sum = fn(a) + fn(b);
  for (let i = 1; i < n; i++) {
    const x = a + i * h;
    sum += i % 2 === 0 ? 2 * fn(x) : 4 * fn(x);
  }
  return (sum * h) / 3;
};

// 2D numerical integration: ∬ f(x, y) dx dy
export const integrate2D = (
  fn: (x: number, y: number) => number,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  steps = 40
): number => {
  return integrate1D((x) => integrate1D((y) => fn(x, y), yMin, yMax, steps), xMin, xMax, steps);
};

// 3D numerical integration: ∭ f(x, y, z) dx dy dz
export const integrate3D = (
  fn: (x: number, y: number, z: number) => number,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  zMin: number,
  zMax: number,
  steps = 20
): number => {
  return integrate1D(
    (x) =>
      integrate1D(
        (y) => integrate1D((z) => fn(x, y, z), zMin, zMax, steps),
        yMin,
        yMax,
        steps
      ),
    xMin,
    xMax,
    steps
  );
};

// Line Integral: ∫_C F · dr = ∫ (P x' + Q y' + R z') dt
export const integrateLineIntegral = (
  fieldFn: (x: number, y: number, z: number) => [number, number, number],
  curveFn: (t: number) => [number, number, number],
  tMin: number,
  tMax: number,
  steps = 100
): { work: number; pathLength: number } => {
  const dt = (tMax - tMin) / steps;
  let work = 0;
  let pathLength = 0;

  for (let i = 0; i < steps; i++) {
    const t1 = tMin + i * dt;
    const t2 = t1 + dt;
    const tMid = 0.5 * (t1 + t2);

    const [x1, y1, z1] = curveFn(t1);
    const [x2, y2, z2] = curveFn(t2);

    const dx = x2 - x1;
    const dy = y2 - y1;
    const dz = z2 - z1;
    const ds = Math.sqrt(dx * dx + dy * dy + dz * dz);
    pathLength += ds;

    const [xMid, yMid, zMid] = curveFn(tMid);
    const [P, Q, R] = fieldFn(xMid, yMid, zMid);

    work += P * dx + Q * dy + R * dz;
  }

  return { work, pathLength };
};

// Flux Integral through horizontal plane z = z0: ∬ F · k̂ dA = ∬ R(x, y, z0) dx dy
export const calculateFluxThroughPlane = (
  fieldFn: (x: number, y: number, z: number) => [number, number, number],
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  z0: number,
  steps = 40
): number => {
  return integrate2D((x, y) => fieldFn(x, y, z0)[2], xMin, xMax, yMin, yMax, steps);
};

// -------------------------------------------------------------
// Vector Operations (Dot, Cross, Magnitude, Angle, Projection)
// -------------------------------------------------------------
export const vectorMagnitude = (v: [number, number, number]): number => {
  return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
};

export const vectorNormalize = (v: [number, number, number]): [number, number, number] => {
  const mag = vectorMagnitude(v);
  if (mag < 1e-12) return [0, 0, 0];
  return [v[0] / mag, v[1] / mag, v[2] / mag];
};

export const vectorDot = (
  a: [number, number, number],
  b: [number, number, number]
): number => {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
};

export const vectorCross = (
  a: [number, number, number],
  b: [number, number, number]
): [number, number, number] => {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
};

export const vectorAngleDegrees = (
  a: [number, number, number],
  b: [number, number, number]
): number => {
  const magA = vectorMagnitude(a);
  const magB = vectorMagnitude(b);
  if (magA < 1e-12 || magB < 1e-12) return 0;
  const cosTheta = Math.max(-1, Math.min(1, vectorDot(a, b) / (magA * magB)));
  return (Math.acos(cosTheta) * 180) / Math.PI;
};

export const vectorProject = (
  a: [number, number, number],
  b: [number, number, number]
): [number, number, number] => {
  const magB = vectorMagnitude(b);
  if (magB < 1e-12) return [0, 0, 0];
  const scalar = vectorDot(a, b) / (magB * magB);
  return [b[0] * scalar, b[1] * scalar, b[2] * scalar];
};

// -------------------------------------------------------------
// Streamline Tracing Engine (RK4 Numerical Integration)
// -------------------------------------------------------------
export const traceStreamline = (
  fieldFn: (x: number, y: number, z: number) => [number, number, number],
  seed: [number, number, number],
  stepSize = 0.1,
  steps = 60,
  bounds: [number, number] = [-10, 10]
): [number, number, number][] => {
  const points: [number, number, number][] = [seed];
  let [cx, cy, cz] = seed;
  const [bMin, bMax] = bounds;

  for (let i = 0; i < steps; i++) {
    const [vx1, vy1, vz1] = fieldFn(cx, cy, cz);
    const mag1 = Math.sqrt(vx1 * vx1 + vy1 * vy1 + vz1 * vz1);
    if (mag1 < 1e-6 || isNaN(mag1) || !isFinite(mag1)) break;

    const dx1 = (vx1 / mag1) * stepSize;
    const dy1 = (vy1 / mag1) * stepSize;
    const dz1 = (vz1 / mag1) * stepSize;

    const [vx2, vy2, vz2] = fieldFn(cx + 0.5 * dx1, cy + 0.5 * dy1, cz + 0.5 * dz1);
    const mag2 = Math.sqrt(vx2 * vx2 + vy2 * vy2 + vz2 * vz2);
    const dx2 = mag2 > 1e-6 ? (vx2 / mag2) * stepSize : dx1;
    const dy2 = mag2 > 1e-6 ? (vy2 / mag2) * stepSize : dy1;
    const dz2 = mag2 > 1e-6 ? (vz2 / mag2) * stepSize : dz1;

    cx += dx2;
    cy += dy2;
    cz += dz2;

    if (cx < bMin || cx > bMax || cy < bMin || cy > bMax || cz < bMin || cz > bMax) {
      break;
    }

    points.push([cx, cy, cz]);
  }

  return points;
};


