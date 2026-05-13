import { test, expect } from '@playwright/test';
import { SF_STORAGE_STATE } from '@utils/sfAuth';
import { RecordLayoutPage, LayoutStructure } from '@pages/RecordLayoutPage';

/**
 * BPL Page Layout Comparison
 *
 * Validates that the new BPL page layout (Sector = BPL) is structurally equivalent
 * to the existing standard layout. Compares tabs, header fields, sections,
 * related lists, and related list quick links for both the Loan Application
 * (Opportunity) and its primary Applicant.
 *
 * Uses expect.soft() so every dimension is reported even when some fail.
 *
 * Reference  (non-BPL): QF26050500019374 — Opp 0067200000Jg2DmAAJ | Applicant a0472000007w9dBAAQ (Shweta Pawar)
 * BPL layout:           AF-20260507-144700 — Opp 0067200000JgxtZAAR | Applicant a0472000007wO4LAAU (Kushagra Singh)
 */

test.use({ storageState: SF_STORAGE_STATE });

// ─── Record IDs ────────────────────────────────────────────────────────────────

const REF = {
    label:       'QF26050500019374 (non-BPL / reference)',
    oppId:       '0067200000Jg2DmAAJ',
    applicantId: 'a0472000007w9dBAAQ',   // Shweta Pawar
};

const BPL = {
    label:       'AF-20260507-144700 (BPL)',
    oppId:       '0067200000JgxtZAAR',
    applicantId: 'a0472000007wO4LAAU',   // Kushagra Singh
};

// ─── Helpers ───────────────────────────────────────────────────────────────────

function diffArrays(a: string[], b: string[]): { onlyInA: string[]; onlyInB: string[] } {
    return {
        onlyInA: a.filter(x => !b.includes(x)),
        onlyInB: b.filter(x => !a.includes(x)),
    };
}

function formatDiff(label: string, ref: string[], bpl: string[]): string {
    const { onlyInA, onlyInB } = diffArrays(ref, bpl);
    const lines: string[] = [`\n=== ${label} ===`];
    if (onlyInA.length) lines.push(`  Only in REF : ${onlyInA.join(', ')}`);
    if (onlyInB.length) lines.push(`  Only in BPL : ${onlyInB.join(', ')}`);
    if (!onlyInA.length && !onlyInB.length) lines.push('  ✓ Identical');
    return lines.join('\n');
}

function buildReport(ref: LayoutStructure, bpl: LayoutStructure): string {
    return [
        formatDiff('TABS',              ref.tabs,         bpl.tabs),
        formatDiff('HEADER FIELDS',     ref.headerFields,  bpl.headerFields),
        formatDiff('SECTIONS',          ref.sections,     bpl.sections),
        formatDiff('RELATED LISTS',     ref.relatedLists, bpl.relatedLists),
        formatDiff('QUICK LINKS',       ref.quickLinks,   bpl.quickLinks),
    ].join('\n');
}

// Runs all soft assertions for one pair; returns the full text report
async function assertStructureMatch(
    testInfo: Parameters<Parameters<typeof test>[1]>[1],
    ref: LayoutStructure,
    bpl: LayoutStructure,
    context: string,
) {
    const report = buildReport(ref, bpl);
    console.log(`\n───── ${context} LAYOUT COMPARISON ─────` + report);

    await testInfo.attach(`${context.toLowerCase().replace(/ /g, '-')}-full-report`, {
        contentType: 'text/plain',
        body: Buffer.from(`REF: ${REF.label}\nBPL: ${BPL.label}\n\n` + report),
    });

    const checks: Array<[string, string[], string[]]> = [
        ['tabs',          ref.tabs,         bpl.tabs],
        ['header fields', ref.headerFields,  bpl.headerFields],
        ['sections',      ref.sections,     bpl.sections],
        ['related lists', ref.relatedLists, bpl.relatedLists],
        ['quick links',   ref.quickLinks,   bpl.quickLinks],
    ];

    for (const [label, refArr, bplArr] of checks) {
        const { onlyInA, onlyInB } = diffArrays(refArr, bplArr);
        expect.soft(onlyInA, `${label} missing from BPL layout: ${onlyInA.join(', ')}`).toHaveLength(0);
        expect.soft(onlyInB, `${label} extra in BPL layout (not in REF): ${onlyInB.join(', ')}`).toHaveLength(0);
    }
}

