import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  UniversalQuestionParser,
  ExamStateMachine,
  LocalScorer,
  calculateIcfesScore,
  calculatePaesScore,
  normalizeDifficulty,
  cleanExplanation,
  type ExamQuestion
} from '../dist/index.js';

// 5 Open Educational Resources (OER) Sample Questions Bundle
export const OER_SAMPLE_BUNDLE = `---
id: oer-sample-bundle-2026
grado: 11
asignatura: ciencias-y-matematicas
tema: evaluacion-diagnostica-integral
total_questions: 5
country: colombia
---

# Bundle: Evaluación Diagnóstica OER para Simulación Estándar

Contexto global compartido: Este conjunto de preguntas evalúa competencias fundamentales
en razonamiento cuantitativo, lectura crítica, física básica, ciencias sociales y comprensión de textos.

## Question 1 [D3]
**ID:** OER-MAT-01
**Bloom:** Apply
**ICFES:** Razonamiento Cuantitativo
**Dificultad:** 3

### Enunciado
Una empresa de logística cobra una tarifa base de $15.000 COP más $2.500 COP por cada kilogramo de peso de un paquete. Si un cliente pagó un total de $45.000 COP, ¿cuántos kilogramos pesaba su paquete?

### Opciones
- [ ] A) 10 kg <!-- feedback: Incorrecto. Si pesara 10 kg, el costo sería $15.000 + $2.500(10) = $40.000 COP. -->
- [x] B) 12 kg <!-- feedback: Correcto. Despejando: (45.000 - 15.000) / 2.500 = 30.000 / 2.500 = 12 kg. -->
- [ ] C) 14 kg <!-- feedback: Incorrecto. Si pesara 14 kg, el costo sería $15.000 + $2.500(14) = $50.000 COP. -->
- [ ] D) 18 kg <!-- feedback: Incorrecto. Olvidaste restar la tarifa base antes de dividir por la tarifa por kg. -->

### Explicación Pedagógica
La relación lineal de costo es C = 15000 + 2500x. Para hallar x cuando C = 45000:
45000 - 15000 = 30000. Luego, x = 30000 / 2500 = 12 kg.

## Question 2 [D4]
**ID:** OER-LEC-02
**Bloom:** Analyze
**ICFES:** Reflexión y Evaluación
**Dificultad:** 4

### Enunciado
En un ensayo argumentativo, el autor afirma: "La tecnología no destruye el empleo, lo transforma; quienes se oponen al progreso automatizado repiten los mismos temores infundados de los tejedores británicos en la revolución industrial". ¿Qué recurso argumentativo utiliza primordialmente el autor en este fragmento?

### Opciones
- [ ] A) Un argumento de autoridad basado en testimonios científicos. <!-- feedback: Incorrecto. No se cita a ningún científico o experto con nombre y credencial. -->
- [x] B) Una analogía histórica para relativizar el temor actual. <!-- feedback: Correcto. Compara los temores presentes sobre automatización con la revuelta ludita del siglo XIX. -->
- [ ] C) Una falacia ad hominem dirigida a descalificar moralmente al lector. <!-- feedback: Incorrecto. No hay un ataque personal a la moral individual del lector. -->
- [ ] D) Una generalización estadística respaldada por datos censales. <!-- feedback: Incorrecto. No se aportan cifras ni datos cuantitativos en la premisa. -->

### Explicación Pedagógica
El autor recurre a un paralelismo histórico (analogía) entre el movimiento ludita y los críticos actuales de la inteligencia artificial y la automatización para argumentar la recurrencia de este patrón.

## Question 3 [D2]
**ID:** OER-FIS-03
**Bloom:** Understand
**ICFES:** Explicación de Fenómenos
**Dificultad:** 2

### Enunciado
Un cuerpo de masa m = 4 kg inicialmente en reposo es empujado sobre una superficie horizontal lisa (sin fricción) por una fuerza neta constante de 20 N. ¿Cuál es la magnitud de la aceleración que experimenta el cuerpo?

### Opciones
- [x] A) 5 m/s² <!-- feedback: Correcto. De acuerdo con la Segunda Ley de Newton: a = F / m = 20 N / 4 kg = 5 m/s². -->
- [ ] B) 15 m/s² <!-- feedback: Incorrecto. Confundiste la fórmula con una diferencia entre fuerza y masa. -->
- [ ] C) 80 m/s² <!-- feedback: Incorrecto. Multiplicaste la fuerza por la masa (F * m) en lugar de dividir. -->
- [ ] D) 1.25 m/s² <!-- feedback: Incorrecto. Invertiste el cociente dividiendo m / F. -->

### Explicación Pedagógica
Por la Segunda Ley de Newton (F = m * a), despejamos la aceleración: a = F / m = 20 N / 4 kg = 5 m/s².

## Question 4 [D3]
**ID:** OER-SOC-04
**Bloom:** Remember
**ICFES:** Pensamiento Social
**Dificultad:** 3

### Enunciado
En el marco del Estado Social de Derecho en Colombia, ¿cuál es el mecanismo judicial preferente y expedito establecido para la protección inmediata de los derechos constitucionales fundamentales cuando resulten vulnerados o amenazados?

### Opciones
- [ ] A) El plebiscito nacional. <!-- feedback: Incorrecto. El plebiscito es un instrumento de participación política sobre decisiones presidenciales. -->
- [ ] B) La acción popular. <!-- feedback: Incorrecto. La acción popular protege derechos colectivos y del medio ambiente, no derechos fundamentales individuales. -->
- [x] C) La acción de tutela. <!-- feedback: Correcto. El artículo 86 de la Constitución consagra la tutela para la protección inmediata de derechos fundamentales. -->
- [ ] D) El habeas data preventivo. <!-- feedback: Incorrecto. El habeas data se enfoca únicamente en el derecho a conocer y rectificar información en bases de datos. -->

### Explicación Pedagógica
La acción de tutela (artículo 86 de la Constitución de 1991) permite a toda persona reclamar ante los jueces la protección inmediata de sus derechos constitucionales fundamentales.

## Question 5 [D4]
**ID:** OER-ENG-05
**Bloom:** Evaluate
**ICFES:** Reading Comprehension
**Dificultad:** 4

### Enunciado
Read the excerpt: "Despite initial skepticism regarding renewable energy reliability, recent grid-level battery installations have demonstrably curtailed frequency fluctuations while reducing reliance on fossil peaker plants during extreme weather events."
What is the author's primary intention in this sentence?

### Opciones
- [ ] A) To question the safety standards of modern industrial battery storage. <!-- feedback: Incorrect. The author emphasizes positive grid stabilization rather than chemical hazards. -->
- [ ] B) To argue that fossil fuels remain indispensable under severe conditions. <!-- feedback: Incorrect. The author emphasizes reduced reliance on fossil peaker facilities. -->
- [ ] C) To demonstrate that skepticism was entirely justified by prior failure. <!-- feedback: Incorrect. 'Despite initial skepticism' signals evidence that contradicts previous doubts. -->
- [x] D) To highlight empirical evidence that grid batteries enhance renewable reliability. <!-- feedback: Correct. The sentence cites concrete evidence of fluctuation curtailment and reduced fossil reliance. -->

### Explicación Pedagógica
The author uses factual operational results (reduced fluctuations and peaker usage) to validate that grid batteries successfully support renewable power reliability.
`;

