import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Cloud,
  CloudOff,
  Edit3,
  Eye,
  EyeOff,
  FlaskConical,
  Lock,
  LogOut,
  Plus,
  Trash2,
} from 'lucide-react';
import { LOGARITMOS_SYLLABUS } from './data/logaritmosSyllabus';
import {
  auth,
  deleteUserSyllabus,
  fetchAllUserProgress,
  fetchUserSyllabi,
  saveUserProgress,
  saveUserSyllabus,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import { parseMarkdownToSyllabus } from './lib/markdownParser';
import type { AppView, Syllabus, SyllabusProgress, ThemeColor, UserRole } from './types';
import { EMPTY_PROGRESS } from './types';
import BlockDetailView from './components/BlockDetailView';
import ErrorBoundary from './components/ErrorBoundary';
import MathLab, { type LabTab } from './components/MathLab';
import PracticeArena from './components/PracticeArena';
import SessionPlanner from './components/SessionPlanner';
import SyllabusModal from './components/SyllabusModal';
import TeacherAuthModal from './components/TeacherAuthModal';

const LOCAL_SYLLABI_KEY = 'aula-viva-custom-syllabi-v1';
const LOCAL_PROGRESS_KEY = 'aula-viva-progress-v1';
const LOCAL_ROLE_KEY = 'aula-viva-role-v1';

const ACCENT_MAP: Record<ThemeColor, { bar: string; text: string; bg: string }> = {
  cobalt: { bar: 'bg-blue-700', text: 'text-blue-700', bg: 'bg-blue-50' },
  emerald: { bar: 'bg-emerald-600', text: 'text-emerald-700', bg: 'bg-emerald-50' },
  amber: { bar: 'bg-amber-600', text: 'text-amber-700', bg: 'bg-amber-50' },
  sky: { bar: 'bg-sky-600', text: 'text-sky-700', bg: 'bg-sky-50' },
  slate: { bar: 'bg-slate-700', text: 'text-slate-700', bg: 'bg-slate-100' },
};

const HERO_IMG = '/src/assets/images/hero_math_triangle_1798507898524.jpg';
const NOTEBOOK_IMG = '/src/assets/images/syllabus_new_notebook_1798507900516.jpg';

function loadLocalSyllabi(): Syllabus[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_SYLLABI_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadLocalProgress(): Record<string, SyllabusProgress> {
  try {
    const raw = window.localStorage.getItem(LOCAL_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function loadLocalRole(): UserRole {
  try {
    const raw = window.localStorage.getItem(LOCAL_ROLE_KEY);
    return raw === 'teacher' ? 'teacher' : 'student';
  } catch {
    return 'student';
  }
}

function MainApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState('');

  const [role, setRole] = useState<UserRole>(() => loadLocalRole());
  const [showTeacherAuth, setShowTeacherAuth] = useState(false);
  const isTeacher = role === 'teacher';

  const [customSyllabi, setCustomSyllabi] = useState<Syllabus[]>(() => loadLocalSyllabi());
  const [progressMap, setProgressMap] = useState<Record<string, SyllabusProgress>>(() =>
    loadLocalProgress()
  );

  const [activeView, setActiveView] = useState<AppView>('temarios');
  const [activeSyllabusId, setActiveSyllabusId] = useState<string>(LOGARITMOS_SYLLABUS.id);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [labTab, setLabTab] = useState<LabTab>('triangle');
  const [showModal, setShowModal] = useState(false);
  const [editingSyllabus, setEditingSyllabus] = useState<Syllabus | null>(null);
  const [revealedDiag, setRevealedDiag] = useState<Record<string, boolean>>({});
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [cardImgFailed, setCardImgFailed] = useState(false);

  const allSyllabi = useMemo(
    () => [LOGARITMOS_SYLLABUS, ...customSyllabi],
    [customSyllabi]
  );

  const activeSyllabus = useMemo(
    () => allSyllabi.find((s) => s.id === activeSyllabusId) || LOGARITMOS_SYLLABUS,
    [allSyllabi, activeSyllabusId]
  );

  const activeProgress = useMemo(
    () => progressMap[activeSyllabus.id] || EMPTY_PROGRESS(activeSyllabus.id),
    [progressMap, activeSyllabus.id]
  );

  // Persist role in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_ROLE_KEY, role);
    } catch {
      // ignore storage errors
    }
  }, [role]);

  // Support ?modo=profesor shortcut URL
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('modo') === 'profesor' && role !== 'teacher') {
        setShowTeacherAuth(true);
      }
    } catch {
      // ignore URL errors
    }
  }, []);

  // Always scroll to top when switching views or opening a block
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeView, selectedBlockId]);

  const enterTeacherMode = () => {
    setRole('teacher');
    setShowTeacherAuth(false);
  };

  const exitToStudentMode = () => {
    setRole('student');
    setShowModal(false);
    setEditingSyllabus(null);
    if (activeView === 'sesion') {
      setActiveView('temarios');
    }
    setSelectedBlockId(null);
  };

  // Startup connectivity check + Auth state listener
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load user syllabi & progress from Firestore when signed in
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;

    const loadCloudData = async () => {
      setSyncing(true);
      setSyncError('');
      try {
        const [remoteSyllabi, remoteProgress] = await Promise.all([
          fetchUserSyllabi(user.uid),
          fetchAllUserProgress(user.uid),
        ]);
        if (cancelled) return;
        const parsed = remoteSyllabi.map((doc) =>
          parseMarkdownToSyllabus({
            id: doc.id,
            rawMarkdown: doc.rawMarkdown,
            title: doc.title,
            subtitle: doc.subtitle,
            subject: doc.subject,
            level: doc.level,
            themeColor: doc.themeColor,
            sourceFileName: doc.sourceFileName,
            ownerId: doc.ownerId,
          })
        );
        setCustomSyllabi(parsed);
        setProgressMap((prev) => ({ ...prev, ...remoteProgress }));
      } catch (err) {
        if (!cancelled) {
          console.error(err);
          setSyncError('No se pudo sincronizar con la nube ahora mismo.');
        }
      } finally {
        if (!cancelled) setSyncing(false);
      }
    };

    void loadCloudData();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Keep localStorage cache in sync
  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_SYLLABI_KEY, JSON.stringify(customSyllabi));
    } catch {
      // ignore storage errors
    }
  }, [customSyllabi]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(progressMap));
    } catch {
      // ignore storage errors
    }
  }, [progressMap]);

  const updateProgress = (
    syllabusId: string,
    updater: (prev: SyllabusProgress) => SyllabusProgress
  ) => {
    const base = progressMap[syllabusId] || EMPTY_PROGRESS(syllabusId);
    const updated = { ...updater(base), updatedAt: Date.now() };
    setProgressMap((prev) => ({ ...prev, [syllabusId]: updated }));

    if (user) {
      void saveUserProgress(user.uid, updated).catch((err) => {
        console.error(err);
        setSyncError('Error al guardar el progreso en la nube.');
      });
    }
  };

  const toggleBlockComplete = (blockId: string) => {
    updateProgress(activeSyllabus.id, (prev) => {
      const exists = prev.completedBlocks.includes(blockId);
      return {
        ...prev,
        completedBlocks: exists
          ? prev.completedBlocks.filter((id) => id !== blockId)
          : [...prev.completedBlocks, blockId],
        xp: exists ? Math.max(0, prev.xp - 20) : prev.xp + 20,
      };
    });
  };

  const handleSaveSyllabus = async (saved: Syllabus, isNew: boolean) => {
    setSyncError('');
    if (user) {
      await saveUserSyllabus(
        user.uid,
        {
          id: saved.id,
          title: saved.title,
          subtitle: saved.subtitle,
          subject: saved.subject,
          level: saved.level,
          themeColor: saved.themeColor,
          rawMarkdown: saved.rawMarkdown || `# ${saved.title}`,
          sourceFileName: saved.sourceFileName,
          blocksCount: saved.blocks.length,
        },
        isNew
      );
    }

    setCustomSyllabi((prev) => {
      const exists = prev.some((s) => s.id === saved.id);
      if (exists) return prev.map((s) => (s.id === saved.id ? saved : s));
      return [saved, ...prev];
    });
    setActiveSyllabusId(saved.id);
    setSelectedBlockId(null);
    setActiveView('temarios');
  };

  const handleDeleteSyllabus = async (id: string) => {
    if (user) {
      try {
        await deleteUserSyllabus(id);
      } catch (err) {
        console.error(err);
        setSyncError('No se pudo eliminar de la nube.');
        return;
      }
    }
    setCustomSyllabi((prev) => prev.filter((s) => s.id !== id));
    if (activeSyllabusId === id) {
      setActiveSyllabusId(LOGARITMOS_SYLLABUS.id);
      setSelectedBlockId(null);
    }
  };

  const handleGoogleSignIn = async () => {
    setSyncError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error(err);
      setSyncError('Inicio de sesión cancelado o bloqueado por el navegador.');
    }
  };

  const selectedBlockIndex = selectedBlockId
    ? activeSyllabus.blocks.findIndex((b) => b.id === selectedBlockId)
    : -1;
  const selectedBlock =
    selectedBlockIndex >= 0 ? activeSyllabus.blocks[selectedBlockIndex] : null;

  const navItems: { id: AppView; label: string }[] = isTeacher
    ? [
        { id: 'temarios', label: 'Temarios' },
        { id: 'laboratorio', label: 'Laboratorio' },
        { id: 'practica', label: 'Práctica' },
        { id: 'sesion', label: 'Sesión' },
      ]
    : [
        { id: 'temarios', label: 'Temarios' },
        { id: 'laboratorio', label: 'Laboratorio' },
        { id: 'practica', label: 'Práctica' },
      ];

  const activeAccent = ACCENT_MAP[activeSyllabus.themeColor] || ACCENT_MAP.cobalt;
  const completionPct = activeSyllabus.blocks.length
    ? Math.round(
        (activeProgress.completedBlocks.length / activeSyllabus.blocks.length) * 100
      )
    : 0;

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveView('temarios');
              setSelectedBlockId(null);
            }}
            className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Aula Viva
          </button>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-4 lg:gap-6 text-sm font-medium text-slate-600">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveView(item.id);
                  setSelectedBlockId(null);
                }}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  activeView === item.id
                    ? 'border-blue-700 text-slate-900'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: role indicator + primary teacher action */}
          <div className="flex items-center gap-2 shrink-0">
            {isTeacher ? (
              <>
                <span className="hidden lg:inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900 whitespace-nowrap">
                  Modo profesor
                </span>
                <button
                  type="button"
                  onClick={exitToStudentMode}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title="Volver a la vista del alumno"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Vista alumno</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingSyllabus(null);
                    setShowModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 lg:px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline lg:inline">Añadir temario</span>
                  <span className="sm:hidden">Añadir</span>
                </button>
              </>
            ) : (
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 whitespace-nowrap">
                Vista alumno
              </span>
            )}
          </div>
        </div>

        {/* Mobile compact nav */}
        <div className="md:hidden border-t border-slate-100 px-4 py-1.5 flex items-center justify-between gap-2 overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveView(item.id);
                setSelectedBlockId(null);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === item.id
                  ? 'bg-blue-50 text-blue-800'
                  : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-[1200px] px-4 sm:px-6 py-8 sm:py-10 space-y-10">
        {activeView === 'temarios' && selectedBlock && (
          <BlockDetailView
            block={selectedBlock}
            totalBlocks={activeSyllabus.blocks.length}
            isCompleted={activeProgress.completedBlocks.includes(selectedBlock.id)}
            isTeacher={isTeacher}
            onToggleComplete={() => toggleBlockComplete(selectedBlock.id)}
            onBack={() => setSelectedBlockId(null)}
            onPrevBlock={
              selectedBlockIndex > 0
                ? () => setSelectedBlockId(activeSyllabus.blocks[selectedBlockIndex - 1].id)
                : undefined
            }
            onNextBlock={
              selectedBlockIndex < activeSyllabus.blocks.length - 1
                ? () => setSelectedBlockId(activeSyllabus.blocks[selectedBlockIndex + 1].id)
                : undefined
            }
            onOpenLab={(tab) => {
              setLabTab(tab);
              setActiveView('laboratorio');
              setSelectedBlockId(null);
            }}
          />
        )}

        {activeView === 'temarios' && !selectedBlock && (
          <div className="space-y-10">
            {/* Workspace Sync & Library Selector Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="flex flex-wrap items-center gap-2">
                {allSyllabi.map((syl) => {
                  const isActive = syl.id === activeSyllabus.id;
                  return (
                    <button
                      key={syl.id}
                      type="button"
                      onClick={() => {
                        setActiveSyllabusId(syl.id);
                        setSelectedBlockId(null);
                      }}
                      className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {syl.title}
                    </button>
                  );
                })}
              </div>

              {isTeacher && (
                <div className="flex items-center gap-3 text-xs">
                  {user ? (
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                        <Cloud className="h-3.5 w-3.5" />
                        {syncing ? 'Sincronizando...' : `Guardado en nube`}
                      </span>
                      <button
                        type="button"
                        onClick={() => void signOutUser()}
                        className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                        title="Cerrar sesión"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Salir</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleGoogleSignIn()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <CloudOff className="h-3.5 w-3.5 text-slate-400" />
                      <span>Sincronizar con Google</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {isTeacher && syncError && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                {syncError}
              </div>
            )}

            {/* Featured Syllabus Hero Split */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 gap-6">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{activeSyllabus.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeSyllabus.level}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeSyllabus.blocks.length} bloques</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-700">
                      Por {activeSyllabus.author || 'Manuel Alcalá'}
                    </span>
                  </div>
                  <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl leading-[1.08]">
                    {activeSyllabus.title}
                  </h1>
                  <p className="text-base text-slate-600 max-w-xl leading-relaxed">
                    {activeSyllabus.subtitle}
                  </p>
                    {isTeacher && activeSyllabus.sessionMeta && (
                    <p className="text-xs text-slate-500">{activeSyllabus.sessionMeta}</p>
                  )}
                </div>

                <div className="space-y-4">
                  {/* Clean Progress Strip */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span>Progreso del temario</span>
                      <span className="math-expr font-semibold text-slate-900">
                        {activeProgress.completedBlocks.length} / {activeSyllabus.blocks.length} bloques ({completionPct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${activeAccent.bar}`}
                        style={{ width: `${completionPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedBlockId(activeSyllabus.blocks[0]?.id || null)}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors cursor-pointer"
                    >
                      <span>Empezar por el bloque 1</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    {activeSyllabus.isBuiltIn ? (
                      <button
                        type="button"
                        onClick={() => {
                          setLabTab('triangle');
                          setActiveView('laboratorio');
                        }}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <FlaskConical className="h-4 w-4 text-blue-700" />
                        <span>Abrir triángulo mágico</span>
                      </button>
                    ) : isTeacher ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSyllabus(activeSyllabus);
                            setShowModal(true);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Edit3 className="h-4 w-4" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteSyllabus(activeSyllabus.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                          <span>Eliminar</span>
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Right visual anchor */}
              <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col">
                <div className="relative flex-1 min-h-[220px] bg-slate-100">
                  {activeSyllabus.isBuiltIn && !heroImgFailed ? (
                    <img
                      src={HERO_IMG}
                      alt="Ilustración geométrica del triángulo entre potencia, radical y logaritmo"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : !cardImgFailed ? (
                    <img
                      src={NOTEBOOK_IMG}
                      alt="Cuaderno abierto con regla triangular"
                      referrerPolicy="no-referrer"
                      onError={() => setCardImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-blue-50 to-slate-100 p-8">
                      <BookOpen className="h-12 w-12 text-blue-700" />
                    </div>
                  )}
                </div>
                {activeSyllabus.keyIdea && (
                  <div className="border-t border-slate-200 bg-white px-5 py-4 space-y-1.5">
                    <div className="text-xs font-medium text-blue-700">Idea central desde el minuto uno</div>
                    <div className="math-expr text-sm font-semibold text-slate-900">
                      {activeSyllabus.keyIdea.example}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {activeSyllabus.keyIdea.quote}
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* Quick 5-min Diagnostic (Teacher only) */}
            {isTeacher && activeSyllabus.diagnostic && activeSyllabus.diagnostic.length > 0 && (
              <section className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-2xl font-bold text-slate-900">
                      Diagnóstico de 5 minutos antes de empezar
                    </h2>
                    <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                      Solo profesor
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Pregunta primero en papel. Revela la respuesta solo para comprobar.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {activeSyllabus.diagnostic.map((item) => {
                    const isOpen = !!revealedDiag[item.id];
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-3">
                            <span className="text-sm font-semibold text-slate-900 leading-snug">
                              {item.number}. {item.question}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedDiag((prev) => ({
                                  ...prev,
                                  [item.id]: !prev[item.id],
                                }))
                              }
                              className="shrink-0 rounded-md border border-slate-200 bg-slate-50 p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                              aria-label={isOpen ? 'Ocultar respuesta' : 'Ver respuesta'}
                            >
                              {isOpen ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>
                        {isOpen && (
                          <div className="space-y-1.5 border-t border-slate-100 pt-3 animate-soft-pop">
                            <div className="math-expr text-sm font-semibold text-emerald-700">
                              {item.answer}
                            </div>
                            <p className="text-xs text-slate-600">{item.tip}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Blocks Map */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-2xl font-bold text-slate-900">Mapa de bloques</h2>
                <span className="text-xs text-slate-500">
                  Pulsa cualquier bloque para ver reglas, ejemplos y ejercicios paso a paso
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {activeSyllabus.blocks.map((block) => {
                  const done = activeProgress.completedBlocks.includes(block.id);
                  return (
                    <button
                      key={block.id}
                      type="button"
                      onClick={() => setSelectedBlockId(block.id)}
                      className="group rounded-2xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-blue-300 hover:shadow-sm flex flex-col justify-between gap-4 cursor-pointer"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <span className="math-expr">
                            {String(block.order).padStart(2, '0')}
                            {block.bookPage ? ` · ${block.bookPage}` : ''}
                          </span>
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                          ) : (
                            <Circle className="h-4 w-4 text-slate-300 group-hover:text-blue-400 shrink-0" />
                          )}
                        </div>
                        <h3 className="text-base font-semibold text-slate-900 leading-snug group-hover:text-blue-700 transition-colors">
                          {block.title}
                        </h3>
                        <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                          {block.summary}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-xs font-medium text-slate-500 group-hover:text-blue-700 pt-2 border-t border-slate-100">
                        <span>
                          {block.exercises.length > 0
                            ? `${block.exercises.length} actividades`
                            : 'Explorar bloque'}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Add Future Syllabus CTA Banner (Teacher only) */}
            {isTeacher && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-1.5 max-w-xl">
                  <h2 className="text-xl font-bold text-slate-900">
                    ¿Tienes otro temario para la próxima clase?
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Importa cualquier archivo Markdown o pega tus apuntes. Aula Viva los organiza automáticamente en bloques, tarjetas de memoria, reto rápido y plan de sesión.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingSyllabus(null);
                    setShowModal(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Importar o crear temario</span>
                </button>
              </section>
            )}
          </div>
        )}

        {activeView === 'laboratorio' && <MathLab initialTab={labTab} />}

        {activeView === 'practica' && (
          <PracticeArena
            syllabus={activeSyllabus}
            progress={activeProgress}
            onRecordQuizResult={(score, bestStreak, xpEarned) => {
              updateProgress(activeSyllabus.id, (prev) => ({
                ...prev,
                quizBestScore: Math.max(prev.quizBestScore, score),
                quizAttempts: prev.quizAttempts + 1,
                streakBest: Math.max(prev.streakBest, bestStreak),
                xp: prev.xp + xpEarned,
              }));
            }}
          />
        )}

        {isTeacher && activeView === 'sesion' && (
          <SessionPlanner
            syllabus={activeSyllabus}
            progress={activeProgress}
            onTogglePlanStep={(stepId) => {
              updateProgress(activeSyllabus.id, (prev) => ({
                ...prev,
                checkedPlanSteps: prev.checkedPlanSteps.includes(stepId)
                  ? prev.checkedPlanSteps.filter((id) => id !== stepId)
                  : [...prev.checkedPlanSteps, stepId],
              }));
            }}
            onToggleTip={(tipKey) => {
              updateProgress(activeSyllabus.id, (prev) => ({
                ...prev,
                checkedTips: prev.checkedTips.includes(tipKey)
                  ? prev.checkedTips.filter((id) => id !== tipKey)
                  : [...prev.checkedTips, tipKey],
              }));
            }}
            onToggleHomework={(hwKey) => {
              updateProgress(activeSyllabus.id, (prev) => ({
                ...prev,
                checkedHomework: prev.checkedHomework.includes(hwKey)
                  ? prev.checkedHomework.filter((id) => id !== hwKey)
                  : [...prev.checkedHomework, hwKey],
              }));
            }}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12 no-print">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            Aula Viva · Contenido generado por{' '}
            <strong className="font-semibold text-slate-700">Manuel Alcalá</strong>
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <span className="math-expr">
              {allSyllabi.length} {allSyllabi.length === 1 ? 'temario' : 'temarios'} en biblioteca
            </span>
            <span aria-hidden="true">·</span>
            <span>Progreso guardado {user && isTeacher ? 'en la nube' : 'localmente'}</span>
            <span aria-hidden="true">·</span>
            {isTeacher ? (
              <button
                type="button"
                onClick={exitToStudentMode}
                className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Salir a vista alumno</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowTeacherAuth(true)}
                className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                <Lock className="h-3 w-3" />
                <span>Acceso profesor</span>
              </button>
            )}
          </div>
        </div>
      </footer>

      {showModal && isTeacher && (
        <SyllabusModal
          editingSyllabus={editingSyllabus}
          onClose={() => {
            setShowModal(false);
            setEditingSyllabus(null);
          }}
          onSave={handleSaveSyllabus}
        />
      )}

      {showTeacherAuth && (
        <TeacherAuthModal
          user={user}
          onClose={() => setShowTeacherAuth(false)}
          onUnlock={enterTeacherMode}
          onGoogleSignIn={handleGoogleSignIn}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
