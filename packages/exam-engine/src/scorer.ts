import type {
  ExamQuestion,
  QuestionResult,
  ExamSummary,
  CountryStandard,
  ScoreDimensionBreakdown
} from './types.js';

/**
 * Calculates difficulty weighting for a question (d=1: 0.8, d=3: 1.2, d=5: 1.6).
 */
export function getDifficultyWeight(difficulty: number): number {
  const clamped = Math.max(1, Math.min(5, Math.round(difficulty)));
  return 0.6 + (clamped * 0.2);
}

/**
 * Returns performance level descriptor for Colombian ICFES Saber 11 score (0-500 scale).
 */
export function getIcfesPerformanceLevel(score: number): string {
  if (score >= 426) return 'Avanzado';
  if (score >= 326) return 'Satisfactorio';
  if (score >= 200) return 'Mínimo';
  return 'Insuficiente';
}

/**
 * Returns performance level descriptor for Chilean PAES score (100-1000 scale).
 */
export function getPaesPerformanceLevel(score: number): string {
  if (score >= 750) return 'Avanzado';
  if (score >= 600) return 'Intermedio Alto';
  if (score >= 450) return 'Intermedio Bajo';
  return 'Inicial';
}

/**
 * Generates question-by-question graded results.
 */
export function evaluateQuestionResults(
  questions: ExamQuestion[],
  answers: Record<string, string>
): QuestionResult[] {
  return questions.map((q) => {
    const selectedOptionId = answers[q.id] || null;
    const isCorrect = selectedOptionId !== null &&
      selectedOptionId.toUpperCase() === q.correctOptionId.toUpperCase();

    // Determine relevant pedagogical feedback
    let feedback: string | undefined;
    if (selectedOptionId) {
      const selectedOpt = q.options.find(
        (o) => o.id.toUpperCase() === selectedOptionId.toUpperCase()
      );
      feedback = selectedOpt?.feedback;
    }

    if (!feedback) {
      const correctOpt = q.options.find(
        (o) => o.id.toUpperCase() === q.correctOptionId.toUpperCase()
      );
      feedback = correctOpt?.feedback;
    }

    return {
      questionId: q.id,
      selectedOptionId,
      correctOptionId: q.correctOptionId,
      isCorrect,
      difficulty: q.difficulty,
      explanation: q.explanation,
      feedback,
      bloom: q.bloom,
      competency: q.competency
    };
  });
}

/**
 * Generates dimensional diagnostic breakdowns (by difficulty, bloom, competency).
 */
export function computeBreakdowns(
  results: QuestionResult[]
): NonNullable<ExamSummary['breakdown']> {
  const byDifficulty: Record<number, { total: number; correct: number }> = {};
  const byBloom: Record<string, { total: number; correct: number }> = {};
  const byCompetency: Record<string, { total: number; correct: number }> = {};

  for (const r of results) {
    // Difficulty breakdown
    const diff = r.difficulty;
    if (!byDifficulty[diff]) byDifficulty[diff] = { total: 0, correct: 0 };
    byDifficulty[diff].total += 1;
    if (r.isCorrect) byDifficulty[diff].correct += 1;

    // Bloom breakdown
    if (r.bloom) {
      if (!byBloom[r.bloom]) byBloom[r.bloom] = { total: 0, correct: 0 };
      byBloom[r.bloom].total += 1;
      if (r.isCorrect) byBloom[r.bloom].correct += 1;
    }

    // Competency breakdown
    if (r.competency) {
      if (!byCompetency[r.competency]) byCompetency[r.competency] = { total: 0, correct: 0 };
      byCompetency[r.competency].total += 1;
      if (r.isCorrect) byCompetency[r.competency].correct += 1;
    }
  }

  const formatDimension = (map: Record<string | number, { total: number; correct: number }>) => {
    const res: Record<string | number, ScoreDimensionBreakdown> = {};
    for (const [key, val] of Object.entries(map)) {
      res[key] = {
        total: val.total,
        correct: val.correct,
        accuracy: val.total > 0 ? Number((val.correct / val.total).toFixed(4)) : 0
      };
    }
    return res;
  };

  return {
    byDifficulty: formatDimension(byDifficulty) as Record<number, ScoreDimensionBreakdown>,
    byBloom: formatDimension(byBloom) as Record<string, ScoreDimensionBreakdown>,
    byCompetency: formatDimension(byCompetency) as Record<string, ScoreDimensionBreakdown>
  };
}

/**
 * Calculates standardized ICFES score (0 - 500 scale).
 */