describe('Universal Question Parser', () => {
  it('should parse complete markdown bundle into 5 structured questions', () => {
    const questions = UniversalQuestionParser.parseBundle(OER_SAMPLE_BUNDLE);

    assert.equal(questions.length, 5);

    // Verify Question 1 details
    const q1 = questions[0];
    assert.equal(q1.id, 'OER-MAT-01');
    assert.equal(q1.difficulty, 3);
    assert.equal(q1.bloom, 'Apply');
    assert.equal(q1.competency, 'Razonamiento Cuantitativo');
    assert.equal(q1.correctOptionId, 'B');
    assert.equal(q1.options.length, 4);
    assert.match(q1.text, /tarifa base de \$15\.000 COP/);
    assert.match(q1.explanation, /La relación lineal de costo es C = 15000 \+ 2500x/);

    // Verify option feedback extraction
    const optA = q1.options.find((o) => o.id === 'A');
    const optB = q1.options.find((o) => o.id === 'B');
    assert.ok(optA);
    assert.ok(optB);
    assert.equal(optA.text, '10 kg');
    assert.match(optA.feedback || '', /Incorrecto\. Si pesara 10 kg/);
    assert.equal(optB.text, '12 kg');
    assert.match(optB.feedback || '', /Correcto\. Despejando/);

    // Verify frontmatter inherited properties
    assert.equal(q1.grade, 11);
    assert.equal(q1.subject, 'ciencias-y-matematicas');
    assert.equal(q1.topic, 'evaluacion-diagnostica-integral');
  });

  it('should parse single question snippet directly', () => {
    const single = `
### Enunciado
¿Cuál es la capital de Chile?

### Opciones
- [ ] A) Valparaíso <!-- feedback: Incorrecto. Es la sede legislativa pero no la capital. -->
- [x] B) Santiago <!-- feedback: Correcto. Santiago es la capital de Chile. -->
- [ ] C) Concepción <!-- feedback: Incorrecto. Es una ciudad relevante del sur. -->
- [ ] D) Antofagasta <!-- feedback: Incorrecto. Ciudad del norte minero. -->

### Explicación Pedagógica
Santiago es la capital administrativa y política de Chile.
    `;

    const q = UniversalQuestionParser.parseSingleQuestion(single, {
      id: 'GEO-01',
      difficulty: 1
    });

    assert.ok(q);
    assert.equal(q.id, 'GEO-01');
    assert.equal(q.correctOptionId, 'B');
    assert.equal(q.options.length, 4);
    assert.equal(q.options[1].feedback, 'Correcto. Santiago es la capital de Chile.');
  });

  it('should normalize difficulties correctly across numbers and text strings', () => {
    assert.equal(normalizeDifficulty(1), 1);
    assert.equal(normalizeDifficulty(5), 5);
    assert.equal(normalizeDifficulty(10), 5); // Clamped
    assert.equal(normalizeDifficulty(0), 1); // Clamped
    assert.equal(normalizeDifficulty('Muy Fácil'), 1);
    assert.equal(normalizeDifficulty('easy'), 2);
    assert.equal(normalizeDifficulty('media'), 3);
    assert.equal(normalizeDifficulty('difícil'), 4);
    assert.equal(normalizeDifficulty('very hard'), 5);
    assert.equal(normalizeDifficulty(undefined), 3); // Default
  });

  it('should clean explanation metadata tables and internal headers', () => {
    const dirty = `
La respuesta es correcta por cálculo directo.

## 📊 Metadata de Validación
| Criterio | Estado |
|---|---|
| Bloom | Cumple |

Source ID: SRC-999
Fecha de creación: 2026-01-01
Contexto cultural: Colombia
    `;

    const cleaned = cleanExplanation(dirty);
    assert.doesNotMatch(cleaned, /Metadata de Validación/);
    assert.doesNotMatch(cleaned, /Source ID/);
    assert.equal(cleaned, 'La respuesta es correcta por cálculo directo.');
  });
});

