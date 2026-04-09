# أعد التفكير | Rethink Media Intelligence System
## Complete Architecture Documentation

**Last Updated:** April 2026  
**Version:** 1.0.0  
**Status:** Active Development

---

## Vision

A fully autonomous Arabic-language media intelligence platform that monitors 60+ sources in 7 languages, produces deep analytical journalism written at the level of a 30-year veteran Arabic journalist, distributes across all channels, and generates revenue through B2B intelligence reports — all without human intervention except for financial decisions and sensitive editorial approvals.

---

## Agent Map (16 Agents)

### Layer 0: Orchestration
| ID | Name | Role | Trigger |
|----|------|------|---------|
| AG-00 | Orchestrator Prime | Central task distribution, health monitoring, daily human report | Every 4h + instant on priority >8.5 |

### Layer 1: Intelligence
| ID | Name | Role | Trigger |
|----|------|------|---------|
| AG-01 | The Scout | Monitor 60+ RSS/API sources in 7 languages | Every 15 min |
| AG-02 | Translator & Filter | Translate non-Arabic, relevance scoring, deduplication | On new articles from AG-01 |
| AG-03 | Intelligence Analyst | Pattern detection, narrative comparison, predictive signals | Every 6h + on AG-02 output |

### Layer 2: Production
| ID | Name | Role | Trigger |
|----|------|------|---------|
| AG-04 | The Writer | Full Arabic analytical articles, journalist voice | On AG-00 assignment |
| AG-05 | Editor & Verifier | Fact-check, AI-pattern detection, quality gate | After AG-04 |
| AG-14 | QA Guardian | Final pre-publish check, legal flag | After AG-05 |

### Layer 3: Media
| ID | Name | Role | Trigger |
|----|------|------|---------|
| AG-06 | Video Producer | Convert articles to YouTube scripts + Shorts | After article approved |
| AG-07 | Social Media Manager | Twitter threads, Telegram, Instagram, LinkedIn | On publish + schedule |

### Layer 4: Growth
| ID | Name | Role | Trigger |
|----|------|------|---------|
| AG-08 | Audience Intelligence | Engagement tracking, content performance analysis | Daily |
| AG-09 | Growth Hacker | SEO, distribution optimization, collaboration targets | Weekly |
| AG-10 | PR Agent | Reputation monitoring, media mentions, awards tracking | Daily |

### Layer 5: Revenue
| ID | Name | Role | Trigger |
|----|------|------|---------|
| AG-11 | Newsletter Manager | Weekly Arabic newsletter, paid tier content | Saturday 10AM Cairo |
| AG-12 | B2B Intelligence Reports | Monthly reports, weekly briefs for institutions | Monthly/On-demand |
| AG-13 | Academy Agent | Courses, webinars, educational products | Weekly |

### Layer 6: Operations
| ID | Name | Role | Trigger |
|----|------|------|---------|
| AG-15 | Tech Ops | System health, cost monitoring, source uptime | Every 1h |
| AG-16 | Finance Tracker | Revenue/expense tracking, P&L reporting | Daily |

---

## Existing RTK Workflows (Reused/Extended)

| Existing ID | Name | Reused As | Extension |
|-------------|------|-----------|-----------|
| e4LUIbhj4d9LaL0w | RTK-01 Content Producer | AG-04 base | Extended with journalist voice system prompt |
| gWHqcHCaPJZTumRR | RTK-02 Social Scheduler | AG-07 base | Extended with thread generation |
| Wl4cOfbiz8Q6MpIi | RTK-07 Newsletter Agent | AG-11 base | Extended with paid tier logic |
| ZaOhNO2IbjEHeBRt | RTK-06 Partnerships Outreach | AG-12 base | Extended for B2B reports |
| dEneR2F9eemfetmT | RTK-05 Analytics Reporter | AG-08 base | Extended with audience intelligence |
| XWVPLeO74vEcNJdD | RTK-AG08 Subscriber Intake | AG-11 subscriber intake | Kept as-is |

---

## Data Flow

```
SOURCES (60+)
    |
    v
AG-01 Scout (every 15min)
    |
    v
AG-02 Translator/Filter
  [Keyword gate -> if score < 0.35: DROP]
  [Translation -> confidence score]
  [Deduplication hash]
    |
    v
AG-03 Intelligence Analyst
  [Pattern detection]
  [Narrative comparison across languages]
  [Priority scoring 0-10]
  [Predictive signals]
    |
    v
AG-00 Orchestrator
  [if priority >= 8.5: URGENT -> immediate]
  [if priority 5-8.4: STANDARD -> daily queue]
  [if priority < 5: ARCHIVE only]
    |
    +---> AG-04 Writer (article assignment)
    +---> AG-06 Video Producer (simultaneous)
    |
    v
AG-05 Editor + AG-14 QA Guardian
  [AI pattern check]
  [Fact verification]
  [Legal flag if sensitive]
    |
    v
PUBLISH (Website + Notion)
    |
    +---> AG-07 Social Media (Twitter/Telegram/Instagram/LinkedIn/YouTube)
    +---> AG-11 Newsletter (weekly digest)
    +---> AG-12 B2B Reports (monthly compilation)
    +---> AG-08/09/10 Growth + PR (performance tracking)
```

---

## Sources Configuration

