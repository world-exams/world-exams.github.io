/**
 * @world-exams/exam-engine
 * Universal open-core exam simulation state machine, timer, question parser,
 * and offline standardized scoring engine for ICFES (Colombia) and PAES (Chile).
 */

// Types & Interfaces
export type {
  CountryStandard,
  Option,
  BloomLevel,
  ExamQuestion,
  ExamStatus,
  ExamState,
  QuestionResult,
  ScoreDimensionBreakdown,
  ExamSummary,
  ExamSessionConfig
} from './types.js';

// State Machine & Lifecycle
export {
  ExamStateMachine,
  type StateListener
} from './state-machine.js';

// Universal Question Parser
export {
  UniversalQuestionParser,
  parseFrontmatter,
  parseOptionsBlock,
  parseQuestionSection,
  normalizeDifficulty,
  cleanExplanation
} from './parser.js';

// Standalone Scorer Engine
export {
  LocalScorer,
  calculateIcfesScore,
  calculatePaesScore,
  getIcfesPerformanceLevel,
  getPaesPerformanceLevel,
  evaluateQuestionResults,
  computeBreakdowns,
  getDifficultyWeight
} from './scorer.js';
