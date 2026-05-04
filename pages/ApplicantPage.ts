import { Page, expect } from '@playwright/test';
import { execSync } from 'child_process';
import { org } from '@data/org';

export class ApplicantPage {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    /** Finds the first Individual Applicant__c record ID — Individual records show Personal & Contact Details fields */
    getFirstRecordId(): string {
        const raw = execSync(
            `sf data query --query "SELECT Id FROM Applicant__c WHERE Entity_Type__c = 'Individual' LIMIT 1" --target-org ${org.sandbox.alias} --json`,
            { encoding: 'utf-8' }
        );
        const clean = raw.replace(/\x1B\[[0-9;]*m/g, '');
        const json = JSON.parse(clean.match(/\{[\s\S]*\}/)![0]);
        const records = json.result?.records ?? [];
        if (!records.length) throw new Error('No Individual Applicant__c records found in sandbox');
        return records[0].Id;
    }

    async navigateToRecord(recordId: string) {
        await this.page.goto(`/lightning/r/Applicant__c/${recordId}/view`);
        // Wait for the tab bar — visible in all Applicant record pages
        await this.page.waitForSelector('.slds-tabs_default__item, .tabs__item, lightning-tab-bar', { timeout: 30000 });
    }

    async assertFieldLabelExists(label: string) {
        // Field labels exist in the DOM even when off-screen — scroll them into view
        const labelLocator = this.page.getByText(label, { exact: true }).first();
        await expect(
            labelLocator,
            `Field label "${label}" not found in the DOM — field may not be on this layout`
        ).toBeAttached({ timeout: 10000 });
        await labelLocator.scrollIntoViewIfNeeded();
        await expect(
            labelLocator,
            `Field label "${label}" exists in DOM but is not visible`
        ).toBeVisible({ timeout: 5000 });
    }

    async scrollToSection(sectionLabel: string) {
        const section = this.page.getByText(sectionLabel, { exact: false }).first();
        if (await section.count() > 0) {
            await section.scrollIntoViewIfNeeded();
            await this.page.waitForTimeout(300);
        }
        // If section not found, continue — assertFieldLabelExists will handle the failure
    }

    async takeScreenshot(name: string) {
        await this.page.screenshot({ path: `reports/screenshots/${name}.png`, fullPage: true });
    }
}
