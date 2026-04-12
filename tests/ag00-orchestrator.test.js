/**
 * Tests for AG-00 Orchestrator Prime
 * Covers: Code: Route Decision node
 *
 * Logic extracted from workflows/AG-00-orchestrator.json
 */

'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

// ---------------------------------------------------------------------------
// Logic extracted verbatim from the "Code: Route Decision" node
// ---------------------------------------------------------------------------
function routeDecision(article) {
  const priority = parseFloat(article.priority_score || 0);
  const urgency = article.urgency || 'standard';
  const humanReview = article.human_review_required || false;
  const disinfoRisk = parseFloat(article.disinformation_risk || 0);

  let action = 'queue';
  let queueSlot = 'daily';

  if (humanReview || disinfoRisk > 7) {
    action = 'human_review';
    queueSlot = 'urgent_human';
  } else if (priority >= 8.5 || urgency === 'breaking') {
    action = 'immediate_write';
    queueSlot = 'breaking';
  } else if (priority >= 6.0) {
    action = 'queue_write';
    queueSlot = 'priority';
  } else if (priority >= 4.0) {
    action = 'queue_write';
    queueSlot = 'daily';
  } else {
    action = 'archive';
    queueSlot = 'archive';
  }

  return {
    ...article,
    orchestrator_action: action,
    queue_slot: queueSlot,
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe('AG-00 | Orchestrator Route Decision', () => {
  describe('human_review routing', () => {
    it('routes to human_review when human_review_required is true', () => {
      const result = routeDecision({ priority_score: 9, human_review_required: true });
      assert.equal(result.orchestrator_action, 'human_review');
      assert.equal(result.queue_slot, 'urgent_human');
    });

    it('routes to human_review when disinformation_risk > 7', () => {
      const result = routeDecision({ priority_score: 5, disinformation_risk: 8 });
      assert.equal(result.orchestrator_action, 'human_review');
      assert.equal(result.queue_slot, 'urgent_human');
    });

    it('routes to human_review when disinformation_risk is exactly 7.1', () => {
      const result = routeDecision({ priority_score: 3, disinformation_risk: 7.1 });
      assert.equal(result.orchestrator_action, 'human_review');
    });

    it('does NOT route to human_review when disinformation_risk is exactly 7', () => {
      const result = routeDecision({ priority_score: 9, disinformation_risk: 7 });
      // Should fall through to immediate_write due to priority >= 8.5
      assert.equal(result.orchestrator_action, 'immediate_write');
    });

    it('human_review takes precedence over breaking priority', () => {
      const result = routeDecision({
        priority_score: 10,
        urgency: 'breaking',
        human_review_required: true,
      });
      assert.equal(result.orchestrator_action, 'human_review');
    });
  });

  describe('immediate_write routing', () => {
    it('routes to immediate_write when priority >= 8.5', () => {
      const result = routeDecision({ priority_score: 8.5 });
      assert.equal(result.orchestrator_action, 'immediate_write');
      assert.equal(result.queue_slot, 'breaking');
    });

    it('routes to immediate_write when priority is 10', () => {
      const result = routeDecision({ priority_score: 10 });
      assert.equal(result.orchestrator_action, 'immediate_write');
    });

    it('routes to immediate_write when urgency is "breaking" regardless of low priority', () => {
      const result = routeDecision({ priority_score: 2, urgency: 'breaking' });
      assert.equal(result.orchestrator_action, 'immediate_write');
      assert.equal(result.queue_slot, 'breaking');
    });

    it('does NOT route to immediate_write when priority is 8.4', () => {
      const result = routeDecision({ priority_score: 8.4 });
      assert.notEqual(result.orchestrator_action, 'immediate_write');
    });
  });

  describe('queue_write routing (priority slot)', () => {
    it('routes to queue_write/priority when priority is 6.0', () => {
      const result = routeDecision({ priority_score: 6.0 });
      assert.equal(result.orchestrator_action, 'queue_write');
      assert.equal(result.queue_slot, 'priority');
    });

    it('routes to queue_write/priority when priority is 8.4', () => {
      const result = routeDecision({ priority_score: 8.4 });
      assert.equal(result.orchestrator_action, 'queue_write');
      assert.equal(result.queue_slot, 'priority');
    });

    it('does NOT use priority slot when priority is 5.9', () => {
      const result = routeDecision({ priority_score: 5.9 });
      assert.notEqual(result.queue_slot, 'priority');
    });
  });

  describe('queue_write routing (daily slot)', () => {
    it('routes to queue_write/daily when priority is 4.0', () => {
      const result = routeDecision({ priority_score: 4.0 });
      assert.equal(result.orchestrator_action, 'queue_write');
      assert.equal(result.queue_slot, 'daily');
    });

    it('routes to queue_write/daily when priority is 5.9', () => {
      const result = routeDecision({ priority_score: 5.9 });
      assert.equal(result.orchestrator_action, 'queue_write');
      assert.equal(result.queue_slot, 'daily');
    });

    it('does NOT use daily slot when priority is 3.9', () => {
      const result = routeDecision({ priority_score: 3.9 });
      assert.notEqual(result.queue_slot, 'daily');
    });
  });

  describe('archive routing', () => {
    it('archives when priority is 3.9', () => {
      const result = routeDecision({ priority_score: 3.9 });
      assert.equal(result.orchestrator_action, 'archive');
      assert.equal(result.queue_slot, 'archive');
    });

    it('archives when priority is 0', () => {
      const result = routeDecision({ priority_score: 0 });
      assert.equal(result.orchestrator_action, 'archive');
    });

    it('archives when priority_score is missing', () => {
      const result = routeDecision({});
      assert.equal(result.orchestrator_action, 'archive');
    });
  });

  describe('output enrichment', () => {
    it('preserves original article fields in output', () => {
      const article = { priority_score: 7, title_ar: 'عنوان', source_name: 'BBC' };
      const result = routeDecision(article);
      assert.equal(result.title_ar, 'عنوان');
      assert.equal(result.source_name, 'BBC');
    });

    it('adds orchestrator_action and queue_slot to output', () => {
      const result = routeDecision({ priority_score: 7 });
      assert.ok('orchestrator_action' in result);
      assert.ok('queue_slot' in result);
    });

    it('handles string priority_score via parseFloat', () => {
      const result = routeDecision({ priority_score: '9.0' });
      assert.equal(result.orchestrator_action, 'immediate_write');
    });

    it('handles string disinformation_risk via parseFloat', () => {
      const result = routeDecision({ disinformation_risk: '8.5' });
      assert.equal(result.orchestrator_action, 'human_review');
    });
  });
});
