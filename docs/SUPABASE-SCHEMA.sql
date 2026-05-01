-- أعد التفكير | Supabase Database Schema
-- Run this in Supabase SQL Editor to create all tables

-- Raw articles from AG-01 Scout
CREATE TABLE IF NOT EXISTS raw_articles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  dedup_hash TEXT UNIQUE,
  source_name TEXT,
  source_lang TEXT,
  source_credibility INTEGER,
  source_type TEXT,
  title TEXT,
  title_ar TEXT,
  description TEXT,
  description_ar TEXT,
  link TEXT,
  pub_date TIMESTAMPTZ,
  ingested_at TIMESTAMPTZ DEFAULT NOW(),
  relevance_score FLOAT,
  keyword_hits INTEGER,
  translation_confidence FLOAT,
  status TEXT DEFAULT 'raw'
);

-- Analyzed articles from AG-03
CREATE TABLE IF NOT EXISTS analyzed_articles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  dedup_hash TEXT UNIQUE,
  source_name TEXT,
  source_lang TEXT,
  title_ar TEXT,
  description_ar TEXT,
  priority_score FLOAT,
  urgency TEXT,
  narrative_divergence FLOAT,
  actors JSONB,
  what_media_missed TEXT,
  historical_parallel TEXT,
  predictive_signal TEXT,
  recommended_angle TEXT,
  content_type TEXT,
  disinformation_risk FLOAT,
  human_review_required BOOLEAN DEFAULT FALSE,
  human_review_reason TEXT,
  topic_tags TEXT[],
  geographic_focus TEXT[],
  analyzed_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'analyzed'
);

-- Content queue from AG-00 Orchestrator
CREATE TABLE IF NOT EXISTS content_queue (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  article_id TEXT,
  priority_score FLOAT,
  queue_slot TEXT,
  orchestrator_action TEXT,
  orchestrated_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'pending'
);

-- Published articles from AG-04 Writer + AG-05 Editor
CREATE TABLE IF NOT EXISTS published_articles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  article_id TEXT UNIQUE,
  headline_suggestion TEXT,
  content_ar TEXT,
  social_excerpt TEXT,
  word_count INTEGER,
  content_type TEXT,
  priority_score FLOAT,
  topic_tags TEXT[],
  geographic_focus TEXT[],
  actors JSONB,
  final_qa_score FLOAT,
  written_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'published'
);

-- Video scripts from AG-06
CREATE TABLE IF NOT EXISTS video_scripts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  video_id TEXT UNIQUE,
  article_id TEXT,
  long_script TEXT,
  short_script TEXT,
  title_options TEXT,
  youtube_description TEXT,
  hashtags TEXT,
  montage_notes TEXT,
  produced_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'script_ready'
);

-- Social posts from AG-07
CREATE TABLE IF NOT EXISTS social_posts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  social_id TEXT UNIQUE,
  article_id TEXT,
  twitter_thread JSONB,
  telegram_post TEXT,
  instagram_caption TEXT,
  linkedin_post TEXT,
  schedule JSONB,
  article_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'scheduled'
);

-- Newsletters from AG-11
CREATE TABLE IF NOT EXISTS newsletters (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  newsletter_id TEXT UNIQUE,
  subject TEXT,
  html_content TEXT,
  issue_number INTEGER,
  issue_date TEXT,
  generated_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'sent'
);

-- B2B reports from AG-12
CREATE TABLE IF NOT EXISTS b2b_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  report_id TEXT UNIQUE,
  period TEXT,
  content_ar TEXT,
  articles_count INTEGER,
  generated_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'pending_human_review',
  price_individual FLOAT,
  price_monthly_sub FLOAT
);

-- Actor profiles (memory layer)
CREATE TABLE IF NOT EXISTS actor_profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT UNIQUE,
  role TEXT,
  country TEXT,
  last_mentions TEXT,
  mention_count INTEGER DEFAULT 0,
  first_seen TIMESTAMPTZ DEFAULT NOW(),
  last_seen TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_raw_articles_ingested ON raw_articles(ingested_at DESC);
CREATE INDEX IF NOT EXISTS idx_analyzed_priority ON analyzed_articles(priority_score DESC);
CREATE INDEX IF NOT EXISTS idx_analyzed_dedup ON analyzed_articles(dedup_hash);
CREATE INDEX IF NOT EXISTS idx_published_at ON published_articles(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_queue_status ON content_queue(status, priority_score DESC);
CREATE INDEX IF NOT EXISTS idx_queue_article_id ON content_queue(article_id);
