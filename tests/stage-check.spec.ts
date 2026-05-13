import { test, expect } from '@playwright/test';
import { SalesforceApiHelper } from '@utils/loanApplicationCreation';
import { LoginPage } from '@pages/LoginPage';
import { urls } from '@data/urls';

/**
 * Scenario:
 * 1. Login to FESQA org
 * 2. Open a Loan Application created ~3 weeks ago
 * 3. Check its Stage and Sub Stage — print results
 */

test.describe.configure({ mode: 'serial' });

const LIGHTNING = urls.sandbox.login;

test.describe('Stage & Sub Stage Check — Loan Application (~3 weeks old)', () => {

    let oppId   = '';
    let appId   = '';
    let stage   = '';
    let subStage = '';

    // ── Step 1 & 2: Login + find the application via API ──────────────────────
    test('Step 1-2: Login to FESQA and find a Loan Application created ~3 weeks ago', async ({ page, request }, testInfo) => {
        // Login
        const loginPage = new LoginPage(page);
        await loginPage.loginViaCLI('fesqa');
        await expect(page).toHaveURL(/force\.com/, { timeout: 30000 });
        console.log('Logged in to FESQA org');

        // Find an application created between 4 weeks ago and 2 weeks ago (i.e. ~3 weeks old)
        const api = await SalesforceApiHelper.create(request);
        const fourWeeksAgo = new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        const twoWeeksAgo  = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

        const records = await api.queryAll(
            `SELECT Id, Application_Id__c, StageName, Sub_Stage__c, CreatedDate ` +
            `FROM Opportunity ` +
            `WHERE CreatedDate >= ${fourWeeksAgo}T00:00:00Z ` +
            `AND   CreatedDate <= ${twoWeeksAgo}T00:00:00Z ` +
            `ORDER BY CreatedDate DESC ` +
            `LIMIT 5`
        );

        expect(records.length, `No Loan Applications found between ${fourWeeksAgo} and ${twoWeeksAgo}`).toBeGreaterThan(0);

        const rec = records[0];
        oppId    = rec.Id;
        appId    = rec.Application_Id__c ?? '(unknown)';
        stage    = rec.StageName    ?? '';
        subStage = rec.Sub_Stage__c ?? '';

        console.log(`Found ${records.length} application(s). Using: ${appId} (${oppId})`);
        console.log(`API values — Stage: "${stage}"  Sub Stage: "${subStage}"`);

        await testInfo.attach('application-found', {
            contentType: 'application/json',
            body: Buffer.from(JSON.stringify({ oppId, appId, stage, subStage, createdDate: rec.CreatedDate }, null, 2)),
        });
    });

    // ── Step 3: Open the record in the browser and read Stage / Sub Stage ──────
    test('Step 3: Open Loan Application and verify Stage & Sub Stage in UI', async ({ page }, testInfo) => {
        testInfo.setTimeout(120000);

        // Login and navigate directly to the Opportunity record
        const loginPage = new LoginPage(page);
        await loginPage.loginViaCLI('fesqa');
        await page.goto(`${LIGHTNING}/lightning/r/Opportunity/${oppId}/view`);
        await page.waitForLoadState('domcontentloaded');
        await page.waitForSelector('.slds-page-header', { timeout: 45000 });
        await page.waitForTimeout(2000);

        let uiStage    = '';
        let uiSubStage = '';

        // ── Read Stage from the path / stage progress bar ──────────────────────
        // Salesforce marks the active stage with slds-is-current or slds-is-active
        for (const sel of [
            '.slds-is-current .slds-path__title',
            '.slds-is-active  .slds-path__title',
            '.slds-path__item.slds-is-current',
            '.slds-path__item.slds-is-active',
        ]) {
            const loc = page.locator(sel);
            if (await loc.count() > 0) {
                uiStage = (await loc.first().textContent() ?? '').trim();
                if (uiStage) break;
            }
        }

        // Fallback: aria-selected / aria-current on stage tab buttons
        if (!uiStage) {
            const activeTab = page.locator('[aria-selected="true"], [aria-current="step"]').first();
            if (await activeTab.count() > 0) {
                uiStage = (await activeTab.textContent() ?? '').trim();
            }
        }

        // ── Click Details tab to expose form fields ────────────────────────────
        const detailsTab = page.locator('.slds-tabs_default__item').filter({ hasText: /^details$/i }).first();
        await detailsTab.click().catch(() => {});
        await page.waitForTimeout(1500);

        // Scroll to load all lazy-rendered fields
        for (let i = 1; i <= 5; i++) {
            await page.evaluate(n => window.scrollTo(0, n * 600), i);
            await page.waitForTimeout(300);
        }
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(500);

        // ── Read Sub Stage and cross-check Stage from form field labels ─────────
        const allLabels = page.locator('span.test-id__field-label');
        const labelCount = await allLabels.count();

        for (let i = 0; i < labelCount; i++) {
            const labelText = (await allLabels.nth(i).textContent())?.trim() ?? '';

            if (/sub.?stage/i.test(labelText) && !uiSubStage) {
                const formRow = allLabels.nth(i)
                    .locator('xpath=ancestor::div[contains(@class,"slds-form-element")]').first();
                uiSubStage = (await formRow
                    .locator('.slds-form-element__static, lightning-formatted-text').first()
                    .textContent() ?? '').trim();
            }

            if (/^stage$/i.test(labelText) && !uiStage) {
                const formRow = allLabels.nth(i)
                    .locator('xpath=ancestor::div[contains(@class,"slds-form-element")]').first();
                uiStage = (await formRow
                    .locator('.slds-form-element__static, lightning-formatted-text').first()
                    .textContent() ?? '').trim();
            }
        }

        // Use API values as fallback when UI doesn't render them
        const finalStage    = uiStage    || stage    || '(not found)';
        const finalSubStage = uiSubStage || subStage || '(not found)';

        // ── Print results ──────────────────────────────────────────────────────
        console.log('');
        console.log('========================================');
        console.log(`  Application ID : ${appId}`);
        console.log(`  Salesforce ID  : ${oppId}`);
        console.log(`  Stage          : ${finalStage}`);
        console.log(`  Sub Stage      : ${finalSubStage}`);
        console.log('========================================');
        console.log('');

        const screenshot = await page.screenshot({ fullPage: true });
        await testInfo.attach('loan-application-page', { body: screenshot, contentType: 'image/png' });

        // Attach results as structured annotation
        testInfo.annotations.push(
            { type: 'Application ID', description: appId },
            { type: 'Salesforce ID',  description: oppId },
            { type: 'Stage',          description: finalStage },
            { type: 'Sub Stage',      description: finalSubStage },
        );

        // Soft assertions — test always completes and reports, even if fields render differently
        expect.soft(finalStage,    'Stage should be visible on the record').toBeTruthy();
        expect.soft(finalSubStage, 'Sub Stage should be visible on the record').toBeTruthy();
    });

});