describe('Exam State Machine & Timer Lifecycle', () => {
  let questions: ExamQuestion[];

  // Prepare questions before tests
  questions = UniversalQuestionParser.parseBundle(OER_SAMPLE_BUNDLE);

  it('should manage full transition lifecycle: INITIALIZED -> IN_PROGRESS -> PAUSED -> SUBMITTED -> GRADED', () => {
    const machine = new ExamStateMachine({
      questions,
      timeLimitSeconds: 600,
      countryStandard: 'ICFES'
    });

    // 1. Initialized
    assert.equal(machine.getState().status, 'INITIALIZED');
    assert.equal(machine.getState().currentIndex, 0);
    assert.equal(machine.getState().timeRemainingSeconds, 600);
    assert.equal(machine.getState().elapsedSeconds, 0);

    // Cannot pause or answer before start
    assert.throws(() => machine.pause(), /Cannot pause exam/);
    assert.throws(() => machine.selectAnswer(questions[0].id, 'A'), /Exam must be IN_PROGRESS/);

    // 2. Start
    machine.start();
    assert.equal(machine.getState().status, 'IN_PROGRESS');
    assert.ok(machine.getState().startedAt);

    // 3. Pause
    machine.pause();
    assert.equal(machine.getState().status, 'PAUSED');

    // Timer tick while paused should not decrement
    machine.tick(5);
    assert.equal(machine.getState().timeRemainingSeconds, 600);
    assert.equal(machine.getState().elapsedSeconds, 0);

    // 4. Resume
    machine.resume();
    assert.equal(machine.getState().status, 'IN_PROGRESS');

    // Timer tick while in progress
    machine.tick(15);
    assert.equal(machine.getState().elapsedSeconds, 15);
    assert.equal(machine.getState().timeRemainingSeconds, 585);

    // 5. Select answers and flags
    machine.selectAnswer('OER-MAT-01', 'B');
    machine.selectAnswer('OER-LEC-02', 'B');
    machine.toggleFlag('OER-MAT-01');
    assert.equal(machine.isFlagged('OER-MAT-01'), true);
    assert.equal(machine.isFlagged('OER-LEC-02'), false);

    // 6. Navigation
    machine.nextQuestion();
    assert.equal(machine.getState().currentIndex, 1);
    machine.previousQuestion();
    assert.equal(machine.getState().currentIndex, 0);
    machine.navigateTo(4);
    assert.equal(machine.getState().currentIndex, 4);
    assert.throws(() => machine.navigateTo(10), /out of bounds/);

    // 7. Submit
    machine.submit();
    assert.equal(machine.getState().status, 'SUBMITTED');
    assert.ok(machine.getState().completedAt);

    // Cannot answer after submitted
    assert.throws(() => machine.selectAnswer('OER-FIS-03', 'A'), /Exam must be IN_PROGRESS/);

    // 8. Grade
    const summary = machine.grade();
    assert.equal(machine.getState().status, 'GRADED');
    assert.ok(summary);
    assert.equal(summary.standard, 'ICFES');
    assert.equal(summary.answeredCount, 2);
    assert.equal(summary.totalQuestions, 5);
  });

  it('should auto-submit when time expires via tick', () => {
    const machine = new ExamStateMachine({
      questions,
      timeLimitSeconds: 10
    });

    machine.start();
    machine.selectAnswer('OER-MAT-01', 'B');

    // Tick past time limit
    machine.tick(10);
    assert.equal(machine.getState().status, 'SUBMITTED');
    assert.equal(machine.getState().timeRemainingSeconds, 0);
  });

  it('should notify subscriber listeners on state mutations', () => {
    const machine = new ExamStateMachine({ questions, timeLimitSeconds: 120 });
    let notifications = 0;

    const unsubscribe = machine.subscribe(() => {
      notifications++;
    });

    machine.start(); // +1
    machine.selectAnswer('OER-MAT-01', 'B'); // +1
    machine.toggleFlag('OER-MAT-01'); // +1
    machine.tick(5); // +1

    assert.equal(notifications, 4);

    unsubscribe();
    machine.tick(5); // Should not notify
    assert.equal(notifications, 4);
  });
});

