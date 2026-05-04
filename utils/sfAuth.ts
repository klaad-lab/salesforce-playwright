import { execSync } from 'child_process';
import { chromium } from '@playwright/test';
import path from 'path';

export const SF_STORAGE_STATE = path.join(__dirname, '../.auth/sfSession.json');

export async function saveSalesforceSession(alias = 'fesqa') {
    const raw = execSync(`sf org open --url-only --target-org ${alias}`, { encoding: 'utf-8' });
    const clean = raw.replace(/\x1B\[[0-9;]*m/g, '');
    const match = clean.match(/https:\/\/\S+/);
    if (!match) throw new Error(`Could not extract frontdoor URL:\n${raw}`);

    const browser = await chromium.launch();
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(match[0]);
    await page.waitForLoadState('domcontentloaded');
    if (!page.url().includes('lightning')) {
        await page.goto('https://mmfsl--fesqa.sandbox.my.salesforce.com/lightning/page/home');
        await page.waitForLoadState('domcontentloaded');
    }
    await context.storageState({ path: SF_STORAGE_STATE });
    await browser.close();
}
