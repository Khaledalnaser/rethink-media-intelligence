/**
 * Tests for AG-01 Scout – Source Monitor
 * Covers: Code: Define Sources Registry, Code: Parse RSS Items
 *
 * Logic extracted from workflows/AG-01-scout.json
 */

'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

// ---------------------------------------------------------------------------
// Logic extracted from "Code: Define Sources Registry"
// ---------------------------------------------------------------------------
function defineSourcesRegistry() {
  const sources = [
    { name: 'Al-Jazeera Arabic', url: 'https://www.aljazeera.net/rss/all.xml', lang: 'ar', credibility: 7, type: 'broadcaster' },
    { name: 'BBC Arabic', url: 'https://feeds.bbci.co.uk/arabic/rss.xml', lang: 'ar', credibility: 9, type: 'broadcaster' },
    { name: 'Al-Arabiya', url: 'https://www.alarabiya.net/tools/rss', lang: 'ar', credibility: 6, type: 'broadcaster' },
    { name: 'Al-Quds Al-Arabi', url: 'https://www.alquds.co.uk/feed/', lang: 'ar', credibility: 7, type: 'newspaper' },
    { name: 'Asharq Al-Awsat', url: 'https://aawsat.com/api/v1/news', lang: 'ar', credibility: 7, type: 'newspaper' },
    { name: 'Mada Masr', url: 'https://www.madamasr.com/en/feed/', lang: 'ar', credibility: 9, type: 'independent' },
    { name: 'Daraj Media', url: 'https://daraj.media/feed/', lang: 'ar', credibility: 8, type: 'independent' },
    { name: 'Raseef22', url: 'https://raseef22.net/feed/', lang: 'ar', credibility: 8, type: 'independent' },
    { name: 'Al-Mayadeen', url: 'https://www.almayadeen.net/rss/all.xml', lang: 'ar', credibility: 5, type: 'broadcaster' },
    { name: 'Middle East Eye Arabic', url: 'https://www.middleeasteye.net/ar/rss', lang: 'ar', credibility: 7, type: 'digital' },
    { name: 'Haaretz English', url: 'https://www.haaretz.com/cmlink/1.628765', lang: 'he-en', credibility: 9, type: 'newspaper' },
    { name: 'Jerusalem Post', url: 'https://www.jpost.com/Rss/RssFeedsMiddleEast.aspx', lang: 'he-en', credibility: 7, type: 'newspaper' },
    { name: 'Times of Israel', url: 'https://www.timesofisrael.com/feed/', lang: 'he-en', credibility: 8, type: 'digital' },
    { name: 'Ynet English', url: 'https://www.ynetnews.com/category/3082', lang: 'he-en', credibility: 7, type: 'newspaper' },
    { name: 'TRT World', url: 'https://www.trtworld.com/rss', lang: 'tr-en', credibility: 6, type: 'broadcaster' },
    { name: 'Daily Sabah', url: 'https://www.dailysabah.com/rss', lang: 'tr-en', credibility: 6, type: 'newspaper' },
    { name: 'Bianet', url: 'https://bianet.org/english/rss', lang: 'tr-en', credibility: 8, type: 'independent' },
    { name: 'Radio Farda', url: 'https://www.radiofarda.com/api/zrqiteoum', lang: 'fa-en', credibility: 8, type: 'broadcaster' },
    { name: 'IranWire', url: 'https://iranwire.com/feed/', lang: 'fa-en', credibility: 8, type: 'independent' },
    { name: 'Iran International', url: 'https://www.iranintl.com/en/rss', lang: 'fa-en', credibility: 7, type: 'broadcaster' },
    { name: 'Reuters Middle East', url: 'https://feeds.reuters.com/reuters/MENANews', lang: 'en', credibility: 9, type: 'wire' },
    { name: 'AP Middle East', url: 'https://rsshub.app/ap/topics/middle-east', lang: 'en', credibility: 9, type: 'wire' },
    { name: 'The Guardian Middle East', url: 'https://www.theguardian.com/world/middleeast/rss', lang: 'en', credibility: 8, type: 'newspaper' },
    { name: 'Foreign Policy', url: 'https://foreignpolicy.com/feed/', lang: 'en', credibility: 8, type: 'magazine' },
    { name: 'Middle East Eye', url: 'https://www.middleeasteye.net/rss', lang: 'en', credibility: 7, type: 'digital' },
    { name: 'Al-Monitor', url: 'https://www.al-monitor.com/rss', lang: 'en', credibility: 8, type: 'digital' },
    { name: 'ICG', url: 'https://www.crisisgroup.org/rss.xml', lang: 'en', credibility: 9, type: 'thinktank' },
    { name: 'Carnegie MENA', url: 'https://carnegie-mec.org/rss', lang: 'en', credibility: 9, type: 'thinktank' },
    { name: 'Responsible Statecraft', url: 'https://responsiblestatecraft.org/feed/', lang: 'en', credibility: 7, type: 'digital' },
  ];
  return sources.map(s => ({ json: s }));
}

