# AWS SAA-C03 Notes & Practice

Notes and hands-on practice for every topic in the Synnefo Solutions AWS Solutions Architect – Associate (SAA-C03) syllabus, in simple English, by **Sreejith MS**.

**Live site:** https://sreejuzzz.github.io/aws/

## What's inside

| Path | Contents |
|---|---|
| `site/index.html` | Home page: all 13 syllabus groups, lab rules, Free Tier notes |
| `site/<group>.html` | One page per group: compute, networking, cost, security, storage, database, analytics-ml, migration, management, serverless, containers, integration, devtools |
| `site/assets/` | Shared CSS, JavaScript and the Synnefo logos |
| `.github/workflows/deploy-pages.yml` | Checks links and publishes `site/` to GitHub Pages |

## Publishing

Every push to `main` that changes `site/` checks all links and redeploys the site automatically. You can also run it by hand: **Actions → Deploy notes to GitHub Pages → Run workflow**.

One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Editing

The pages are plain HTML with no build step. Edit a file in `site/`, commit, push, and the site updates in about a minute.

## Exam prep

| Page | What it has |
|---|---|
| `exam-guide.html` | Exam format, the 4 domains mapped to these notes, Well-Architected pillars, DR strategies, keyword cheat sheet |
| `extras.html` | Exam services not in the syllabus PDF (Global Accelerator, API Gateway, Cognito, Secrets Manager, GuardDuty, Config, Systems Manager, Shield) with 4 labs |
| `mock-exam.html` | 65-question timed mock exam weighted by domain, plus a quick 20-question quiz |

Every group page ends with practice questions. Questions live in `site/assets/questions-groups.js` and `questions-mock.js`; `quiz.js` renders them. `tools/add_exam_prep.py` regenerates the exam-prep pages and menus (safe to re-run).
