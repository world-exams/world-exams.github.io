import type { ExamQuestion, Option, BloomLevel } from './types.js';

/**
 * Normalizes difficulty input into standard 1-5 integer scale.
 */
export function normalizeDifficulty(value: number | string | undefined | null): number {
  if (value === undefined || value === null) return 3;

  if (typeof value === 'number') {
    if (isNaN(value)) return 3;
    return Math.max(1, Math.min(5, Math.round(value)));
  }

  const str = String(value).toLowerCase().trim();

  // Keyword mappings
  if (str.includes('very easy') || str.includes('muy fácil') || str.includes('muy facil') || str.includes('muito fácil')) return 1;
  if (str.includes('easy') || str.includes('fácil') || str.includes('facil') || str.includes('bajo') || str.includes('low')) return 2;
  if (str.includes('medium') || str.includes('media') || str.includes('medio')) return 3;
  if (str.includes('very hard') || str.includes('muy difícil') || str.includes('muy dificil') || str.includes('muito difícil')) return 5;
  if (str.includes('hard') || str.includes('difícil') || str.includes('dificil') || str.includes('alto') || str.includes('high')) return 4;

  const numMatch = str.match(/\d+/);
  if (numMatch) {
    const parsed = parseInt(numMatch[0], 10);
    return Math.max(1, Math.min(5, parsed));
  }

  return 3;
}

/**
 * Cleans internal metadata tables and markers from explanation text.
 */
export function cleanExplanation(explanation: string | undefined | null): string {
  if (!explanation) return '';

  let cleaned = explanation;

  // Remove metadata validation tables
  cleaned = cleaned.replace(/##\s*📊\s*(?:Metadata|Metadados)\s*de\s*Valida(?:ción|ção)[\s\S]*/gi, '');
  cleaned = cleaned.replace(/^\|.*\|$/gm, '');
  cleaned = cleaned.replace(/^\|[-:\s|]+\|$/gm, '');

  // Remove specific metadata header lines
  cleaned = cleaned.replace(/^Source ID:.*$/gm, '');
  cleaned = cleaned.replace(/^Fecha de creación:.*$/gm, '');
  cleaned = cleaned.replace(/^Contexto cultural:.*$/gm, '');
  cleaned = cleaned.replace(/^===\s*METADATA\s*GLOBAL\s*===[\s\S]*?(?=#|$)/gi, '');

  // Compress consecutive blank lines
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n').trim();

  return cleaned;
}

/**
 * Extracts frontmatter key-value pairs if present.
 */
export function parseFrontmatter(markdown: string): {
  frontmatter: Record<string, any>;
  body: string;
} {
  const fmMatch = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!fmMatch) {
    return { frontmatter: {}, body: markdown };
  }

  const rawYaml = fmMatch[1];
  const body = fmMatch[2];
  const frontmatter: Record<string, any> = {};

  const lines = rawYaml.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const colonIdx = trimmed.indexOf(':');
    if (colonIdx > 0) {
      const key = trimmed.slice(0, colonIdx).trim();
      let value: any = trimmed.slice(colonIdx + 1).trim();

      // Basic scalar casting
      if (value === 'true') value = true;
      else if (value === 'false') value = false;
      else if (!isNaN(Number(value)) && value !== '') value = Number(value);
      else if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }

      frontmatter[key] = value;
    }
  }

  return { frontmatter, body };
}

/**
 * Parses options block and extracts option letters, body text, correctness flag, and HTML feedback.
 */
