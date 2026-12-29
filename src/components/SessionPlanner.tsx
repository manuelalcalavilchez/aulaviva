import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Pause,
  Play,
  Printer,
  RotateCcw,
} from 'lucide-react';
import type { Syllabus, SyllabusProgress } from '../types';

interface SessionPlannerProps {
  syllabus: Syllabus;
  progress: SyllabusProgress;
  onTogglePlanStep: (stepId: string) => void;
  onToggleTip: (tipKey: string) => void;
  onToggleHomework: (hwKey: string) => void;
}

function formatTimer(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function SessionPlanner({
  syllabus,
  progress,
  onTogglePlanStep,
  onToggleTip,
  onToggleHomework,
}: SessionPlannerProps) {
  const [planMode, setPlanMode] = useState<'full' | 'express'>('full');
  const [running, setRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const visibleSteps =
    planMode === 'express'
      ? syllabus.sessionPlan.filter((s) => s.mode === 'express')
      : syllabus.sessionPlan;

  // En modo exprés los tramos se renumeran seguidos y suman 60 min exactos
  // (el último paso absorbe el tiempo restante).
  const expressRanges = new Map<string, string>();
  if (planMode === 'express') {
    let acc = 0;
    visibleSteps.forEach((step, i) => {
      const dur =
        i === visibleSteps.length - 1
          ? Math.max(60 - acc, step.durationMin)
          : step.durationMin;
      expressRanges.set(step.id, `${acc}–${acc + dur} min`);
      acc += dur;
    });
  }

  const doneCount = visibleSteps.filter((s) =>
    progress.checkedPlanSteps.includes(s.id)
  ).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-blue-700 mb-1">
            Plan de clase · {syllabus.title}
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Guía en vivo para la sesión
          </h1>
          {syllabus.sessionMeta && (
            <p className="mt-2 text-sm text-slate-600">{syllabus.sessionMeta}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 no-print">
          <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
            <button
              onClick={() => setPlanMode('full')}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                planMode === 'full' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Completa (90–120 min)
            </button>
            <button
              onClick={() => setPlanMode('express')}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                planMode === 'express' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Exprés (60 min)
            </button>
          </div>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            Imprimir
          </button>
        </div>
      </div>

      {/* Live Stopwatch Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="space-y-0.5">
          <div className="text-xs font-medium text-slate-500">Cronómetro de sesión</div>
          <div className="math-expr text-3xl font-bold text-slate-900">
            {formatTimer(elapsedSec)}
          </div>
        </div>

        <div className="text-sm text-slate-600 math-expr">
          Completado: <strong className="text-slate-900">{doneCount} / {visibleSteps.length}</strong> pasos
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setRunning((r) => !r)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white transition-colors cursor-pointer ${
              running ? 'bg-amber-600 hover:bg-amber-700' : 'bg-blue-700 hover:bg-blue-800'
            }`}
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {running ? 'Pausar' : 'Iniciar clase'}
          </button>
          <button
            onClick={() => {
              setRunning(false);
              setElapsedSec(0);
            }}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
            title="Reiniciar cronómetro"
            aria-label="Reiniciar cronómetro"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Timeline */}
        <section className="lg:col-span-7 space-y-4">
          <h2 className="text-xl font-semibold text-slate-900">
            {planMode === 'express'
              ? 'Ruta exprés (60 minutos): bloques clave'
              : 'Escaleta recomendada paso a paso'}
          </h2>
          {planMode === 'express' && (
            <p className="text-sm text-slate-600">
              Se centra en los bloques 1, 2, 6 y 7, y deja las operaciones combinadas para la siguiente clase.
            </p>
          )}
          <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
            {(visibleSteps.length > 0 ? visibleSteps : syllabus.sessionPlan).map((step) => {
              const checked = progress.checkedPlanSteps.includes(step.id);
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => onTogglePlanStep(step.id)}
                  className="w-full px-5 py-4 flex items-start gap-3.5 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  {checked ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="h-5 w-5 text-slate-300 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 flex flex-wrap items-baseline justify-between gap-2">
                    <span
                      className={`text-sm font-medium ${
                        checked ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {step.activity}
                    </span>
                    <span className="math-expr text-xs text-slate-500 whitespace-nowrap">
                      {planMode === 'express' ? expressRanges.get(step.id) ?? step.timeRange : step.timeRange}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Tips, Homework, Materials */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">Cómo darla bien</h2>
            <div className="space-y-2.5">
              {syllabus.teachingTips.map((tip, idx) => {
                const key = `tip-${idx}`;
                const checked = progress.checkedTips.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onToggleTip(key)}
                    className="w-full flex items-start gap-2.5 text-left text-sm text-slate-700 hover:text-slate-900 cursor-pointer"
                  >
                    {checked ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="h-4 w-4 text-slate-300 shrink-0 mt-0.5" />
                    )}
                    <span className={checked ? 'line-through text-slate-400' : ''}>{tip}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">Tarea pactada</h2>
            <div className="space-y-2.5">
              {syllabus.homework.map((hw, idx) => {
                const key = `hw-${idx}`;
                const checked = progress.checkedHomework.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onToggleHomework(key)}
                    className="w-full flex items-start gap-2.5 text-left text-sm text-slate-700 hover:text-slate-900 cursor-pointer"
                  >
                    {checked ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="h-4 w-4 text-slate-300 shrink-0 mt-0.5" />
                    )}
                    <span className={checked ? 'line-through text-slate-400' : ''}>{hw}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5">
            <h2 className="text-lg font-semibold text-slate-900">Material para llevar</h2>
            <ul className="space-y-1.5 text-sm text-slate-600 list-disc pl-5">
              {syllabus.materials.map((m, idx) => (
                <li key={idx}>{m}</li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
