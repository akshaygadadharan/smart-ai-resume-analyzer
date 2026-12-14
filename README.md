# Smart AI Resume Analyzer

**Intelligent ATS Scoring, Skill Gap Diagnostics, Career Optimization & Fair-Screen Recruiting Platform**

Smart AI Resume Analyzer goes beyond basic keyword counting by combining multi-format resume parsing, structural ATS auditing, BM25 + synonym-cluster semantic job-description matching, priority-ranked skill gaps, bullet-point impact scoring & rewriting, tailored cover letters & interview prep, multi-resume blind ranking, and defense-in-depth security controls.

---

## Core Features

- **Multi-Format Resume Parsing**: Extracts structured contact info, summary, skills, experience, projects, education, certifications, and experience years from `.pdf` (including column-aware two-column PDF reconstruction), `.docx`, `.txt`, `.md`, and pasted text.
- **ATS Compatibility & Formatting Audit**: Evaluates Contact Completeness, Section Hierarchy, Length Balance, Action Verbs & Quantified Metrics, Readability & Clichés, and Layout Hygiene alongside an **ATS Plain-Text Simulator**.
- **Semantic JD Matching & Skill Gap Priority Insights**: Uses BM25 saturation, word stemming, phrase bigrams, and 80+ canonical skill synonym clusters across **7 career tracks** (*Software Development*, *Cybersecurity & AppSec*, *Data Analytics & AI*, *Product & Engineering Management*, *Cloud/SRE/DevOps*, *Finance & Consulting*, *Marketing & Growth*), ranking missing skills by hiring priority (`High` / `Medium` / `Low`) with line-level evidence highlights.
- **Bullet-Point Impact Analyzer & Rewriter**: Scores each bullet and offers 3 tailored rewrite options (*Metric-Driven*, *Ownership & Leadership*, *ATS Keyword-Aligned*) with projected score deltas, one-click **Apply to Draft**, and live re-scoring.
- **Career Studio & 30-60-90 Day Ramp-Up Plan**: Generates tailored summaries, tone-selectable cover letters, project/gap-grounded interview questions with an interactive **STAR Practice Scratchpad & Grader**, and a **30-60-90 Day Role Ramp-Up Roadmap**.
- **Candidate–Recruiter Multi-Resume Ranker**: Batch-ranks multiple uploaded resumes side-by-side with **Blind Hiring Mode**, saved shortlists, 2-candidate comparison, and formula-safe CSV export.
- **Version Progress Tracker & `.DOCX` Resume Export**: Persists revision snapshots, plots score trends, and exports diagnostic reports (`.md`, `.json`, Print/PDF) plus ready-to-submit `.docx` resumes across 3 templates (*Classic Executive*, *Modern Tech*, *Compact 1-Page*).
- **Offline-First + Optional Local/Cloud AI**: Works 100% offline with zero API keys—and optionally connects to **Ollama (`127.0.0.1:11434`)**, custom OpenAI-compatible endpoints, OpenAI, or Gemini using session-only keys.

## Security & Fair-Screen Controls

- **Adversarial Prompt-Injection & Hidden-Text Scanner**: Detects prompt override attempts, forced-ranking payloads, `<script>` tags, and invisible zero-width/bidi characters (`\u200B`–`\u206F`).
- **Fair-Screen PII Redaction**: Masks candidate Name, Email, Phone, URLs, and Location (`[REDACTED_*]`) before external LLM calls and in Blind Hiring rankings.
- **Defense-in-Depth Server Hardening**: Strict HTTP security headers (`Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `COOP`, `Permissions-Policy`), upload magic-byte verification (`%PDF-`, `PK\x03\x04`, binary NUL check), localhost CORS allowlist, per-IP sliding-window rate limiting, SSRF validation on custom LLM URLs, and CSV formula-injection neutralization.

---

## Quick Start

### Option 1 — Full-Stack App (Recommended for PDF/DOCX + Persistent Workspace)
Requires Node.js 20+ (tested on Node 24):

```bash
npm run install:all
npm run build
npm start
```

Open `http://127.0.0.1:5175` in your browser.

### Option 2 — Standalone Single-File HTML
Open [`index.html`](./index.html) directly in Chrome/Edge/Firefox for zero-setup offline analysis, `.docx`/`.txt`/`.md`/basic-PDF uploads, and `.docx` export.

---

## Verification & Tests

```bash
# Run unit, parser, security, and API integration tests (14/14)
npm test

# Run server V8 heap memory-leak stress test (300 diagnostic cycles)
npm run test:memory
```
