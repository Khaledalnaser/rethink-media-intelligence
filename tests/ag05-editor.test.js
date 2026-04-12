/**
 * Tests for AG-05 Editor & QA Guardian
 * Covers:
 *   - Code: Preliminary Pattern Check
 *   - Code: Process QA Result
 *
 * Logic extracted from workflows/AG-05-editor-qa.json
 */

'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

// ---------------------------------------------------------------------------
// Logic extracted from "Code: Preliminary Pattern Check"
// ---------------------------------------------------------------------------
const BANNED_PHRASES = [
  'في الختام', 'خلاصة القول', 'يتضح مما سبق', 'مما سبق يتبين',
  'لا شك أن', 'لا شك في أن', 'يمكن القول إن', 'يمكننا القول',
  'تجدر الإشارة إلى', 'تجدر الإشارة', 'في هذا الإطار',
  'في هذا السياق', 'وفي هذا الشأن', 'إن صح التعبير',
  'من ناحية أخرى', 'على صعيد آخر', 'جدير بالذكر',
  'من الجدير بالذكر', 'ومما لا شك فيه',
];

function preliminaryPatternCheck(article) {
  const text = article.content_ar || '';

  const foundBanned = BANNED_PHRASES.filter(phrase => text.includes(phrase));
  const hasDash = text.includes('—');

  const sentences = text.split(/[.!?؟،]/g).filter(s => s.trim().length > 10);
  const avgLength =
    sentences.reduce((sum, s) => sum + s.split(' ').length, 0) / (sentences.length || 1);

  let score = 100;
  score -= foundBanned.length * 8;
  if (hasDash) score -= 15;
  if (avgLength > 22) score -= 10;
  if (article.word_count < 300) score -= 20;

  const preliminaryCheck = {
    score: Math.max(0, score),
    ai_patterns_found: foundBanned,
    has_em_dash: hasDash,
    avg_sentence_length: Math.round(avgLength),
    word_count: article.word_count,
    preliminary_pass: score >= 70,
  };

  return { ...article, preliminary_check: preliminaryCheck };
}

