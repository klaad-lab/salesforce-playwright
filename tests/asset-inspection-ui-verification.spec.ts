import { test, expect } from '@playwright/test';
import { AssetInspectionPage } from '@pages/AssetInspectionPage';
import { saveSalesforceSession, SF_STORAGE_STATE } from '@utils/sfAuth';

test.describe.configure({ mode: 'serial' });

const FIELDS_UI = [
    { label: 'Asset Name',                    api: 'Asset_Name__c' },
    { label: 'Vehicle Registration No',        api: 'Vehicle_Registration_No__c' },
    { label: 'Verification Type',              api: 'Verification_Type__c' },
    { label: 'Asset Inspection Declaration',   api: 'Asset_Inspection_Declaration__c' },
];

let recordId: string;

test.describe('PL Asset Inspection — Field UI Visibility', () => {

    test.beforeAll(async () => {
        await saveSalesforceSession('fesqa');
        const ap = new AssetInspectionPage(null as any);
        recordId = ap.getFirstRecordId();
    });

    test.use({ storageState: SF_STORAGE_STATE });

    test('Navigate to PL Asset Inspection record and verify page loads', async ({ page }) => {
        const assetPage = new AssetInspectionPage(page);
        await assetPage.navigateToRecord(recordId);
        await expect(page).toHaveURL(/Query_Verification__c/, { timeout: 15000 });
        await assetPage.takeScreenshot('pl-asset-inspection-record-loaded');
    });

    for (const { label, api } of FIELDS_UI) {
        test(`Field visible on UI: "${label}" (${api})`, async ({ page }) => {
            const assetPage = new AssetInspectionPage(page);
            await assetPage.navigateToRecord(recordId);
            await expect(page).toHaveURL(/Query_Verification__c/, { timeout: 15000 });
            await assetPage.assertFieldLabelExists(label);
            await assetPage.takeScreenshot(`pl-asset-inspection-field-${api}`);
        });
    }

});
