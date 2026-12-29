import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  FlaskConical,
  Lightbulb,
  XCircle,
} from 'lucide-react';
import type { SyllabusBlock } from '../types';
import type { LabTab } from './MathLab';

interface BlockDetailViewProps {
  block: SyllabusBlock;
  totalBlocks: number;
  isCompleted: boolean;
  isTeacher?: boolean;
  onToggleComplete: () => void;
  onBack: () => void;
  onPrevBlock?: () => void;
  onNextBlock?: () => void;
  onOpenLab?: (tab: LabTab) => void;
}

export default function BlockDetailView({
  block,
  totalBlocks,
  isCompleted,
  isTeacher = false,
  onToggleComplete,
  onBack,
  onPrevBlock,
  onNextBlock,
  onOpenLab,
}: BlockDetailViewProps) {
  const [revealedAnswers, setRevealedAnswers] = useState<Record<string, boolean>>({});
  const [revealedStepCount, setRevealedStepCount] = useState<Record<string, number>>({});
  const [showChallenge, setShowChallenge] = useState(false);

  const toggleAnswer = (id: string) => {
    setRevealedAnswers((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const revealNextStep = (id: string, totalSteps: number) => {
    setRevealedStepCount((prev) => {
      const next = Math.min(totalSteps, (prev[id] || 0) + 1);
      return { ...prev, [id]: next };
    });
  };

  const showAllSteps = (id: string, totalSteps: number) => {
    setRevealedStepCount((prev) => ({ ...prev, [id]: totalSteps }));
    setRevealedAnswers((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <div className="space-y-8 animate-soft-pop">
      {/* Top breadcrumb & complete button */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al mapa del temario
        </button>

        <div className="flex items-center gap-3">
          {block.labLink && onOpenLab && (
            <button
              onClick={() => onOpenLab(block.labLink!)}
              className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-sm font-medium text-blue-800 hover:bg-blue-100 transition-colors cursor-pointer"
            >
              <FlaskConical className="h-4 w-4" />
              Abrir en laboratorio
            </button>
          )}
          <button
            onClick={onToggleComplete}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
              isCompleted
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            {isCompleted ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Bloque dominado
              </>
            ) : (
              <>
                <Circle className="h-4 w-4" />
                Marcar como dominado
              </>
            )}
          </button>
        </div>
      </div>

      {/* Block Hero Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>Bloque {block.order} de {totalBlocks}</span>
          {block.bookPage && (
            <>
              <span aria-hidden="true">·</span>
              <span>{block.bookPage}</span>
            </>
          )}
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          {block.order}. {block.title}
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-slate-600">{block.summary}</p>
        {block.analogy && (
          <div className="rounded-xl bg-blue-50/70 border border-blue-100 px-4 py-3 text-sm font-medium text-blue-950">
            <span className="inline-flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-blue-700 shrink-0" />
              <span>{block.analogy}</span>
            </span>
          </div>
        )}
      </div>

      {/* Rules Grid */}
      {block.rules.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-slate-900">Ideas y reglas clave</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {block.rules.map((rule, idx) => (
              <div
                key={`${rule.title}-${idx}`}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-2"
              >
                <div className="text-xs font-medium text-slate-500">{rule.title}</div>
                <div className="math-expr text-lg font-semibold text-slate-900">{rule.formula}</div>
                {rule.meaning && (
                  <p className="text-sm text-slate-600 leading-relaxed">{rule.meaning}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tips & Examples side by side */}
      {(block.tips.length > 0 || block.examples.length > 0) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {block.examples.length > 0 && (
            <section className={`${block.tips.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-3`}>
              <h2 className="text-xl font-semibold text-slate-900">Ejemplos para calentar</h2>
              <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
                {block.examples.map((ex, idx) => (
                  <div key={idx} className="px-5 py-3.5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="math-expr text-sm font-medium text-slate-900">
                        {ex.expression}
                      </span>
                      <div className="flex items-center gap-3">
                        {ex.note && <span className="text-xs text-slate-500">{ex.note}</span>}
                        <span className="math-expr text-sm font-semibold text-blue-700">
                          = {ex.result}
                        </span>
                      </div>
                    </div>
                    {isTeacher && ex.teacherNote && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-1.5 text-xs text-amber-900">
                        <span className="font-semibold">Solo profesor: </span>
                        {ex.teacherNote}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {block.tips.length > 0 && (
            <section className={`${block.examples.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12'} space-y-3`}>
              <h2 className="text-xl font-semibold text-slate-900">Trucos rápidos</h2>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                {block.tips.map((tip, idx) => (
                  <p key={idx} className="text-sm leading-relaxed text-slate-700 flex gap-2.5">
                    <span className="math-expr text-blue-700 font-semibold shrink-0">
                      {idx + 1}.
                    </span>
                    <span>{tip}</span>
                  </p>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Teacher-only private notes for this block */}
      {isTeacher && block.teacherTips && block.teacherTips.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
              Solo profesor
            </span>
            <h2 className="text-sm font-semibold text-amber-950">Notas para encarrilar este bloque</h2>
          </div>
          <ul className="space-y-1.5 text-sm text-amber-950/90 list-disc pl-5">
            {block.teacherTips.map((tip, idx) => (
              <li key={idx}>{tip}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Interactive Step-by-Step Exercises */}
      {block.exercises.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-semibold text-slate-900">Ejercicios guiados</h2>
            <p className="text-xs text-slate-500">
              Inténtalo en papel primero y revela paso a paso solo cuando quieras comprobar.
            </p>
          </div>

          <div className="space-y-4">
            {block.exercises.map((ex) => {
              const isAnswerOpen = !!revealedAnswers[ex.id];
              const stepCount = revealedStepCount[ex.id] || 0;
              const totalSteps = ex.steps?.length || 0;

              return (
                <div
                  key={ex.id}
                  className={`rounded-2xl border bg-white p-5 sm:p-6 space-y-4 ${
                    isTeacher && ex.isHighlighted ? 'border-red-200 bg-red-50/20' : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-slate-800">{ex.code}</span>
                        {ex.tag && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-700 font-medium">{ex.tag}</span>
                          </>
                        )}
                        {isTeacher && ex.teacherTag && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                ex.isHighlighted
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-amber-100 text-amber-900'
                              }`}
                            >
                              Solo profesor: {ex.teacherTag}
                            </span>
                          </>
                        )}
                      </div>
                      <p className="math-expr text-base font-medium text-slate-900">{ex.prompt}</p>
                      {isTeacher && ex.teacherNote && (
                        <p className="text-xs text-amber-900 bg-amber-50/80 border border-amber-200 rounded-lg px-2.5 py-1 inline-block mt-1">
                          <span className="font-semibold">Solo profesor: </span>
                          {ex.teacherNote}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {totalSteps > 0 && stepCount < totalSteps && (
                        <button
                          onClick={() => revealNextStep(ex.id, totalSteps)}
                          className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-800 hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                        >
                          Ver paso {stepCount + 1}/{totalSteps}
                        </button>
                      )}
                      {totalSteps > 0 && stepCount < totalSteps && (
                        <button
                          onClick={() => showAllSteps(ex.id, totalSteps)}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                        >
                          Mostrar todo
                        </button>
                      )}
                      <button
                        onClick={() => toggleAnswer(ex.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                      >
                        {isAnswerOpen ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        {isAnswerOpen ? 'Ocultar resultado' : 'Ver resultado'}
                      </button>
                    </div>
                  </div>

                  {ex.steps && stepCount > 0 && (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 divide-y divide-slate-200/70">
                      {ex.steps.slice(0, stepCount).map((step, sIdx) => (
                        <div key={sIdx} className="px-4 py-2.5 space-y-1.5 text-sm animate-soft-pop">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="font-semibold text-slate-700">{step.label}</span>
                              <span className="math-expr text-slate-900">{step.expression}</span>
                            </div>
                            {step.note && <span className="text-xs text-slate-500">{step.note}</span>}
                          </div>
                          {isTeacher && step.teacherNote && (
                            <div className="text-xs text-amber-900 bg-amber-50/80 border border-amber-200 rounded-md px-2.5 py-1">
                              <span className="font-semibold">Solo profesor: </span>
                              {step.teacherNote}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {isAnswerOpen && (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-950 animate-soft-pop">
                      <span className="font-semibold">Resultado: </span>
                      <span className="math-expr font-medium">{ex.answer}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Raw sections for imported custom syllabi with extra prose */}
      {!block.rules.length && !block.exercises.length && block.rawSections && (
        <section className="space-y-4">
          {block.rawSections.map((sec, idx) => (
            <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
              <h3 className="text-lg font-semibold text-slate-900">{sec.heading}</h3>
              {sec.paragraphs.map((p, i) => (
                <p key={i} className="text-sm text-slate-700 leading-relaxed">{p}</p>
              ))}
              {sec.bullets.length > 0 && (
                <ul className="space-y-2 list-disc pl-5 text-sm text-slate-700">
                  {sec.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Challenge & Mistakes */}
      {(block.challenge || block.mistakes.length > 0) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {block.challenge && (
            <section className={`${block.mistakes.length > 0 ? 'lg:col-span-6' : 'lg:col-span-12'} rounded-2xl border border-amber-200 bg-amber-50/40 p-6 space-y-3`}>
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-800">
                <AlertTriangle className="h-4 w-4" />
                <span>{block.challenge.title}</span>
              </div>
              <p className="text-sm font-medium text-slate-900 leading-relaxed">
                {block.challenge.prompt}
              </p>
              <button
                onClick={() => setShowChallenge((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-50 cursor-pointer"
              >
                {showChallenge ? 'Ocultar respuesta' : 'Destapar la trampa'}
              </button>
              {showChallenge && (
                <p className="pt-2 text-sm text-slate-700 leading-relaxed border-t border-amber-200/70 animate-soft-pop">
                  {block.challenge.solution}
                </p>
              )}
            </section>
          )}

          {block.mistakes.length > 0 && (
            <section className={`${block.challenge ? 'lg:col-span-6' : 'lg:col-span-12'} space-y-3`}>
              <h2 className="text-lg font-semibold text-slate-900">Errores típicos a evitar</h2>
              <div className="space-y-3">
                {block.mistakes.map((m, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2"
                  >
                    <div className="flex items-center gap-2 text-sm text-red-700">
                      <XCircle className="h-4 w-4 shrink-0" />
                      <span className="math-expr line-through">{m.wrong}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-emerald-700 font-medium">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span className="math-expr">{m.right}</span>
                    </div>
                    <p className="text-xs text-slate-600 pl-6">{m.explanation}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Prev / Next Navigation */}
      <div className="flex items-center justify-between border-t border-slate-200 pt-6 gap-4">
        {onPrevBlock ? (
          <button
            onClick={onPrevBlock}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Bloque anterior
          </button>
        ) : (
          <div />
        )}
        {onNextBlock && (
          <button
            onClick={onNextBlock}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 cursor-pointer"
          >
            Siguiente bloque
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