export function parseOptionsBlock(optionsBlock: string): {
  options: Option[];
  correctOptionId: string;
} {
  const options: Option[] = [];
  let correctOptionId = '';

  const re = /^[ \t]*-[ \t]*\[([ xX])\][ \t]*([A-Za-z0-9]+)\)[ \t]*([\s\S]*?)(?=(?:^[ \t]*-[ \t]*\[[ xX]\][ \t]*[A-Za-z0-9]+\)|^[ \t]*###|$))/gm;

  const matches = [...optionsBlock.matchAll(re)];

  for (const match of matches) {
    const isCorrect = match[1].toLowerCase() === 'x';
    const id = match[2].trim().toUpperCase();
    const rawContent = match[3].trim();

    // Extract HTML feedback: <!-- feedback: ... -->
    const feedbackMatch = rawContent.match(/<!--\s*feedback:\s*([\s\S]*?)\s*-->/i);
    const feedback = feedbackMatch ? feedbackMatch[1].trim() : undefined;

    // Strip feedback comments from visible option text
    const text = rawContent.replace(/<!--\s*feedback:[\s\S]*?-->/gi, '').trim();

    options.push({
      id,
      text,
      feedback
    });

    if (isCorrect) {
      correctOptionId = id;
    }
  }

  // Fallback if multiline matching failed
  if (options.length === 0) {
    const lines = optionsBlock.split(/\r?\n/);
    let currentOpt: Option | null = null;
    let currentIsCorrect = false;

    for (const line of lines) {
      const lineMatch = line.match(/^[ \t]*-[ \t]*\[([ xX])\][ \t]*([A-Za-z0-9]+)\)[ \t]*(.*)/);
      if (lineMatch) {
        if (currentOpt) {
          options.push(currentOpt);
          if (currentIsCorrect) correctOptionId = currentOpt.id;
        }

        const isCorr = lineMatch[1].toLowerCase() === 'x';
        const id = lineMatch[2].trim().toUpperCase();
        let rawContent = lineMatch[3].trim();

        const fbMatch = rawContent.match(/<!--\s*feedback:\s*([\s\S]*?)\s*-->/i);
        const fb = fbMatch ? fbMatch[1].trim() : undefined;
        const text = rawContent.replace(/<!--\s*feedback:[\s\S]*?-->/gi, '').trim();

        currentOpt = { id, text, feedback: fb };
        currentIsCorrect = isCorr;
      } else if (currentOpt) {
        const fbMatch = line.match(/<!--\s*feedback:\s*([\s\S]*?)\s*-->/i);
        if (fbMatch) {
          currentOpt.feedback = fbMatch[1].trim();
        } else if (!line.includes('###')) {
          currentOpt.text += (currentOpt.text ? ' ' : '') + line.trim();
        }
      }
    }

    if (currentOpt) {
      options.push(currentOpt);
      if (currentIsCorrect) correctOptionId = currentOpt.id;
    }
  }

  return { options, correctOptionId };
}

/**
 * Parses a single question section into an ExamQuestion object.
 */
