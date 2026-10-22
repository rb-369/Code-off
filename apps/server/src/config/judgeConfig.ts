// ==========================================
// Code Off - Judge0 & Execution Configuration
// ==========================================

export const ALLOWED_LANGUAGES = {
  PYTHON: 71,      // Python (3.8.1 / 3.x)
  JAVASCRIPT: 63,  // JavaScript (Node.js 12.14.0 / modern Node)
  CPP: 54,         // C++ (GCC 9.2.0)
  JAVA: 62,        // Java (OpenJDK 13.0.1)
} as const;

export type SupportedLanguageId = (typeof ALLOWED_LANGUAGES)[keyof typeof ALLOWED_LANGUAGES];

export const ALLOWED_LANGUAGE_IDS: readonly number[] = Object.values(ALLOWED_LANGUAGES);

export const LANGUAGE_NAMES: Record<SupportedLanguageId, string> = {
  [ALLOWED_LANGUAGES.PYTHON]: 'Python 3',
  [ALLOWED_LANGUAGES.JAVASCRIPT]: 'Node.js (JavaScript)',
  [ALLOWED_LANGUAGES.CPP]: 'C++ (GCC)',
  [ALLOWED_LANGUAGES.JAVA]: 'Java (OpenJDK)',
};

export const JUDGE_LIMITS = {
  CPU_TIME_LIMIT_SEC: 2.0,
  WALL_TIME_LIMIT_SEC: 5.0,
  MEMORY_LIMIT_KB: 256000, // 256,000 KB (256 MB)
  MAX_OUTPUT_SIZE_BYTES: 64 * 1024, // 64 KB
} as const;

export class UnsupportedLanguageError extends Error {
  languageId: number;

  constructor(languageId: number) {
    super(
      `Language ID ${languageId} is not supported. Approved language IDs are: ${ALLOWED_LANGUAGE_IDS.join(
        ', '
      )} (${Object.entries(LANGUAGE_NAMES)
        .map(([id, name]) => `${id}: ${name}`)
        .join(', ')})`
    );
    this.name = 'UnsupportedLanguageError';
    this.languageId = languageId;
  }
}

export function isLanguageSupported(languageId: number): languageId is SupportedLanguageId {
  return ALLOWED_LANGUAGE_IDS.includes(languageId as SupportedLanguageId);
}

export function validateLanguageId(languageId: number): SupportedLanguageId {
  if (!isLanguageSupported(languageId)) {
    throw new UnsupportedLanguageError(languageId);
  }
  return languageId;
}

export interface Judge0Config {
  apiHost?: string;
  apiKey?: string;
  apiKeyHeader: string;
  maxRetries: number;
  retryBaseDelayMs: number;
}

export function getJudge0Config(): Judge0Config {
  return {
    apiHost: process.env.JUDGE0_API_URL || process.env.JUDGE0_API_HOST,
    apiKey: process.env.JUDGE0_API_KEY,
    apiKeyHeader: process.env.JUDGE0_API_KEY_HEADER || 'X-RapidAPI-Key',
    maxRetries: 2,
    retryBaseDelayMs: 500,
  };
}
