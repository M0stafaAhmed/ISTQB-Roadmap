# Phase 4 — engineering hardening

Owner authorized direct main updates, no redesign or learning content changes. Baseline 5f25bee9dca69df934b1fc4eddc4ec651c105627; preserve original content, learning progress, backup codec and storage layout. Methods SW-ARCH-01, SW-TEST-01, SEC-THREAT-01, ART-DESIGN-01.

Scope: main + development browser CI, Chromium/Firefox/WebKit, mobile narrow viewport and keyboard focus, representative axe WCAG checks, Lighthouse reports, npm production audit, reproducible dependencies, strict registry read validation and security headers, registered PDF workflow with mocked network failure/retry. These are bounded regression checks, not a claim of complete WCAG compliance, all-device support or authenticated production credential verification. Registry still records learner-reported summaries. Public registration quotas and distributed abuse controls require project-plan-aware configuration; no paid service or new storage introduced. Production admin secret remains owner-managed.

Verification evidence is recorded after actual CI and deployment checks. No changes to course content, eligibility policy, progress format, certificate artwork or existing records.

Dependency audit of locked Astro 5.18.2 / Blob 2.6.1 reported 11 upstream vulnerabilities including one critical. The current application is statically built; Astro server features and image optimization endpoints are not used. This reduces some exposure but is not a clean audit. A disposable CI candidate job tests newer Astro 7.5.1 and Blob 2.9.0 before any framework upgrade reaches production. No forced upgrade or advisory suppression.
