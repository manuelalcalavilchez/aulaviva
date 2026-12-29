import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  HelpCircle,
  RotateCcw,
  Triangle,
  AlertTriangle,
  XCircle,
} from 'lucide-react';

export type LabTab = 'triangle' | 'extractor' | 'roots' | 'changebase';

interface MathLabProps {
  initialTab?: LabTab;
}

const SUPERSCRIPTS: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '-': '⁻',
};

const SUBSCRIPTS: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
};

function toSup(n: number | string): string {
  return String(n)
    .split('')
    .map((c) => SUPERSCRIPTS[c] || c)
    .join('');
}

function toSub(n: number | string): string {
  return String(n)
    .split('')
    .map((c) => SUBSCRIPTS[c] || c)
    .join('');
}

function formatPowerValue(base: number, exp: number): string {
  if (exp >= 0) return Math.pow(base, exp).toLocaleString('es-ES');
  const denom = Math.pow(base, Math.abs(exp));
  const dec = 1 / denom;
  if (base === 10) return dec.toString().replace('.', ',');
  return `1/${denom}`;
}

function primeFactorize(num: number): { prime: number; exp: number }[] {
  let n = Math.max(2, Math.min(100000, Math.floor(num)));
  const factors: { prime: number; exp: number }[] = [];
  for (let d = 2; d * d <= n; d++) {
    let count = 0;
    while (n % d === 0) {
      n = Math.floor(n / d);
      count++;
    }
    if (count > 0) factors.push({ prime: d, exp: count });
  }
  if (n > 1) factors.push({ prime: n, exp: 1 });
  return factors;
}

