/**
 * Tests for AG-15 Tech Ops & Error Handler
 * Covers:
 *   - Code: Classify Error
 *   - Code: Define Health Checks
 *
 * Logic extracted from workflows/AG-15-tech-ops.json
 */

'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

// ---------------------------------------------------------------------------
// Logic extracted from "Code: Classify Error"
// ---------------------------------------------------------------------------
function classifyError(error) {
  const severity =
    error.priority_score >= 9 ? 'critical' :
    error.priority_score >= 7 ? 'high' :
    'medium';

  return {
    error_id: 'ERR-' + Date.now().toString(36).toUpperCase(),
    workflow: error.workflow || 'unknown',
    node: error.node || 'unknown',
    message: error.message || JSON.stringify(error),
    severity,
    timestamp: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Logic extracted from "Code: Define Health Checks"
// ---------------------------------------------------------------------------
function defineHealthChecks(supabaseUrl) {
  const checks = [
    { name: 'n8n API', url: 'https://rethinkautomation.app.n8n.cloud/healthz' },
    { name: 'Supabase', url: `${supabaseUrl}/rest/v1/` },
  ];
  return checks.map(c => ({ json: c }));
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe('AG-15 | Classify Error', () => {
  describe('severity classification', () => {
    it('classifies priority_score >= 9 as critical', () => {
      const result = classifyError({ priority_score: 9 });
      assert.equal(result.severity, 'critical');
    });

    it('classifies priority_score = 10 as critical', () => {
      const result = classifyError({ priority_score: 10 });
      assert.equal(result.severity, 'critical');
    });

    it('classifies priority_score = 7 as high', () => {
      const result = classifyError({ priority_score: 7 });
      assert.equal(result.severity, 'high');
    });

    it('classifies priority_score = 8.9 as high', () => {
      const result = classifyError({ priority_score: 8.9 });
      assert.equal(result.severity, 'high');
    });

    it('classifies priority_score = 6 as medium', () => {
      const result = classifyError({ priority_score: 6 });
      assert.equal(result.severity, 'medium');
    });

    it('classifies priority_score = 0 as medium', () => {
      const result = classifyError({ priority_score: 0 });
      assert.equal(result.severity, 'medium');
    });

    it('classifies missing priority_score as medium (undefined < 7)', () => {
      const result = classifyError({ message: 'Something went wrong' });
      assert.equal(result.severity, 'medium');
    });
  });

  describe('error_id', () => {
    it('starts with "ERR-"', () => {
      const result = classifyError({ priority_score: 5 });
      assert.ok(result.error_id.startsWith('ERR-'));
    });

    it('is a non-empty string', () => {
      const result = classifyError({ priority_score: 5 });
      assert.ok(typeof result.error_id === 'string' && result.error_id.length > 4);
    });
  });

  describe('workflow and node defaults', () => {
    it('uses "unknown" as workflow when missing', () => {
      const result = classifyError({ priority_score: 5 });
      assert.equal(result.workflow, 'unknown');
    });

    it('uses provided workflow name', () => {
      const result = classifyError({ priority_score: 5, workflow: 'AG-01' });
      assert.equal(result.workflow, 'AG-01');
    });

    it('uses "unknown" as node when missing', () => {
      const result = classifyError({ priority_score: 5 });
      assert.equal(result.node, 'unknown');
    });

    it('uses provided node name', () => {
      const result = classifyError({ priority_score: 5, node: 'HTTP: Fetch RSS' });
      assert.equal(result.node, 'HTTP: Fetch RSS');
    });
  });

  describe('message field', () => {
    it('uses error.message when provided', () => {
      const result = classifyError({ priority_score: 5, message: 'Connection timeout' });
      assert.equal(result.message, 'Connection timeout');
    });

    it('serialises the full error object when message is missing', () => {
      const error = { priority_score: 5, workflow: 'AG-01', code: 503 };
      const result = classifyError(error);
      // Should be JSON.stringify of the error object
      assert.equal(result.message, JSON.stringify(error));
    });
  });

  describe('timestamp', () => {
    it('adds a valid ISO timestamp', () => {
      const before = Date.now();
      const result = classifyError({ priority_score: 5 });
      const after = Date.now();
      const ts = new Date(result.timestamp).getTime();
      assert.ok(ts >= before && ts <= after);
    });
  });
});

describe('AG-15 | Define Health Checks', () => {
  it('returns two health check objects', () => {
    const checks = defineHealthChecks('https://xyz.supabase.co');
    assert.equal(checks.length, 2);
  });

  it('first check is n8n API endpoint', () => {
    const checks = defineHealthChecks('https://xyz.supabase.co');
    assert.equal(checks[0].json.name, 'n8n API');
    assert.equal(checks[0].json.url, 'https://rethinkautomation.app.n8n.cloud/healthz');
  });

  it('second check is Supabase REST endpoint', () => {
    const checks = defineHealthChecks('https://abc.supabase.co');
    assert.equal(checks[1].json.name, 'Supabase');
    assert.ok(checks[1].json.url.includes('abc.supabase.co'));
  });

  it('Supabase URL includes /rest/v1/ path', () => {
    const checks = defineHealthChecks('https://xyz.supabase.co');
    assert.ok(checks[1].json.url.endsWith('/rest/v1/'));
  });

  it('each check has name and url fields', () => {
    const checks = defineHealthChecks('https://xyz.supabase.co');
    for (const { json: check } of checks) {
      assert.ok(check.name, 'Missing name');
      assert.ok(check.url, 'Missing url');
    }
  });
});
