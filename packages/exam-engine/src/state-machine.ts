import type {
  ExamQuestion,
  ExamState,
  ExamStatus,
  ExamSummary,
  CountryStandard,
  ExamSessionConfig
} from './types.js';
import { LocalScorer } from './scorer.js';

export type StateListener = (state: ExamState) => void;

/**
 * Universal Exam Simulation State Machine.
 * Manages deterministic state transitions, timer countdown, navigation,
 * answer selection, bookmarking/flagging, submission, and grading.
 */
export class ExamStateMachine {
  private state: ExamState;
  private standard: CountryStandard;
  private summary: ExamSummary | null = null;
  private listeners: Set<StateListener> = new Set();

  constructor(config: ExamSessionConfig) {
    if (!config.questions || config.questions.length === 0) {
      throw new Error('ExamStateMachine requires at least one question.');
    }

    const totalTimeSeconds =
      config.timeLimitSeconds && config.timeLimitSeconds > 0
        ? config.timeLimitSeconds
        : config.questions.length * 120; // Default: 2 minutes per question

    this.standard = config.countryStandard ?? 'ICFES';

    this.state = {
      status: 'INITIALIZED',
      currentIndex: 0,
      answers: {},
      flaggedQuestionIds: [],
      timeRemainingSeconds: totalTimeSeconds,
      totalTimeSeconds,
      elapsedSeconds: 0,
      questions: [...config.questions]
    };
  }

