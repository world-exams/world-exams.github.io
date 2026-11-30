/**
 * Supported national examination standards.
 * - 'ICFES': Colombian standard (Saber 11, scale 0-500).
 * - 'PAES': Chilean standard (Prueba de Acceso a la Educación Superior, scale 100-1000).
 */
export type CountryStandard = 'ICFES' | 'PAES';

/**
 * Multiple choice option for an exam question.
 */
export interface Option {
  /** Identifier for option (typically 'A', 'B', 'C', 'D') */
  id: string;
  /** Option label/body text */
  text: string;
  /** Pedagogical feedback explaining why this option is correct or incorrect */
  feedback?: string;
}

/**
 * Bloom's taxonomy cognitive levels.
 */
export type BloomLevel =
  | 'Remember'
  | 'Understand'
  | 'Apply'
  | 'Analyze'
  | 'Evaluate'
  | 'Create'
  | string;

/**
 * Standardized exam question model.
 */
export interface ExamQuestion {
  /** Unique question identifier */
  id: string;
  /** Main question prompt or problem statement */
  text: string;
  /** List of answer options (typically 4: A-D) */
  options: Option[];
  /** Correct option identifier ('A', 'B', 'C', or 'D') */
  correctOptionId: string;
  /** Comprehensive pedagogical explanation */
  explanation: string;
  /** Normalized difficulty on a 1-5 scale (1: very easy, 5: very hard) */
  difficulty: number;
  /** Bloom taxonomy cognitive level */
  bloom?: BloomLevel;
  /** Evaluated competency or curriculum axis */
  competency?: string;
  /** Shared contextual reading text, problem scenario, or passage */
  context?: string;
  /** Section or module part name */
  part?: string;
  /** Variant index in bundle */
  variantNumber?: number;
  /** Variant classification (e.g. 'Original', 'Fácil A', 'Media B') */
  variantType?: string;
  /** Grade level (e.g. 11 for Saber 11) */
  grade?: number;
  /** Academic subject */
  subject?: string;
  /** Curriculum topic */
  topic?: string;
}

/**
 * Lifecycle states of an exam simulation session.
 */
export type ExamStatus =
  | 'INITIALIZED'
  | 'IN_PROGRESS'
  | 'PAUSED'
  | 'SUBMITTED'
  | 'GRADED';

/**
 * Full state snapshot of an active or completed exam session.
 */
export interface ExamState {
  /** Current state machine phase */
  status: ExamStatus;
  /** Zero-based index of currently active question */
  currentIndex: number;
  /** Map of questionId -> selectedOptionId */
  answers: Record<string, string>;
  /** Array of question IDs flagged/bookmarked by student for review */
  flaggedQuestionIds: string[];
  /** Remaining countdown time in seconds */
  timeRemainingSeconds: number;
  /** Allocated total time limit in seconds */
  totalTimeSeconds: number;
  /** Total elapsed time during active simulation in seconds */
  elapsedSeconds: number;
  /** ISO timestamp when exam transitioned to IN_PROGRESS */
  startedAt?: string;
  /** ISO timestamp when exam was submitted */
  completedAt?: string;
  /** The questions included in this exam session */
  questions: ExamQuestion[];
}

/**
 * Graded evaluation result for an individual question.
 */
export interface QuestionResult {
  questionId: string;
  selectedOptionId: string | null;
  correctOptionId: string;
  isCorrect: boolean;
  difficulty: number;
  timeSpentSeconds?: number;
  explanation?: string;
  feedback?: string;
  bloom?: BloomLevel;
  competency?: string;
}

/**
 * Breakdown by dimension (difficulty, bloom, competency).
 */
export interface ScoreDimensionBreakdown {
  total: number;
  correct: number;
  accuracy: number;
}

/**
 * Aggregated statistics and score report for an exam.
 */
export interface ExamSummary {
  standard: CountryStandard;
  status: ExamStatus;
  /** Standardized score (0-500 for ICFES, 100-1000 for PAES) */
  score: number;
  /** Minimum theoretical score on standard scale */
  scaleMin: number;
  /** Maximum theoretical score on standard scale */
  scaleMax: number;
  /** Proportion of questions answered correctly (0.0 to 1.0) */
  accuracy: number;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  elapsedSeconds: number;
  totalTimeSeconds: number;
  /** Standard performance level descriptor */
  performanceLevel: string;
  /** Detailed question-by-question results */
  results: QuestionResult[];
  /** Diagnostic breakdown by cognitive and difficulty dimensions */
  breakdown?: {
    byDifficulty?: Record<number, ScoreDimensionBreakdown>;
    byBloom?: Record<string, ScoreDimensionBreakdown>;
    byCompetency?: Record<string, ScoreDimensionBreakdown>;
  };
}

/**
 * Configuration options for initializing an exam session.
 */
export interface ExamSessionConfig {
  questions: ExamQuestion[];
  timeLimitSeconds?: number;
  countryStandard?: CountryStandard;
}
