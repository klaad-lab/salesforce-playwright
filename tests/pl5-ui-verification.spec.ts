import { test, expect, BrowserContext } from '@playwright/test';
import { ApplicantPage } from '@pages/ApplicantPage';
import { saveSalesforceSession, SF_STORAGE_STATE } from '@utils/sfAuth';
import fs from 'fs';

/**
 * PL-5: UI verification — Applicant__c record page
 * Login once via SF CLI, save session, reuse across all tests.
 */

test.describe.configure({ mode: 'serial' });

// Fields expected to PASS (deployed and label correct in sandbox)
const FIELDS_UI = [
    { label: 'Company Email Address',                api: 'Company_Email_ID__c',          note: 'Existing' },
    { label: 'Monthly Obligation',                   api: 'Total_Monthly_Income__c',      note: 'Existing' },
    { label: 'Total Obligation (Total of all EMIs)', api: 'Total_Monthly_Obligation__c',  note: 'Existing' },
];

// Known defects — marked test.fail() so they appear in the report as expected failures
const FIELDS_PENDING = [
    { label: 'Are you a Mahindra Group Employee?', api: 'Mahindra_Staff__c',  reason: 'Label still "Mahindra Staff?" in sandbox — needs rename' },
    { label: 'Company Name',                        api: 'PL_Company_Name__c', reason: 'New field not yet deployed to sandbox' },
];

let recordId: string;

test.describe('PL-5: Applicant Record Page — Field UI Visibility', () => {

    test.beforeAll(async () => {
        // Login once and save session to file
        await saveSalesforceSession('fesqa');
        // Get Individual record ID once for all tests
        const ap = new ApplicantPage(null as any);
        recordId = ap.getFirstRecordId();
    });

    test.use({ storageState: SF_STORAGE_STATE });

    test('Navigate to Applicant record and verify page loads', async ({ page }) => {
        const applicantPage = new ApplicantPage(page);
        await applicantPage.navigateToRecord(recordId);
        await expect(page).toHaveURL(/Applicant__c/, { timeout: 15000 });
        await applicantPage.takeScreenshot('pl5-applicant-record-loaded');
    });

    for (const { label, api, note } of FIELDS_UI) {
        test(`Field visible on UI: "${label}" (${api}) — ${note}`, async ({ page }) => {
            const applicantPage = new ApplicantPage(page);

            // Step 1: Navigate to the Applicant record
            await applicantPage.navigateToRecord(recordId);
            await expect(page).toHaveURL(/Applicant__c/, { timeout: 15000 });

            // Step 2: Scroll to Customer Identification section
            await applicantPage.scrollToSection('Customer Identification');

            // Step 3: Assert field label is visible
            await applicantPage.assertFieldLabelExists(label);

            // Step 4: Screenshot as evidence
            await applicantPage.takeScreenshot(`pl5-field-${api}`);
        });
    }

    test('Mahindra_Staff__c shows Yes/No picklist options when clicked', async ({ page }) => {
        const applicantPage = new ApplicantPage(page);

        // Step 1: Navigate to Applicant record
        await applicantPage.navigateToRecord(recordId);

        // Step 2: Scroll to Customer Identification section
        await applicantPage.scrollToSection('Customer Identification');

        // Step 3: Hover on Mahindra Staff row and click inline edit
        const mahindraRow = page.locator('.slds-form__item, tr').filter({ hasText: 'Mahindra Staff' }).first();
        await mahindraRow.hover();
        const editIcon = mahindraRow.locator('button[title*="Edit"], a.inlineEditTrigger').first();
        await editIcon.click();

        // Step 4: Verify Yes and No picklist options appear
        await expect(
            page.locator('lightning-base-combobox-item, .slds-listbox__item').filter({ hasText: 'Yes' }).first(),
            'Picklist option "Yes" not visible'
        ).toBeVisible({ timeout: 8000 });
        await expect(
            page.locator('lightning-base-combobox-item, .slds-listbox__item').filter({ hasText: 'No' }).first(),
            'Picklist option "No" not visible'
        ).toBeVisible({ timeout: 8000 });

        // Step 5: Screenshot and cancel
        await applicantPage.takeScreenshot('pl5-mahindra-staff-picklist');
        const cancelButton = page.locator('button[name="CancelEdit"], button[title="Cancel"]').first();
        if (await cancelButton.isVisible({ timeout: 2000 }).catch(() => false)) {
            await cancelButton.click();
        }
    });

    // Known defects — expected to fail until deployed/fixed
    for (const { label, api, reason } of FIELDS_PENDING) {
        test.fail(`[DEFECT] Field not ready: "${label}" (${api}) — ${reason}`, async ({ page }) => {
            const applicantPage = new ApplicantPage(page);
            await applicantPage.navigateToRecord(recordId);
            await applicantPage.scrollToSection('Customer Identification');
            await applicantPage.assertFieldLabelExists(label);
            await applicantPage.takeScreenshot(`pl5-defect-${api}`);
        });
    }

});