// ---------------------------------------------------------------------------
// Logic extracted from "Code: Parse RSS Items"
// ---------------------------------------------------------------------------
function computeDedupHash(title) {
  const hashInput = title.substring(0, 80).toLowerCase().replace(/\s+/g, '');
  let hash = 0;
  for (let i = 0; i < hashInput.length; i++) {
    hash = ((hash << 5) - hash) + hashInput.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

function parseRssItems(source, body) {
  if (!body || body.length < 100) {
    return [{ json: { error: true, source: source.name, reason: 'Empty or failed response' } }];
  }

  const items = [];
  const itemRegex = /<item>(.*?)<\/item>/gs;
  const titleRegex = /<title><!\[CDATA\[(.+?)\]\]><\/title>|<title>(.+?)<\/title>/s;
  const linkRegex = /<link>(.+?)<\/link>|<link\s[^>]*href="([^"]+)"/;
  const pubDateRegex = /<pubDate>(.+?)<\/pubDate>/;
  const descRegex = /<description><!\[CDATA\[(.+?)\]\]><\/description>|<description>(.+?)<\/description>/s;

  let match;
  while ((match = itemRegex.exec(body)) !== null) {
    const item = match[1];
    const titleMatch = titleRegex.exec(item);
    const linkMatch = linkRegex.exec(item);
    const dateMatch = pubDateRegex.exec(item);
    const descMatch = descRegex.exec(item);

    if (!titleMatch) continue;

    const title = (titleMatch[1] || titleMatch[2] || '').trim().replace(/<[^>]*>/g, '').replace(/<[^>]*$/g, '');
    const link = (linkMatch ? (linkMatch[1] || linkMatch[2]) : '').trim();
    const pubDate = dateMatch ? dateMatch[1] : new Date().toISOString();
    const description = (descMatch ? (descMatch[1] || descMatch[2]) : '').trim().replace(/<[^>]*>/g, '').replace(/<[^>]*$/g, '').substring(0, 500);

    if (title.length < 10) continue;

    const hashInput = title.substring(0, 80).toLowerCase().replace(/\s+/g, '');
    let hash = 0;
    for (let i = 0; i < hashInput.length; i++) {
      hash = ((hash << 5) - hash) + hashInput.charCodeAt(i);
      hash |= 0;
    }

    items.push({
      source_name: source.name,
      source_lang: source.lang,
      source_credibility: source.credibility,
      source_type: source.type,
      title,
      link,
      description,
      pubDate,
      ingestedAt: new Date().toISOString(),
      dedup_hash: Math.abs(hash).toString(36),
      processed: false,
    });

    if (items.length >= 10) break;
  }

  if (items.length === 0) {
    return [{ json: { error: true, source: source.name, reason: 'No items parsed' } }];
  }

  return items.map(item => ({ json: item }));
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function buildRssItem({ title, link = 'https://example.com', pubDate = 'Mon, 01 Jan 2024 00:00:00 GMT', desc = '' } = {}) {
  return `<item>
    <title>${title}</title>
    <link>${link}</link>
    <pubDate>${pubDate}</pubDate>
    <description>${desc}</description>
  </item>`;
}

function buildRssFeed(items) {
  // Pad to >100 chars
  return `<?xml version="1.0"?><rss version="2.0"><channel><title>Test Feed</title>${items.join('')}</channel></rss>`;
}

const MOCK_SOURCE = { name: 'Test Source', lang: 'en', credibility: 8, type: 'wire' };

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe('AG-01 | Sources Registry', () => {
  it('returns at least 25 sources', () => {
    const sources = defineSourcesRegistry();
    assert.ok(sources.length >= 25);
  });

  it('every source has required fields', () => {
    const sources = defineSourcesRegistry();
    for (const { json: s } of sources) {
      assert.ok(s.name, `Missing name in source: ${JSON.stringify(s)}`);
      assert.ok(s.url, `Missing url in: ${s.name}`);
      assert.ok(s.lang, `Missing lang in: ${s.name}`);
      assert.ok(typeof s.credibility === 'number', `Non-numeric credibility in: ${s.name}`);
      assert.ok(s.type, `Missing type in: ${s.name}`);
    }
  });

  it('credibility scores are between 1 and 10', () => {
    const sources = defineSourcesRegistry();
    for (const { json: s } of sources) {
      assert.ok(s.credibility >= 1 && s.credibility <= 10, `Out-of-range credibility in: ${s.name}`);
    }
  });

  it('contains sources from multiple languages', () => {
    const sources = defineSourcesRegistry();
    const langs = new Set(sources.map(s => s.json.lang));
    assert.ok(langs.has('ar'), 'Missing Arabic sources');
    assert.ok(langs.has('en'), 'Missing English sources');
    assert.ok(langs.has('he-en'), 'Missing Hebrew/English sources');
  });

  it('all source URLs start with https', () => {
    const sources = defineSourcesRegistry();
    for (const { json: s } of sources) {
      assert.ok(s.url.startsWith('https://'), `Non-HTTPS URL for: ${s.name}`);
    }
  });
});

describe('AG-01 | Dedup Hash', () => {
  it('returns a non-empty string', () => {
    const hash = computeDedupHash('Gaza ceasefire talks collapse again');
    assert.ok(typeof hash === 'string' && hash.length > 0);
  });

  it('is deterministic for the same input', () => {
    const title = 'Gaza ceasefire talks collapse again';
    assert.equal(computeDedupHash(title), computeDedupHash(title));
  });

  it('produces different hashes for different titles', () => {
    const h1 = computeDedupHash('Gaza ceasefire talks collapse again');
    const h2 = computeDedupHash('Iran nuclear deal negotiations resume');
    assert.notEqual(h1, h2);
  });

  it('is case-insensitive (normalises to lowercase)', () => {
    const h1 = computeDedupHash('GAZA CEASEFIRE');
    const h2 = computeDedupHash('gaza ceasefire');
    assert.equal(h1, h2);
  });

  it('ignores whitespace differences', () => {
    const h1 = computeDedupHash('Gaza ceasefire');
    const h2 = computeDedupHash('Gaza  ceasefire');
    assert.equal(h1, h2);
  });

  it('only uses first 80 characters', () => {
    const base = 'A'.repeat(80);
    const h1 = computeDedupHash(base + 'EXTRA');
    const h2 = computeDedupHash(base + 'DIFFERENT_EXTRA');
    assert.equal(h1, h2);
  });

  it('returns a non-negative value (toString(36) of abs)', () => {
    // All characters in base-36 are alphanumeric; no minus sign
    const hash = computeDedupHash('test title for hashing purposes here');
    assert.match(hash, /^[0-9a-z]+$/);
  });
});

describe('AG-01 | Parse RSS Items', () => {
  it('returns error object for empty body', () => {
    const result = parseRssItems(MOCK_SOURCE, '');
    assert.equal(result[0].json.error, true);
    assert.equal(result[0].json.reason, 'Empty or failed response');
  });

  it('returns error object for body shorter than 100 chars', () => {
    const result = parseRssItems(MOCK_SOURCE, '<rss></rss>');
    assert.equal(result[0].json.error, true);
  });

  it('returns error object when no parseable items exist', () => {
    const body = '<?xml version="1.0"?><rss version="2.0"><channel>' + ' '.repeat(100) + '</channel></rss>';
    const result = parseRssItems(MOCK_SOURCE, body);
    assert.equal(result[0].json.error, true);
    assert.equal(result[0].json.reason, 'No items parsed');
  });

  it('parses a basic RSS item with plain title', () => {
    const feed = buildRssFeed([
      buildRssItem({ title: 'Gaza ceasefire negotiations resume', link: 'https://example.com/1' }),
    ]);
    const result = parseRssItems(MOCK_SOURCE, feed);
    assert.equal(result.length, 1);
    assert.equal(result[0].json.title, 'Gaza ceasefire negotiations resume');
    assert.equal(result[0].json.link, 'https://example.com/1');
  });

  it('parses a CDATA-wrapped title', () => {
    const item = `<item>
      <title><![CDATA[Iran nuclear talks stall amid sanctions pressure]]></title>
      <link>https://example.com/2</link>
      <pubDate>Mon, 01 Jan 2024 00:00:00 GMT</pubDate>
      <description></description>
    </item>`;
    const feed = buildRssFeed([item]);
    const result = parseRssItems(MOCK_SOURCE, feed);
    assert.equal(result.length, 1);
    assert.equal(result[0].json.title, 'Iran nuclear talks stall amid sanctions pressure');
  });

  it('attaches source metadata to each parsed item', () => {
    const feed = buildRssFeed([
      buildRssItem({ title: 'Middle East ceasefire deal reached today' }),
    ]);
    const result = parseRssItems(MOCK_SOURCE, feed);
    const item = result[0].json;
    assert.equal(item.source_name, MOCK_SOURCE.name);
    assert.equal(item.source_lang, MOCK_SOURCE.lang);
    assert.equal(item.source_credibility, MOCK_SOURCE.credibility);
    assert.equal(item.source_type, MOCK_SOURCE.type);
  });

  it('skips items whose title is shorter than 10 characters', () => {
    const feed = buildRssFeed([
      buildRssItem({ title: 'Short' }),
      buildRssItem({ title: 'Gaza ceasefire deal reached today' }),
    ]);
    const result = parseRssItems(MOCK_SOURCE, feed);
    assert.equal(result.length, 1);
    assert.equal(result[0].json.title, 'Gaza ceasefire deal reached today');
  });

  it('caps parsed items at 10 per run', () => {
    const items = Array.from({ length: 15 }, (_, i) =>
      buildRssItem({ title: `Ceasefire negotiations continue for day number ${i + 1}` })
    );
    const feed = buildRssFeed(items);
    const result = parseRssItems(MOCK_SOURCE, feed);
    assert.equal(result.length, 10);
  });

  it('each parsed item has a dedup_hash string', () => {
    const feed = buildRssFeed([
      buildRssItem({ title: 'Gaza ceasefire negotiations resume today' }),
    ]);
    const result = parseRssItems(MOCK_SOURCE, feed);
    assert.ok(typeof result[0].json.dedup_hash === 'string');
    assert.ok(result[0].json.dedup_hash.length > 0);
  });

  it('each parsed item has processed: false', () => {
    const feed = buildRssFeed([
      buildRssItem({ title: 'Gaza ceasefire negotiations resume today' }),
    ]);
    const result = parseRssItems(MOCK_SOURCE, feed);
    assert.equal(result[0].json.processed, false);
  });

  it('strips HTML tags from description', () => {
    const item = `<item>
      <title>Gaza ceasefire deal announced by mediators</title>
      <link>https://example.com/3</link>
      <pubDate>Mon, 01 Jan 2024 00:00:00 GMT</pubDate>
      <description><![CDATA[<p>Breaking: <strong>Gaza</strong> ceasefire reached.</p>]]></description>
    </item>`;
    const feed = buildRssFeed([item]);
    const result = parseRssItems(MOCK_SOURCE, feed);
    assert.ok(!result[0].json.description.includes('<p>'));
    assert.ok(!result[0].json.description.includes('<strong>'));
  });

  it('truncates description at 500 characters', () => {
    const longDesc = 'X'.repeat(600);
    const item = `<item>
      <title>Gaza ceasefire negotiations resume after pause</title>
      <link>https://example.com/4</link>
      <description><![CDATA[${longDesc}]]></description>
    </item>`;
    const feed = buildRssFeed([item]);
    const result = parseRssItems(MOCK_SOURCE, feed);
    assert.ok(result[0].json.description.length <= 500);
  });

  it('uses current timestamp when pubDate is missing', () => {
    const before = Date.now();
    const item = `<item>
      <title>Gaza ceasefire deal reached after long talks</title>
      <link>https://example.com/5</link>
    </item>`;
    const feed = buildRssFeed([item]);
    const result = parseRssItems(MOCK_SOURCE, feed);
    const after = Date.now();
    const itemDate = new Date(result[0].json.pubDate).getTime();
    assert.ok(itemDate >= before && itemDate <= after);
  });
});