### Arabic (14 sources)
- Al-Jazeera Arabic RSS
- BBC Arabic RSS
- Al-Arabiya RSS
- Al-Mayadeen RSS
- Al-Quds Al-Arabi RSS
- Asharq Al-Awsat RSS
- Al-Monitor Arabic RSS
- Mada Masr RSS
- Daraj Media RSS
- Raseef22 RSS
- 7iber RSS
- Inkyfada RSS (Arabic section)
- Al-Hurra RSS
- Arabi21 RSS

### Hebrew (6 sources)
- Haaretz English RSS
- Jerusalem Post RSS
- Ynet English RSS
- Times of Israel RSS
- Walla News (via Google Translate)
- Israel Hayom (via Google Translate)

### Turkish (5 sources)
- TRT World RSS
- Hurriyet Daily News RSS
- Sabah English RSS
- Bianet RSS
- Daily Sabah RSS

### Persian (5 sources)
- Radio Farda RSS
- IranWire RSS
- IRNA English RSS
- Iran International RSS
- Kayhan International RSS

### Western (15 sources)
- Reuters RSS
- AP News RSS
- AFP (via NewsAPI)
- BBC World RSS
- The Guardian MENA RSS
- Financial Times ME RSS
- Foreign Policy RSS
- Middle East Eye RSS
- Al-Monitor English RSS
- The Intercept RSS
- Responsible Statecraft RSS
- RAND Blog RSS
- Carnegie MENA RSS
- ICG RSS
- Brookings RSS

### Russian (3 sources)
- RT English RSS (for narrative comparison only)
- TASS English RSS
- Sputnik Arabic RSS

---

## Tech Stack

| Layer | Tool | Cost/Month |
|-------|------|------------|
| Orchestration | n8n Cloud Pro | $50 |
| AI (filtering) | Claude Haiku | ~$10 |
| AI (writing/analysis) | Claude Sonnet | ~$40 |
| Translation | Google Translate API | ~$30 |
| Database | Supabase | Free |
| Cache | Upstash Redis | Free |
| Storage | Backblaze B2 | $6 |
| Newsletter | Buttondown | Free->$9 |
| Design | Canva Pro | $13 |
| Social scheduling | Buffer | $15 |
| Hosting | DigitalOcean VPS | $20 |
| CDN | Cloudflare | Free |
| **Total** | | **~$194/month** |

---

## Revenue Model

| Stream | Month 1 | Month 3 | Month 6 | Month 12 |
|--------|---------|---------|---------|---------|
| B2B Reports | $0 | $6,000 | $15,000 | $35,000 |
| Paid subscriptions | $0 | $1,500 | $5,000 | $15,000 |
| Webinars/Academy | $0 | $3,000 | $6,000 | $20,000 |
| Newsletter sponsorship | $0 | $600 | $2,000 | $6,000 |
| YouTube AdSense | $0 | $150 | $800 | $3,000 |
| Grants | $0 | $0 | $10,000 | $25,000 |
| **Total** | **$0** | **$11,250** | **$38,800** | **$104,000** |

---

## Key Performance Indicators

### Coverage
- Sources monitored: >60
- Languages: 7
- Articles processed/day: >300
- Relevant articles passed to analysis: 50-100/day
- Publish-to-analysis latency: <30 minutes

### Quality
- AI-pattern detection pass rate: >95%
- Translation confidence: >80%
- Fact verification pass rate: >98%
- Human escalation rate: <5%

### Audience
- Newsletter subscribers month 3: 10,000
- YouTube subscribers month 3: 20,000
- Twitter followers month 3: 15,000
- Telegram subscribers month 3: 25,000

### Revenue
- B2B clients month 3: 5+
- Newsletter open rate: >45%
- MRR month 6: $3,000+

---

## Human Approval Gates

The following actions ALWAYS require human approval before execution:
1. Any financial transaction or partnership agreement
2. Any article accusing a specific named individual of wrongdoing
3. Any content related to legally sensitive topics (defamation risk)
4. Any communication sent on behalf of the platform to external parties
5. Any change to pricing or subscription tiers
6. Monthly budget approval

Everything else runs autonomously.

---

## File Structure

```
rethink-media-intelligence/
├── workflows/           # n8n workflow JSON files
│   ├── AG-00-orchestrator.json
│   ├── AG-01-scout.json
│   ├── AG-02-translator-filter.json
│   ├── AG-03-intelligence-analyst.json
│   ├── AG-04-writer.json
│   ├── AG-05-editor.json
│   ├── AG-06-video-producer.json
│   ├── AG-07-social-media.json
│   ├── AG-08-audience-intelligence.json
│   ├── AG-09-growth-hacker.json
│   ├── AG-10-pr-agent.json
│   ├── AG-11-newsletter.json
│   ├── AG-12-b2b-reports.json
│   ├── AG-13-academy.json
│   ├── AG-14-qa-guardian.json
│   ├── AG-15-tech-ops.json
│   └── AG-16-finance-tracker.json
├── prompts/             # System prompts for each agent
│   ├── writer-system-prompt.md
│   ├── analyst-system-prompt.md
│   ├── qa-system-prompt.md
│   └── b2b-system-prompt.md
├── docs/
│   ├── ARCHITECTURE.md  # This file
│   ├── RUNBOOK.md       # Operations guide
│   ├── SOURCES.md       # Source registry
│   └── REVENUE-PLAN.md  # Full monetization plan
├── scripts/
│   ├── deploy.sh        # Push all workflows to n8n
│   ├── test-pipeline.sh # End-to-end pipeline test
│   └── cost-monitor.sh  # Daily cost report
├── .env.template        # Environment variables template
├── .gitignore
└── README.md
```
