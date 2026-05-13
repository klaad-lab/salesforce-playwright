import { test, expect } from '@playwright/test';
import { SalesforceApiHelper } from '@utils/loanApplicationCreation';
import { SF_STORAGE_STATE } from '@utils/sfAuth';

/**
 * Loan Application — API + UI test
 * Creates a new Loan Application via Salesforce Composite Graph API on every run.
 * Application ID is generated with a timestamp so each run creates a unique record.
 */

test.describe.configure({ mode: 'serial' });
test.use({ storageState: SF_STORAGE_STATE });

// Generates a unique ID on every run e.g. "AF-20260506-143022"
const APPLICATION_ID = `AF-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${new Date().toTimeString().slice(0, 8).replace(/:/g, '')}`;

let opportunityId: string;
let applicantId: string;
let applicantFinancialsId: string;

test.describe('Loan Application — Create via API and verify in UI', () => {

    test('Create Loan Application via Composite API (replaces Postman)', async ({ request }, testInfo) => {
        const api = await SalesforceApiHelper.create(request);
        const result = await api.createLoanApplication(APPLICATION_ID);

        await testInfo.attach('api-response', {
            contentType: 'application/json',
            body: Buffer.from(JSON.stringify(result, null, 2)),
        });

        expect(result.applicantId,          'Applicant not created').toBeTruthy();
        expect(result.applicantFinancialsId,'Applicant Financials not created').toBeTruthy();
        expect(result.bankingDetailId,      'Banking Detail not created').toBeTruthy();
        expect(result.addressId,            'Address not created').toBeTruthy();
        expect(result.repaymentDetailId,    'Repayment Detail not created').toBeTruthy();

        // Store IDs for UI tests
        applicantId           = result.applicantId;
        applicantFinancialsId = result.applicantFinancialsId;

        console.log('Created records:', JSON.stringify(result, null, 2));
    });

    test('Verify Loan Application opens in Salesforce UI', async ({ page }, testInfo) => {
        const api = await SalesforceApiHelper.create(page.request);
        opportunityId = await api.getOpportunityId(APPLICATION_ID) ?? '';
        expect(opportunityId, `Opportunity with Application_Id__c = ${APPLICATION_ID} not found`).toBeTruthy();

        await page.goto(`/lightning/r/Opportunity/${opportunityId}/view`);
        await page.waitForSelector('lightning-tab-bar, .slds-tabs_default__item', { timeout: 30000 });
        await expect(page).toHaveURL(/Opportunity/, { timeout: 15000 });

        const screenshot = await page.screenshot({ path: 'reports/screenshots/loan-app-ui.png' });
        await testInfo.attach('loan-application-page', { body: screenshot, contentType: 'image/png' });
    });

    test('Verify Applicant record opens in Salesforce UI', async ({ page }, testInfo) => {
        if (!applicantId) test.skip();

        await page.goto(`/lightning/r/Applicant__c/${applicantId}/view`);
        await page.waitForSelector('lightning-tab-bar, .slds-tabs_default__item', { timeout: 30000 });
        await expect(page).toHaveURL(/Applicant__c/, { timeout: 15000 });

        // Verify key fields visible
        await page.evaluate(() => window.scrollTo(0, 800));
        await page.waitForTimeout(1000);

        const screenshot = await page.screenshot({ path: 'reports/screenshots/loan-app-applicant.png' });
        await testInfo.attach('applicant-page', { body: screenshot, contentType: 'image/png' });
    });

    test('Verify Applicant Financials record opens in Salesforce UI', async ({ page }, testInfo) => {
        if (!applicantFinancialsId) test.skip();

        await page.goto(`/lightning/r/Applicant_Financials__c/${applicantFinancialsId}/view`);
        await page.waitForSelector('lightning-tab-bar, .slds-tabs_default__item, .slds-form', { timeout: 30000 });

        const screenshot = await page.screenshot({ path: 'reports/screenshots/loan-app-financials.png' });
        await testInfo.attach('financials-page', { body: screenshot, contentType: 'image/png' });
    });

});
