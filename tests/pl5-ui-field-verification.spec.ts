import { test, expect } from '@playwright/test';
import { SF_STORAGE_STATE } from '@utils/sfAuth';

/**
 * PL-5: UI field visibility on existing data
 * Loan Application: Af41050400019373 (Opportunity Id: 0067200000JfSgZAAV)
 * Applicant: a0472000007w65pAAA (Personal Loan Applicant — Kushagra Singh)
 * Applicant Financials: a037200000b9kkgAAA (FIN-00015359)
 *
 * Section map observed on this layout:
 *   Primary Details | KYC Details | Personal and Contact Details
 *   Internal/Posidex/AML/Fraud Checks | Priority Sector Lending Details
 *   Existing Customer Check Details | Additional Information
 *   Repayment Capacity Assessment | System Information
 */

test.describe.configure({ mode: 'serial' });

const APPLICANT_ID     = 'a0472000007w65pAAA';
const APPLICANT_FIN_ID = 'a037200000b9kkgAAA';

// Fields confirmed visible on Applicant layout (actual UI labels)
const APPLICANT_FIELDS_PASS = [
    { label: 'Total Monthly Income',      api: 'Total_Monthly_Income__c',     section: 'Repayment Capacity Assessment' },
    { label: 'Total Monthly Obligation',  api: 'Total_Monthly_Obligation__c', section: 'Repayment Capacity Assessment' },
    { label: 'Company Email ID',           api: 'Company_Email_ID__c',         section: 'Customer Identification' },
    { label: 'Mahindra Staff?',           api: 'Mahindra_Staff__c',           section: 'Customer Identification' },
];

// Applicant_Financials__c salary fields
const FINANCIALS_FIELDS = [
    { label: 'Latest Month salary', api: 'Latest_Month_salary__c' },
    { label: 'Salary 2nd month',    api: 'Salary_2nd_month__c' },
    { label: 'Salary 3rd month',    api: 'Salary_3rd_month__c' },
    { label: 'Salary 4th month',    api: 'Salary_4th_month__c' },
    { label: 'Salary 5th month',    api: 'Salary_5th_month__c' },
    { label: 'Salary 6th month',    api: 'Salary_6th_month__c' },
];

test.use({ storageState: SF_STORAGE_STATE });

// ─── Applicant__c ────────────────────────────────────────────────────────────

test.describe('PL-5: Applicant__c — UI Field Visibility (Personal Loan Applicant)', () => {

    test('Navigate to Applicant record and verify page loads', async ({ page }, testInfo) => {
        await page.goto(`/lightning/r/Applicant__c/${APPLICANT_ID}/view`);
        await page.waitForSelector('lightning-tab-bar, .slds-tabs_default__item', { timeout: 30000 });
        await expect(page).toHaveURL(/Applicant__c/, { timeout: 15000 });
        const screenshot = await page.screenshot({ path: 'reports/screenshots/pl5-ui-applicant-loaded.png', fullPage: false });
        await testInfo.attach('applicant-record-loaded', { body: screenshot, contentType: 'image/png' });
    });

    for (const { label, api, section } of APPLICANT_FIELDS_PASS) {
        test(`Field visible: "${label}" (${api}) — in "${section}"`, async ({ page }, testInfo) => {
            await page.goto(`/lightning/r/Applicant__c/${APPLICANT_ID}/view`);
            await page.waitForSelector('lightning-tab-bar, .slds-tabs_default__item', { timeout: 30000 });

            // Scroll progressively to trigger lazy rendering of all sections
            for (let i = 1; i <= 6; i++) {
                await page.evaluate((n) => window.scrollTo(0, n * 800), i);
                await page.waitForTimeout(600);
            }
            // Scroll the target section into view
            const sectionEl = page.getByText(section, { exact: true }).first();
            if (await sectionEl.count() > 0) {
                await sectionEl.scrollIntoViewIfNeeded();
                await page.waitForTimeout(1000);
            }

            const labelLocator = page.getByText(label, { exact: true }).first();
            await expect(
                labelLocator,
                `Field label "${label}" not found in DOM`
            ).toBeAttached({ timeout: 10000 });
            await labelLocator.scrollIntoViewIfNeeded();
            await expect(
                labelLocator,
                `Field label "${label}" exists but is not visible`
            ).toBeVisible({ timeout: 5000 });

            const screenshot = await page.screenshot({ path: `reports/screenshots/pl5-ui-applicant-${api}.png` });
            await testInfo.attach(`field-${api}`, { body: screenshot, contentType: 'image/png' });
        });
    }


});

// ─── Applicant_Financials__c ─────────────────────────────────────────────────

test.describe('PL-5: Applicant_Financials__c — UI Field Visibility', () => {

    test('Navigate to Applicant Financials record and verify page loads', async ({ page }, testInfo) => {
        await page.goto(`/lightning/r/Applicant_Financials__c/${APPLICANT_FIN_ID}/view`);
        await page.waitForSelector('lightning-tab-bar, .slds-tabs_default__item, .slds-form', { timeout: 30000 });
        const screenshot = await page.screenshot({ path: 'reports/screenshots/pl5-ui-financials-loaded.png', fullPage: false });
        await testInfo.attach('financials-record-loaded', { body: screenshot, contentType: 'image/png' });
    });

    for (const { label, api } of FINANCIALS_FIELDS) {
        test(`Field visible: "${label}" (${api})`, async ({ page }, testInfo) => {
            await page.goto(`/lightning/r/Applicant_Financials__c/${APPLICANT_FIN_ID}/view`);
            await page.waitForSelector('lightning-tab-bar, .slds-tabs_default__item, .slds-form', { timeout: 30000 });

            const labelLocator = page.getByText(label, { exact: true }).first();
            await expect(
                labelLocator,
                `Field label "${label}" not found in DOM — may not be on Applicant Financials layout`
            ).toBeAttached({ timeout: 10000 });
            await labelLocator.scrollIntoViewIfNeeded();
            await expect(
                labelLocator,
                `Field label "${label}" exists but is not visible`
            ).toBeVisible({ timeout: 5000 });

            const screenshot = await page.screenshot({ path: `reports/screenshots/pl5-ui-financials-${api}.png` });
            await testInfo.attach(`field-${api}`, { body: screenshot, contentType: 'image/png' });
        });
    }

});
