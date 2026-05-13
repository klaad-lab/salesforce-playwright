import { Page, expect } from '@playwright/test';
import { execSync } from 'child_process';
import { org } from '@data/org';

export class AssetInspectionPage {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    getFirstRecordId(): string {
        const raw = execSync(
            `sf data query --query "SELECT Id FROM Query_Verification__c WHERE RecordType.DeveloperName = 'PL_Asset_Inspection' LIMIT 1" --target-org ${org.sandbox.alias} --json`,
            { encoding: 'utf-8' }
        );
        const clean = raw.replace(/\x1B\[[0-9;]*m/g, '');
        const json = JSON.parse(clean.match(/\{[\s\S]*\}/)![0]);
        const records = json.result?.records ?? [];
        if (!records.length) throw new Error('No PL Asset Inspection records found in sandbox');
        return records[0].Id;
    }

    async navigateToRecord(recordId: string) {
        await this.page.goto(`/lightning/r/Query_Verification__c/${recordId}/view`);
        await this.page.waitForSelector('.slds-tabs_default__item, .tabs__item, lightning-tab-bar, .slds-form', { timeout: 30000 });
    }

    async assertFieldLabelExists(label: string) {
        const labelLocator = this.page.getByText(label, { exact: true }).first();
        await expect(
            labelLocator,
            `Field label "${label}" not found in the DOM — field may not be on this layout`
        ).toBeAttached({ timeout: 10000 });
        await labelLocator.scrollIntoViewIfNeeded();
        await expect(
            labelLocator,
            `Field label "${label}" is in DOM but not visible`
        ).toBeVisible({ timeout: 5000 });
    }

    async scrollToSection(sectionLabel: string) {
        const section = this.page.getByText(sectionLabel, { exact: false }).first();
        if (await section.count() > 0) {
            await section.scrollIntoViewIfNeeded();
            await this.page.waitForTimeout(300);
        }
    }

    async takeScreenshot(name: string) {
        await this.page.screenshot({ path: `reports/screenshots/${name}.png`, fullPage: true });
    }
}
