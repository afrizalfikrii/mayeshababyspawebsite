#!/usr/bin/env node
/**
 * Optional Playwright screenshot smoke test.
 * Usage:
 *   BASE_URL=http://127.0.0.1:5173 ROUTES=/,/login,/dashboard node scripts/visual-test.mjs
 * On Windows PowerShell:
 *   $env:BASE_URL='http://127.0.0.1:5173'; $env:ROUTES='/,/login'; node scripts/visual-test.mjs
 * Requires `playwright` to be installed in the target project.
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:5173';
const routes = (process.env.ROUTES || '/').split(',').map((route) => route.trim()).filter(Boolean);
const outputDir = path.resolve(process.env.OUTPUT_DIR || 'artifacts/frontend-visual-audit');
const viewports = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  console.error('Playwright is not installed. Use Antigravity browser or install Playwright only with project-owner approval.');
  console.error('Install (if approved): npm install -D playwright && npx playwright install chromium');
  process.exit(2);
}

await mkdir(outputDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
const failures = [];

try {
  for (const route of routes) {
    for (const viewport of viewports) {
      const page = await browser.newPage({ viewport });
      const consoleErrors = [];
      const failedRequests = [];
      page.on('console', (message) => {
        if (message.type() === 'error') consoleErrors.push(message.text());
      });
      page.on('pageerror', (error) => consoleErrors.push(error.message));
      page.on('requestfailed', (request) => {
        failedRequests.push(`${request.method()} ${request.url()} — ${request.failure()?.errorText || 'request failed'}`);
      });

      const url = new URL(route, baseUrl).toString();
      const safeRoute = route.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || 'home';
      const screenshotPath = path.join(outputDir, `${safeRoute}-${viewport.name}.png`);
      try {
        const response = await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
        await page.screenshot({ path: screenshotPath, fullPage: true });
        const overflow = await page.evaluate(() => ({
          documentWidth: document.documentElement.scrollWidth,
          viewportWidth: document.documentElement.clientWidth,
          hasHorizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        }));
        const result = {
          route,
          viewport: viewport.name,
          status: response?.status() ?? null,
          screenshot: screenshotPath,
          ...overflow,
          consoleErrors,
          failedRequests,
        };
        console.log(JSON.stringify(result));
        if ((response && response.status() >= 400) || overflow.hasHorizontalOverflow || consoleErrors.length || failedRequests.length) {
          failures.push(result);
        }
      } catch (error) {
        const result = { route, viewport: viewport.name, error: error.message, screenshot: screenshotPath };
        console.error(JSON.stringify(result));
        failures.push(result);
      } finally {
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}

console.log(`Screenshots saved to: ${outputDir}`);
console.log(`Routes tested: ${routes.length}; viewport captures: ${routes.length * viewports.length}; flagged cases: ${failures.length}`);
if (failures.length) process.exitCode = 1;