  /**
   * Subscribes a listener callback to state changes.
   * Returns an unsubscribe function.
   */
  public subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    const snapshot = this.getState();
    for (const listener of this.listeners) {
      try {
        listener(snapshot);
      } catch (err) {
        // Prevent listener errors from breaking the state machine
        console.error('Error in ExamStateMachine listener:', err);
      }
    }
  }

  /**
   * Transitions from INITIALIZED to IN_PROGRESS.
   */
  public start(): ExamState {
    if (this.state.status !== 'INITIALIZED') {
      throw new Error(`Cannot start exam from status: "${this.state.status}".`);
    }

    this.state.status = 'IN_PROGRESS';
    this.state.startedAt = new Date().toISOString();
    this.notify();
    return this.getState();
  }

  /**
   * Transitions from IN_PROGRESS to PAUSED.
   */
  public pause(): ExamState {
    if (this.state.status !== 'IN_PROGRESS') {
      throw new Error(`Cannot pause exam from status: "${this.state.status}".`);
    }

    this.state.status = 'PAUSED';
    this.notify();
    return this.getState();
  }

  /**
   * Transitions from PAUSED to IN_PROGRESS.
   */
  public resume(): ExamState {
    if (this.state.status !== 'PAUSED') {
      throw new Error(`Cannot resume exam from status: "${this.state.status}".`);
    }

    this.state.status = 'IN_PROGRESS';
    this.notify();
    return this.getState();
  }

  /**
   * Advances the timer clock.
   * Automatically submits the exam when time expires.
   */
  public tick(seconds = 1): ExamState {
    if (this.state.status !== 'IN_PROGRESS') {
      return this.getState();
    }

    const step = Math.max(0, seconds);
    this.state.elapsedSeconds += step;
    this.state.timeRemainingSeconds = Math.max(0, this.state.timeRemainingSeconds - step);

    if (this.state.timeRemainingSeconds === 0) {
      this.submit();
      return this.getState();
    }

    this.notify();
    return this.getState();
  }

  /**
   * Selects an answer for a question.
   */
  public selectAnswer(questionId: string, optionId: string): ExamState {
    if (this.state.status !== 'IN_PROGRESS') {
      throw new Error(
        `Cannot select answer when exam status is "${this.state.status}". Exam must be IN_PROGRESS.`
      );
    }

    const question = this.state.questions.find((q) => q.id === questionId);
    if (!question) {
      throw new Error(`Question with id "${questionId}" not found in current exam.`);
    }

    const normalizedOpt = optionId.trim().toUpperCase();
    const optionExists = question.options.some((o) => o.id.toUpperCase() === normalizedOpt);
    if (!optionExists) {
      throw new Error(
        `Option "${normalizedOpt}" does not exist for question "${questionId}". Available: ${question.options.map((o) => o.id).join(', ')}`
      );
    }

    this.state.answers[questionId] = normalizedOpt;
    this.notify();
    return this.getState();
  }

  /**
   * Clears a previously selected answer for a question.
   */
  public clearAnswer(questionId: string): ExamState {
    if (this.state.status !== 'IN_PROGRESS') {
      throw new Error(
        `Cannot clear answer when exam status is "${this.state.status}". Exam must be IN_PROGRESS.`
      );
    }

    if (questionId in this.state.answers) {
      delete this.state.answers[questionId];
      this.notify();
    }

    return this.getState();
  }

  /**
   * Toggles bookmark / flagged status for a question.
   */
  public toggleFlag(questionId: string): ExamState {
    if (this.state.status === 'GRADED') {
      throw new Error('Cannot toggle flags after exam has been GRADED.');
    }

    const idx = this.state.flaggedQuestionIds.indexOf(questionId);
    if (idx >= 0) {
      this.state.flaggedQuestionIds.splice(idx, 1);
    } else {
      this.state.flaggedQuestionIds.push(questionId);
    }

    this.notify();
    return this.getState();
  }

  /**
   * Checks if a question is currently flagged.
   */
  public isFlagged(questionId: string): boolean {
    return this.state.flaggedQuestionIds.includes(questionId);
  }

  /**
   * Sets the active question index with bounds checking.
   */
  public navigateTo(index: number): ExamState {
    if (index < 0 || index >= this.state.questions.length) {
      throw new Error(
        `Index ${index} out of bounds for questions length ${this.state.questions.length}.`
      );
    }

    this.state.currentIndex = index;
    this.notify();
    return this.getState();
  }

  /**
   * Moves to the next question if available.
   */
  public nextQuestion(): ExamState {
    if (this.state.currentIndex < this.state.questions.length - 1) {
      this.state.currentIndex++;
      this.notify();
    }
    return this.getState();
  }

  /**
   * Moves to the previous question if available.
   */
  public previousQuestion(): ExamState {
    if (this.state.currentIndex > 0) {
      this.state.currentIndex--;
      this.notify();
    }
    return this.getState();
  }

  /**
   * Transitions from IN_PROGRESS or PAUSED to SUBMITTED.
   */
  public submit(): ExamState {
    if (this.state.status !== 'IN_PROGRESS' && this.state.status !== 'PAUSED') {
      if (this.state.status === 'SUBMITTED' || this.state.status === 'GRADED') {
        return this.getState();
      }
      throw new Error(`Cannot submit exam from status "${this.state.status}".`);
    }

    this.state.status = 'SUBMITTED';
    this.state.completedAt = new Date().toISOString();
    this.notify();
    return this.getState();
  }

  /**
   * Transitions to GRADED and computes final standardized scoring summary.
   */
  public grade(
    customScorer?: (
      questions: ExamQuestion[],
      answers: Record<string, string>,
      standard: CountryStandard,
      elapsedSeconds: number,
      totalTimeSeconds: number
    ) => ExamSummary
  ): ExamSummary {
    if (this.state.status === 'INITIALIZED') {
      throw new Error('Cannot grade exam that has not been started.');
    }

    if (this.state.status === 'IN_PROGRESS' || this.state.status === 'PAUSED') {
      this.submit();
    }

    if (customScorer) {
      this.summary = customScorer(
        this.state.questions,
        this.state.answers,
        this.standard,
        this.state.elapsedSeconds,
        this.state.totalTimeSeconds
      );
    } else {
      this.summary = LocalScorer.score(
        this.state.questions,
        this.state.answers,
        this.standard,
        this.state.elapsedSeconds,
        this.state.totalTimeSeconds
      );
    }

    this.state.status = 'GRADED';
    this.notify();
    return this.summary;
  }

  /**
   * Returns a snapshot of the current state.
   */
  public getState(): ExamState {
    return {
      status: this.state.status,
      currentIndex: this.state.currentIndex,
      answers: { ...this.state.answers },
      flaggedQuestionIds: [...this.state.flaggedQuestionIds],
      timeRemainingSeconds: this.state.timeRemainingSeconds,
      totalTimeSeconds: this.state.totalTimeSeconds,
      elapsedSeconds: this.state.elapsedSeconds,
      startedAt: this.state.startedAt,
      completedAt: this.state.completedAt,
      questions: [...this.state.questions]
    };
  }

  /**
   * Returns current active question.
   */
  public getCurrentQuestion(): ExamQuestion | undefined {
    return this.state.questions[this.state.currentIndex];
  }

  /**
   * Returns calculated summary if graded, otherwise null.
   */
  public getSummary(): ExamSummary | null {
    return this.summary;
  }

  /**
   * Returns configured standard.
   */
  public getStandard(): CountryStandard {
    return this.standard;
  }

  /**
   * Returns progress counts.
   */
  public getProgress(): {
    answered: number;
    total: number;
    percentage: number;
    flagged: number;
  } {
    const total = this.state.questions.length;
    const answered = Object.keys(this.state.answers).length;
    const flagged = this.state.flaggedQuestionIds.length;
    const percentage = total > 0 ? Math.round((answered / total) * 100) : 0;

    return { answered, total, percentage, flagged };
  }
}
