export type ThemeColor = 'cobalt' | 'emerald' | 'amber' | 'sky' | 'slate';

export type UserRole = 'student' | 'teacher';

export type AppView = 'temarios' | 'laboratorio' | 'practica' | 'sesion';

export interface ExerciseStep {
  label: string;
  expression: string;
  note?: string;
  teacherNote?: string;
}

export interface ExerciseItem {
  id: string;
  code: string;
  prompt: string;
  answer: string;
  steps?: ExerciseStep[];
  isHighlighted?: boolean;
  tag?: string;
  teacherTag?: string;
  teacherNote?: string;
}

export interface MistakeItem {
  wrong: string;
  right: string;
  explanation: string;
}

export interface ConceptRule {
  title: string;
  formula: string;
  meaning: string;
}

export interface QuizQuestion {
  id: string;
  blockId: string;
  kind: 'multiple-choice' | 'spot-error';
  prompt: string;
  expression?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  hint?: string;
}

export interface FlashcardItem {
  id: string;
  blockId: string;
  front: string;
  frontMath?: string;
  back: string;
  tip?: string;
}

export interface DiagnosticItem {
  id: string;
  number: number;
  question: string;
  answer: string;
  tip: string;
}

export interface SyllabusBlock {
  id: string;
  order: number;
  title: string;
  bookPage?: string;
  summary: string;
  analogy: string;
  rules: ConceptRule[];
  tips: string[];
  teacherTips?: string[];
  examples: { expression: string; result: string; note?: string; teacherNote?: string }[];
  exercises: ExerciseItem[];
  challenge?: { title: string; prompt: string; solution: string };
  mistakes: MistakeItem[];
  rawSections?: { heading: string; bullets: string[]; paragraphs: string[] }[];
  labLink?: 'triangle' | 'extractor' | 'roots' | 'changebase';
}

export interface SessionStep {
  id: string;
  timeRange: string;
  durationMin: number;
  activity: string;
  mode: 'full' | 'express';
}

export interface Syllabus {
  id: string;
  title: string;
  subtitle: string;
  subject: string;
  level: string;
  author?: string;
  themeColor: ThemeColor;
  isBuiltIn: boolean;
  ownerId?: string;
  sourceFileName: string;
  rawMarkdown?: string;
  sessionMeta?: string;
  keyIdea?: {
    quote: string;
    example: string;
    breakdown: string[];
  };
  diagnostic?: DiagnosticItem[];
  blocks: SyllabusBlock[];
  sessionPlan: SessionStep[];
  teachingTips: string[];
  homework: string[];
  materials: string[];
  quizQuestions: QuizQuestion[];
  flashcards: FlashcardItem[];
  createdAt?: number;
  updatedAt?: number;
}

export interface SyllabusProgress {
  syllabusId: string;
  completedBlocks: string[];
  checkedPlanSteps: string[];
  checkedHomework: string[];
  checkedTips: string[];
  quizBestScore: number;
  quizAttempts: number;
  streakBest: number;
  xp: number;
  updatedAt: number;
}

export const EMPTY_PROGRESS = (syllabusId: string): SyllabusProgress => ({
  syllabusId,
  completedBlocks: [],
  checkedPlanSteps: [],
  checkedHomework: [],
  checkedTips: [],
  quizBestScore: 0,
  quizAttempts: 0,
  streakBest: 0,
  xp: 0,
  updatedAt: Date.now(),
});
