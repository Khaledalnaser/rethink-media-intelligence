/**
 * Tests for AG-02 Translator & Filter
 * Covers:
 *   - Code: Relevance Scoring
 *   - Code: Merge Translation
 *   - Code: Arabic Passthrough
 *   - Code: Prepare for Analyst
 *
 * Logic extracted from workflows/AG-02-translator-filter.json
 */

'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

// ---------------------------------------------------------------------------
// Logic extracted from "Code: Relevance Scoring"
// ---------------------------------------------------------------------------
const KEYWORDS = [
  // Arabic
  'فلسطين','غزة','الضفة','إيران','السعودية','الإمارات','حزب الله','حماس',
  'نتنياهو','أردوغان','الحوثيين','السودان','سوريا','لبنان','العراق','اليمن',
  'تركيا','مصر','الأردن','ليبيا','تونس','المغرب','الخليج','أمريكا','روسيا',
  'الناتو','الأمم المتحدة','وقف إطلاق النار','التطبيع','الاتفاق','الصواريخ',
  // English
  'palestine','gaza','west bank','iran','saudi','emirates','hezbollah','hamas',
  'netanyahu','erdogan','houthi','sudan','syria','lebanon','iraq','yemen',
  'turkey','egypt','jordan','libya','tunisia','morocco','gulf','ceasefire',
  'normalization','irgc','mbs','nuclear','sanctions','oil','opec',
  // Hebrew transliterated
  'tzahal','knesset','likud','rafah','intifada',
  // Turkish
  'suriye','irak','gazze','filistin','iran','rusya',
  // Persian
  'iran','ghaza','suri','lubnan','arabia',
  // French
  'palestine','gaza','iran','syrie','liban','arabie',
];

function scoreRelevance(article) {
  const text = ((article.title || '') + ' ' + (article.description || '')).toLowerCase();
  const score = KEYWORDS.reduce((count, kw) => count + (text.includes(kw) ? 1 : 0), 0);
  const relevanceScore = Math.min(score / 5, 1);
  return { ...article, relevance_score: relevanceScore, keyword_hits: score };
}

// ---------------------------------------------------------------------------
// Logic extracted from "Code: Merge Translation"
// ---------------------------------------------------------------------------
function mergeTranslation(article, translationResponse) {
  const translations = translationResponse.data?.translations || [];
  const titleAr = translations[0]?.translatedText || article.title;
  const descAr = translations[1]?.translatedText || article.description;

  const confidence = titleAr !== article.title ? 0.85 : 0.40;

  return {
    ...article,
    title_ar: titleAr,
    description_ar: descAr,
    translation_confidence: confidence,
    needs_human_translation_review: confidence < 0.70,
  };
}

// ---------------------------------------------------------------------------
// Logic extracted from "Code: Arabic Passthrough"
// ---------------------------------------------------------------------------
function arabicPassthrough(article) {
  return {
    ...article,
    title_ar: article.title,
    description_ar: article.description,
    translation_confidence: 1.0,
    needs_human_translation_review: false,
  };
}

