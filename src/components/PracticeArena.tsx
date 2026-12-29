import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Layers,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { Syllabus, SyllabusProgress } from '../types';

interface PracticeArenaProps {
  syllabus: Syllabus;
  progress: SyllabusProgress;
  onRecordQuizResult: (score: number, bestStreak: number, xpEarned: number) => void;
}

type PracticeMode = 'quiz' | 'flashcards' | 'traps';

export default function PracticeArena({
  syllabus,
  progress,
  onRecordQuizResult,
}: PracticeArenaProps) {
  const [mode, setMode] = useState<PracticeMode>('quiz');

  // Quiz state
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [sessionBestStreak, setSessionBestStreak] = useState(0);
  const [finished, setFinished] = useState(false);

  // Flashcards state
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const questions = useMemo(() => {
    if (mode === 'traps') {
      const traps = syllabus.quizQuestions.filter((q) => q.kind === 'spot-error');
      return traps.length > 0 ? traps : syllabus.quizQuestions;
    }
    return syllabus.quizQuestions;
  }, [mode, syllabus.quizQuestions]);

  const currentQuestion = questions[qIndex];
  const currentCard = syllabus.flashcards[cardIdx];

  const switchMode = (nextMode: PracticeMode) => {
    setMode(nextMode);
    setQIndex(0);
    setSelectedOption(null);
    setShowHint(false);
    setScore(0);
    setStreak(0);
    setSessionBestStreak(0);
    setFinished(false);
    setFlipped(false);
  };

  const handleSelectOption = (idx: number) => {
    if (selectedOption !== null || !currentQuestion) return;
    setSelectedOption(idx);
    const isCorrect = idx === currentQuestion.correctIndex;
    if (isCorrect) {
      const newStreak = streak + 1;
      setScore((s) => s + 1);
      setStreak(newStreak);
      setSessionBestStreak((best) => Math.max(best, newStreak));
    } else {
      setStreak(0);
    }
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 >= questions.length) {
      setFinished(true);
      onRecordQuizResult(score, sessionBestStreak, score * 15 + sessionBestStreak * 5);
    } else {
      setQIndex((i) => i + 1);
      setSelectedOption(null);
      setShowHint(false);
    }
  };

  const restartQuiz = () => {
    setQIndex(0);
    setSelectedOption(null);
    setShowHint(false);
    setScore(0);
    setStreak(0);
    setSessionBestStreak(0);
    setFinished(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-blue-700 mb-1">
            Práctica · {syllabus.title}
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Retos y tarjetas de memoria
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="math-expr">Mejor marca: {progress.quizBestScore}</span>
            <span aria-hidden="true">·</span>
            <span className="math-expr">Mejor racha: {progress.streakBest}</span>
            <span aria-hidden="true">·</span>
            <span className="math-expr">Puntos XP: {progress.xp}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1 self-start lg:self-auto">
          <button
            onClick={() => switchMode('quiz')}
            className={`rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'quiz' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Reto rápido
          </button>
          <button
            onClick={() => switchMode('flashcards')}
            className={`rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'flashcards' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tarjetas ({syllabus.flashcards.length})
          </button>
          <button
            onClick={() => switchMode('traps')}
            className={`rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'traps' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Encuentra el error
          </button>
        </div>
      </div>

      {/* QUIZ & TRAPS */}
      {(mode === 'quiz' || mode === 'traps') && (
        <div className="max-w-3xl">
          {questions.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-2">
              <p className="text-base font-semibold text-slate-900">
                Este temario aún no tiene preguntas de práctica
              </p>
              <p className="text-sm text-slate-600">
                Edita el temario y añade líneas con «Concepto: Definición» para generar preguntas automáticamente.
              </p>
            </div>
          ) : finished ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-5 animate-soft-pop">
              <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Trophy className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-2xl font-bold text-slate-900">¡Ronda completada!</h2>
                <p className="text-sm text-slate-600">
                  Has acertado <strong className="math-expr text-slate-900">{score} de {questions.length}</strong> preguntas
                  con una racha máxima de <strong className="math-expr text-slate-900">{sessionBestStreak}</strong>.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  onClick={restartQuiz}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  Repetir ronda
                </button>
                <button
                  onClick={() => switchMode('flashcards')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Layers className="h-4 w-4" />
                  Repasar tarjetas
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
              {/* Progress header */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="math-expr">
                    Pregunta {qIndex + 1} de {questions.length}
                  </span>
                  <span className="math-expr">
                    Aciertos: {score} · Racha: {streak}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-700 transition-all duration-200"
                    style={{ width: `${((qIndex + 1) / questions.length) * 100}%` }}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="text-xl font-semibold text-slate-900 leading-snug">
                  {currentQuestion.prompt}
                </h2>
                {currentQuestion.expression && (
                  <div className="math-expr rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-lg font-semibold text-slate-900">
                    {currentQuestion.expression}
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                {currentQuestion.options.map((option, idx) => {
                  const isSelected = selectedOption === idx;
                  const isRight = idx === currentQuestion.correctIndex;
                  const revealed = selectedOption !== null;

                  let style = 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 hover:border-slate-300';
                  if (revealed) {
                    if (isRight) {
                      style = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                    } else if (isSelected) {
                      style = 'border-red-400 bg-red-50 text-red-950';
                    } else {
                      style = 'border-slate-200 bg-white text-slate-400';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      disabled={revealed}
                      onClick={() => handleSelectOption(idx)}
                      className={`w-full rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${style}`}
                    >
                      <span>{option}</span>
                      {revealed && isRight && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />}
                      {revealed && isSelected && !isRight && <XCircle className="h-4 w-4 text-red-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {selectedOption === null && currentQuestion.hint && (
                <div>
                  {showHint ? (
                    <div className="rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
                      <strong>Pista:</strong> {currentQuestion.hint}
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowHint(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      Necesito una pista
                    </button>
                  )}
                </div>
              )}

              {selectedOption !== null && (
                <div className="space-y-4 animate-soft-pop">
                  <div
                    className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${
                      selectedOption === currentQuestion.correctIndex
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                        : 'border-amber-200 bg-amber-50 text-amber-950'
                    }`}
                  >
                    <strong className="mr-1">
                      {selectedOption === currentQuestion.correctIndex ? '¡Bien hecho!' : 'Buen intento.'}
                    </strong>
                    {currentQuestion.explanation}
                  </div>

                  <div className="flex justify-end">
                    <button
                      onClick={handleNextQuestion}
                      className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 cursor-pointer"
                    >
                      {qIndex + 1 >= questions.length ? 'Ver resultado final' : 'Siguiente pregunta'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* FLASHCARDS */}
      {mode === 'flashcards' && (
        <div className="max-w-2xl space-y-5">
          {!currentCard ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
              No hay tarjetas generadas en este temario todavía.
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="math-expr">
                  Tarjeta {cardIdx + 1} de {syllabus.flashcards.length}
                </span>
                <span>Pulsa la tarjeta para girarla</span>
              </div>

              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="w-full perspective-1000 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-2xl"
                aria-label="Girar tarjeta de memoria"
              >
                <div
                  className={`relative min-h-[260px] w-full transition-transform duration-500 transform-style-3d ${
                    flipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Front */}
                  <div className="absolute inset-0 backface-hidden rounded-2xl border border-slate-200 bg-white p-8 flex flex-col justify-between">
                    <div className="text-xs font-medium text-blue-700">Pregunta</div>
                    <div className="space-y-3 text-center">
                      <p className="text-2xl font-bold text-slate-900 leading-snug">
                        {currentCard.front}
                      </p>
                      {currentCard.frontMath && (
                        <div className="math-expr text-xl font-semibold text-blue-700">
                          {currentCard.frontMath}
                        </div>
                      )}
                    </div>
                    <div className="text-center text-xs text-slate-400">
                      Toca para ver la respuesta
                    </div>
                  </div>

                  {/* Back */}
                  <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl border border-blue-200 bg-blue-950 p-8 text-white flex flex-col justify-between">
                    <div className="text-xs font-medium text-blue-300">Respuesta</div>
                    <div className="space-y-3 text-center">
                      <p className="text-xl font-semibold leading-relaxed">
                        {currentCard.back}
                      </p>
                      {currentCard.tip && (
                        <p className="text-sm text-blue-200">{currentCard.tip}</p>
                      )}
                    </div>
                    <div className="text-center text-xs text-blue-300">
                      Toca para volver a la pregunta
                    </div>
                  </div>
                </div>
              </button>

              <div className="flex items-center justify-between gap-3">
                <button
                  onClick={() => {
                    setFlipped(false);
                    setCardIdx((i) => (i - 1 + syllabus.flashcards.length) % syllabus.flashcards.length);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Anterior
                </button>
                <button
                  onClick={() => setFlipped((f) => !f)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {flipped ? 'Ver pregunta' : 'Ver respuesta'}
                </button>
                <button
                  onClick={() => {
                    setFlipped(false);
                    setCardIdx((i) => (i + 1) % syllabus.flashcards.length);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 cursor-pointer"
                >
                  Siguiente
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
