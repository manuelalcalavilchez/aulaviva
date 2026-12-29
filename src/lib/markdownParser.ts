import type {
  FlashcardItem,
  QuizQuestion,
  SessionStep,
  Syllabus,
  SyllabusBlock,
  ThemeColor,
} from '../types';

export function parseMarkdownToSyllabus(params: {
  id: string;
  rawMarkdown: string;
  title?: string;
  subtitle?: string;
  subject?: string;
  level?: string;
  themeColor?: ThemeColor;
  sourceFileName?: string;
  ownerId?: string;
}): Syllabus {
  const {
    id,
    rawMarkdown,
    subject = 'General',
    level = 'Personalizado',
    themeColor = 'sky',
    sourceFileName = 'temario-importado.md',
    ownerId,
  } = params;

  const lines = rawMarkdown.replace(/\r\n/g, '\n').split('\n');
  let detectedTitle = params.title?.trim() || '';
  let detectedSubtitle = params.subtitle?.trim() || '';

  const blocks: SyllabusBlock[] = [];
  const sessionPlan: SessionStep[] = [];
  const teachingTips: string[] = [];
  const homework: string[] = [];
  const materials: string[] = [];
  const flashcards: FlashcardItem[] = [];
  const quizQuestions: QuizQuestion[] = [];

  let currentBlock: SyllabusBlock | null = null;
  let currentSubHeading = '';
  let currentSpecialSection: 'none' | 'plan' | 'tips' | 'homework' | 'materials' = 'none';

  const flushBlock = () => {
    if (currentBlock) {
      if (!currentBlock.summary) {
        const firstPara = currentBlock.rawSections?.[0]?.paragraphs[0];
        const firstBullet = currentBlock.rawSections?.[0]?.bullets[0];
        currentBlock.summary =
          firstPara || firstBullet || 'Repasa los conceptos clave y ejercicios de este bloque.';
      }
      if (!currentBlock.analogy) {
        currentBlock.analogy = 'Resume este bloque en una sola frase para fijar la idea principal.';
      }
      blocks.push(currentBlock);
      currentBlock = null;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.trim();
    if (!line || line === '---') continue;

    // H1 -> title
    if (line.startsWith('# ')) {
      if (!detectedTitle) detectedTitle = line.slice(2).trim();
      continue;
    }

    // H2 -> section / block
    if (line.startsWith('## ')) {
      const heading = line.slice(3).trim();
      const lower = heading.toLowerCase();

      if (!detectedSubtitle && blocks.length === 0 && !currentBlock && (lower.includes('—') || lower.includes('-') || lower.includes('pág'))) {
        detectedSubtitle = heading;
        continue;
      }

      if (lower.includes('plan de sesi') || lower.includes('cronograma')) {
        flushBlock();
        currentSpecialSection = 'plan';
        continue;
      }
      if (lower.includes('cómo darla') || lower.includes('consejos') || lower.includes('tips')) {
        flushBlock();
        currentSpecialSection = 'tips';
        continue;
      }
      if (lower.includes('tarea') || lower.includes('deberes')) {
        flushBlock();
        currentSpecialSection = 'homework';
        continue;
      }
      if (lower.includes('material')) {
        flushBlock();
        currentSpecialSection = 'materials';
        continue;
      }

      flushBlock();
      currentSpecialSection = 'none';
      currentSubHeading = '';
      const pageMatch = heading.match(/\(([^)]*p[aá]g[^)]*)\)/i);
      currentBlock = {
        id: `b-${blocks.length + 1}`,
        order: blocks.length + 1,
        title: heading.replace(/\([^)]*p[aá]g[^)]*\)/i, '').trim(),
        bookPage: pageMatch?.[1],
        summary: '',
        analogy: '',
        rules: [],
        tips: [],
        examples: [],
        exercises: [],
        mistakes: [],
        rawSections: [{ heading: 'Conceptos', bullets: [], paragraphs: [] }],
      };
      continue;
    }

    // Handle special sections
    if (currentSpecialSection === 'plan') {
      if (line.startsWith('|') && !line.includes('---') && !line.toLowerCase().includes('tiempo')) {
        const cols = line.split('|').map((c) => c.trim()).filter(Boolean);
        if (cols.length >= 2) {
          sessionPlan.push({
            id: `plan-${sessionPlan.length + 1}`,
            timeRange: cols[0],
            durationMin: 10,
            activity: cols[1],
            mode: 'full',
          });
        }
      } else if (/^[-*•]|\d+\./.test(line)) {
        sessionPlan.push({
          id: `plan-${sessionPlan.length + 1}`,
          timeRange: `Paso ${sessionPlan.length + 1}`,
          durationMin: 10,
          activity: line.replace(/^([-*•]|\d+\.)\s*/, ''),
          mode: 'full',
        });
      }
      continue;
    }

    if (currentSpecialSection === 'tips' && /^[-*•]|\d+\./.test(line)) {
      teachingTips.push(line.replace(/^([-*•]|\d+\.)\s*/, ''));
      continue;
    }
    if (currentSpecialSection === 'homework' && /^[-*•]|\d+\./.test(line)) {
      homework.push(line.replace(/^([-*•]|\d+\.)\s*/, ''));
      continue;
    }
    if (currentSpecialSection === 'materials' && /^[-*•]|\d+\./.test(line)) {
      materials.push(line.replace(/^([-*•]|\d+\.)\s*/, ''));
      continue;
    }

    // Auto-create first block if user pasted text without H2
    if (!currentBlock) {
      currentBlock = {
        id: 'b-1',
        order: 1,
        title: detectedTitle || 'Resumen general',
        summary: '',
        analogy: '',
        rules: [],
        tips: [],
        examples: [],
        exercises: [],
        mistakes: [],
        rawSections: [{ heading: 'Puntos principales', bullets: [], paragraphs: [] }],
      };
    }

    // H3 -> subsection
    if (line.startsWith('### ')) {
      currentSubHeading = line.slice(4).trim();
      currentBlock.rawSections = currentBlock.rawSections || [];
      currentBlock.rawSections.push({ heading: currentSubHeading, bullets: [], paragraphs: [] });
      continue;
    }

    // Blockquote -> analogy / key quote
    if (line.startsWith('>')) {
      const quote = line.replace(/^>\s*/, '').trim();
      if (!currentBlock.analogy) currentBlock.analogy = quote;
      else currentBlock.tips.push(quote);
      continue;
    }

    const activeSection =
      currentBlock.rawSections?.[currentBlock.rawSections.length - 1];

    // Bullet / numbered line
    if (/^[-*•]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
      const clean = line.replace(/^([-*•]|\d+\.)\s+/, '').replace(/\*\*/g, '');
      const subLower = currentSubHeading.toLowerCase();

      if (subLower.includes('error') || subLower.includes('trampa')) {
        currentBlock.mistakes.push({
          wrong: 'Revisa este error frecuente',
          right: clean,
          explanation: 'Tenlo presente al repasar este bloque.',
        });
      } else if (subLower.includes('ejercicio') || subLower.includes('actividad')) {
        const splitIdx = clean.indexOf(':');
        currentBlock.exercises.push({
          id: `${currentBlock.id}-ex-${currentBlock.exercises.length + 1}`,
          code: splitIdx > 0 && splitIdx < 24 ? clean.slice(0, splitIdx) : `Ejercicio ${currentBlock.exercises.length + 1}`,
          prompt: splitIdx > 0 && splitIdx < 24 ? clean.slice(splitIdx + 1).trim() : clean,
          answer: 'Verifica la solución junto con tu cuaderno.',
        });
      } else if (subLower.includes('ejemplo')) {
        const eq = clean.split('=');
        currentBlock.examples.push({
          expression: eq[0]?.trim() || clean,
          result: eq.length > 1 ? eq.slice(1).join('=').trim() : 'Ver detalle',
        });
      } else {
        const colon = clean.indexOf(':');
        if (colon > 2 && colon < 42) {
          currentBlock.rules.push({
            title: clean.slice(0, colon).trim(),
            formula: clean.slice(colon + 1).trim(),
            meaning: '',
          });
          flashcards.push({
            id: `fc-${currentBlock.id}-${flashcards.length + 1}`,
            blockId: currentBlock.id,
            front: clean.slice(0, colon).trim(),
            back: clean.slice(colon + 1).trim(),
          });
        } else {
          currentBlock.tips.push(clean);
        }
      }

      activeSection?.bullets.push(clean);
      continue;
    }

    // Bold exercise line like **14.** ...
    if (line.startsWith('**') && line.includes('**')) {
      const clean = line.replace(/\*\*/g, '');
      const colonIdx = clean.indexOf(':');
      const dotIdx = clean.indexOf('.');
      const cut = colonIdx > 0 && colonIdx < 28 ? colonIdx : dotIdx > 0 && dotIdx < 20 ? dotIdx : -1;
      if (cut > 0) {
        currentBlock.exercises.push({
          id: `${currentBlock.id}-ex-${currentBlock.exercises.length + 1}`,
          code: clean.slice(0, cut).trim(),
          prompt: clean.slice(cut + 1).trim(),
          answer: 'Comprueba cada paso con tu guía.',
        });
      }
      activeSection?.paragraphs.push(clean);
      continue;
    }

    // Plain paragraph
    const cleanPara = line.replace(/\*\*/g, '');
    if (!currentBlock.summary) currentBlock.summary = cleanPara;
    activeSection?.paragraphs.push(cleanPara);
  }

  flushBlock();

  // Generate friendly flashcards & quiz questions from parsed blocks
  if (flashcards.length < 3) {
    blocks.forEach((b) => {
      if (b.summary) {
        flashcards.push({
          id: `fc-auto-${b.id}`,
          blockId: b.id,
          front: `¿Cuál es la idea principal de «${b.title}»?`,
          back: b.summary,
          tip: b.analogy,
        });
      }
    });
  }

  // Create practice quiz items dynamically from rules/flashcards
  const cardPool = flashcards.slice(0, 10);
  if (cardPool.length >= 2) {
    cardPool.forEach((card, idx) => {
      const distractors = cardPool
        .filter((_, j) => j !== idx)
        .map((c) => c.back)
        .slice(0, 3);
      while (distractors.length < 3) {
        distractors.push('Ninguna de las anteriores');
      }
      const options = [card.back, ...distractors];
      // deterministic rotate based on idx
      const shift = idx % options.length;
      const rotated = [...options.slice(shift), ...options.slice(0, shift)];
      quizQuestions.push({
        id: `q-auto-${idx + 1}`,
        blockId: card.blockId,
        kind: 'multiple-choice',
        prompt: card.front,
        options: rotated,
        correctIndex: rotated.indexOf(card.back),
        explanation: `${card.front}: ${card.back}`,
      });
    });
  }

  return {
    id,
    title: detectedTitle || 'Nuevo temario',
    subtitle: detectedSubtitle || `${blocks.length} bloques didácticos listos para explorar`,
    subject,
    level,
    themeColor,
    isBuiltIn: false,
    ownerId,
    sourceFileName,
    rawMarkdown,
    blocks: blocks.length > 0 ? blocks : [
      {
        id: 'b-1',
        order: 1,
        title: detectedTitle || 'Introducción',
        summary: rawMarkdown.slice(0, 260),
        analogy: 'Añade subtítulos con ## en Markdown para dividir el temario en bloques interactivos.',
        rules: [],
        tips: [],
        examples: [],
        exercises: [],
        mistakes: [],
      },
    ],
    sessionPlan:
      sessionPlan.length > 0
        ? sessionPlan
        : blocks.slice(0, 6).map((b, i) => ({
            id: `plan-${i + 1}`,
            timeRange: `${i * 15}–${(i + 1) * 15} min`,
            durationMin: 15,
            activity: b.title,
            mode: 'full',
          })),
    teachingTips:
      teachingTips.length > 0
        ? teachingTips
        : [
            'Pide al alumno que resuma el bloque con sus propias palabras.',
            'Resuelve el primer ejemplo guiado y deja el siguiente para que lo intente solo.',
          ],
    homework:
      homework.length > 0
        ? homework
        : ['Repasar las tarjetas de memoria y anotar cualquier duda concreta.'],
    materials:
      materials.length > 0 ? materials : ['Cuaderno, boli y este temario abierto.'],
    quizQuestions,
    flashcards,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export const SAMPLE_TEMPLATE_MARKDOWN = `# Título de tu nuevo temario
## Subtítulo o curso — Fecha opcional

## Bloque 1. Concepto principal (pág. 1)
Aquí va una explicación clara y breve del tema.

> Frase o analogía fácil de recordar.

### Reglas clave
- Regla 1: Fórmula o definición corta
- Regla 2: Segunda idea importante

### Ejemplos
- Ejemplo A = Resultado A
- Ejemplo B = Resultado B

### Ejercicios resueltos
- Actividad 1: Enunciado breve y solución

### Errores típicos
- Evitar confundir el signo al despejar

## Bloque 2. Segundo apartado
Otra sección lista para repasar con tarjetas y reto interactivo.

## Plan de sesión
| Tiempo | Qué hacer |
|---|---|
| 0-15 | Repaso inicial |
| 15-40 | Bloque 1 con ejemplos |
| 40-60 | Práctica y dudas |

## Cómo darla bien
- Que el alumno explique el concepto al final.

## Tarea para dejarle
- Terminar dos ejercicios del bloque 1.
`;
