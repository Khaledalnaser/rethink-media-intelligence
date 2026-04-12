/**
 * Tests for AG-12 B2B Intelligence Reports
 * Covers:
 *   - Code: Compile Report Data
 *   - Code: Package Report
 *
 * Logic extracted from workflows/AG-12-b2b-reports.json
 */

'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

// ---------------------------------------------------------------------------
// Arabic months constant (shared between both nodes)
// ---------------------------------------------------------------------------
const ARABIC_MONTHS = [
  'يناير','فبراير','مارس','أبريل','مايو','يونيو',
  'يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر',
];

// ---------------------------------------------------------------------------
// Logic extracted from "Code: Compile Report Data"
// ---------------------------------------------------------------------------
function compileReportData(articles, now = new Date()) {
  const topTopics = {};
  const keyActors = {};
  const highPriorityEvents = [];

  (Array.isArray(articles) ? articles : []).forEach(article => {
    (article.topic_tags || []).forEach(tag => {
      topTopics[tag] = (topTopics[tag] || 0) + 1;
    });
    (article.actors || []).forEach(actor => {
      if (actor.name) keyActors[actor.name] = (keyActors[actor.name] || 0) + 1;
    });
    if (article.priority_score >= 7) {
      highPriorityEvents.push({
        title: article.headline_suggestion || '',
        score: article.priority_score,
        date: article.written_at,
      });
    }
  });

  const sortedTopics = Object.entries(topTopics).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const sortedActors = Object.entries(keyActors).sort((a, b) => b[1] - a[1]).slice(0, 15);

  const reportPeriod = `${ARABIC_MONTHS[now.getMonth()]} ${now.getFullYear()}`;

  return {
    report_period: reportPeriod,
    articles_analyzed: articles.length,
    top_topics: sortedTopics,
    key_actors: sortedActors,
    high_priority_events: highPriorityEvents,
    articles_summary: (Array.isArray(articles) ? articles : []).slice(0, 10).map(a => ({
      title: a.headline_suggestion || '',
      priority: a.priority_score,
      date: a.written_at,
      excerpt: (a.content_ar || '').substring(0, 300),
    })),
  };
}