export function parseQuestionSection(
  sectionContent: string,
  sectionIndex: number,
  bundleId: string,
  bundleContext?: string,
  defaultMeta?: Partial<ExamQuestion>
): ExamQuestion | null {
  // Extract ID
  const idMatch = sectionContent.match(/\*\*ID:\*\*\s*`?([^\n\r`*]+)`?/i);
  const questionId = idMatch
    ? idMatch[1].trim()
    : (defaultMeta?.id || `${bundleId}-q${sectionIndex}`);

  // Extract Bloom level
  const bloomMatch = sectionContent.match(/\*\*Bloom:\*\*\s*([^\n\r*]+)/i);
  const bloom = bloomMatch ? (bloomMatch[1].trim() as BloomLevel) : defaultMeta?.bloom;

  // Extract Competency (ICFES axis or competency)
  const compMatch =
    sectionContent.match(/\*\*(?:Competencia evaluada|Competency evaluated|ICFES|EJE|Competencia):\*\*\s*([^\n\r*]+)/i);
  const competency = compMatch ? compMatch[1].trim() : defaultMeta?.competency;

  // Extract Difficulty
  let difficulty = defaultMeta?.difficulty ?? 3;
  const diffMatch = sectionContent.match(/\*\*(?:Dificultad|Difficulty):\*\*\s*([^\n\r*]+)/i);
  if (diffMatch) {
    difficulty = normalizeDifficulty(diffMatch[1]);
  } else {
    // Check for [D3] or [D3-D4]
    const headerD = sectionContent.match(/\[D(\d)(?:-D(\d))?\]/i);
    if (headerD) {
      difficulty = parseInt(headerD[1], 10);
    } else {
      const headerParen = sectionContent.match(/\(([^)]+)\)/);
      if (headerParen) {
        difficulty = normalizeDifficulty(headerParen[1]);
      }
    }
  }

  // Extract specific Context
  const contextMatch = sectionContent.match(/###\s*(?:Contexto|Context)\s+([\s\S]*?)(?=###\s*(?:Enunciado|Question|Statement|Opciones|Options)|\s*$)/i);
  const specificContext = contextMatch ? contextMatch[1].trim() : undefined;
  const combinedContext = [bundleContext, specificContext].filter(Boolean).join('\n\n') || undefined;

  // Extract Statement / Enunciado
  const enunciadoMatch = sectionContent.match(/###\s*(?:Enunciado|Question|Statement)\s+([\s\S]*?)(?=###\s*(?:Opciones|Options)|\s*$)/i);
  const text = enunciadoMatch ? enunciadoMatch[1].trim() : '';

  if (!text) {
    return null;
  }

  // Extract Options
  const optionsMatch = sectionContent.match(/###\s*(?:Opciones|Options)\s+([\s\S]*?)(?=###\s*(?:Explicaci[oó]n|Explanation)|---\s*$|$)/i);
  const optionsBlock = optionsMatch ? optionsMatch[1].trim() : '';
  const { options, correctOptionId } = parseOptionsBlock(optionsBlock);

  // Extract Pedagogic Explanation
  const explanationMatch = sectionContent.match(/###\s*(?:Explicaci[oó]n Pedag[oó]gica|Explicaci[oó]n|Explanation)\s+([\s\S]*?)(?=---\s*$|##\s*(?:Pregunta|Question|Questão)|\s*$)/i);
  const explanation = cleanExplanation(explanationMatch ? explanationMatch[1].trim() : '');

  // Variant information
  const variantHeaderMatch = sectionContent.match(/##\s*(?:Pregunta|Question|Questão)\s+\d+\s*(?:\(([^)]+)\)|\[([^\]]+)\])?/i);
  const variantType = variantHeaderMatch?.[1] || variantHeaderMatch?.[2] || undefined;

  return {
    id: questionId,
    text,
    options,
    correctOptionId,
    explanation,
    difficulty,
    bloom,
    competency,
    context: combinedContext,
    variantNumber: sectionIndex,
    variantType,
    grade: defaultMeta?.grade,
    subject: defaultMeta?.subject,
    topic: defaultMeta?.topic,
    part: defaultMeta?.part
  };
}

/**
 * Universal Question Parser for WorldExams Markdown Bundles.
 */
export class UniversalQuestionParser {
  /**
   * Parses a complete markdown bundle string into an array of ExamQuestion objects.
   */
  public static parseBundle(
    markdown: string,
    defaultMeta?: Partial<ExamQuestion>
  ): ExamQuestion[] {
    const { frontmatter, body } = parseFrontmatter(markdown);

    const mergedDefaults: Partial<ExamQuestion> = {
      grade: frontmatter.grado || frontmatter.grade || defaultMeta?.grade,
      subject: frontmatter.asignatura || frontmatter.subject || defaultMeta?.subject,
      topic: frontmatter.tema || frontmatter.topic || defaultMeta?.topic,
      difficulty: normalizeDifficulty(frontmatter.dificultad || frontmatter.difficulty || defaultMeta?.difficulty),
      ...defaultMeta
    };

    const bundleId = frontmatter.id || defaultMeta?.id || 'bundle';

    // Extract bundle-level shared context (before first question)
    const firstQMatch = body.match(/(?:^|\n)##\s+(?:Pregunta|Question|Questão)\s+\d+/i);
    const contextEndIndex = firstQMatch ? firstQMatch.index : 0;
    let bundleContext = contextEndIndex ? body.substring(0, contextEndIndex).trim() : '';

    if (bundleContext) {
      bundleContext = bundleContext
        .replace(/===\s*METADATA\s*GLOBAL\s*===[\s\S]*?(?=#|$)/gi, '')
        .replace(/^\|.*\|$/gm, '')
        .replace(/^\|[-:\s|]+\|$/gm, '')
        .replace(/^---+$/gm, '')
        .replace(/^#\s*Bundle:.*$/gm, '')
        .replace(/^>\s*\*\*Fuente:\*\*.*$/gm, '')
        .replace(/^>\s*\*\*Componente:\*\*.*$/gm, '')
        .replace(/^>\s*\*\*Competencias:\*\*.*$/gm, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    }

    // Match each ## Pregunta N or ## Question N section
    const sectionRegex = /(?:^|\n)##\s+(?:Pregunta|Question|Questão)\s+(\d+)[^\n]*[\s\S]*?(?=(?:^|\n)##\s+(?:Pregunta|Question|Questão)\s+\d+|(?:^|\n)##\s*📊|---\s*$|$)/gi;

    const questions: ExamQuestion[] = [];
    let match: RegExpExecArray | null;

    while ((match = sectionRegex.exec(body)) !== null) {
      const sectionIndex = parseInt(match[1], 10);
      const sectionContent = match[0];

      const question = parseQuestionSection(
        sectionContent,
        sectionIndex,
        bundleId,
        bundleContext,
        mergedDefaults
      );

      if (question) {
        questions.push(question);
      }
    }

    // If no ## Question N headers found, try parsing as a single question
    if (questions.length === 0) {
      const singleQ = this.parseSingleQuestion(body, mergedDefaults);
      if (singleQ) {
        questions.push(singleQ);
      }
    }

    return questions;
  }

  /**
   * Parses a single question markdown block.
   */
  public static parseSingleQuestion(
    markdown: string,
    defaultMeta?: Partial<ExamQuestion>
  ): ExamQuestion | null {
    const { frontmatter, body } = parseFrontmatter(markdown);

    const mergedDefaults: Partial<ExamQuestion> = {
      grade: frontmatter.grado || frontmatter.grade || defaultMeta?.grade,
      subject: frontmatter.asignatura || frontmatter.subject || defaultMeta?.subject,
      topic: frontmatter.tema || frontmatter.topic || defaultMeta?.topic,
      difficulty: normalizeDifficulty(frontmatter.dificultad || frontmatter.difficulty || defaultMeta?.difficulty),
      ...defaultMeta
    };

    const bundleId = frontmatter.id || defaultMeta?.id || 'single-q';

    return parseQuestionSection(body, 1, bundleId, undefined, mergedDefaults);
  }
}
