import { describe, expect, it } from 'vitest';

import { fallbackArchitecture, reconcileArchitecture } from './architect.js';
import { requestedWordCount } from './lengthRequest.js';
import { checkStructure } from './structureChecks.js';
import { brief, writerDraft } from './testFixtures.js';

describe('requestedWordCount', () => {
  it('reads an explicit length from the request', () => {
    expect(requestedWordCount('write a blog in about 3000 words on the following topic')).toBe(3000);
    expect(requestedWordCount('a 2,500-word essay')).toBe(2500);
    expect(requestedWordCount('roughly 3k words please')).toBe(3000);
    expect(requestedWordCount('2000-3000 words')).toBe(2500);
  });

  it('ignores numbers that are not a length request', () => {
    expect(requestedWordCount('Why do FDs still hold 60% of deposits since 2010?')).toBeNull();
    expect(requestedWordCount('top 10 words of the year')).toBeNull();
    expect(requestedWordCount(null)).toBeNull();
  });
});

describe('explicit length vs the evidence-based depth cap', () => {
  const thin = brief([], { kind: 'insufficient_evidence' });
  const response = {
    thesis: 't',
    primaryAngle: 'a',
    secondaryAngle: null,
    readerQuestion: 'q',
    hiddenMechanism: null,
    counterArgument: null,
    bullCase: null,
    bearCase: null,
    whatWeDontKnow: [],
    keyFactClaimIds: [],
    keyNumberClaimIds: [],
    sectionPlan: [
      { role: 'basic_facts' as const, purpose: 'p', headingIdea: 'h', claimIds: [] },
      { role: 'mechanism' as const, purpose: 'p', headingIdea: 'h', claimIds: [] },
    ],
    articleDepth: 'standard' as const,
    mustNotClaim: [],
    componentProposals: [],
    priorCoverageDecision: 'new_article' as const,
    editorialConfidence: 0.5,
  };

  it('keeps the short cap when the user named no length', () => {
    const a = reconcileArchitecture(response, { brief: thin, memories: [] });
    expect(a.articleDepth).toBe('short_explainer');
    expect(a.requestedWordCount).toBeNull();
  });

  it("plans to the user's length even when research came back thin", () => {
    const a = reconcileArchitecture(response, { brief: thin, memories: [], requestedWordCount: 3000 });
    expect(a.articleDepth).toBe('deep_analysis');
    expect(a.targetWordRange).toEqual([2700, 3450]);
    expect(a.requestedWordCount).toBe(3000);
    expect(fallbackArchitecture('t', thin, 3000).targetWordRange).toEqual([2700, 3450]);
  });

  it('blocks a draft well short of the requested length so the final editor expands it', () => {
    const a = { ...fallbackArchitecture('t', thin, 3000) };
    const warning = checkStructure(writerDraft(), a).find((w) => w.code === 'length_below_request');
    expect(warning?.severity).toBe('block');
    expect(checkStructure(writerDraft(), fallbackArchitecture('t', thin)).some((w) => w.code === 'length_below_request')).toBe(false);
  });
});