// ---------------------------------------------------------------------------
// Logic extracted from "Code: Package Report"
// ---------------------------------------------------------------------------
function packageReport(reportData, reportContent, now = new Date()) {
  const reportId = 'RPT-' + Date.now().toString(36).toUpperCase();
  return {
    report_id: reportId,
    period: reportData.report_period,
    content_ar: reportContent,
    articles_count: reportData.articles_analyzed,
    generated_at: now.toISOString(),
    status: 'pending_human_review',
    price_individual: 1500,
    price_monthly_sub: 300,
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function makeArticle(overrides = {}) {
  return {
    topic_tags: ['غزة', 'وقف إطلاق النار'],
    actors: [{ name: 'Netanyahu' }, { name: 'Haniyeh' }],
    priority_score: 7.5,
    headline_suggestion: 'عنوان المقال',
    written_at: '2026-04-01T10:00:00Z',
    content_ar: 'محتوى المقال '.repeat(50),
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe('AG-12 | Compile Report Data', () => {
  describe('topic counting', () => {
    it('counts topic occurrences across articles', () => {
      const articles = [
        makeArticle({ topic_tags: ['غزة', 'إيران'] }),
        makeArticle({ topic_tags: ['غزة', 'السودان'] }),
        makeArticle({ topic_tags: ['إيران'] }),
      ];
      const result = compileReportData(articles);
      const gazaEntry = result.top_topics.find(([tag]) => tag === 'غزة');
      assert.ok(gazaEntry, 'غزة should be in top_topics');
      assert.equal(gazaEntry[1], 2);
    });

    it('sorts topics by count descending', () => {
      const articles = [
        makeArticle({ topic_tags: ['إيران', 'غزة', 'إيران'] }),
        makeArticle({ topic_tags: ['إيران'] }),
        makeArticle({ topic_tags: ['غزة'] }),
      ];
      const result = compileReportData(articles);
      const counts = result.top_topics.map(([, count]) => count);
      for (let i = 1; i < counts.length; i++) {
        assert.ok(counts[i] <= counts[i - 1], 'Topics should be sorted descending');
      }
    });

    it('limits top_topics to 10 entries', () => {
      const articles = Array.from({ length: 15 }, (_, i) =>
        makeArticle({ topic_tags: [`موضوع-${i}`] })
      );
      const result = compileReportData(articles);
      assert.ok(result.top_topics.length <= 10);
    });

    it('returns empty top_topics when articles have no tags', () => {
      const articles = [makeArticle({ topic_tags: [] })];
      const result = compileReportData(articles);
      assert.equal(result.top_topics.length, 0);
    });
  });

  describe('actor counting', () => {
    it('counts actor appearances across articles', () => {
      const articles = [
        makeArticle({ actors: [{ name: 'Netanyahu' }, { name: 'Biden' }] }),
        makeArticle({ actors: [{ name: 'Netanyahu' }] }),
      ];
      const result = compileReportData(articles);
      const netanyahuEntry = result.key_actors.find(([name]) => name === 'Netanyahu');
      assert.ok(netanyahuEntry);
      assert.equal(netanyahuEntry[1], 2);
    });

    it('limits key_actors to 15 entries', () => {
      const manyActors = Array.from({ length: 20 }, (_, i) => ({ name: `Actor-${i}` }));
      const articles = [makeArticle({ actors: manyActors })];
      const result = compileReportData(articles);
      assert.ok(result.key_actors.length <= 15);
    });

    it('ignores actors without a name', () => {
      const articles = [makeArticle({ actors: [{ name: '' }, { role: 'PM' }] })];
      const result = compileReportData(articles);
      assert.equal(result.key_actors.length, 0);
    });

    it('sorts actors by count descending', () => {
      const articles = [
        makeArticle({ actors: [{ name: 'A' }, { name: 'B' }, { name: 'A' }] }),
        makeArticle({ actors: [{ name: 'A' }] }),
      ];
      const result = compileReportData(articles);
      const counts = result.key_actors.map(([, c]) => c);
      for (let i = 1; i < counts.length; i++) {
        assert.ok(counts[i] <= counts[i - 1]);
      }
    });
  });

  describe('high priority events', () => {
    it('includes articles with priority_score >= 7', () => {
      const articles = [makeArticle({ priority_score: 7 }), makeArticle({ priority_score: 8.5 })];
      const result = compileReportData(articles);
      assert.equal(result.high_priority_events.length, 2);
    });

    it('excludes articles with priority_score < 7', () => {
      const articles = [makeArticle({ priority_score: 6.9 })];
      const result = compileReportData(articles);
      assert.equal(result.high_priority_events.length, 0);
    });

    it('includes title, score, and date in each event', () => {
      const articles = [makeArticle({ priority_score: 9, headline_suggestion: 'حدث مهم' })];
      const result = compileReportData(articles);
      const event = result.high_priority_events[0];
      assert.equal(event.title, 'حدث مهم');
      assert.equal(event.score, 9);
      assert.ok(event.date);
    });
  });

  describe('articles summary', () => {
    it('limits summary to 10 articles', () => {
      const articles = Array.from({ length: 15 }, makeArticle);
      const result = compileReportData(articles);
      assert.ok(result.articles_summary.length <= 10);
    });

    it('truncates excerpt to 300 characters', () => {
      const articles = [makeArticle({ content_ar: 'X'.repeat(500) })];
      const result = compileReportData(articles);
      assert.ok(result.articles_summary[0].excerpt.length <= 300);
    });

    it('uses empty string for excerpt when content_ar is missing', () => {
      const article = makeArticle();
      delete article.content_ar;
      const result = compileReportData([article]);
      assert.equal(result.articles_summary[0].excerpt, '');
    });
  });

  describe('report period', () => {
    it('formats period as Arabic month and year', () => {
      const date = new Date('2026-04-01T10:00:00Z');
      const result = compileReportData([], date);
      assert.ok(result.report_period.includes('أبريل'));
      assert.ok(result.report_period.includes('2026'));
    });

    it('formats period correctly for all 12 months', () => {
      for (let m = 0; m < 12; m++) {
        const date = new Date(2026, m, 1);
        const result = compileReportData([], date);
        assert.ok(result.report_period.includes(ARABIC_MONTHS[m]));
      }
    });
  });

  describe('articles_analyzed count', () => {
    it('equals the number of input articles', () => {
      const articles = [makeArticle(), makeArticle(), makeArticle()];
      const result = compileReportData(articles);
      assert.equal(result.articles_analyzed, 3);
    });

    it('is 0 for empty array', () => {
      const result = compileReportData([]);
      assert.equal(result.articles_analyzed, 0);
    });
  });
});

describe('AG-12 | Package Report', () => {
  const MOCK_REPORT_DATA = {
    report_period: 'أبريل 2026',
    articles_analyzed: 30,
  };

  it('report_id starts with "RPT-"', () => {
    const result = packageReport(MOCK_REPORT_DATA, 'محتوى التقرير');
    assert.ok(result.report_id.startsWith('RPT-'));
  });

  it('period matches report_data.report_period', () => {
    const result = packageReport(MOCK_REPORT_DATA, 'محتوى التقرير');
    assert.equal(result.period, 'أبريل 2026');
  });

  it('content_ar is set to the provided report content', () => {
    const content = 'تقرير استخباراتي شهري';
    const result = packageReport(MOCK_REPORT_DATA, content);
    assert.equal(result.content_ar, content);
  });

  it('articles_count equals articles_analyzed from report data', () => {
    const result = packageReport(MOCK_REPORT_DATA, '');
    assert.equal(result.articles_count, 30);
  });

  it('status is "pending_human_review"', () => {
    const result = packageReport(MOCK_REPORT_DATA, '');
    assert.equal(result.status, 'pending_human_review');
  });

  it('price_individual is 1500', () => {
    const result = packageReport(MOCK_REPORT_DATA, '');
    assert.equal(result.price_individual, 1500);
  });

  it('price_monthly_sub is 300', () => {
    const result = packageReport(MOCK_REPORT_DATA, '');
    assert.equal(result.price_monthly_sub, 300);
  });

  it('generated_at matches the provided date', () => {
    const date = new Date('2026-04-01T08:00:00Z');
    const result = packageReport(MOCK_REPORT_DATA, '', date);
    assert.equal(result.generated_at, date.toISOString());
  });
});
