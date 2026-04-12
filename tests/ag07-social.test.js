/**
 * Tests for AG-07 Social Media Manager
 * Covers: Code: Parse Social Content
 *
 * Logic extracted from workflows/AG-07-social-media.json
 */

'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

// ---------------------------------------------------------------------------
// Logic extracted from "Code: Parse Social Content"
// ---------------------------------------------------------------------------
function parseSocialContent(article, socialContent) {
  const twitterMatch = socialContent.match(/## خيط تويتر([\s\S]*?)(?=## ملخص تيليغرام|$)/);
  const telegramMatch = socialContent.match(/## ملخص تيليغرام([\s\S]*?)(?=## نص إنستغرام|$)/);
  const instagramMatch = socialContent.match(/## نص إنستغرام([\s\S]*?)(?=## نص لينكدإن|$)/);
  const linkedinMatch = socialContent.match(/## نص لينكدإن([\s\S]*?)$/);

  const twitterRaw = twitterMatch ? twitterMatch[1].trim() : '';
  const tweets = twitterRaw.split(/\n(?=\d+\/)/).filter(t => t.trim().length > 5);

  const now = new Date();
  const schedules = {
    twitter: new Date(now.getTime() + 60 * 60 * 1000).toISOString(),
    telegram: new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString(),
    instagram: new Date(now.getTime() + 3 * 60 * 60 * 1000).toISOString(),
    linkedin: new Date(now.getTime() + 12 * 60 * 60 * 1000).toISOString(),
  };

  return {
    article_id: article.article_id,
    social_id: 'SOC-' + Date.now().toString(36).toUpperCase(),
    twitter_thread: tweets,
    twitter_thread_raw: twitterRaw,
    telegram_post: telegramMatch ? telegramMatch[1].trim() : '',
    instagram_caption: instagramMatch ? instagramMatch[1].trim() : '',
    linkedin_post: linkedinMatch ? linkedinMatch[1].trim() : '',
    schedule: schedules,
    article_url: `${process.env.WEBSITE_URL || 'https://rethink.media'}/article/${article.article_id}`,
    created_at: now.toISOString(),
    status: 'scheduled',
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function buildFullSocialContent() {
  return `## خيط تويتر
1/ هل تعلم أن وقف إطلاق النار في غزة كان على وشك الانهيار؟
2/ السبب الحقيقي يكمن في المفاوضات السرية التي جرت في الدوحة.
3/ إسرائيل طالبت بضمانات لم تقدمها حماس بعد.
4/ أمريكا ضغطت على الطرفين لكن دون جدوى حتى الآن.
5/ ما الخطوة التالية؟ ثلاثة سيناريوهات محتملة.

## ملخص تيليغرام
وقف إطلاق النار في غزة يواجه اختباراً صعباً. تحليل كامل على موقعنا.

## نص إنستغرام
تحليل عميق لأزمة وقف إطلاق النار في غزة. اقرأ المقال الكامل عبر الرابط في البايو.
#غزة #فلسطين #Palestine #Gaza

## نص لينكدإن
تقرير تحليلي لمتخذي القرار: مآلات وقف إطلاق النار في غزة وتداعياتها على الاستقرار الإقليمي.`;
}

const MOCK_ARTICLE = {
  article_id: 'ART-SOCIAL-TEST',
  content_ar: 'محتوى المقال '.repeat(100),
  headline_suggestion: 'عنوان اجتماعي',
  topic_tags: ['غزة'],
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe('AG-07 | Parse Social Content', () => {
  describe('section parsing', () => {
    it('parses Twitter thread section', () => {
      const result = parseSocialContent(MOCK_ARTICLE, buildFullSocialContent());
      assert.ok(result.twitter_thread_raw.includes('وقف إطلاق النار'));
    });

    it('parses telegram post section', () => {
      const result = parseSocialContent(MOCK_ARTICLE, buildFullSocialContent());
      assert.ok(result.telegram_post.includes('وقف إطلاق النار'));
    });

    it('parses instagram caption section', () => {
      const result = parseSocialContent(MOCK_ARTICLE, buildFullSocialContent());
      assert.ok(result.instagram_caption.includes('#غزة'));
    });

    it('parses linkedin post section', () => {
      const result = parseSocialContent(MOCK_ARTICLE, buildFullSocialContent());
      assert.ok(result.linkedin_post.includes('الاستقرار الإقليمي'));
    });
  });

  describe('Twitter thread splitting', () => {
    it('splits numbered tweets into array', () => {
      const result = parseSocialContent(MOCK_ARTICLE, buildFullSocialContent());
      assert.ok(Array.isArray(result.twitter_thread));
      assert.ok(result.twitter_thread.length >= 3);
    });

    it('each tweet entry is non-empty', () => {
      const result = parseSocialContent(MOCK_ARTICLE, buildFullSocialContent());
      for (const tweet of result.twitter_thread) {
        assert.ok(tweet.trim().length > 5);
      }
    });

    it('returns empty twitter_thread array when section is missing', () => {
      const content = `## ملخص تيليغرام\nرسالة تيليغرام.`;
      const result = parseSocialContent(MOCK_ARTICLE, content);
      assert.equal(result.twitter_thread.length, 0);
    });
  });

  describe('fallback for missing sections', () => {
    it('returns empty string for missing telegram_post', () => {
      const content = `## خيط تويتر\n1/ تغريدة واحدة فقط.\n## نص إنستغرام\nنص.`;
      const result = parseSocialContent(MOCK_ARTICLE, content);
      assert.equal(result.telegram_post, '');
    });

    it('returns empty string for missing instagram_caption', () => {
      const content = `## خيط تويتر\n1/ تغريدة.`;
      const result = parseSocialContent(MOCK_ARTICLE, content);
      assert.equal(result.instagram_caption, '');
    });

    it('returns empty string for missing linkedin_post', () => {
      const content = `## خيط تويتر\n1/ تغريدة.`;
      const result = parseSocialContent(MOCK_ARTICLE, content);
      assert.equal(result.linkedin_post, '');
    });
  });

  describe('scheduling', () => {
    it('Twitter schedule is approximately 1 hour from now', () => {
      const before = Date.now();
      const result = parseSocialContent(MOCK_ARTICLE, buildFullSocialContent());
      const twitterTime = new Date(result.schedule.twitter).getTime();
      const diff = twitterTime - before;
      // Should be close to 3600000ms (1 hour), allow ±5 seconds
      assert.ok(diff >= 3595000 && diff <= 3605000, `Twitter diff was ${diff}ms`);
    });

    it('Instagram schedule is approximately 3 hours from now', () => {
      const before = Date.now();
      const result = parseSocialContent(MOCK_ARTICLE, buildFullSocialContent());
      const igTime = new Date(result.schedule.instagram).getTime();
      const diff = igTime - before;
      assert.ok(diff >= 3 * 3600000 - 5000 && diff <= 3 * 3600000 + 5000);
    });

    it('LinkedIn schedule is approximately 12 hours from now', () => {
      const before = Date.now();
      const result = parseSocialContent(MOCK_ARTICLE, buildFullSocialContent());
      const liTime = new Date(result.schedule.linkedin).getTime();
      const diff = liTime - before;
      assert.ok(diff >= 12 * 3600000 - 5000 && diff <= 12 * 3600000 + 5000);
    });

    it('Telegram schedule is approximately 9 hours from now', () => {
      const before = Date.now();
      const result = parseSocialContent(MOCK_ARTICLE, buildFullSocialContent());
      const tgTime = new Date(result.schedule.telegram).getTime();
      const diff = tgTime - before;
      assert.ok(diff >= 9 * 3600000 - 5000 && diff <= 9 * 3600000 + 5000);
    });
  });

  describe('metadata', () => {
    it('social_id starts with "SOC-"', () => {
      const result = parseSocialContent(MOCK_ARTICLE, buildFullSocialContent());
      assert.ok(result.social_id.startsWith('SOC-'));
    });

    it('article_id is copied from input', () => {
      const result = parseSocialContent(MOCK_ARTICLE, buildFullSocialContent());
      assert.equal(result.article_id, 'ART-SOCIAL-TEST');
    });

    it('status is "scheduled"', () => {
      const result = parseSocialContent(MOCK_ARTICLE, buildFullSocialContent());
      assert.equal(result.status, 'scheduled');
    });

    it('article_url contains article_id', () => {
      const result = parseSocialContent(MOCK_ARTICLE, buildFullSocialContent());
      assert.ok(result.article_url.includes('ART-SOCIAL-TEST'));
    });

    it('article_url defaults to rethink.media domain when WEBSITE_URL is unset', () => {
      delete process.env.WEBSITE_URL;
      const result = parseSocialContent(MOCK_ARTICLE, buildFullSocialContent());
      assert.ok(result.article_url.startsWith('https://rethink.media/'));
    });

    it('adds created_at ISO timestamp', () => {
      const before = Date.now();
      const result = parseSocialContent(MOCK_ARTICLE, buildFullSocialContent());
      const after = Date.now();
      const ts = new Date(result.created_at).getTime();
      assert.ok(ts >= before && ts <= after);
    });
  });
});