export function calculateIcfesScore(
  questions: ExamQuestion[],
  answers: Record<string, string>,
  elapsedSeconds = 0,
  totalTimeSeconds = 0
): ExamSummary {
  const results = evaluateQuestionResults(questions, answers);
  const totalQuestions = questions.length;

  if (totalQuestions === 0) {
    return {
      standard: 'ICFES',
      status: 'GRADED',
      score: 0,
      scaleMin: 0,
      scaleMax: 500,
      accuracy: 0,
      totalQuestions: 0,
      answeredCount: 0,
      correctCount: 0,
      incorrectCount: 0,
      unansweredCount: 0,
      elapsedSeconds,
      totalTimeSeconds,
      performanceLevel: 'Insuficiente',
      results: []
    };
  }

  let totalWeight = 0;
  let earnedWeight = 0;
  let correctCount = 0;
  let answeredCount = 0;

  for (let i = 0; i < totalQuestions; i++) {
    const q = questions[i];
    const r = results[i];
    const weight = getDifficultyWeight(q.difficulty);

    totalWeight += weight;

    if (r.selectedOptionId !== null) {
      answeredCount++;
    }

    if (r.isCorrect) {
      earnedWeight += weight;
      correctCount++;
    }
  }

  const incorrectCount = answeredCount - correctCount;
  const unansweredCount = totalQuestions - answeredCount;
  const accuracy = totalQuestions > 0 ? Number((correctCount / totalQuestions).toFixed(4)) : 0;

  // Standardized ICFES 0-500 calculation
  const weightedRatio = totalWeight > 0 ? earnedWeight / totalWeight : 0;
  const score = Math.max(0, Math.min(500, Math.round(weightedRatio * 500)));
  const performanceLevel = getIcfesPerformanceLevel(score);

  return {
    standard: 'ICFES',
    status: 'GRADED',
    score,
    scaleMin: 0,
    scaleMax: 500,
    accuracy,
    totalQuestions,
    answeredCount,
    correctCount,
    incorrectCount,
    unansweredCount,
    elapsedSeconds,
    totalTimeSeconds,
    performanceLevel,
    results,
    breakdown: computeBreakdowns(results)
  };
}

/**
 * Calculates standardized Chilean PAES score (100 - 1000 scale).
 */
export function calculatePaesScore(
  questions: ExamQuestion[],
  answers: Record<string, string>,
  elapsedSeconds = 0,
  totalTimeSeconds = 0
): ExamSummary {
  const results = evaluateQuestionResults(questions, answers);
  const totalQuestions = questions.length;

  if (totalQuestions === 0) {
    return {
      standard: 'PAES',
      status: 'GRADED',
      score: 100,
      scaleMin: 100,
      scaleMax: 1000,
      accuracy: 0,
      totalQuestions: 0,
      answeredCount: 0,
      correctCount: 0,
      incorrectCount: 0,
      unansweredCount: 0,
      elapsedSeconds,
      totalTimeSeconds,
      performanceLevel: 'Inicial',
      results: []
    };
  }

  let totalWeight = 0;
  let earnedWeight = 0;
  let correctCount = 0;
  let answeredCount = 0;

  for (let i = 0; i < totalQuestions; i++) {
    const q = questions[i];
    const r = results[i];
    const weight = getDifficultyWeight(q.difficulty);

    totalWeight += weight;

    if (r.selectedOptionId !== null) {
      answeredCount++;
    }

    if (r.isCorrect) {
      earnedWeight += weight;
      correctCount++;
    }
  }

  const incorrectCount = answeredCount - correctCount;
  const unansweredCount = totalQuestions - answeredCount;
  const accuracy = totalQuestions > 0 ? Number((correctCount / totalQuestions).toFixed(4)) : 0;

  // Standardized PAES 100-1000 calculation: base 100 + (ratio * 900)
  const weightedRatio = totalWeight > 0 ? earnedWeight / totalWeight : 0;
  const score = Math.max(100, Math.min(1000, Math.round(100 + (weightedRatio * 900))));
  const performanceLevel = getPaesPerformanceLevel(score);

  return {
    standard: 'PAES',
    status: 'GRADED',
    score,
    scaleMin: 100,
    scaleMax: 1000,
    accuracy,
    totalQuestions,
    answeredCount,
    correctCount,
    incorrectCount,
    unansweredCount,
    elapsedSeconds,
    totalTimeSeconds,
    performanceLevel,
    results,
    breakdown: computeBreakdowns(results)
  };
}

/**
 * Universal Local Scorer engine class for offline standardized exam evaluation.
 */
export class LocalScorer {
  /**
   * Scores an exam based on the chosen standard (default: ICFES).
   */
  public static score(
    questions: ExamQuestion[],
    answers: Record<string, string>,
    standard: CountryStandard = 'ICFES',
    elapsedSeconds = 0,
    totalTimeSeconds = 0
  ): ExamSummary {
    if (standard === 'PAES') {
      return calculatePaesScore(questions, answers, elapsedSeconds, totalTimeSeconds);
    }
    return calculateIcfesScore(questions, answers, elapsedSeconds, totalTimeSeconds);
  }

  public static scoreIcfes(
    questions: ExamQuestion[],
    answers: Record<string, string>,
    elapsedSeconds = 0,
    totalTimeSeconds = 0
  ): ExamSummary {
    return calculateIcfesScore(questions, answers, elapsedSeconds, totalTimeSeconds);
  }

  public static scorePaes(
    questions: ExamQuestion[],
    answers: Record<string, string>,
    elapsedSeconds = 0,
    totalTimeSeconds = 0
  ): ExamSummary {
    return calculatePaesScore(questions, answers, elapsedSeconds, totalTimeSeconds);
  }
}
