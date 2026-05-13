import { test, expect } from '@playwright/test';
import { PersonalDiscussionPage } from '@pages/PersonalDiscussionPage';
import { SF_STORAGE_STATE } from '@utils/sfAuth';

test.describe.configure({ mode: 'serial' });
test.setTimeout(60000);

// All fields confirmed visible on the Personal Discussion tab of the Opportunity record
const FIELDS_ON_LAYOUT: string[] = [
    'Group Company Name',
    'Designation',
    'Grade & Employee ID',
    'Employment Type (Contractual/Permanent)',
    'Joining Date',
    'Previous Organization Name & Designation',
    'Total Work Experience (in years)',
    'Highest Qualification & Passing Year',
    'Current Residence (Owned / Rented)',
    'Staying Since (in years)',
    'Family Members',
    'Earning Members',
    'Ownership of Permanent Address',
    'Loan Amount & Tenure',
    'Address Proof (Current & Permanent)',
    'Observations in CIBIL / Banking',
    'End Use of Loan',
    'Notice Period Served?',
    'Payslip Collected from Customer',
];

let oppId: string;

test.describe('Personal Discussion — Field UI Visibility (via Opportunity Tab)', () => {

    test.beforeAll(async () => {
        const pd = new PersonalDiscussionPage(null as any);
        oppId = pd.getOpportunityId();
    });

    test.use({ storageState: SF_STORAGE_STATE });

    test('Navigate to Opportunity and click Personal Discussion tab', async ({ page }) => {
        const pd = new PersonalDiscussionPage(page);
        await pd.navigateViaOpportunityTab(oppId);
        await expect(page).toHaveURL(/Opportunity/, { timeout: 15000 });
        const panel = page.locator('[role="tabpanel"]:not(.slds-hide)').first();
        await expect(panel).toBeVisible({ timeout: 10000 });
        await pd.takeScreenshot('opp-pd-tab-loaded');
    });

    for (const label of FIELDS_ON_LAYOUT) {
        test(`Field visible on UI: "${label}"`, async ({ page }) => {
            const pd = new PersonalDiscussionPage(page);
            await pd.navigateViaOpportunityTab(oppId);
            await pd.assertFieldLabelExistsInPanel(label);
            await pd.takeScreenshot(`pd-field-${label.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}`);
        });
    }

});
