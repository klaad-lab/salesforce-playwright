# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Install dependencies
npm install

# Run all tests
npx playwright test

# Run tests in a specific browser
npx playwright test --project=chromium
npx playwright test --project=firefox
npx playwright test --project=webkit

# Run a single test file
npx playwright test tests/login.spec.ts

# Run tests in headed mode (visible browser)
npx playwright test --headed

# Open the HTML test report
npx playwright show-report

# Run with debug mode
npx playwright test --debug

# Compile TypeScript
npx tsc --noEmit
```

## Architecture

This is a **Playwright + TypeScript** end-to-end test suite for Salesforce, using the **Page Object Model (POM)** pattern.

**Directory layout:**
- `pages/` — Page Object classes; each file wraps one Salesforce page's locators and actions
- `tests/` — Playwright test specs (`*.spec.ts`); import and use page objects
- `utils/` — Shared helper functions for tests
- `fixtures/` — Playwright fixture extensions (custom `test` object with shared setup/teardown)
- `data/` — Static test data (credentials, record seeds, etc.)

**Path aliases** (configured in `tsconfig.json` and usable in test/page files):
- `@pages/*` → `pages/*`
- `@utils/*` → `utils/*`
- `@data/*` → `data/*`
- `@fixtures/*` → `fixtures/*`

**Playwright config highlights** (`playwright.config.ts`):
- Base URL: `https://login.salesforce.com`
- All browsers enabled: Chromium, Firefox, WebKit
- CI mode (`CI` env var set): 2 retries, 1 worker
- Local mode: full parallelism, no retries
- Artifacts saved on failure: screenshots, videos, traces (trace on first retry)

**Typical test structure:**
```ts
import { test, expect } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';

test('user can log in', async ({ page }) => {
  const login = new LoginPage(page);
  await login.navigate();
  await login.login('user@example.com', 'password');
  // assertions...
});
```

`LoginPage` (the only page object currently implemented) exposes `navigate()` and `login(username, password)`, with locators for the username field, password field, and login button.
