/**
 * Tests for AG-03 Intelligence Analyst
 * Covers: Code: Parse Analysis
 *
 * Logic extracted from workflows/AG-03-intelligence-analyst.json
 */

'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

// ---------------------------------------------------------------------------
// Logic extracted from "Code: Parse Analysis"
// ---------------------------------------------------------------------------
function parseAnalysis(article, analysisText) {
  let analysis = {};
  try {
    const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      analysis = JSON.parse(jsonMatch[0]);
    }
  } catch (e) {
    analysis = {
      priority_score: article.relevance_score * 5,
      urgency: 'standard',
      narrative_divergence: 3,
      actors: [],
      what_media_missed: '',
      historical_parallel: '',
      predictive_signal: '',
      recommended_angle: article.title_ar,
      content_type: 'analytical_report',
      disinformation_risk: 2,
      human_review_required: false,
      human_review_reason: '',
      topic_tags: [],
      geographic_focus: [],
    };
  }

  return {
    ...article,
    ...analysis,
    analyzed_at: new Date().toISOString(),
    status: 'analyzed',
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function validAnalysisJson(overrides = {}) {
  return JSON.stringify({
    priority_score: 7.5,
    urgency: 'standard',
    narrative_divergence: 4,
    actors: [{ name: 'Netanyahu', role: 'PM', interest: 'political survival' }],
    what_media_missed: 'The domestic political angle',
    historical_parallel: 'Camp David 1978',
    predictive_signal: 'Likely escalation within 48h',
    recommended_angle: 'deep_analysis',
    content_type: 'analytical_report',
    disinformation_risk: 3,
    human_review_required: false,
    human_review_reason: '',
    topic_tags: ['غزة', 'وقف إطلاق النار'],
    geographic_focus: ['فلسطين', 'إسرائيل'],
    ...overrides,
  });
}

const BASE_ARTICLE = {
  title_ar: 'وقف إطلاق النار في غزة',
  relevance_score: 0.8,
  source_name: 'Al-Jazeera',
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe('AG-03 | Parse Analysis', () => {
  describe('successful JSON parsing', () => {
    it('extracts priority_score from Claude response', () => {
      const result = parseAnalysis(BASE_ARTICLE, validAnalysisJson({ priority_score: 9 }));
      assert.equal(result.priority_score, 9);
    });

    it('extracts urgency from Claude response', () => {
      const result = parseAnalysis(BASE_ARTICLE, validAnalysisJson({ urgency: 'breaking' }));
      assert.equal(result.urgency, 'breaking');
    });

    it('extracts actors array', () => {
      const result = parseAnalysis(BASE_ARTICLE, validAnalysisJson());
      assert.ok(Array.isArray(result.actors));
      assert.equal(result.actors.length, 1);
      assert.equal(result.actors[0].name, 'Netanyahu');
    });

    it('extracts topic_tags array', () => {
      const result = parseAnalysis(BASE_ARTICLE, validAnalysisJson());
      assert.ok(Array.isArray(result.topic_tags));
      assert.ok(result.topic_tags.includes('غزة'));
    });

    it('extracts disinformation_risk', () => {
      const result = parseAnalysis(BASE_ARTICLE, validAnalysisJson({ disinformation_risk: 8 }));
      assert.equal(result.disinformation_risk, 8);
    });

    it('extracts human_review_required flag', () => {
      const result = parseAnalysis(BASE_ARTICLE, validAnalysisJson({ human_review_required: true }));
      assert.equal(result.human_review_required, true);
    });

    it('parses JSON even when surrounded by prose text', () => {
      const text = 'Sure, here is the analysis:\n' + validAnalysisJson() + '\nEnd of response.';
      const result = parseAnalysis(BASE_ARTICLE, text);
      assert.equal(result.priority_score, 7.5);
    });

    it('preserves original article fields in output', () => {
      const result = parseAnalysis(BASE_ARTICLE, validAnalysisJson());
      assert.equal(result.source_name, 'Al-Jazeera');
    });

    it('adds analyzed_at timestamp', () => {
      const before = Date.now();
      const result = parseAnalysis(BASE_ARTICLE, validAnalysisJson());
      const after = Date.now();
      const ts = new Date(result.analyzed_at).getTime();
      assert.ok(ts >= before && ts <= after);
    });

    it('sets status to "analyzed"', () => {
      const result = parseAnalysis(BASE_ARTICLE, validAnalysisJson());
      assert.equal(result.status, 'analyzed');
    });
  });

  describe('fallback on invalid/missing JSON', () => {
    it('still sets analyzed_at and status when response is empty', () => {
      const result = parseAnalysis(BASE_ARTICLE, '');
      assert.ok(result.analyzed_at);
      assert.equal(result.status, 'analyzed');
    });

    it('still sets analyzed_at and status when response has no JSON object', () => {
      const result = parseAnalysis(BASE_ARTICLE, 'I cannot analyze this article.');
      assert.ok(result.analyzed_at);
      assert.equal(result.status, 'analyzed');
    });

    it('triggers fallback with default values when JSON is malformed', () => {
      // JSON.parse throws → catch block sets fallback defaults
      const result = parseAnalysis(BASE_ARTICLE, '{ "priority_score": 7, "urgency": broken }');
      assert.equal(result.urgency, 'standard');
    });

    it('fallback priority_score = relevance_score * 5 when JSON is malformed', () => {
      const article = { ...BASE_ARTICLE, relevance_score: 0.6 };
      const result = parseAnalysis(article, '{ bad: json }');
      assert.equal(result.priority_score, 0.6 * 5);
    });

    it('fallback uses article title_ar as recommended_angle when JSON is malformed', () => {
      const result = parseAnalysis(BASE_ARTICLE, '{ bad: json }');
      assert.equal(result.recommended_angle, BASE_ARTICLE.title_ar);
    });

    it('fallback sets content_type to analytical_report when JSON is malformed', () => {
      const result = parseAnalysis(BASE_ARTICLE, '{ bad: json }');
      assert.equal(result.content_type, 'analytical_report');
    });

    it('fallback sets human_review_required to false when JSON is malformed', () => {
      const result = parseAnalysis(BASE_ARTICLE, '{ bad: json }');
      assert.equal(result.human_review_required, false);
    });

    it('fallback sets disinformation_risk to 2 when JSON is malformed', () => {
      const result = parseAnalysis(BASE_ARTICLE, '{ bad: json }');
      assert.equal(result.disinformation_risk, 2);
    });

    it('fallback returns empty actors array when JSON is malformed', () => {
      const result = parseAnalysis(BASE_ARTICLE, '{ bad: json }');
      assert.deepEqual(result.actors, []);
    });

    it('fallback still sets analyzed_at and status when JSON is malformed', () => {
      const result = parseAnalysis(BASE_ARTICLE, '{ bad: json }');
      assert.ok(result.analyzed_at);
      assert.equal(result.status, 'analyzed');
    });
  });
});
