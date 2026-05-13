import { test, expect } from '@playwright/test';
import { PersonalDiscussionPage } from '@pages/PersonalDiscussionPage';
import { SF_APPROVER_STORAGE_STATE } from '@utils/sfAuth';

/**
 * Verifies that the Credit_Approver__c user mapped on Loan Application
 * AF-20260507-144700 can inline-edit Personal Discussion fields from the
 * Personal Discussion tab on that Loan Application.
 *
 * Approver: Ashutosh Pashte (ashutosh.pashte@mahindrafinance.com.fesqa)
 *   - User_Branch__c Work_Contract__c = 'C1'
 *   - Role_By_Job_Contract__c = 'C1'
 *   - UserRole = 'Credit Underwriter'
 */

test.describe.configure({ mode: 'serial' });
test.setTimeout(90000);

const OPP_ID = process.env.OPP_ID ?? '0067200000JgxtZAAR'; // AF-20260507-144700

const FIELDS_TO_CHECK = [
    'Group Company Name',
    'Designation',
    'Employment Type (Contractual/Permanent)',
    'Joining Date',
    'Total Work Experience (in years)',
    'Observations in CIBIL / Banking',
    'End Use of Loan',
    'Notice Period Served?',
    'Payslip Collected from Customer',
];

test.describe('Personal Discussion — Inline Edit Access via Loan Application Tab (Approver / Credit C1)', () => {

    test.use({ storageState: SF_APPROVER_STORAGE_STATE });

    test('Approver can open Loan Application and see Personal Discussion tab', async ({ page }) => {
        const pd = new PersonalDiscussionPage(page);
        await pd.navigateViaOpportunityTab(OPP_ID);
        await expect(page).toHaveURL(/Opportunity/, { timeout: 15000 });
        const panel = page.locator('[role="tabpanel"]:not(.slds-hide)').first();
        await expect(panel, 'Personal Discussion tab panel not visible — approver may lack record access').toBeVisible({ timeout: 10000 });
        await pd.takeScreenshot('approver-loan-app-pd-tab');
    });

    for (const fieldLabel of FIELDS_TO_CHECK) {
        test(`Field "${fieldLabel}" is inline-editable for the Approver`, async ({ page }) => {
            const pd = new PersonalDiscussionPage(page);
            await pd.navigateViaOpportunityTab(OPP_ID);

            const panel = page.locator('[role="tabpanel"]:not(.slds-hide)').first();
            await expect(panel).toBeVisible({ timeout: 10000 });

            // The edit pencil (button "Edit") is a sibling of the field label text
            // inside the same row container — locate the row by its label text, then
            // find the Edit button within that row.
            const fieldEl = panel.getByText(fieldLabel, { exact: true }).first();
            await fieldEl.scrollIntoViewIfNeeded();

            // Walk up to the row container and find the sibling Edit button
            const pencil = panel.locator('*').filter({ has: page.getByText(fieldLabel, { exact: true }) })
                .locator('button:has-text("Edit"), button[name="Edit"]')
                .first();

            await expect(
                pencil,
                `Inline edit pencil not found for "${fieldLabel}" — field is not editable from the PD tab for this user`
            ).toBeVisible({ timeout: 5000 });

            // Click pencil and verify an input appears
            await pencil.click();
            await page.waitForTimeout(800);

            await expect(
                panel.locator('input, textarea, lightning-input, lightning-textarea').first(),
                `No input appeared for "${fieldLabel}" after clicking the edit pencil`
            ).toBeVisible({ timeout: 5000 });

            await pd.takeScreenshot(`approver-inline-edit-${fieldLabel.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}`);

            // Cancel — do not save
            const cancelBtn = page.getByRole('button', { name: /Cancel/i }).first();
            if (await cancelBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
                await cancelBtn.click();
            }
        });
    }

});
