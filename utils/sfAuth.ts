import { execSync } from 'child_process';
import { chromium } from '@playwright/test';
import path from 'path';

export const SF_STORAGE_STATE           = path.join(__dirname, '../.auth/sfSession.json');
export const SF_CM_C1_STORAGE_STATE     = path.join(__dirname, '../.auth/sfSessionCMC1.json');
export const SF_APPROVER_STORAGE_STATE  = path.join(__dirname, '../.auth/sfSessionApprover.json');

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

/**
 * Creates a browser session impersonating targetUserId by navigating to
 * servlet.su as the admin user (Login As feature).
 */
export async function saveLoginAsSession(
    targetUserId: string,
    storageStatePath: string,
    alias = 'fesqa'
) {
    const orgJson = JSON.parse(
        execSync(`sf org display --target-org ${alias} --json`, { encoding: 'utf-8' })
            .replace(/\x1B\[[0-9;]*m/g, '')
            .match(/\{[\s\S]*\}/)![0]
    );
    const instanceUrl  = orgJson.result.instanceUrl as string;
    const accessToken  = orgJson.result.accessToken as string;
    const orgId        = orgJson.result.id as string;

    // Admin frontdoor URL
    const frontdoorUrl = `${instanceUrl}/secur/frontdoor.jsp?sid=${encodeURIComponent(accessToken)}&retURL=${encodeURIComponent(
        `/servlet/servlet.su?oid=${orgId}&suorgadminid=${targetUserId}&retURL=%2F&targetURL=${encodeURIComponent(
            `${instanceUrl}/lightning/page/home`
        )}`
    )}`;

    const browser = await chromium.launch();
    const context = await browser.newContext();
    const page    = await context.newPage();

    await page.goto(frontdoorUrl);
    await page.waitForLoadState('domcontentloaded', { timeout: 30000 });
    // servlet.su may land on classic — redirect to lightning if needed
    if (!page.url().includes('lightning')) {
        await page.goto('https://mmfsl--fesqa.sandbox.my.salesforce.com/lightning/page/home');
        await page.waitForLoadState('domcontentloaded', { timeout: 30000 });
    }

    await context.storageState({ path: storageStatePath });
    await browser.close();
}
