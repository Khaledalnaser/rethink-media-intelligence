/**
 * Tests for AG-06 Video Producer Agent
 * Covers: Code: Parse Video Content
 *
 * Logic extracted from workflows/AG-06-video-producer.json
 */

'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

// ---------------------------------------------------------------------------
// Logic extracted from "Code: Parse Video Content"
// ---------------------------------------------------------------------------
function parseVideoContent(article, videoContent) {
  const longScriptMatch = videoContent.match(/## 1\. سكريبت الفيديو الطويل([\s\S]*?)(?=## 2\.|$)/);
  const shortScriptMatch = videoContent.match(/## 2\. سكريبت الشورت([\s\S]*?)(?=## 3\.|$)/);
  const titlesMatch = videoContent.match(/## 3\. عنوان يوتيوب([\s\S]*?)(?=## 4\.|$)/);
  const descMatch = videoContent.match(/## 4\. وصف يوتيوب([\s\S]*?)(?=## 5\.|$)/);
  const hashtagsMatch = videoContent.match(/## 5\. الهاشتاقات([\s\S]*?)(?=## 6\.|$)/);
  const montageMatch = videoContent.match(/## 6\. توجيهات المونتاج([\s\S]*?)$/);

  return {
    article_id: article.article_id,
    video_id: 'VID-' + Date.now().toString(36).toUpperCase(),
    long_script: longScriptMatch ? longScriptMatch[1].trim() : videoContent,
    short_script: shortScriptMatch ? shortScriptMatch[1].trim() : '',
    title_options: titlesMatch ? titlesMatch[1].trim() : '',
    youtube_description: descMatch ? descMatch[1].trim() : '',
    hashtags: hashtagsMatch ? hashtagsMatch[1].trim() : '',
    montage_notes: montageMatch ? montageMatch[1].trim() : '',
    article_headline: article.headline_suggestion || '',
    topic_tags: article.topic_tags || [],
    priority_score: article.priority_score,
    produced_at: new Date().toISOString(),
    status: 'script_ready',
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function buildFullVideoContent() {
  return `## 1. سكريبت الفيديو الطويل
هذا هو السكريبت الطويل للفيديو الذي يشرح الموضوع بالتفصيل.

## 2. سكريبت الشورت
جملة صادمة: وقف إطلاق النار انهار. شاهد الفيديو الكامل.

## 3. عنوان يوتيوب
أ) غزة: ما لم تعرفه عن وقف إطلاق النار
ب) حماس وإسرائيل: الحقيقة الكاملة
ج) لماذا فشل الاتفاق؟

## 4. وصف يوتيوب
في هذا الفيديو نتناول تطورات وقف إطلاق النار في غزة.
الطوابع الزمنية: 0:00 مقدمة | 5:00 السياق | 15:00 التحليل

## 5. الهاشتاقات
#غزة #وقف_إطلاق_النار #فلسطين #Gaza #Ceasefire #Palestine

## 6. توجيهات المونتاج
أضف خريطة في الدقيقة الأولى. لقطات من الأرشيف عند ذكر 2014.`;
}

const MOCK_ARTICLE = {
  article_id: 'ART-TEST',
  headline_suggestion: 'عنوان الفيديو',
  topic_tags: ['غزة', 'وقف إطلاق النار'],
  priority_score: 8.5,
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe('AG-06 | Parse Video Content', () => {
  describe('section parsing', () => {
    it('extracts long script section', () => {
      const result = parseVideoContent(MOCK_ARTICLE, buildFullVideoContent());
      assert.ok(result.long_script.includes('السكريبت الطويل'));
    });

    it('extracts short script section', () => {
      const result = parseVideoContent(MOCK_ARTICLE, buildFullVideoContent());
      assert.ok(result.short_script.includes('جملة صادمة'));
    });

    it('extracts title options section', () => {
      const result = parseVideoContent(MOCK_ARTICLE, buildFullVideoContent());
      assert.ok(result.title_options.includes('غزة'));
    });

    it('extracts youtube description section', () => {
      const result = parseVideoContent(MOCK_ARTICLE, buildFullVideoContent());
      assert.ok(result.youtube_description.includes('نتناول تطورات'));
    });

    it('extracts hashtags section', () => {
      const result = parseVideoContent(MOCK_ARTICLE, buildFullVideoContent());
      assert.ok(result.hashtags.includes('#غزة'));
    });

    it('extracts montage notes section', () => {
      const result = parseVideoContent(MOCK_ARTICLE, buildFullVideoContent());
      assert.ok(result.montage_notes.includes('خريطة'));
    });
  });

  describe('fallback behaviour', () => {
    it('uses entire videoContent as long_script when sections are missing', () => {
      const content = 'محتوى فيديو بدون أقسام محددة';
      const result = parseVideoContent(MOCK_ARTICLE, content);
      assert.equal(result.long_script, content);
    });

    it('returns empty strings for missing sections', () => {
      const content = 'محتوى فيديو بدون أقسام';
      const result = parseVideoContent(MOCK_ARTICLE, content);
      assert.equal(result.short_script, '');
      assert.equal(result.title_options, '');
      assert.equal(result.youtube_description, '');
      assert.equal(result.hashtags, '');
      assert.equal(result.montage_notes, '');
    });
  });

  describe('metadata', () => {
    it('video_id starts with "VID-"', () => {
      const result = parseVideoContent(MOCK_ARTICLE, buildFullVideoContent());
      assert.ok(result.video_id.startsWith('VID-'));
    });

    it('article_id is copied from input article', () => {
      const result = parseVideoContent(MOCK_ARTICLE, buildFullVideoContent());
      assert.equal(result.article_id, 'ART-TEST');
    });

    it('status is "script_ready"', () => {
      const result = parseVideoContent(MOCK_ARTICLE, buildFullVideoContent());
      assert.equal(result.status, 'script_ready');
    });

    it('article_headline is copied from headline_suggestion', () => {
      const result = parseVideoContent(MOCK_ARTICLE, buildFullVideoContent());
      assert.equal(result.article_headline, 'عنوان الفيديو');
    });

    it('defaults article_headline to empty string when missing', () => {
      const article = { article_id: 'ART-TEST', topic_tags: [], priority_score: 5 };
      const result = parseVideoContent(article, buildFullVideoContent());
      assert.equal(result.article_headline, '');
    });

    it('topic_tags are copied from article', () => {
      const result = parseVideoContent(MOCK_ARTICLE, buildFullVideoContent());
      assert.deepEqual(result.topic_tags, ['غزة', 'وقف إطلاق النار']);
    });

    it('priority_score is copied from article', () => {
      const result = parseVideoContent(MOCK_ARTICLE, buildFullVideoContent());
      assert.equal(result.priority_score, 8.5);
    });

    it('adds produced_at ISO timestamp', () => {
      const before = Date.now();
      const result = parseVideoContent(MOCK_ARTICLE, buildFullVideoContent());
      const after = Date.now();
      const ts = new Date(result.produced_at).getTime();
      assert.ok(ts >= before && ts <= after);
    });
  });

  describe('section trimming', () => {
    it('trims whitespace from extracted sections', () => {
      const content = `## 1. سكريبت الفيديو الطويل\n  \n   نص السكريبت   \n\n## 2. سكريبت الشورت\n   نص قصير   \n`;
      const result = parseVideoContent(MOCK_ARTICLE, content);
      assert.equal(result.long_script, 'نص السكريبت');
      assert.equal(result.short_script, 'نص قصير');
    });
  });
});