// ─── Loan Application (Opportunity) ───────────────────────────────────────────

test.describe('Loan Application — BPL vs Reference layout comparison', () => {
    test.describe.configure({ mode: 'serial' });

    let refStructure: LayoutStructure;
    let bplStructure: LayoutStructure;

    test('Extract layout: Reference application (QF26050500019374)', async ({ page }, testInfo) => {
        const layout = new RecordLayoutPage(page);
        await layout.navigateTo(`/lightning/r/Opportunity/${REF.oppId}/view`);
        refStructure = await layout.extractFullStructure();

        await testInfo.attach('ref-opp-structure', {
            contentType: 'application/json',
            body: Buffer.from(JSON.stringify(refStructure, null, 2)),
        });
        await testInfo.attach('ref-opp-screenshot', {
            body: await page.screenshot({ path: 'reports/screenshots/bpl-ref-opp.png' }),
            contentType: 'image/png',
        });
        expect(refStructure.tabs.length, 'Reference Opp: at least one tab expected').toBeGreaterThan(0);
    });

    test('Extract layout: BPL application (AF-20260507-144700)', async ({ page }, testInfo) => {
        const layout = new RecordLayoutPage(page);
        await layout.navigateTo(`/lightning/r/Opportunity/${BPL.oppId}/view`);
        bplStructure = await layout.extractFullStructure();

        await testInfo.attach('bpl-opp-structure', {
            contentType: 'application/json',
            body: Buffer.from(JSON.stringify(bplStructure, null, 2)),
        });
        await testInfo.attach('bpl-opp-screenshot', {
            body: await page.screenshot({ path: 'reports/screenshots/bpl-bpl-opp.png' }),
            contentType: 'image/png',
        });
        expect(bplStructure.tabs.length, 'BPL Opp: at least one tab expected').toBeGreaterThan(0);
    });

    test('Loan Application — compare all layout dimensions', async ({}, testInfo) => {
        if (!refStructure || !bplStructure) test.skip();
        await assertStructureMatch(testInfo, refStructure, bplStructure, 'Loan Application');
    });

});

// ─── Applicant ────────────────────────────────────────────────────────────────

test.describe('Applicant — BPL vs Reference layout comparison', () => {
    test.describe.configure({ mode: 'serial' });

    let refStructure: LayoutStructure;
    let bplStructure: LayoutStructure;

    test('Extract layout: Reference applicant (Shweta Pawar)', async ({ page }, testInfo) => {
        const layout = new RecordLayoutPage(page);
        await layout.navigateTo(`/lightning/r/Applicant__c/${REF.applicantId}/view`);
        refStructure = await layout.extractFullStructure();

        await testInfo.attach('ref-applicant-structure', {
            contentType: 'application/json',
            body: Buffer.from(JSON.stringify(refStructure, null, 2)),
        });
        await testInfo.attach('ref-applicant-screenshot', {
            body: await page.screenshot({ path: 'reports/screenshots/bpl-ref-applicant.png' }),
            contentType: 'image/png',
        });
        expect(refStructure.tabs.length, 'Reference Applicant: at least one tab expected').toBeGreaterThan(0);
    });

    test('Extract layout: BPL applicant (Kushagra Singh)', async ({ page }, testInfo) => {
        const layout = new RecordLayoutPage(page);
        await layout.navigateTo(`/lightning/r/Applicant__c/${BPL.applicantId}/view`);
        bplStructure = await layout.extractFullStructure();

        await testInfo.attach('bpl-applicant-structure', {
            contentType: 'application/json',
            body: Buffer.from(JSON.stringify(bplStructure, null, 2)),
        });
        await testInfo.attach('bpl-applicant-screenshot', {
            body: await page.screenshot({ path: 'reports/screenshots/bpl-bpl-applicant.png' }),
            contentType: 'image/png',
        });
        expect(bplStructure.tabs.length, 'BPL Applicant: at least one tab expected').toBeGreaterThan(0);
    });

    test('Applicant — compare all layout dimensions', async ({}, testInfo) => {
        if (!refStructure || !bplStructure) test.skip();
        await assertStructureMatch(testInfo, refStructure, bplStructure, 'Applicant');
    });

});