// ---------------------------------------------------------------------------
// Logic extracted from "Code: Process QA Result"
// ---------------------------------------------------------------------------
function processQAResult(article, reviewText) {
  let review = {};
  try {
    const jsonMatch = reviewText.match(/\{[\s\S]*\}/);
    if (jsonMatch) review = JSON.parse(jsonMatch[0]);
  } catch (e) {
    review = {
      score: article.preliminary_check.score,
      pass: article.preliminary_check.score >= 85,
      recommendation: 'revise',
    };
  }

  const finalScore = Math.min(article.preliminary_check.score, review.score || 100);
  const finalPass = finalScore >= 85 && !review.legal_flag;

  return {
    ...article,
    qa_review: review,
    final_qa_score: finalScore,
    final_pass: finalPass,
    qa_completed_at: new Date().toISOString(),
    status: finalPass ? 'qa_passed' : 'qa_failed',
    headline_suggestion: review.suggested_headline || '',
    social_excerpt: review.suggested_excerpt || '',
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function makeCleanArticle(overrides = {}) {
  // Use short sentences (3-4 words) with Arabic punctuation so avgLength stays well below 22.
  // This avoids the -10 deduction for avgLength > 22.
  return {
    content_ar: 'هذا مقال. جيد جداً. وهذا مهم. '.repeat(60),
    word_count: 500,
    article_id: 'ART-TEST',
    ...overrides,
  };
}

function withPrelimCheck(article) {
  return preliminaryPatternCheck(article);
}

function qaReviewJson(overrides = {}) {
  return JSON.stringify({
    score: 90,
    pass: true,
    ai_tone_detected: false,
    ai_tone_evidence: '',
    fact_issues: [],
    language_issues: [],
    missing_perspective: '',
    legal_flag: false,
    legal_reason: '',
    human_review_required: false,
    revision_notes: '',
    recommendation: 'publish',
    suggested_headline: 'عنوان مقترح',
    suggested_excerpt: 'مقطع للسوشيال ميديا',
    ...overrides,
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe('AG-05 | Preliminary Pattern Check', () => {
  describe('banned phrase detection', () => {
    it('starts with score 100 for clean article', () => {
      const result = withPrelimCheck(makeCleanArticle());
      assert.equal(result.preliminary_check.score, 100);
    });

    it('deducts 8 points per banned phrase', () => {
      const article = makeCleanArticle({
        content_ar: 'في الختام يجب أن نقول هذا مقال جيد جداً ومفيد للقارئ العربي.',
      });
      const result = withPrelimCheck(article);
      assert.equal(result.preliminary_check.ai_patterns_found.length, 1);
      assert.ok(result.preliminary_check.score <= 92);
    });

    it('detects multiple banned phrases', () => {
      const article = makeCleanArticle({
        content_ar: 'في الختام، يتضح مما سبق أن لا شك أن هذا النص سيء.',
        word_count: 500,
      });
      const result = withPrelimCheck(article);
      assert.ok(result.preliminary_check.ai_patterns_found.length >= 3);
    });

    it('does not deduct for articles with no banned phrases', () => {
      const clean = makeCleanArticle();
      const result = withPrelimCheck(clean);
      assert.deepEqual(result.preliminary_check.ai_patterns_found, []);
    });

    it('score never goes below 0', () => {
      const article = makeCleanArticle({
        content_ar: BANNED_PHRASES.join(' — '),
        word_count: 50,
      });
      const result = withPrelimCheck(article);
      assert.ok(result.preliminary_check.score >= 0);
    });
  });

  describe('em-dash detection', () => {
    it('detects em-dash "—" and deducts 15 points', () => {
      const article = makeCleanArticle({
        content_ar: 'هذا مقال طويل — يحتوي على شرطة مزدوجة. '.repeat(40),
        word_count: 400,
      });
      const result = withPrelimCheck(article);
      assert.equal(result.preliminary_check.has_em_dash, true);
      assert.ok(result.preliminary_check.score <= 85);
    });

    it('does NOT penalise regular hyphen "-"', () => {
      const article = makeCleanArticle({
        content_ar: 'هذا مقال طويل - يحتوي على شرطة عادية. '.repeat(40),
        word_count: 400,
      });
      const result = withPrelimCheck(article);
      assert.equal(result.preliminary_check.has_em_dash, false);
    });
  });

  describe('word count check', () => {
    it('deducts 20 points when word_count < 300', () => {
      const article = makeCleanArticle({ word_count: 200 });
      const result = withPrelimCheck(article);
      assert.ok(result.preliminary_check.score <= 80);
    });

    it('does NOT deduct for word_count >= 300', () => {
      const article = makeCleanArticle({ word_count: 300 });
      const result = withPrelimCheck(article);
      assert.equal(result.preliminary_check.score, 100);
    });
  });

  describe('sentence length check', () => {
    it('deducts 10 points when average sentence length > 22 words', () => {
      // Build sentences each >22 words
      const longSentence = 'كلمة '.repeat(25) + '.';
      const article = makeCleanArticle({
        content_ar: longSentence.repeat(10),
        word_count: 300,
      });
      const result = withPrelimCheck(article);
      assert.ok(result.preliminary_check.score <= 90);
    });
  });

  describe('preliminary_pass threshold', () => {
    it('pass is true when score >= 70', () => {
      const result = withPrelimCheck(makeCleanArticle());
      assert.equal(result.preliminary_check.preliminary_pass, true);
    });

    it('pass is false when score < 70', () => {
      const article = makeCleanArticle({
        content_ar: BANNED_PHRASES.slice(0, 5).join(' ') + ' هذا المقال يحتوي على أنماط ذكاء اصطناعي — وأيضاً.',
        word_count: 100,
      });
      const result = withPrelimCheck(article);
      assert.equal(result.preliminary_check.preliminary_pass, false);
    });
  });
});

describe('AG-05 | Process QA Result', () => {
  describe('score calculation', () => {
    it('uses minimum of preliminary score and review score', () => {
      const article = withPrelimCheck(makeCleanArticle()); // preliminary score = 100
      const review = qaReviewJson({ score: 88 });
      const result = processQAResult(article, review);
      assert.equal(result.final_qa_score, 88); // min(100, 88)
    });

    it('uses preliminary score when review score is higher', () => {
      // word_count: 200 gives -20 deduction → preliminary score = 80
      const article = withPrelimCheck(makeCleanArticle({ word_count: 200 }));
      const review = qaReviewJson({ score: 95 });
      const result = processQAResult(article, review);
      assert.equal(result.final_qa_score, 80); // min(80, 95)
    });

    it('uses preliminary score (as 100) when review score is missing', () => {
      // Clean article with adequate word count → preliminary score = 100
      const article = withPrelimCheck(makeCleanArticle({ word_count: 500 }));
      const reviewObj = { pass: true, legal_flag: false, recommendation: 'publish' };
      const result = processQAResult(article, JSON.stringify(reviewObj));
      // review.score is undefined → defaults to 100 in min(preliminary, 100)
      assert.equal(result.final_qa_score, 100);
    });
  });

  describe('pass/fail determination', () => {
    it('final_pass is true when score >= 85 and no legal flag', () => {
      const article = withPrelimCheck(makeCleanArticle());
      const result = processQAResult(article, qaReviewJson({ score: 90, legal_flag: false }));
      assert.equal(result.final_pass, true);
      assert.equal(result.status, 'qa_passed');
    });

    it('final_pass is false when score < 85', () => {
      const article = withPrelimCheck(makeCleanArticle({ word_count: 200 })); // -20 → score=80
      const result = processQAResult(article, qaReviewJson({ score: 80 }));
      assert.equal(result.final_pass, false);
      assert.equal(result.status, 'qa_failed');
    });

    it('final_pass is false when legal_flag is true even with high score', () => {
      const article = withPrelimCheck(makeCleanArticle());
      const result = processQAResult(article, qaReviewJson({ score: 95, legal_flag: true }));
      assert.equal(result.final_pass, false);
    });

    it('status is "qa_passed" when final_pass is true', () => {
      const article = withPrelimCheck(makeCleanArticle());
      const result = processQAResult(article, qaReviewJson({ score: 90 }));
      assert.equal(result.status, 'qa_passed');
    });

    it('status is "qa_failed" when final_pass is false', () => {
      const article = withPrelimCheck(makeCleanArticle({ word_count: 200 }));
      const result = processQAResult(article, qaReviewJson({ score: 75 }));
      assert.equal(result.status, 'qa_failed');
    });
  });

  describe('headline and excerpt extraction', () => {
    it('extracts suggested_headline from review', () => {
      const article = withPrelimCheck(makeCleanArticle());
      const result = processQAResult(article, qaReviewJson({ suggested_headline: 'عنوان رائع' }));
      assert.equal(result.headline_suggestion, 'عنوان رائع');
    });

    it('defaults headline_suggestion to empty string when missing', () => {
      const article = withPrelimCheck(makeCleanArticle());
      const reviewObj = { score: 90, legal_flag: false };
      const result = processQAResult(article, JSON.stringify(reviewObj));
      assert.equal(result.headline_suggestion, '');
    });

    it('extracts suggested_excerpt from review', () => {
      const article = withPrelimCheck(makeCleanArticle());
      const result = processQAResult(article, qaReviewJson({ suggested_excerpt: 'مقتطف جيد' }));
      assert.equal(result.social_excerpt, 'مقتطف جيد');
    });
  });

  describe('fallback on invalid JSON', () => {
    it('falls back gracefully on malformed review JSON', () => {
      const article = withPrelimCheck(makeCleanArticle());
      const result = processQAResult(article, '{ invalid json here }');
      assert.ok('final_qa_score' in result);
    });

    it('fallback uses preliminary score', () => {
      const article = withPrelimCheck(makeCleanArticle({ word_count: 500 }));
      // preliminary score = 100; fallback review.score = preliminary = 100; final = min(100,100) = 100
      const result = processQAResult(article, 'not json at all');
      assert.equal(result.final_qa_score, 100);
    });
  });

  describe('timestamp and metadata', () => {
    it('adds qa_completed_at ISO timestamp', () => {
      const before = Date.now();
      const article = withPrelimCheck(makeCleanArticle());
      const result = processQAResult(article, qaReviewJson());
      const after = Date.now();
      const ts = new Date(result.qa_completed_at).getTime();
      assert.ok(ts >= before && ts <= after);
    });

    it('preserves article_id in output', () => {
      const article = withPrelimCheck(makeCleanArticle({ article_id: 'ART-XYZ' }));
      const result = processQAResult(article, qaReviewJson());
      assert.equal(result.article_id, 'ART-XYZ');
    });
  });
});
