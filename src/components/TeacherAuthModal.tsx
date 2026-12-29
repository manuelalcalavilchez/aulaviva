import { useState, type FormEvent } from 'react';
import { Lock, X } from 'lucide-react';
import type { User } from 'firebase/auth';

interface TeacherAuthModalProps {
  onClose: () => void;
  onUnlock: () => void;
  user: User | null;
  onGoogleSignIn: () => Promise<void>;
}

const TEACHER_PIN = (import.meta.env.VITE_TEACHER_PIN as string | undefined)?.trim() || '2468';
const TEACHER_EMAIL = (import.meta.env.VITE_TEACHER_EMAIL as string | undefined)
  ?.trim()
  .toLowerCase();

export default function TeacherAuthModal({
  onClose,
  onUnlock,
  user,
  onGoogleSignIn,
}: TeacherAuthModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [checkingGoogle, setCheckingGoogle] = useState(false);

  const isAuthorizedGoogleUser =
    !!TEACHER_EMAIL && !!user?.email && user.email.toLowerCase() === TEACHER_EMAIL;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (pin.trim() === TEACHER_PIN) {
      setError('');
      onUnlock();
      return;
    }
    setError('PIN incorrecto. Inténtalo de nuevo.');
  };

  const handleGoogleUnlock = async () => {
    if (!TEACHER_EMAIL) return;
    setError('');
    setCheckingGoogle(true);
    try {
      if (!user) {
        await onGoogleSignIn();
      }
      // Re-check happens smoothly via parent effect or next click
    } catch {
      setError('No se pudo iniciar sesión con Google.');
    } finally {
      setCheckingGoogle(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-auth-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-5 animate-soft-pop">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700">
              <Lock className="h-3.5 w-3.5" />
              <span>Zona docente</span>
            </div>
            <h2
              id="teacher-auth-title"
              className="text-xl font-bold tracking-tight text-slate-900"
            >
              Acceso para profesor
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Muestra la guía de sesión, el diagnóstico inicial, las notas docentes y la gestión de temarios.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="teacher-pin" className="text-xs font-medium text-slate-700">
              PIN de profesor
            </label>
            <input
              id="teacher-pin"
              type="password"
              inputMode="numeric"
              autoFocus
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                if (error) setError('');
              }}
              placeholder="Introduce tu PIN"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {error && <p className="text-xs text-red-700 font-medium">{error}</p>}

          <button
            type="submit"
            className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors cursor-pointer"
          >
            Entrar al modo profesor
          </button>
        </form>

        {TEACHER_EMAIL && (
          <div className="border-t border-slate-100 pt-4 space-y-2">
            {isAuthorizedGoogleUser ? (
              <button
                type="button"
                onClick={onUnlock}
                className="w-full rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800 hover:bg-emerald-100 cursor-pointer"
              >
                Continuar como {user?.email}
              </button>
            ) : (
              <button
                type="button"
                disabled={checkingGoogle}
                onClick={() => void handleGoogleUnlock()}
                className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-60"
              >
                {checkingGoogle ? 'Conectando...' : 'Desbloquear con cuenta Google docente'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