describe('Standardized Scoring Calculations (ICFES & PAES)', () => {
  const questions = UniversalQuestionParser.parseBundle(OER_SAMPLE_BUNDLE);

  it('should calculate ICFES standardized score (scale 0-500)', () => {
    // Case 1: 0 correct answers
    const zeroAnswers: Record<string, string> = {
      'OER-MAT-01': 'A',
      'OER-LEC-02': 'A',
      'OER-FIS-03': 'B',
      'OER-SOC-04': 'A',
      'OER-ENG-05': 'A'
    };
    const zeroScore = calculateIcfesScore(questions, zeroAnswers);
    assert.equal(zeroScore.score, 0);
    assert.equal(zeroScore.scaleMin, 0);
    assert.equal(zeroScore.scaleMax, 500);
    assert.equal(zeroScore.accuracy, 0);
    assert.equal(zeroScore.correctCount, 0);
    assert.equal(zeroScore.performanceLevel, 'Insuficiente');

    // Case 2: 100% correct answers
    const perfectAnswers: Record<string, string> = {
      'OER-MAT-01': 'B',
      'OER-LEC-02': 'B',
      'OER-FIS-03': 'A',
      'OER-SOC-04': 'C',
      'OER-ENG-05': 'D'
    };
    const perfectScore = calculateIcfesScore(questions, perfectAnswers);
    assert.equal(perfectScore.score, 500);
    assert.equal(perfectScore.accuracy, 1.0);
    assert.equal(perfectScore.correctCount, 5);
    assert.equal(perfectScore.performanceLevel, 'Avanzado');
    assert.ok(perfectScore.breakdown?.byDifficulty);
    assert.ok(perfectScore.breakdown?.byBloom);

    // Case 3: Partial answers (3 correct out of 5)
    const partialAnswers: Record<string, string> = {
      'OER-MAT-01': 'B', // Correct (d=3, w=1.2)
      'OER-LEC-02': 'B', // Correct (d=4, w=1.4)
      'OER-FIS-03': 'A', // Correct (d=2, w=1.0)
      'OER-SOC-04': 'A', // Incorrect (d=3, w=1.2)
      'OER-ENG-05': 'A'  // Incorrect (d=4, w=1.4)
    };
    const partialScore = calculateIcfesScore(questions, partialAnswers);
    // Total weight: 1.2 + 1.4 + 1.0 + 1.2 + 1.4 = 6.2
    // Earned weight: 1.2 + 1.4 + 1.0 = 3.6
    // 3.6 / 6.2 * 500 ≈ 290
    assert.equal(partialScore.correctCount, 3);
    assert.equal(partialScore.incorrectCount, 2);
    assert.ok(partialScore.score >= 280 && partialScore.score <= 300);
    assert.equal(partialScore.performanceLevel, 'Mínimo');
  });

  it('should calculate PAES standardized score (scale 100-1000)', () => {
    // Case 1: 0 correct answers -> Base 100
    const zeroAnswers: Record<string, string> = {
      'OER-MAT-01': 'A',
      'OER-LEC-02': 'A',
      'OER-FIS-03': 'B',
      'OER-SOC-04': 'A',
      'OER-ENG-05': 'A'
    };
    const zeroScore = calculatePaesScore(questions, zeroAnswers);
    assert.equal(zeroScore.score, 100);
    assert.equal(zeroScore.scaleMin, 100);
    assert.equal(zeroScore.scaleMax, 1000);
    assert.equal(zeroScore.accuracy, 0);
    assert.equal(zeroScore.performanceLevel, 'Inicial');

    // Case 2: 100% correct answers -> Max 1000
    const perfectAnswers: Record<string, string> = {
      'OER-MAT-01': 'B',
      'OER-LEC-02': 'B',
      'OER-FIS-03': 'A',
      'OER-SOC-04': 'C',
      'OER-ENG-05': 'D'
    };
    const perfectScore = calculatePaesScore(questions, perfectAnswers);
    assert.equal(perfectScore.score, 1000);
    assert.equal(perfectScore.accuracy, 1.0);
    assert.equal(perfectScore.performanceLevel, 'Avanzado');

    // Case 3: Partial answers (3 correct out of 5)
    const partialAnswers: Record<string, string> = {
      'OER-MAT-01': 'B',
      'OER-LEC-02': 'B',
      'OER-FIS-03': 'A'
    };
    const partialScore = calculatePaesScore(questions, partialAnswers);
    // Base 100 + (3.6 / 6.2 * 900) ≈ 100 + 522.58 = 623
    assert.ok(partialScore.score >= 615 && partialScore.score <= 635);
    assert.equal(partialScore.performanceLevel, 'Intermedio Alto');
  });
});

