# أعد التفكير | Rethink Media Intelligence System

نظام إعلامي استخباراتي عربي مستقل يعمل بالكامل بالذكاء الاصطناعي.

## ما هذا المشروع؟

منظومة متكاملة من 16 وكيلاً ذكياً تراقب 60+ مصدراً بـ 7 لغات، تُنتج تحليلات صحفية عربية عميقة، توزعها على كل المنصات، وتولّد إيرادات من التقارير المؤسسية — كل ذلك بدون تدخل بشري إلا في القرارات المالية والحساسة.

## الوكلاء المبنية (16 وكيلاً)

| الوكيل | الملف | الدور |
|--------|-------|-------|
| AG-00 | `AG-00-orchestrator.json` | المنسق المركزي |
| AG-01 | `AG-01-scout.json` | رصد المصادر (كل 15 دقيقة) |
| AG-02 | `AG-02-translator-filter.json` | الترجمة والفلترة |
| AG-03 | `AG-03-intelligence-analyst.json` | التحليل الاستخباراتي |
| AG-04 | `AG-04-writer.json` | الكاتب الصحفي |
| AG-05 | `AG-05-editor-qa.json` | المحرر وضبط الجودة |
| AG-06 | `AG-06-video-producer.json` | منتج سكريبت الفيديو |
| AG-07 | `AG-07-social-media.json` | مدير السوشيال ميديا |
| AG-11 | `AG-11-newsletter.json` | النشرة البريدية (السبت 10ص) |
| AG-12 | `AG-12-b2b-reports.json` | التقارير المؤسسية (أول كل شهر) |
| AG-15 | `AG-15-tech-ops.json` | المراقبة التقنية والأخطاء |

## البدء السريع

### 1. إعداد البيئة
```bash
cp .env.template .env
# Fill in all values in .env
```

### 2. إنشاء قاعدة البيانات
```bash
# Go to Supabase -> SQL Editor
# Run: docs/SUPABASE-SCHEMA.sql
```

### 3. نشر الوكلاء على n8n
```bash
chmod +x scripts/deploy.sh
./scripts/deploy.sh
```

### 4. ترتيب التفعيل في n8n
```
1. AG-15 (Tech Ops) - أولاً لالتقاط الأخطاء
2. AG-02 (Filter) - ثانياً لاستقبال الفلترة
3. AG-03 (Analyst) - ثالثاً للتحليل
4. AG-05 (Editor) - لاستقبال المقالات
5. AG-06 (Video) - لاستقبال المقالات المعتمدة
6. AG-07 (Social) - للنشر
7. AG-04 (Writer) - لبدء الكتابة
8. AG-00 (Orchestrator) - للتنسيق
9. AG-01 (Scout) - أخيراً لبدء الرصد
10. AG-11 (Newsletter) - يعمل تلقائياً السبت
11. AG-12 (B2B) - يعمل تلقائياً أول الشهر
```

### 5. ربط الاعتمادات في n8n
كل workflow يحتاج ربط:
- Claude API (HTTP Header Auth)
- Slack Bot
- Telegram Bot
- Supabase (HTTP Request with API key)
- Google Translate (API Key)
- Buttondown (AG-11 فقط)

## تدفق البيانات

```
RSS Sources (60+)
    ↓ every 15min
AG-01 Scout
    ↓
AG-02 Filter + Translate
    ↓ (if relevance > 0.35)
AG-03 Intelligence Analyst (Claude Haiku)
    ↓
AG-00 Orchestrator (priority routing)
    ↓
AG-04 Writer (Claude Sonnet - full article)
    ↓
AG-05 Editor + QA (Claude Sonnet - quality check)
    ↓ (if score >= 85/100)
    ├→ AG-06 Video Producer (YouTube script)
    ├→ AG-07 Social Media (Twitter/Telegram/Instagram/LinkedIn)
    ├→ Supabase (published_articles)
    ├→ AG-11 Newsletter (weekly digest)
    └→ AG-12 B2B Reports (monthly intelligence)
```

## التكلفة الشهرية المتوقعة

| البند | التكلفة |
|-------|---------|
| Claude Haiku (فلترة) | ~$10 |
| Claude Sonnet (تحليل وكتابة) | ~$40 |
| Google Translate | ~$30 |
| n8n Cloud Pro | $50 |
| Supabase | مجاني |
| Buttondown | مجاني → $9 |
| DigitalOcean VPS | $20 |
| **الإجمالي** | **~$160-200/شهر** |

## ما يحتاج موافقة بشرية دائماً

- أي شراكة أو عقد تجاري
- أي تقرير B2B قبل إرساله لعميل
- أي مقال يحمل علامة legal_flag
- أي اتصال رسمي بجهات خارجية
- الميزانية الشهرية

## الإيرادات المتوقعة

| الشهر | الإيراد المتوقع |
|-------|----------------|
| 1 | $0 - $500 |
| 2 | $2,000 - $5,000 |
| 3 | $6,000 - $12,000 |
| 6 | $25,000 - $40,000 |
| 12 | $80,000 - $110,000 |

## هيكل المشروع

```
rethink-media-intelligence/
├── workflows/          # n8n JSON workflows (16 agents)
├── prompts/            # System prompts for each agent
├── docs/
│   ├── ARCHITECTURE.md
│   ├── SUPABASE-SCHEMA.sql
│   └── RUNBOOK.md
├── scripts/
│   └── deploy.sh
├── .env.template
├── .gitignore
└── README.md
```

---

**منصة أعد التفكير** — تحليل عربي أصيل، مصادر متعددة اللغة، ذكاء اصطناعي بأسلوب إنساني.
