import { Page } from '@playwright/test';

export interface LayoutStructure {
    tabs: string[];
    headerFields: string[];
    sections: string[];
    fields: string[];
    relatedLists: string[];
    quickLinks: string[];
}

export class RecordLayoutPage {
    constructor(private page: Page) {}

    async navigateTo(path: string) {
        await this.page.goto(path);
        await this.page.waitForSelector('.slds-tabs_default__item', { timeout: 30000 });
        await this.page.waitForTimeout(2000);
    }

    async getTabNames(): Promise<string[]> {
        const items = this.page.locator('.slds-tabs_default__item');
        const count = await items.count();
        const names: string[] = [];
        for (let i = 0; i < count; i++) {
            const text = (await items.nth(i).textContent())?.trim() ?? '';
            if (text && text !== 'MoreTabs' && !names.includes(text)) names.push(text);
        }
        return names;
    }

    async clickTab(namePattern: string): Promise<boolean> {
        const items = this.page.locator('.slds-tabs_default__item');
        const count = await items.count();
        for (let i = 0; i < count; i++) {
            const text = (await items.nth(i).textContent()) ?? '';
            if (text.toLowerCase().includes(namePattern.toLowerCase())) {
                await items.nth(i).click();
                await this.page.waitForTimeout(1500);
                return true;
            }
        }
        return false;
    }

    async scrollToLoadAll() {
        for (let i = 1; i <= 12; i++) {
            await this.page.evaluate(n => window.scrollTo(0, n * 800), i);
            await this.page.waitForTimeout(350);
        }
        await this.page.evaluate(() => window.scrollTo(0, 0));
        await this.page.waitForTimeout(500);
    }

    async getSections(): Promise<string[]> {
        const items = this.page.locator('.slds-section__title span');
        const count = await items.count();
        const names: string[] = [];
        for (let i = 0; i < count; i++) {
            const text = (await items.nth(i).textContent())?.trim() ?? '';
            if (text && !names.includes(text)) names.push(text);
        }
        return names;
    }

    async getFieldLabels(): Promise<string[]> {
        const items = this.page.locator('span.test-id__field-label');
        const count = await items.count();
        const names: string[] = [];
        for (let i = 0; i < count; i++) {
            const text = (await items.nth(i).textContent())?.trim().replace(/\*/g, '').trim() ?? '';
            if (text && !names.includes(text)) names.push(text);
        }
        return names;
    }

    async getHeaderFields(): Promise<string[]> {
        const header = this.page.locator('.slds-page-header').first();
        if (await header.count() === 0) return [];
        const raw = await header.innerText();
        // Do NOT filter blank lines before alternating — icon-only fields (e.g. coloured
        // status indicators) produce an empty value line, shifting even/odd so values get
        // captured as labels when blanks are removed.
        const lines = raw.split('\n').map(l => l.trim());
        // First line = object type, second = record name — skip both
        const bodyLines = lines.slice(2);
        const labels: string[] = [];
        for (let i = 0; i < bodyLines.length; i += 2) {
            const label = bodyLines[i];
            if (label && !labels.includes(label)) labels.push(label);
        }
        return labels;
    }

    async getRelatedListNames(): Promise<string[]> {
        const SKIP = new Set([
            'Related List Quick Links', 'Reports', 'Path',
            'Loan Application Current State', 'Applicant Summary', 'Approval History',
        ]);
        const items = this.page.locator('article.slds-card h2');
        const count = await items.count();
        const names: string[] = [];
        for (let i = 0; i < count; i++) {
            const raw = (await items.nth(i).textContent())?.trim() ?? '';
            const text = raw.replace(/\s*\(\d+\)\s*$/, '').trim();
            if (text && !SKIP.has(text) && !names.includes(text)) names.push(text);
        }
        return names;
    }

    /** Extracts all link labels inside the "Related List Quick Links" widget, clicking Show All first */
    async getQuickLinks(): Promise<string[]> {
        const NOISE = new Set(['Help', 'Show All', 'Show Less', 'Preview']);
        const cards = this.page.locator('article.slds-card');
        const count = await cards.count();
        for (let i = 0; i < count; i++) {
            const h2 = cards.nth(i).locator('h2').first();
            let heading = '';
            try {
                heading = (await h2.textContent({ timeout: 3000 }))?.trim() ?? '';
            } catch {
                continue;
            }
            if (heading === 'Related List Quick Links') {
                // Expand to show all quick links before scraping
                const showAll = cards.nth(i).locator('button, a').filter({ hasText: /^show all/i }).first();
                if (await showAll.count() > 0) {
                    await showAll.click();
                    await this.page.waitForTimeout(1000);
                }
                const links = cards.nth(i).locator('a');
                const linkCount = await links.count();
                const names: string[] = [];
                for (let j = 0; j < linkCount; j++) {
                    const raw = (await links.nth(j).textContent())?.trim() ?? '';
                    // Strip "Open X Preview" aria labels and count suffixes like "(13)"
                    const text = raw
                        .replace(/^Open\s+/i, '')
                        .replace(/\s+Preview$/i, '')
                        .replace(/\s*\(\d+\+?\)\s*$/, '')
                        .trim();
                    if (text && !NOISE.has(text) && !names.includes(text)) names.push(text);
                }
                return names;
            }
        }
        return [];
    }

    async extractFullStructure(): Promise<LayoutStructure> {
        const tabs = await this.getTabNames();
        const headerFields = await this.getHeaderFields();

        const clickedDetails = await this.clickTab('Details');
        if (!clickedDetails) await this.clickTab('Detail');
        await this.page.waitForTimeout(1000);
        await this.scrollToLoadAll();

        const sections = await this.getSections();
        const fields = await this.getFieldLabels();
        const relatedLists = await this.getRelatedListNames();
        const quickLinks = await this.getQuickLinks();

        return { tabs, headerFields, sections, fields, relatedLists, quickLinks };
    }
}
