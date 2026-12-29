import { useMemo, useRef, useState } from 'react';
import { FileUp, Save, X } from 'lucide-react';
import { parseMarkdownToSyllabus, SAMPLE_TEMPLATE_MARKDOWN } from '../lib/markdownParser';
import type { Syllabus, ThemeColor } from '../types';

interface SyllabusModalProps {
  editingSyllabus?: Syllabus | null;
  onClose: () => void;
  onSave: (syllabus: Syllabus, isNew: boolean) => Promise<void> | void;
}

const COLOR_OPTIONS: { id: ThemeColor; label: string; dot: string }[] = [
  { id: 'cobalt', label: 'Cobalto', dot: 'bg-blue-700' },
  { id: 'emerald', label: 'Esmeralda', dot: 'bg-emerald-600' },
  { id: 'amber', label: 'Ámbar', dot: 'bg-amber-600' },
  { id: 'sky', label: 'Cielo', dot: 'bg-sky-600' },
  { id: 'slate', label: 'Pizarra', dot: 'bg-slate-700' },
];

export default function SyllabusModal({
  editingSyllabus,
  onClose,
  onSave,
}: SyllabusModalProps) {
  const isEditing = !!editingSyllabus;
  const [title, setTitle] = useState(editingSyllabus?.title || '');
  const [subtitle, setSubtitle] = useState(editingSyllabus?.subtitle || '');
  const [subject, setSubject] = useState(editingSyllabus?.subject || 'Matemáticas');
  const [level, setLevel] = useState(editingSyllabus?.level || '4º ESO');
  const [themeColor, setThemeColor] = useState<ThemeColor>(editingSyllabus?.themeColor || 'sky');
  const [sourceFileName, setSourceFileName] = useState(editingSyllabus?.sourceFileName || '');
  const [rawMarkdown, setRawMarkdown] = useState(
    editingSyllabus?.rawMarkdown || SAMPLE_TEMPLATE_MARKDOWN
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const preview = useMemo(
    () =>
      parseMarkdownToSyllabus({
        id: editingSyllabus?.id || 'preview',
        rawMarkdown: rawMarkdown || '# Nuevo temario',
        title: title || undefined,
        subtitle: subtitle || undefined,
        subject,
        level,
        themeColor,
        sourceFileName,
      }),
    [editingSyllabus?.id, rawMarkdown, title, subtitle, subject, level, themeColor, sourceFileName]
  );

  const handleFileChange = (file?: File | null) => {
    if (!file) return;
    if (file.size > 200_000) {
      setErrorMsg('El archivo es demasiado grande (máximo 200 KB).');
      return;
    }
    setErrorMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '').slice(0, 45000);
      setRawMarkdown(content);
      setSourceFileName(file.name);
      const h1 = content.match(/^#\s+(.+)$/m);
      if (h1 && !title) setTitle(h1[1].trim().slice(0, 120));
    };
    reader.readAsText(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalMarkdown = rawMarkdown.trim();
    if (!finalMarkdown) {
      setErrorMsg('Escribe o importa el contenido del temario.');
      return;
    }
    if (finalMarkdown.length > 45000) {
      setErrorMsg('El contenido supera el límite de 45.000 caracteres.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      const slugBase = (title.trim() || preview.title || 'temario')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 50);
      const id = editingSyllabus?.id || `${slugBase || 'temario'}-${Date.now().toString(36)}`;

      const built = parseMarkdownToSyllabus({
        id,
        rawMarkdown: finalMarkdown,
        title: title.trim() || undefined,
        subtitle: subtitle.trim() || undefined,
        subject: subject.trim() || 'General',
        level: level.trim() || 'Personalizado',
        themeColor,
        sourceFileName: sourceFileName.trim() || 'editor-manual.md',
        ownerId: editingSyllabus?.ownerId,
      });

      await onSave(built, !isEditing);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar el temario. Inténtalo de nuevo.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Editar temario' : 'Añadir nuevo temario'}
    >
      <div className="max-h-[92vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {isEditing ? 'Editar temario' : 'Añadir nuevo temario'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Importa un archivo .md/.txt o pega tus apuntes con títulos ## para convertirlos en bloques interactivos.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            aria-label="Cerrar ventana"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Import Dropzone */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3">
            <div className="text-sm text-slate-700">
              <strong className="font-medium text-slate-900">Importar archivo:</strong>{' '}
              {sourceFileName ? (
                <span className="math-expr text-xs text-blue-700">{sourceFileName}</span>
              ) : (
                <span className="text-slate-500">Markdown (.md) o texto plano (.txt)</span>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".md,.txt,.markdown"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <FileUp className="h-3.5 w-3.5" />
              Elegir archivo
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="syl-title" className="text-xs font-medium text-slate-700 block">
                Título del temario (opcional si va en # )
              </label>
              <input
                id="syl-title"
                type="text"
                maxLength={120}
                placeholder="Ej. Ecuaciones y sistemas"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="syl-subtitle" className="text-xs font-medium text-slate-700 block">
                Subtítulo o fecha de clase
              </label>
              <input
                id="syl-subtitle"
                type="text"
                maxLength={240}
                placeholder="Ej. Clase de repaso · Tema 4"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="syl-subject" className="text-xs font-medium text-slate-700 block">
                Asignatura
              </label>
              <input
                id="syl-subject"
                type="text"
                maxLength={60}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="syl-level" className="text-xs font-medium text-slate-700 block">
                Nivel o curso
              </label>
              <input
                id="syl-level"
                type="text"
                maxLength={60}
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-slate-700 block">Color identificador</span>
            <div className="flex flex-wrap gap-2">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setThemeColor(c.id)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    themeColor === c.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${c.dot}`} />
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Markdown editor */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="syl-md" className="font-medium text-slate-700">
                Contenido en Markdown
              </label>
              <span className="math-expr text-slate-500">
                Detectados: {preview.blocks.length} bloques · {preview.flashcards.length} tarjetas ·{' '}
                {preview.quizQuestions.length} preguntas
              </span>
            </div>
            <textarea
              id="syl-md"
              rows={11}
              maxLength={45000}
              value={rawMarkdown}
              onChange={(e) => setRawMarkdown(e.target.value)}
              className="math-expr w-full rounded-xl border border-slate-300 p-3.5 text-xs leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Guardando...' : isEditing ? 'Guardar cambios' : 'Crear temario'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
