import { test, expect } from '@playwright/test';
import { execSync } from 'child_process';
import { org } from '@data/org';
import { urls } from '@data/urls';

const OBJECT_NAME = 'Deviation_Master__c';
const DESCRIPTION_FIELD = 'Deviation_Description__c';

const EXPECTED_DEVIATIONS = [
    'Applicant taken PL with amount > 20000 taken in between 0 to 90 days',
    'Number of Inquiries in last 30 Days is greater than 3',
    'Number of Inquiries in last 90 Days is greater than 6',
    '>30 dpd in last 6 month',
    'Name Mismatch',
    'Vintage Norms Not met',
    'Tradeline with tag "PURCHASED" In latest 24 Month',
    'Document-Financials(Audited/Prov) not shared/waiver',
    'Age > 70 of Applicant and Coapplicant/ Guarantor (internal/External)',
    'GEO limit >50-75 Kms',
    'GEO limit Above 75 kms',
    'Repeat Funding',
    'Exposure',
    'Exposure',
    'Negative Area',
    'Moratorium days is in range of 30 to 60 days',
    'Moratorium days is in range >60',
    'Tenure is greater than 60 months < 72 months',
    'Caution Profile',
    'Repayment mode is not E-Nach/NACH/ACH/ECS Standing Instruction',
    'Political Exposure',
    'existing customers account is tagged with derogatory remarks (bad debt, repo, account sold, write off, restructured, wilful default, termination loss, Suit file) as mentioned',
    "Applicant/Co-applicant/Guarantor's contract status is written off/Repo, wilful default, settled, Termination loss, Disposal Flag, Bad debt Flag, Suit Filed Flag in MMFSL system as a applicant and co-applicant capacity in previous contracts.",
    "Applicant/Co-applicant/Guarantor's contract status in previous contract as a guarantor capacity is not satisfactory.",
    'CIBIL:Entities with loss asset, doubtful asset, substandard asset in the last 3 years. No willful defaulter. Sub to :- ETR/GTR/ATR track in last 12 months',
    'If any party to agreement having any Blood Relationship with Loss booked MMFSL contract as Co Applicant or Guarantor.',
];

function getAccessToken(alias: string): string {
    const raw = execSync(`sf org display --target-org ${alias} --json`, { encoding: 'utf-8' });
    const clean = raw.replace(/\x1B\[[0-9;]*m/g, '');
    const json = JSON.parse(clean.match(/\{[\s\S]*\}/)![0]);
    return json.result.accessToken as string;
}

// Fetched at module load so the SF CLI call doesn't count against the test timeout
const ACCESS_TOKEN = getAccessToken(org.sandbox.alias);
const INSTANCE_URL = urls.sandbox.instance;

test.describe(`${OBJECT_NAME} - Record Verification`, () => {

    test('All expected deviation records exist', async ({ request }, testInfo) => {
        const accessToken = ACCESS_TOKEN;
        const instanceUrl = INSTANCE_URL;

        const query = `SELECT ${DESCRIPTION_FIELD} FROM ${OBJECT_NAME} ORDER BY ${DESCRIPTION_FIELD} LIMIT 500`;
        const response = await request.get(
            `${instanceUrl}/services/data/${org.sandbox.apiVersion}/query?q=${encodeURIComponent(query)}`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );

        const body = await response.json();
        const actualNames: string[] = (body.records ?? []).map((r: any) => r[DESCRIPTION_FIELD] as string);

        await testInfo.attach('actual-deviation-records', {
            contentType: 'application/json',
            body: Buffer.from(JSON.stringify({ totalFound: actualNames.length, records: actualNames }, null, 2)),
        });

        expect(response.ok(), `SOQL query failed: ${JSON.stringify(body)}`).toBe(true);

        const missing: string[] = [];
        for (const expected of EXPECTED_DEVIATIONS) {
            if (!actualNames.includes(expected)) {
                missing.push(expected);
            }
        }

        await testInfo.attach('missing-deviations', {
            contentType: 'application/json',
            body: Buffer.from(JSON.stringify({ count: missing.length, missing }, null, 2)),
        });

        expect(
            missing,
            `${missing.length} deviation record(s) not found on ${OBJECT_NAME}:\n${missing.map(m => `  - "${m}"`).join('\n')}`
        ).toHaveLength(0);

        // "Exposure" appears twice in the required list — verify at least 2 records exist with that name
        const exposureCount = actualNames.filter(n => n === 'Exposure').length;
        expect(
            exposureCount,
            `Expected at least 2 records named "Exposure" on ${OBJECT_NAME}, found ${exposureCount}`
        ).toBeGreaterThanOrEqual(2);
    });

});
