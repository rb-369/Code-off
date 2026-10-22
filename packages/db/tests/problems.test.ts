import { describe, it, expect } from 'vitest';
import { SEED_PROBLEMS, ProblemSeedData } from '../src/problems';

describe('Problem Bank Integrity', () => {
  it('contains at least 5 versioned problems', () => {
    expect(SEED_PROBLEMS.length).toBeGreaterThanOrEqual(5);
  });

  const REQUIRED_SLUGS = [
    'two-sum',
    'valid-anagram',
    'reverse-linked-list',
    'longest-substring-without-repeating',
    'coin-change',
  ];

  it('contains all required problem slugs from the brief', () => {
    const slugs = SEED_PROBLEMS.map((p) => p.slug);
    for (const requiredSlug of REQUIRED_SLUGS) {
      expect(slugs).toContain(requiredSlug);
    }
  });

  it('ensures all problem slugs are unique', () => {
    const slugs = SEED_PROBLEMS.map((p) => p.slug);
    const uniqueSlugs = new Set(slugs);
    expect(uniqueSlugs.size).toBe(slugs.length);
  });

  describe.each(SEED_PROBLEMS)('Problem: $title ($slug)', (problem: ProblemSeedData) => {
    it('has valid metadata, limits, and version', () => {
      expect(problem.version).toBeGreaterThanOrEqual(1);
      expect(problem.title.trim().length).toBeGreaterThan(0);
      expect(['EASY', 'MEDIUM', 'HARD']).toContain(problem.difficulty);
      expect(problem.timeLimitSec).toBeGreaterThan(0);
      expect(problem.memoryLimitMb).toBeGreaterThan(0);
    });

    it('has structured markdown description with constraints and format', () => {
      expect(problem.description).toContain('Problem Statement');
      expect(problem.description).toContain('Constraints');
      expect(problem.description).toContain('Input / Output');
    });

    it('has valid starter code in all 4 supported languages', () => {
      // Python starter
      expect(problem.starterPython).toContain('class Solution:');
      expect(problem.starterPython).toContain('def ');

      // JavaScript starter
      expect(problem.starterJs).toContain('function ');

      // C++ starter
      expect(problem.starterCpp).toContain('class Solution');
      expect(problem.starterCpp).toContain('public:');

      // Java starter
      expect(problem.starterJava).toContain('class Solution');
      expect(problem.starterJava).toContain('public ');
    });

    it('has at least 2-3 sample test cases with input and expected', () => {
      expect(problem.sampleCases.length).toBeGreaterThanOrEqual(2);
      for (const sample of problem.sampleCases) {
        expect(sample).toHaveProperty('input');
        expect(sample).toHaveProperty('expected');
        expect(typeof sample.input).toBe('object');
      }
    });

    it('has at least 8-12 diverse hidden test cases', () => {
      expect(problem.hiddenCases.length).toBeGreaterThanOrEqual(8);
      for (const hidden of problem.hiddenCases) {
        expect(hidden).toHaveProperty('input');
        expect(hidden).toHaveProperty('expected');
        expect(typeof hidden.input).toBe('object');
      }
    });
  });

  it('includes required edge cases in Coin Change', () => {
    const coinChange = SEED_PROBLEMS.find((p) => p.slug === 'coin-change');
    expect(coinChange).toBeDefined();

    // Must have amount 0 returning 0
    const zeroCase = [...coinChange!.sampleCases, ...coinChange!.hiddenCases].find(
      (c) => c.input.amount === 0
    );
    expect(zeroCase).toBeDefined();
    expect(zeroCase?.expected).toBe(0);

    // Must have impossible case returning -1
    const impossibleCase = [...coinChange!.sampleCases, ...coinChange!.hiddenCases].find(
      (c) => c.expected === -1
    );
    expect(impossibleCase).toBeDefined();
  });

  it('includes empty list and single element in Reverse Linked List', () => {
    const reverseList = SEED_PROBLEMS.find((p) => p.slug === 'reverse-linked-list');
    expect(reverseList).toBeDefined();

    const emptyCase = [...reverseList!.sampleCases, ...reverseList!.hiddenCases].find(
      (c) => Array.isArray(c.input.head) && c.input.head.length === 0
    );
    expect(emptyCase).toBeDefined();
    expect(emptyCase?.expected).toEqual([]);

    const singleNodeCase = [...reverseList!.sampleCases, ...reverseList!.hiddenCases].find(
      (c) => Array.isArray(c.input.head) && c.input.head.length === 1
    );
    expect(singleNodeCase).toBeDefined();
  });
});