describe('End-to-End Simulation with LocalScorer', () => {
  it('should run full exam simulation through StateMachine and Scorer', () => {
    const questions = UniversalQuestionParser.parseBundle(OER_SAMPLE_BUNDLE);
    const sm = new ExamStateMachine({
      questions,
      timeLimitSeconds: 300,
      countryStandard: 'PAES'
    });

    sm.start();

    // Student navigates and answers 4 questions
    sm.selectAnswer('OER-MAT-01', 'B'); // correct
    sm.selectAnswer('OER-LEC-02', 'B'); // correct
    sm.selectAnswer('OER-FIS-03', 'A'); // correct
    sm.selectAnswer('OER-SOC-04', 'C'); // correct
    // leaves OER-ENG-05 unanswered

    sm.tick(45); // 45 seconds elapsed

    const summary = sm.grade();

    assert.equal(summary.standard, 'PAES');
    assert.equal(summary.totalQuestions, 5);
    assert.equal(summary.answeredCount, 4);
    assert.equal(summary.unansweredCount, 1);
    assert.equal(summary.correctCount, 4);
    assert.equal(summary.elapsedSeconds, 45);
    assert.ok(summary.score > 750 && summary.score <= 900);
    assert.equal(summary.performanceLevel, 'Avanzado');

    // Verify detailed question results
    const r1 = summary.results.find((r) => r.questionId === 'OER-MAT-01');
    assert.ok(r1);
    assert.equal(r1.isCorrect, true);
    assert.match(r1.feedback || '', /Correcto\. Despejando/);
  });
});