export default function MathLab({ initialTab = 'triangle' }: MathLabProps) {
  const [activeTab, setActiveTab] = useState<LabTab>(initialTab);

  // Triangle state
  const [base, setBase] = useState(2);
  const [exp, setExp] = useState(3);
  const [focusCorner, setFocusCorner] = useState<'power' | 'root' | 'log'>('power');

  // Factor extractor state
  const [radicand, setRadicand] = useState(72);
  const [radIndex, setRadIndex] = useState(2);

  // Roots detector state
  const [signMode, setSignMode] = useState<'positive' | 'zero' | 'negative'>('positive');
  const [indexParity, setIndexParity] = useState<'even' | 'odd'>('even');

  // Change of base & trap state
  const [cbBase, setCbBase] = useState(5);
  const [cbValue, setCbValue] = useState(20);
  const [trapB, setTrapB] = useState(10);
  const [trapC, setTrapC] = useState(10);

  const powerDisplay = useMemo(() => formatPowerValue(base, exp), [base, exp]);
  const rootPrefix = exp === 2 ? '√' : exp > 2 ? `${toSup(exp)}√` : `^(${exp})√`;

  const extracted = useMemo(() => {
    const factors = primeFactorize(radicand);
    let outside = 1;
    let inside = 1;
    const details = factors.map(({ prime, exp: e }) => {
      const q = Math.floor(e / radIndex);
      const r = e % radIndex;
      outside *= Math.pow(prime, q);
      inside *= Math.pow(prime, r);
      return { prime, exp: e, quotient: q, remainder: r };
    });
    return { factors, details, outside, inside };
  }, [radicand, radIndex]);

  const cbLogBase = Math.log10(cbBase);
  const cbLogVal = Math.log10(cbValue);
  const cbResult = cbLogVal / cbLogBase;

  const trapSumLog = Math.log10(trapB + trapC);
  const trapLogSum = Math.log10(trapB) + Math.log10(trapC);
  const maxTrapVal = Math.max(trapSumLog, trapLogSum, 0.1);

  const rootDiagnosis = useMemo(() => {
    if (signMode === 'zero') {
      return {
        count: '1 raíz real: 0',
        tone: 'emerald' as const,
        label: 'Única',
        example: indexParity === 'even' ? '√0 = 0' : '³√0 = 0',
        explanation: 'El cero siempre tiene exactamente una raíz real, sea cual sea el índice.',
      };
    }
    if (signMode === 'positive' && indexParity === 'even') {
      return {
        count: 'Raíz principal positiva (la ecuación tiene 2 soluciones ±)',
        tone: 'sky' as const,
        label: 'Dos raíces',
        example: '⁴√256 = 4 (x⁴ = 256 → x = ±4)',
        explanation: 'El símbolo de raíz denota la raíz principal positiva. Tanto (+4)⁴ como (-4)⁴ dan 256, por eso la ecuación x⁴ = 256 tiene dos soluciones: x = ±4.',
      };
    }
    if (signMode === 'positive' && indexParity === 'odd') {
      return {
        count: '1 raíz real positiva',
        tone: 'emerald' as const,
        label: 'Una positiva',
        example: '³√125 = 5',
        explanation: 'Un número positivo elevado a exponente impar siempre es positivo.',
      };
    }
    if (signMode === 'negative' && indexParity === 'odd') {
      return {
        count: '1 raíz real negativa',
        tone: 'amber' as const,
        label: 'Una negativa',
        example: '³√-8 = -2',
        explanation: 'El índice impar sí deja pasar el signo negativo: (-2)³ = -8.',
      };
    }
    return {
      count: 'Ninguna raíz real',
      tone: 'red' as const,
      label: 'No existe en ℝ',
      example: '⁴√-81 ∉ ℝ',
      explanation: 'Ningún número real elevado a un exponente par puede dar un resultado negativo.',
    };
  }, [signMode, indexParity]);

  const tabs: { id: LabTab; label: string }[] = [
    { id: 'triangle', label: 'Triángulo mágico' },
    { id: 'extractor', label: 'Extractor de factores' },
    { id: 'roots', label: 'Detector de raíces' },
    { id: 'changebase', label: 'Cambio de base' },
  ];

  return (
    <div className="space-y-6">
      {/* Intro & Segmented Selector */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-blue-700 mb-1">Laboratorio interactivo</p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Entiende las reglas jugando con ellas
          </h1>
          <p className="mt-2 text-base text-slate-600">
            Mueve los controles en directo para entender cada concepto antes de escribir en papel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1 self-start lg:self-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: MAGIC TRIANGLE */}
      {activeTab === 'triangle' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 sandbox-grid rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <Triangle className="h-4 w-4 text-blue-700" />
                <span>Pulsa cada vértice para cambiar la pregunta</span>
              </div>
              <span className="math-expr text-xs text-slate-500">
                a = {base} · c = {exp}
              </span>
            </div>

            <div className="relative mx-auto w-full max-w-md py-4">
              <svg
                viewBox="0 0 420 310"
                className="w-full h-auto overflow-visible"
                role="img"
                aria-label="Triángulo entre potencia, radical y logaritmo"
              >
                {/* Triangle connecting lines */}
                <polygon
                  points="210,48 68,256 352,256"
                  fill="rgba(29, 78, 216, 0.04)"
                  stroke="#CBD5E1"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                {/* Highlighted edges */}
                <line
                  x1="210"
                  y1="48"
                  x2="68"
                  y2="256"
                  stroke={focusCorner === 'power' || focusCorner === 'root' ? '#1D4ED8' : '#CBD5E1'}
                  strokeWidth={focusCorner === 'power' || focusCorner === 'root' ? '3' : '2'}
                />
                <line
                  x1="210"
                  y1="48"
                  x2="352"
                  y2="256"
                  stroke={focusCorner === 'power' || focusCorner === 'log' ? '#1D4ED8' : '#CBD5E1'}
                  strokeWidth={focusCorner === 'power' || focusCorner === 'log' ? '3' : '2'}
                />
                <line
                  x1="68"
                  y1="256"
                  x2="352"
                  y2="256"
                  stroke={focusCorner === 'root' || focusCorner === 'log' ? '#0284C7' : '#CBD5E1'}
                  strokeWidth={focusCorner === 'root' || focusCorner === 'log' ? '3' : '2'}
                />

                {/* Center summary label */}
                <text
                  x="210"
                  y="188"
                  textAnchor="middle"
                  className="fill-slate-500 text-xs font-medium"
                >
                  La misma relación
                </text>
                <text
                  x="210"
                  y="208"
                  textAnchor="middle"
                  className="fill-slate-800 math-expr text-sm font-semibold"
                >
                  ({base}, {exp}, {powerDisplay})
                </text>

                {/* Top Corner: Power */}
                <g
                  onClick={() => setFocusCorner('power')}
                  className="cursor-pointer transition-transform hover:opacity-95"
                >
                  <rect
                    x="130"
                    y="12"
                    width="160"
                    height="62"
                    rx="12"
                    fill={focusCorner === 'power' ? '#1D4ED8' : '#FFFFFF'}
                    stroke={focusCorner === 'power' ? '#1D4ED8' : '#CBD5E1'}
                    strokeWidth="2"
                  />
                  <text
                    x="210"
                    y="34"
                    textAnchor="middle"
                    className={`text-[11px] font-medium ${
                      focusCorner === 'power' ? 'fill-blue-100' : 'fill-slate-500'
                    }`}
                  >
                    POTENCIA
                  </text>
                  <text
                    x="210"
                    y="58"
                    textAnchor="middle"
                    className={`math-expr text-lg font-semibold ${
                      focusCorner === 'power' ? 'fill-white' : 'fill-slate-900'
                    }`}
                  >
                    {base}{toSup(exp)} = {powerDisplay}
                  </text>
                </g>

                {/* Bottom Left Corner: Radical */}
                <g
                  onClick={() => setFocusCorner('root')}
                  className="cursor-pointer transition-transform hover:opacity-95"
                >
                  <rect
                    x="4"
                    y="228"
                    width="166"
                    height="64"
                    rx="12"
                    fill={focusCorner === 'root' ? '#0284C7' : '#FFFFFF'}
                    stroke={focusCorner === 'root' ? '#0284C7' : '#CBD5E1'}
                    strokeWidth="2"
                  />
                  <text
                    x="87"
                    y="250"
                    textAnchor="middle"
                    className={`text-[11px] font-medium ${
                      focusCorner === 'root' ? 'fill-sky-100' : 'fill-slate-500'
                    }`}
                  >
                    RADICAL
                  </text>
                  <text
                    x="87"
                    y="275"
                    textAnchor="middle"
                    className={`math-expr text-base font-semibold ${
                      focusCorner === 'root' ? 'fill-white' : 'fill-slate-900'
                    }`}
                  >
                    {exp > 1 ? `${rootPrefix}${powerDisplay} = ${base}` : `(${powerDisplay})¹/${exp < 0 ? `(${exp})` : exp} = ${base}`}
                  </text>
                </g>

                {/* Bottom Right Corner: Logarithm */}
                <g
                  onClick={() => setFocusCorner('log')}
                  className="cursor-pointer transition-transform hover:opacity-95"
                >
                  <rect
                    x="250"
                    y="228"
                    width="166"
                    height="64"
                    rx="12"
                    fill={focusCorner === 'log' ? '#059669' : '#FFFFFF'}
                    stroke={focusCorner === 'log' ? '#059669' : '#CBD5E1'}
                    strokeWidth="2"
                  />
                  <text
                    x="333"
                    y="250"
                    textAnchor="middle"
                    className={`text-[11px] font-medium ${
                      focusCorner === 'log' ? 'fill-emerald-100' : 'fill-slate-500'
                    }`}
                  >
                    LOGARITMO
                  </text>
                  <text
                    x="333"
                    y="275"
                    textAnchor="middle"
                    className={`math-expr text-base font-semibold ${
                      focusCorner === 'log' ? 'fill-white' : 'fill-slate-900'
                    }`}
                  >
                    log{toSub(base)}({powerDisplay}) = {exp}
                  </text>
                </g>
              </svg>
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-sm text-slate-700">
              {focusCorner === 'power' && (
                <span>
                  <strong className="text-blue-700">La potencia pregunta por el resultado:</strong>{' '}
                  ¿Cuánto da multiplicar {base} por sí mismo {Math.abs(exp)} veces
                  {exp < 0 ? ' (y hacer la inversa)' : ''}? Respuesta: <strong className="math-expr">{powerDisplay}</strong>.
                </span>
              )}
              {focusCorner === 'root' && (
                <span>
                  <strong className="text-sky-700">El radical pregunta por la base:</strong>{' '}
                  {exp > 1
                    ? `¿Qué número elevado a ${exp} da ${powerDisplay}? Respuesta: ${base}.`
                    : 'Las raíces clásicas usan índices enteros positivos (n ≥ 2). Prueba subir el exponente a 2 o más.'}
                </span>
              )}
              {focusCorner === 'log' && (
                <span>
                  <strong className="text-emerald-700">El logaritmo pregunta por el exponente:</strong>{' '}
                  ¿A qué exponente elevo <strong className="math-expr">{base}</strong> para obtener{' '}
                  <strong className="math-expr">{powerDisplay}</strong>? Respuesta:{' '}
                  <strong className="math-expr">{exp}</strong>.
                </span>
              )}
            </div>
          </div>

          {/* Control Deck */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-6">
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Ajusta los valores</h2>
                <p className="text-sm text-slate-600 mt-1">
                  Prueba exponentes negativos para entender por qué los logaritmos también dan resultados negativos.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="base-slider" className="font-medium text-slate-700">
                    Base (a)
                  </label>
                  <span className="math-expr font-semibold text-slate-900">{base}</span>
                </div>
                <input
                  id="base-slider"
                  type="range"
                  min={2}
                  max={10}
                  step={1}
                  value={base}
                  onChange={(e) => setBase(Number(e.target.value))}
                  className="w-full accent-blue-700 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 math-expr">
                  <span>2</span>
                  <span>6</span>
                  <span>10</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="exp-slider" className="font-medium text-slate-700">
                    Exponente (c)
                  </label>
                  <span className="math-expr font-semibold text-slate-900">{exp}</span>
                </div>
                <input
                  id="exp-slider"
                  type="range"
                  min={-3}
                  max={5}
                  step={1}
                  value={exp}
                  onChange={(e) => setExp(Number(e.target.value))}
                  className="w-full accent-blue-700 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 math-expr">
                  <span>-3</span>
                  <span>0</span>
                  <span>+5</span>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 mb-2">
                  Ejemplos del temario
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: '2³ = 8', b: 2, e: 3 },
                    { label: '2⁵ = 32', b: 2, e: 5 },
                    { label: '3⁴ = 81', b: 3, e: 4 },
                    { label: '3⁻² = 1/9', b: 3, e: -2 },
                    { label: '10⁻² = 0,01', b: 10, e: -2 },
                    { label: '5³ = 125', b: 5, e: 3 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      onClick={() => {
                        setBase(preset.b);
                        setExp(preset.e);
                      }}
                      className={`math-expr rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        base === preset.b && exp === preset.e
                          ? 'border-blue-700 bg-blue-50 text-blue-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 flex items-center justify-between text-xs text-slate-500">
              <span>Comprobación mental:</span>
              <span className="math-expr font-medium text-slate-800">
                {base}{toSup(exp)} = {powerDisplay}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FACTOR EXTRACTOR */}
      {activeTab === 'extractor' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 sandbox-grid rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <FlaskConical className="h-4 w-4 text-blue-700" />
                <span>«Cociente sale fuera · Resto se queda dentro»</span>
              </div>
              <span className="math-expr text-sm font-semibold text-slate-900">
                {radIndex === 2 ? `√${radicand}` : `${toSup(radIndex)}√${radicand}`}
              </span>
            </div>

            {/* Visual Prime Factorization Breakdown */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                <span>1. Factorización:</span>
                <span className="math-expr font-semibold text-slate-900">
                  {radicand} ={' '}
                  {extracted.factors.map((f) => `${f.prime}${f.exp > 1 ? toSup(f.exp) : ''}`).join(' · ')}
                </span>
              </div>

              <div className="space-y-3">
                {extracted.details.map((d) => {
                  const groups = Array.from({ length: d.quotient });
                  const leftover = Array.from({ length: d.remainder });
                  return (
                    <div
                      key={d.prime}
                      className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span className="math-expr font-semibold text-slate-900">
                          Factor {d.prime}{toSup(d.exp)}
                        </span>
                        <span className="math-expr text-xs text-slate-600">
                          {d.exp} ÷ {radIndex} = <strong className="text-emerald-700">{d.quotient} sale</strong> ·{' '}
                          <strong className="text-amber-700">{d.remainder} se queda</strong>
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        {groups.map((_, idx) => (
                          <div
                            key={`g-${idx}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5"
                          >
                            <span className="text-[11px] font-medium text-emerald-700 mr-1">
                              Sale {d.prime}
                            </span>
                            {Array.from({ length: radIndex }).map((__, j) => (
                              <span
                                key={j}
                                className="math-expr inline-flex h-6 w-6 items-center justify-center rounded bg-emerald-600 text-xs font-semibold text-white"
                              >
                                {d.prime}
                              </span>
                            ))}
                          </div>
                        ))}
                        {leftover.length > 0 && (
                          <div className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5">
                            <span className="text-[11px] font-medium text-amber-800 mr-1">
                              Dentro
                            </span>
                            {leftover.map((_, idx) => (
                              <span
                                key={idx}
                                className="math-expr inline-flex h-6 w-6 items-center justify-center rounded bg-amber-500 text-xs font-semibold text-white"
                              >
                                {d.prime}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Final simplified result */}
            <div className="rounded-xl bg-slate-900 px-5 py-4 text-white flex flex-wrap items-center justify-between gap-4">
              <div className="text-sm text-slate-300">Resultado simplificado</div>
              <div className="math-expr text-2xl font-semibold tracking-tight">
                {radIndex === 2 ? `√${radicand}` : `${toSup(radIndex)}√${radicand}`} ={' '}
                {extracted.inside === 1
                  ? `${extracted.outside}`
                  : `${extracted.outside > 1 ? `${extracted.outside} · ` : ''}${
                      radIndex === 2 ? '√' : `${toSup(radIndex)}√`
                    }${extracted.inside}`}
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Prueba cualquier radical</h2>
              <p className="text-sm text-slate-600 mt-1">
                Escribe un número o elige uno de los ejercicios 36, 38 y 40 del libro.
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="radicand-input" className="text-sm font-medium text-slate-700 block">
                Radicando (número dentro, de 2 a 10000)
              </label>
              <input
                id="radicand-input"
                type="number"
                min={2}
                max={10000}
                value={radicand}
                onChange={(e) => {
                  const val = Math.max(2, Math.min(10000, Number(e.target.value) || 2));
                  setRadicand(val);
                }}
                className="math-expr w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base font-semibold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="space-y-2">
              <span className="text-sm font-medium text-slate-700 block">Índice de la raíz (n)</span>
              <div className="grid grid-cols-4 gap-2">
                {[2, 3, 4, 5].map((idx) => (
                  <button
                    key={idx}
                    onClick={() => setRadIndex(idx)}
                    className={`math-expr rounded-lg border py-2 text-sm font-semibold transition-colors cursor-pointer ${
                      radIndex === idx
                        ? 'border-blue-700 bg-blue-700 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    n = {idx}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500 mb-2">Ejercicios del temario</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: '√72', val: 72, idx: 2 },
                  { label: '√108', val: 108, idx: 2 },
                  { label: '√50', val: 50, idx: 2 },
                  { label: '√98', val: 98, idx: 2 },
                  { label: '³√320', val: 320, idx: 3 },
                  { label: '³√3888', val: 3888, idx: 3 },
                  { label: '⁴√5103', val: 5103, idx: 4 },
                  { label: '√6300', val: 6300, idx: 2 },
                ].map((p) => (
                  <button
                    key={p.label}
                    onClick={() => {
                      setRadicand(p.val);
                      setRadIndex(p.idx);
                    }}
                    className={`math-expr rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      radicand === p.val && radIndex === p.idx
                        ? 'border-blue-700 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ROOTS DETECTOR */}
      {activeTab === 'roots' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 sandbox-grid rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-slate-700">Diagnóstico de raíces reales</span>
              <span className="math-expr text-xs text-slate-500">
                Índice {indexParity === 'even' ? 'par' : 'impar'} · Radicando{' '}
                {signMode === 'positive' ? '> 0' : signMode === 'zero' ? '= 0' : '< 0'}
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2">
                {rootDiagnosis.tone === 'red' ? (
                  <XCircle className="h-5 w-5 text-red-600 shrink-0" />
                ) : rootDiagnosis.tone === 'amber' ? (
                  <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
                ) : (
                  <CheckCircle2
                    className={`h-5 w-5 shrink-0 ${
                      rootDiagnosis.tone === 'emerald' ? 'text-emerald-600' : 'text-sky-600'
                    }`}
                  />
                )}
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  {rootDiagnosis.label}
                </span>
              </div>

              <div className="text-2xl font-bold text-slate-900">{rootDiagnosis.count}</div>
              <div className="math-expr text-xl font-semibold text-blue-700">
                {rootDiagnosis.example}
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{rootDiagnosis.explanation}</p>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700">
              <strong className="text-slate-900">Regla:</strong> Cuando se escribe{' '}
              <span className="math-expr font-semibold">√9</span> es la raíz principal positiva (3), y √(x²) = |x|. El símbolo{' '}
              <span className="math-expr font-semibold">±</span> aparece al resolver{' '}
              <span className="math-expr font-semibold">x² = 9</span>.
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Combina signo e índice</h2>
              <p className="text-sm text-slate-600 mt-1">
                Cambia las dos variables para cubrir los cinco casos de signo e índice.
              </p>
            </div>

            <div className="space-y-2">
              <span className="text-sm font-medium text-slate-700 block">Signo del radicando (a)</span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'positive' as const, label: 'Positivo (+)' },
                  { id: 'zero' as const, label: 'Cero (0)' },
                  { id: 'negative' as const, label: 'Negativo (−)' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setSignMode(opt.id)}
                    className={`rounded-lg border py-2.5 px-2 text-xs font-medium transition-colors cursor-pointer ${
                      signMode === opt.id
                        ? 'border-blue-700 bg-blue-700 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-sm font-medium text-slate-700 block">Paridad del índice (n)</span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'even' as const, label: 'Par (2, 4, 6...)' },
                  { id: 'odd' as const, label: 'Impar (3, 5, 7...)' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setIndexParity(opt.id)}
                    className={`rounded-lg border py-2.5 px-3 text-sm font-medium transition-colors cursor-pointer ${
                      indexParity === opt.id
                        ? 'border-blue-700 bg-blue-700 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => {
                setSignMode('negative');
                setIndexParity('even');
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <HelpCircle className="h-4 w-4" />
              Probar el caso prohibido (⁴√-81)
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: CHANGE OF BASE & SUM TRAP */}
      {activeTab === 'changebase' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <div>
              <p className="text-xs font-medium text-blue-700 mb-1">Cambio de base</p>
              <h2 className="text-xl font-semibold text-slate-900 math-expr">
                log{toSub(cbBase)}({cbValue}) = log {cbValue} / log {cbBase}
              </h2>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <label htmlFor="cb-base" className="font-medium text-slate-700">Base (a)</label>
                  <span className="math-expr font-semibold text-slate-900">{cbBase}</span>
                </div>
                <input
                  id="cb-base"
                  type="range"
                  min={2}
                  max={12}
                  value={cbBase}
                  onChange={(e) => setCbBase(Number(e.target.value))}
                  className="w-full accent-blue-700 cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <label htmlFor="cb-val" className="font-medium text-slate-700">Número (b)</label>
                  <span className="math-expr font-semibold text-slate-900">{cbValue}</span>
                </div>
                <input
                  id="cb-val"
                  type="range"
                  min={2}
                  max={100}
                  value={cbValue}
                  onChange={(e) => setCbValue(Number(e.target.value))}
                  className="w-full accent-blue-700 cursor-pointer"
                />
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 math-expr text-sm">
              <div className="flex justify-between text-slate-600">
                <span>log {cbValue}</span>
                <span>{cbLogVal.toFixed(3).replace('.', ',')}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>log {cbBase}</span>
                <span>{cbLogBase.toFixed(3).replace('.', ',')}</span>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between text-base font-semibold text-blue-700">
                <span>Resultado</span>
                <span>≈ {cbResult.toFixed(3).replace('.', ',')}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => { setCbBase(5); setCbValue(20); }}
                className="math-expr rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Ejercicio 19: log₅ 20
              </button>
              <button
                onClick={() => { setCbBase(4); setCbValue(12); }}
                className="math-expr rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Ejemplo: log₄ 12
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-amber-700 mb-1">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Error clásico de examen</span>
              </div>
              <h2 className="text-xl font-semibold text-slate-900">
                Por qué log(b + c) ≠ log b + log c
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <label htmlFor="trap-b" className="font-medium text-slate-700">b</label>
                  <span className="math-expr font-semibold text-slate-900">{trapB}</span>
                </div>
                <input
                  id="trap-b"
                  type="range"
                  min={2}
                  max={50}
                  value={trapB}
                  onChange={(e) => setTrapB(Number(e.target.value))}
                  className="w-full accent-slate-700 cursor-pointer"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <label htmlFor="trap-c" className="font-medium text-slate-700">c</label>
                  <span className="math-expr font-semibold text-slate-900">{trapC}</span>
                </div>
                <input
                  id="trap-c"
                  type="range"
                  min={2}
                  max={50}
                  value={trapC}
                  onChange={(e) => setTrapC(Number(e.target.value))}
                  className="w-full accent-slate-700 cursor-pointer"
                />
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800 math-expr">
                    log({trapB} + {trapC}) = log {trapB + trapC}
                  </span>
                  <span className="math-expr font-semibold text-emerald-700">
                    {trapSumLog.toFixed(3).replace('.', ',')} (real)
                  </span>
                </div>
                <div className="h-3.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-200"
                    style={{ width: `${Math.min(100, (trapSumLog / maxTrapVal) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800 math-expr">
                    log {trapB} + log {trapC}
                  </span>
                  <span className="math-expr font-semibold text-red-600">
                    {trapLogSum.toFixed(3).replace('.', ',')} (distinto)
                  </span>
                </div>
                <div className="h-3.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-red-500 transition-all duration-200"
                    style={{ width: `${Math.min(100, (trapLogSum / maxTrapVal) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900 flex items-start justify-between gap-3">
              <span>
                Lo que sí vale <span className="math-expr font-semibold">{trapLogSum.toFixed(3).replace('.', ',')}</span> es{' '}
                <span className="math-expr font-semibold">log({trapB} · {trapC}) = log {trapB * trapC}</span>.
              </span>
              <button
                onClick={() => { setTrapB(10); setTrapC(10); }}
                className="shrink-0 text-amber-800 hover:text-amber-950 cursor-pointer"
                title="Restablecer ejemplo 10 + 10"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ArrowRight className="h-3.5 w-3.5" />
              <span>Contraejemplo directo: log(10+10) ≈ 1,30 ≠ 2.</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
