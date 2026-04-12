/**
 * Tests for AG-11 Newsletter Manager
 * Covers: Code: Package Newsletter
 *
 * Logic extracted from workflows/AG-11-newsletter.json
 */

'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

// ---------------------------------------------------------------------------
// Logic extracted from "Code: Package Newsletter"
// ---------------------------------------------------------------------------
const ARABIC_MONTHS = [
  'يناير','فبراير','مارس','أبريل','مايو','يونيو',
  'يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر',
];

function packageNewsletter(htmlContent, now = new Date()) {
  const issueDate = `${now.getDate()} ${ARABIC_MONTHS[now.getMonth()]} ${now.getFullYear()}`;
  const issueNum = Math.floor((now - new Date('2026-01-01')) / (7 * 24 * 60 * 60 * 1000)) + 1;
  const subject = `أعد التفكير | العدد ${issueNum} — ${issueDate}`;

  return {
    newsletter_id: 'NWS-' + Date.now().toString(36).toUpperCase(),
    subject,
    html_content: htmlContent,
    issue_number: issueNum,
    issue_date: issueDate,
    generated_at: now.toISOString(),
    status: 'ready_to_send',
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe('AG-11 | Package Newsletter', () => {
  describe('newsletter_id', () => {
    it('starts with "NWS-"', () => {
      const result = packageNewsletter('<h1>Test</h1>');
      assert.ok(result.newsletter_id.startsWith('NWS-'));
    });

    it('is a non-empty string', () => {
      const result = packageNewsletter('<h1>Test</h1>');
      assert.ok(typeof result.newsletter_id === 'string' && result.newsletter_id.length > 0);
    });
  });

  describe('issue_date formatting', () => {
    it('formats date correctly for January', () => {
      const date = new Date('2026-01-01T10:00:00Z');
      const result = packageNewsletter('<h1>Test</h1>', date);
      assert.ok(result.issue_date.includes('يناير'));
      assert.ok(result.issue_date.includes('2026'));
    });

    it('formats date correctly for December', () => {
      const date = new Date('2026-12-15T10:00:00Z');
      const result = packageNewsletter('<h1>Test</h1>', date);
      assert.ok(result.issue_date.includes('ديسمبر'));
      assert.ok(result.issue_date.includes('2026'));
    });

    it('formats date correctly for all 12 months', () => {
      for (let m = 0; m < 12; m++) {
        const date = new Date(2026, m, 10);
        const result = packageNewsletter('<h1>Test</h1>', date);
        assert.ok(result.issue_date.includes(ARABIC_MONTHS[m]),
          `Month ${m} should map to ${ARABIC_MONTHS[m]}`);
      }
    });

    it('includes day number in issue_date', () => {
      const date = new Date('2026-03-25T10:00:00Z');
      const result = packageNewsletter('<h1>Test</h1>', date);
      assert.ok(result.issue_date.includes('25'));
    });
  });

  describe('issue number calculation', () => {
    it('issue 1 is the week starting 2026-01-01', () => {
      const date = new Date('2026-01-01T10:00:00Z');
      const result = packageNewsletter('<h1>Test</h1>', date);
      assert.equal(result.issue_number, 1);
    });

    it('issue 2 is approximately one week after start', () => {
      const date = new Date('2026-01-08T10:00:00Z');
      const result = packageNewsletter('<h1>Test</h1>', date);
      assert.equal(result.issue_number, 2);
    });

    it('issue number increases with each subsequent week', () => {
      const w1 = packageNewsletter('<h1>Test</h1>', new Date('2026-02-01T10:00:00Z'));
      const w2 = packageNewsletter('<h1>Test</h1>', new Date('2026-02-08T10:00:00Z'));
      assert.equal(w2.issue_number, w1.issue_number + 1);
    });

    it('issue number is a positive integer', () => {
      const date = new Date('2026-06-01T10:00:00Z');
      const result = packageNewsletter('<h1>Test</h1>', date);
      assert.ok(Number.isInteger(result.issue_number) && result.issue_number > 0);
    });
  });

  describe('subject line', () => {
    it('includes "أعد التفكير" prefix', () => {
      const result = packageNewsletter('<h1>Test</h1>');
      assert.ok(result.subject.startsWith('أعد التفكير'));
    });

    it('includes "العدد" followed by the issue number', () => {
      const date = new Date('2026-01-01T10:00:00Z');
      const result = packageNewsletter('<h1>Test</h1>', date);
      assert.ok(result.subject.includes('العدد 1'));
    });

    it('includes the issue date in subject', () => {
      const date = new Date('2026-04-01T10:00:00Z');
      const result = packageNewsletter('<h1>Test</h1>', date);
      assert.ok(result.subject.includes('أبريل'));
    });
  });

  describe('content and status', () => {
    it('stores html_content unchanged', () => {
      const html = '<h1>أعد التفكير</h1><p>محتوى النشرة</p>';
      const result = packageNewsletter(html);
      assert.equal(result.html_content, html);
    });

    it('status is "ready_to_send"', () => {
      const result = packageNewsletter('<h1>Test</h1>');
      assert.equal(result.status, 'ready_to_send');
    });

    it('generated_at matches the provided date', () => {
      const date = new Date('2026-03-15T10:00:00Z');
      const result = packageNewsletter('<h1>Test</h1>', date);
      assert.equal(result.generated_at, date.toISOString());
    });
  });
});