// ---------------------------------------------------------------------------
// Logic extracted from "Code: Prepare for Analyst"
// ---------------------------------------------------------------------------
function prepareForAnalyst(article) {
  const hashInput = (article.title_ar || article.title || '').substring(0, 60).toLowerCase().replace(/\s+/g, '');
  let hash = 0;
  for (let i = 0; i < hashInput.length; i++) {
    hash = ((hash << 5) - hash) + hashInput.charCodeAt(i);
    hash |= 0;
  }
  const dedupHash = Math.abs(hash).toString(36);

  return {
    ...article,
    dedup_hash_ar: dedupHash,
    filtered_at: new Date().toISOString(),
    status: 'filtered_passed',
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe('AG-02 | Relevance Scoring', () => {
  it('returns relevance_score of 0 for unrelated article', () => {
    const article = { title: 'Local sports team wins championship', description: 'Great win for the home team.' };
    const result = scoreRelevance(article);
    assert.equal(result.relevance_score, 0);
    assert.equal(result.keyword_hits, 0);
  });

  it('detects English keyword "gaza" in title', () => {
    const article = { title: 'Gaza ceasefire talks resume with new proposal', description: '' };
    const result = scoreRelevance(article);
    assert.ok(result.keyword_hits >= 1);
    assert.ok(result.relevance_score > 0);
  });

  it('detects Arabic keyword "غزة" in title', () => {
    const article = { title: 'مفاوضات غزة تستأنف بعد انقطاع', description: '' };
    const result = scoreRelevance(article);
    assert.ok(result.keyword_hits >= 1);
    assert.ok(result.relevance_score > 0);
  });

  it('is case-insensitive for English keywords', () => {
    const lower = scoreRelevance({ title: 'iran nuclear deal', description: '' });
    const upper = scoreRelevance({ title: 'IRAN NUCLEAR DEAL', description: '' });
    assert.equal(lower.keyword_hits, upper.keyword_hits);
  });

  it('caps relevance_score at 1.0 regardless of keyword count', () => {
    // Many repeated keywords to exceed 5 hits
    const article = {
      title: 'iran iraq syria lebanon yemen',
      description: 'palestine gaza hamas hezbollah nuclear',
    };
    const result = scoreRelevance(article);
    assert.ok(result.relevance_score <= 1.0);
  });

  it('reaches score of exactly 1.0 with 5 unique keyword hits', () => {
    // Pick 5 unique keywords from the list
    const article = {
      title: 'iran iraq syria',
      description: 'lebanon yemen',
    };
    const result = scoreRelevance(article);
    // At least 5 hits → score = 1.0
    assert.equal(result.relevance_score, 1.0);
  });

  it('accumulates keyword_hits from both title and description', () => {
    const article = { title: 'iran deal', description: 'iraq troops syria conflict' };
    const result = scoreRelevance(article);
    assert.ok(result.keyword_hits >= 3);
  });

  it('score below 0.35 threshold should be filtered out', () => {
    // 'ceasefire' appears exactly once in the keyword list → 1/5 = 0.2 < 0.35
    // Note: 'iran' appears 4 times (English/Turkish/Persian/French) so it must NOT be used here
    const article = { title: 'ceasefire talks only in this headline today', description: '' };
    const result = scoreRelevance(article);
    assert.ok(result.relevance_score < 0.35);
  });

  it('score at or above 0.35 threshold passes filter', () => {
    // 2 unique keywords → 2/5 = 0.4 ≥ 0.35
    const article = { title: 'iran iraq diplomacy', description: '' };
    const result = scoreRelevance(article);
    assert.ok(result.relevance_score >= 0.35);
  });

  it('preserves original article fields', () => {
    const article = { title: 'iran deal signed', description: '', source_name: 'Reuters' };
    const result = scoreRelevance(article);
    assert.equal(result.source_name, 'Reuters');
  });
});

describe('AG-02 | Merge Translation', () => {
  it('uses translated text when translation response is valid', () => {
    const article = { title: 'Iran deal', description: 'Nuclear talks' };
    const response = {
      data: {
        translations: [
          { translatedText: 'صفقة إيران' },
          { translatedText: 'محادثات نووية' },
        ],
      },
    };
    const result = mergeTranslation(article, response);
    assert.equal(result.title_ar, 'صفقة إيران');
    assert.equal(result.description_ar, 'محادثات نووية');
  });

  it('sets confidence to 0.85 when translation differs from original', () => {
    const article = { title: 'Iran deal', description: '' };
    const response = { data: { translations: [{ translatedText: 'صفقة إيران' }, { translatedText: '' }] } };
    const result = mergeTranslation(article, response);
    assert.equal(result.translation_confidence, 0.85);
  });

  it('sets confidence to 0.40 when translated text is identical to original', () => {
    const article = { title: 'Iran deal', description: '' };
    // Translation service returned the same text (failure)
    const response = { data: { translations: [{ translatedText: 'Iran deal' }, { translatedText: '' }] } };
    const result = mergeTranslation(article, response);
    assert.equal(result.translation_confidence, 0.40);
  });

  it('flags needs_human_translation_review when confidence < 0.70', () => {
    const article = { title: 'Iran deal', description: '' };
    const response = { data: { translations: [{ translatedText: 'Iran deal' }, { translatedText: '' }] } };
    const result = mergeTranslation(article, response);
    assert.equal(result.needs_human_translation_review, true);
  });

  it('does NOT flag review when confidence >= 0.70', () => {
    const article = { title: 'Iran deal', description: '' };
    const response = { data: { translations: [{ translatedText: 'صفقة إيران' }, { translatedText: '' }] } };
    const result = mergeTranslation(article, response);
    assert.equal(result.needs_human_translation_review, false);
  });

  it('falls back to original title when translations array is empty', () => {
    const article = { title: 'Iran deal', description: 'Peace talks' };
    const response = { data: { translations: [] } };
    const result = mergeTranslation(article, response);
    assert.equal(result.title_ar, 'Iran deal');
    assert.equal(result.description_ar, 'Peace talks');
  });

  it('falls back gracefully when translation response has no data field', () => {
    const article = { title: 'Iran deal', description: '' };
    const result = mergeTranslation(article, {});
    assert.equal(result.title_ar, 'Iran deal');
  });
});

describe('AG-02 | Arabic Passthrough', () => {
  it('copies title to title_ar unchanged', () => {
    const article = { title: 'تحليل أحداث غزة', description: 'وصف المقال' };
    const result = arabicPassthrough(article);
    assert.equal(result.title_ar, article.title);
  });

  it('copies description to description_ar unchanged', () => {
    const article = { title: 'تحليل أحداث غزة', description: 'وصف المقال' };
    const result = arabicPassthrough(article);
    assert.equal(result.description_ar, article.description);
  });

  it('sets translation_confidence to 1.0', () => {
    const result = arabicPassthrough({ title: 'مقال', description: '' });
    assert.equal(result.translation_confidence, 1.0);
  });

  it('sets needs_human_translation_review to false', () => {
    const result = arabicPassthrough({ title: 'مقال', description: '' });
    assert.equal(result.needs_human_translation_review, false);
  });

  it('preserves other article fields', () => {
    const article = { title: 'مقال', description: '', source_lang: 'ar', credibility: 9 };
    const result = arabicPassthrough(article);
    assert.equal(result.source_lang, 'ar');
    assert.equal(result.credibility, 9);
  });
});

describe('AG-02 | Prepare for Analyst', () => {
  it('adds dedup_hash_ar field', () => {
    const article = { title_ar: 'غزة وقف إطلاق النار' };
    const result = prepareForAnalyst(article);
    assert.ok(typeof result.dedup_hash_ar === 'string');
    assert.ok(result.dedup_hash_ar.length > 0);
  });

  it('adds filtered_at ISO timestamp', () => {
    const before = Date.now();
    const result = prepareForAnalyst({ title_ar: 'مقال' });
    const after = Date.now();
    const ts = new Date(result.filtered_at).getTime();
    assert.ok(ts >= before && ts <= after);
  });

  it('sets status to "filtered_passed"', () => {
    const result = prepareForAnalyst({ title_ar: 'مقال' });
    assert.equal(result.status, 'filtered_passed');
  });

  it('hash is deterministic for the same Arabic title', () => {
    const a = { title_ar: 'وقف إطلاق النار في غزة' };
    assert.equal(prepareForAnalyst(a).dedup_hash_ar, prepareForAnalyst(a).dedup_hash_ar);
  });

  it('produces different hashes for different Arabic titles', () => {
    const h1 = prepareForAnalyst({ title_ar: 'غزة وقف إطلاق النار' }).dedup_hash_ar;
    const h2 = prepareForAnalyst({ title_ar: 'إيران والاتفاق النووي' }).dedup_hash_ar;
    assert.notEqual(h1, h2);
  });

  it('falls back to title when title_ar is missing', () => {
    const article = { title: 'Iran deal fallback', description: '' };
    const result = prepareForAnalyst(article);
    assert.ok(result.dedup_hash_ar.length > 0);
  });

  it('produces base-36 alphanumeric hash', () => {
    const result = prepareForAnalyst({ title_ar: 'مقال تجريبي' });
    assert.match(result.dedup_hash_ar, /^[0-9a-z]+$/);
  });

  it('uses only first 60 characters of title for hash', () => {
    const base = 'أ'.repeat(60);
    const h1 = prepareForAnalyst({ title_ar: base + 'إضافة' }).dedup_hash_ar;
    const h2 = prepareForAnalyst({ title_ar: base + 'مختلف' }).dedup_hash_ar;
    assert.equal(h1, h2);
  });
});
