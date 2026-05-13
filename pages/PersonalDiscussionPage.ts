import { Page, expect } from '@playwright/test';
import { execSync } from 'child_process';
import { org } from '@data/org';

export class PersonalDiscussionPage {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    getOrCreateRecordId(): string {
        if (process.env.PD_RECORD_ID) return process.env.PD_RECORD_ID;

        // Try to find an existing record
        const raw = execSync(
            `sf data query --query "SELECT Id FROM Personal_Discussion__c LIMIT 1" --target-org ${org.sandbox.alias} --json`,
            { encoding: 'utf-8' }
        );
        const clean = raw.replace(/\x1B\[[0-9;]*m/g, '');
        const json = JSON.parse(clean.match(/\{[\s\S]*\}/)![0]);
        if (json.result?.records?.length) return json.result.records[0].Id;

        // No record — get an Applicant to use as parent and create one
        const apRaw = execSync(
            `sf data query --query "SELECT Id FROM Applicant__c LIMIT 1" --target-org ${org.sandbox.alias} --json`,
            { encoding: 'utf-8' }
        );
        const apClean = apRaw.replace(/\x1B\[[0-9;]*m/g, '');
        const apJson = JSON.parse(apClean.match(/\{[\s\S]*\}/)![0]);
        const applicantId = apJson.result?.records?.[0]?.Id;
        if (!applicantId) throw new Error('No Applicant__c records found to use as parent');

        const createRaw = execSync(
            `sf data create record --sobject Personal_Discussion__c --values "Applicant__c=${applicantId} Group_Company_Name__c='Test Company' Designation__c='Manager'" --target-org ${org.sandbox.alias} --json`,
            { encoding: 'utf-8' }
        );
        const createClean = createRaw.replace(/\x1B\[[0-9;]*m/g, '');
        const createJson = JSON.parse(createClean.match(/\{[\s\S]*\}/)![0]);
        const id = createJson.result?.id;
        if (!id) throw new Error(`Failed to create Personal_Discussion__c record: ${createRaw}`);
        return id;
    }

    getOpportunityId(): string {
        if (process.env.OPP_ID) return process.env.OPP_ID;

        // Derive from PD record — find its Applicant's Loan (Opportunity)
        const pdId = this.getOrCreateRecordId();
        const raw = execSync(
            `sf data query --query "SELECT Applicant__r.Loan__c FROM Personal_Discussion__c WHERE Id = '${pdId}'" --target-org ${org.sandbox.alias} --json`,
            { encoding: 'utf-8' }
        );
        const clean = raw.replace(/\x1B\[[0-9;]*m/g, '');
        const json = JSON.parse(clean.match(/\{[\s\S]*\}/)![0]);
        const oppId = json.result?.records?.[0]?.Applicant__r?.Loan__c;
        if (!oppId) throw new Error('Could not resolve Opportunity ID from Personal Discussion record');
        return oppId;
    }

    /** Navigate to the Opportunity record and click the Personal Discussion tab.
     *  Handles the case where the tab is hidden under the "More" overflow menu. */
    async navigateViaOpportunityTab(oppId: string) {
        await this.page.goto(`/lightning/r/Opportunity/${oppId}/view`);
        await this.page.waitForSelector('.slds-tabs_default__item, lightning-tab-bar', { timeout: 30000 });
        await this.page.waitForTimeout(1000);

        const pdTab = this.page.getByRole('tab', { name: /personal discussion/i }).first();
        const pdTabVisible = await pdTab.isVisible({ timeout: 3000 }).catch(() => false);

        if (!pdTabVisible) {
            // Tab is in the overflow — open "More" dropdown first
            const moreBtn = this.page.getByRole('button', { name: /more tabs/i })
                .or(this.page.locator('button[title="More Tabs"], button:has-text("More")').first());
            await moreBtn.first().waitFor({ state: 'visible', timeout: 10000 });
            await moreBtn.first().click();
            await this.page.waitForTimeout(500);
        }

        await pdTab.waitFor({ state: 'visible', timeout: 10000 });
        await pdTab.click();
        await this.page.waitForTimeout(2000);
    }

    async navigateToRecord(recordId: string) {
        await this.page.goto(`/lightning/r/Personal_Discussion__c/${recordId}/view`);
        await this.page.waitForSelector('.slds-tabs_default__item, .tabs__item, lightning-tab-bar, .slds-form', { timeout: 30000 });
        // Click the Details tab to ensure all fields are rendered
        const detailsTab = this.page.getByRole('tab', { name: 'Details' }).first();
        if (await detailsTab.isVisible({ timeout: 3000 }).catch(() => false)) {
            await detailsTab.click();
            await this.page.waitForTimeout(500);
        }
    }

    async assertFieldLabelExists(label: string) {
        const labelLocator = this.page.getByText(label, { exact: true }).first();
        await expect(
            labelLocator,
            `Field label "${label}" not found in DOM — may not be on this layout`
        ).toBeAttached({ timeout: 10000 });
        await labelLocator.scrollIntoViewIfNeeded();
        await expect(
            labelLocator,
            `Field label "${label}" is in DOM but not visible`
        ).toBeVisible({ timeout: 5000 });
    }

    async assertFieldLabelExistsInPanel(label: string) {
        const panel = this.page.locator('[role="tabpanel"]:not(.slds-hide)').first();
        const labelLocator = panel.getByText(label, { exact: true }).first();
        await expect(
            labelLocator,
            `Field label "${label}" not found in Personal Discussion tab panel`
        ).toBeAttached({ timeout: 10000 });
        await labelLocator.scrollIntoViewIfNeeded();
        await expect(
            labelLocator,
            `Field label "${label}" is in DOM but not visible`
        ).toBeVisible({ timeout: 5000 });
    }

    async takeScreenshot(name: string) {
        await this.page.screenshot({ path: `reports/screenshots/${name}.png`, fullPage: true });
    }
}
