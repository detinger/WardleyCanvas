import { describe, it, expect } from 'vitest';
import { ALL_MODULES, CASE_STUDIES, FUNDAMENTAL_MODULES } from '../content';
import { validateContent } from '../content-validation';
import { type LearningModule } from '../types';

// This suite is the CI gate for learning content: invalid content fails the build.
describe('learning content', () => {
  it('passes schema and integrity validation', () => {
    const issues = validateContent(ALL_MODULES);
    expect(issues.map((i) => `${i.moduleId} › ${i.path}: ${i.message}`)).toEqual([]);
  });

  it('follows the plan’s foundation order', () => {
    expect(FUNDAMENTAL_MODULES.map((m) => m.title)).toEqual([
      'Purpose, users, and needs',
      'Components and value chains',
      'Visibility and evolution',
      'Reading a complete map',
      'Climate and inertia',
      'Doctrine and operating context',
      'Gameplay hypotheses',
      'Scenario comparison and decisions',
    ]);
    expect(ALL_MODULES.every((m) => m.published)).toBe(true);
    expect(FUNDAMENTAL_MODULES.every((m) => m.meta.reviewStatus === 'reviewed')).toBe(true);
    expect(FUNDAMENTAL_MODULES.every((m) => m.meta.reviewer === 'Project owner')).toBe(true);
    // Reviewed content always names its reviewer; draft content never claims one
    for (const m of ALL_MODULES) {
      expect(Boolean(m.meta.reviewer)).toBe(m.meta.reviewStatus === 'reviewed');
    }
  });

  it('adds six progressively less-scaffolded IT case studies from real events', () => {
    expect(CASE_STUDIES.map((m) => m.title)).toEqual([
      'When the status page went down too',
      'Netflix leaves the data centre',
      'The container orchestration wars',
      'COBOL and the 2020 unemployment surge',
      'AI coding assistants',
      'Capstone: the day 8.5 million PCs stopped',
    ]);
    expect(CASE_STUDIES.map((m) => m.caseStudy?.number)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(CASE_STUDIES.map((m) => m.caseStudy?.guidance)).toEqual([
      'Guided',
      'Guided',
      'Supported',
      'Supported',
      'Supported',
      'Independent',
    ]);
    expect(CASE_STUDIES.at(-1)?.challenge.starterOwm).toBeUndefined();
  });
});

describe('validateContent catches broken content', () => {
  const first = ALL_MODULES[0]!;
  const solved = first.challenge.sampleSolution;
  const base = (): LearningModule => ({
    ...first,
    examples: [...first.examples],
    conceptLinks: [...first.conceptLinks],
    meta: { ...first.meta },
    challenge: { ...first.challenge, sampleSolution: solved },
  });
  const messages = (m: LearningModule) =>
    validateContent([m])
      .map((i) => i.message)
      .join(' | ');

  it('unsafe links', () => {
    const m = base();
    m.conceptLinks = [{ id: 'x', label: 'x', url: 'javascript:alert(1)' }];
    expect(messages(m)).toMatch(/Unsafe or invalid URL/);
  });

  it('unparseable example maps', () => {
    const m = base();
    m.examples = [{ ...m.examples[0]!, owmSource: 'A->Missing' }];
    expect(messages(m)).toMatch(/does not parse/);
  });

  it('out-of-order hints and duplicate validators', () => {
    const m = base();
    m.challenge.hints = [
      { level: 2, text: 'a' },
      { level: 1, text: 'b' },
      { level: 3, text: 'c' },
    ];
    m.challenge.validators = [m.challenge.validators[0]!, m.challenge.validators[0]!];
    expect(messages(m)).toMatch(/Hint levels/);
    expect(messages(m)).toMatch(/Duplicate validator id/);
  });

  it('unsolvable challenges', () => {
    const m = base();
    m.challenge.validators = [
      { id: 'impossible', kind: 'has-component', minCount: 99, description: 'd', rationale: 'r' },
    ];
    expect(messages(m)).toMatch(/Sample solution fails impossible/);
  });

  it('missing sample solutions', () => {
    const m = base();
    m.challenge.sampleSolution = undefined;
    expect(messages(m)).toMatch(/sample solution is required/);
  });

  it('reviewed content without a reviewer, and malformed dates', () => {
    const m = base();
    m.meta = {
      ...m.meta,
      reviewStatus: 'reviewed',
      reviewer: undefined,
      lastReviewed: 'yesterday',
    };
    expect(messages(m)).toMatch(/must name its reviewer/);
    expect(messages(m)).toMatch(/YYYY-MM-DD/);
  });

  it('starter maps that already pass', () => {
    const m = base();
    m.challenge.starterOwm = 'anchor A [0.9,0.5]\ncomponent B [0.5,0.5]\nA->B';
    m.challenge.validators = [{ id: 'v', kind: 'has-anchor', description: 'd', rationale: 'r' }];
    expect(messages(m)).toMatch(/already passes/);
  });

  it('modules listed out of order', () => {
    expect(
      validateContent([ALL_MODULES[1]!])
        .map((i) => i.message)
        .join(),
    ).toMatch(/should be 1/);
  });
});
