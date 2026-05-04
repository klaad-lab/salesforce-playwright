import { test, expect } from '@playwright/test';
import { FieldVerificationPage, FieldDefinition } from '@pages/FieldVerificationPage';
import { owner, severity, description, tag, step } from 'allure-js-commons';

test.describe('Applicant__c - Field Verification', () => {

    test('Is Yearly household income less than 3L - Picklist(Yes,No)', async ({ request }, testInfo) => {
        await owner('QA Team');
        await tag('Applicant__c');
        await tag('New Field');
        await tag('Picklist');
        await severity('critical');
        await description('Verify that PL_Yearly_householdincome_less_than_3L__c exists on Applicant__c with data type Picklist and values Yes/No.');
        const fp = new FieldVerificationPage(request);
        let field: FieldDefinition | null = null;
        let picklistValues: string[] = [];

        await step('Query field from sandbox via Tooling API', async () => {
            field = await fp.getField('Applicant__c', 'PL_Yearly_householdincome_less_than_3L__c');
        });

        await testInfo.attach('field-data', {
            contentType: 'application/json',
            body: Buffer.from(JSON.stringify({
                object: 'Applicant__c',
                api: 'PL_Yearly_householdincome_less_than_3L__c',
                expected: { DataType: 'Picklist', picklistValues: ['Yes', 'No'] },
                actual: field ?? 'NOT FOUND',
            }, null, 2)),
        });

        await step('Assert field exists in sandbox', async () => {
            expect(field, 'PL_Yearly_householdincome_less_than_3L__c not found on Applicant__c').not.toBeNull();
        });
        await step('Assert data type is Picklist', async () => {
            expect(
                (field as FieldDefinition).DataType,
                `Expected DataType "Picklist" but sandbox has "${(field as FieldDefinition).DataType}"`
            ).toBe('Picklist');
        });
        await step('Assert picklist values are Yes and No', async () => {
            const values = await fp.getPicklistValues('Applicant__c', 'PL_Yearly_householdincome_less_than_3L__c');
            picklistValues = values.map(v => v.value);
            await testInfo.attach('picklist-values', {
                contentType: 'application/json',
                body: Buffer.from(JSON.stringify({ expected: ['Yes', 'No'], actual: picklistValues }, null, 2)),
            });
            expect(picklistValues, `Expected picklist to contain "Yes", got: ${JSON.stringify(picklistValues)}`).toContain('Yes');
            expect(picklistValues, `Expected picklist to contain "No", got: ${JSON.stringify(picklistValues)}`).toContain('No');
            expect(picklistValues.length, `Expected exactly 2 values, got ${picklistValues.length}: ${JSON.stringify(picklistValues)}`).toBe(2);
        });
    });

    test('Are you a Mahindra Group Employee - Picklist(Yes,No)', async ({ request }, testInfo) => {
        await owner('QA Team');
        await tag('Applicant__c');
        await tag('Existing Field');
        await tag('Picklist');
        await severity('normal');
        await description('Verify that Mahindra_Staff__c exists on Applicant__c with data type Picklist and values Yes/No.');
        const fp = new FieldVerificationPage(request);
        let field: FieldDefinition | null = null;
        let picklistValues: string[] = [];

        await step('Query field from sandbox via Tooling API', async () => {
            field = await fp.getField('Applicant__c', 'Mahindra_Staff__c');
        });

        await testInfo.attach('field-data', {
            contentType: 'application/json',
            body: Buffer.from(JSON.stringify({
                object: 'Applicant__c',
                api: 'Mahindra_Staff__c',
                expected: { DataType: 'Picklist', picklistValues: ['Yes', 'No'] },
                actual: field ?? 'NOT FOUND',
            }, null, 2)),
        });

        await step('Assert field exists in sandbox', async () => {
            expect(field, 'Mahindra_Staff__c not found on Applicant__c').not.toBeNull();
        });
        await step('Assert data type is Picklist', async () => {
            expect(
                (field as FieldDefinition).DataType,
                `Expected DataType "Picklist" but sandbox has "${(field as FieldDefinition).DataType}"`
            ).toBe('Picklist');
        });
        await step('Assert picklist values are Yes and No', async () => {
            const values = await fp.getPicklistValues('Applicant__c', 'Mahindra_Staff__c');
            picklistValues = values.map(v => v.value);
            await testInfo.attach('picklist-values', {
                contentType: 'application/json',
                body: Buffer.from(JSON.stringify({ expected: ['Yes', 'No'], actual: picklistValues }, null, 2)),
            });
            expect(picklistValues, `Expected picklist to contain "Yes", got: ${JSON.stringify(picklistValues)}`).toContain('Yes');
            expect(picklistValues, `Expected picklist to contain "No", got: ${JSON.stringify(picklistValues)}`).toContain('No');
            expect(picklistValues.length, `Expected exactly 2 values, got ${picklistValues.length}: ${JSON.stringify(picklistValues)}`).toBe(2);
        });
    });

    test('Company Name - Text', async ({ request }, testInfo) => {
        await owner('QA Team');
        await tag('Applicant__c');
        await tag('New Field');
        await tag('Text');
        await severity('normal');
        await description('Verify that Company Name field exists on Applicant__c with data type Text.');
        const fp = new FieldVerificationPage(request);
        let field: FieldDefinition | null = null;

        await step('Query field from sandbox via Tooling API', async () => {
            field = await fp.getField('Applicant__c', 'Company_Name__c');
            if (!field) field = await fp.getField('Applicant__c', 'Company_Name');
        });

        await testInfo.attach('field-data', {
            contentType: 'application/json',
            body: Buffer.from(JSON.stringify({
                object: 'Applicant__c',
                api: 'Company_Name__c',
                expected: { DataType: 'Text' },
                actual: field ?? 'NOT FOUND',
            }, null, 2)),
        });

        await step('Assert field exists in sandbox', async () => {
            expect(field, 'Company Name field not found — needs deployment to sandbox').not.toBeNull();
        });
        await step('Assert data type is Text', async () => {
            expect(
                (field as FieldDefinition).DataType,
                `Expected DataType "Text" but sandbox has "${(field as FieldDefinition).DataType}"`
            ).toContain('Text');
        });
    });

    test('Company Email Address - Email', async ({ request }, testInfo) => {
        await owner('QA Team');
        await tag('Applicant__c');
        await tag('Existing Field');
        await tag('Email');
        await severity('normal');
        await description('Verify that Company_Email_ID__c exists on Applicant__c with data type Email.');
        const fp = new FieldVerificationPage(request);
        let field: FieldDefinition | null = null;

        await step('Query field from sandbox via Tooling API', async () => {
            field = await fp.getField('Applicant__c', 'Company_Email_ID__c');
        });

        await testInfo.attach('field-data', {
            contentType: 'application/json',
            body: Buffer.from(JSON.stringify({
                object: 'Applicant__c',
                api: 'Company_Email_ID__c',
                expected: { DataType: 'Email' },
                actual: field ?? 'NOT FOUND',
            }, null, 2)),
        });

        await step('Assert field exists in sandbox', async () => {
            expect(field, 'Company_Email_ID__c not found on Applicant__c').not.toBeNull();
        });
        await step('Assert data type is Email', async () => {
            expect(
                (field as FieldDefinition).DataType,
                `Expected DataType "Email" but sandbox has "${(field as FieldDefinition).DataType}"`
            ).toBe('Email');
        });
    });

    test('Monthly Obligation - Currency(16,2)', async ({ request }, testInfo) => {
        await owner('QA Team');
        await tag('Applicant__c');
        await tag('Existing Field');
        await tag('Currency');
        await severity('normal');
        await description('Verify that Total_Monthly_Income__c exists on Applicant__c with data type Currency(16, 2).');
        const fp = new FieldVerificationPage(request);
        let field: FieldDefinition | null = null;

        await step('Query field from sandbox via Tooling API', async () => {
            field = await fp.getField('Applicant__c', 'Total_Monthly_Income__c');
        });

        await testInfo.attach('field-data', {
            contentType: 'application/json',
            body: Buffer.from(JSON.stringify({
                object: 'Applicant__c',
                api: 'Total_Monthly_Income__c',
                expected: { DataType: 'Currency(16, 2)' },
                actual: field ?? 'NOT FOUND',
            }, null, 2)),
        });

        await step('Assert field exists in sandbox', async () => {
            expect(field, 'Total_Monthly_Income__c not found on Applicant__c').not.toBeNull();
        });
        await step('Assert data type is Currency(16, 2)', async () => {
            expect(
                (field as FieldDefinition).DataType,
                `Expected DataType "Currency(16, 2)" but sandbox has "${(field as FieldDefinition).DataType}"`
            ).toBe('Currency(16, 2)');
        });
    });

    test('Total Obligation (Total of all EMIs) - Currency(16,2)', async ({ request }, testInfo) => {
        await owner('QA Team');
        await tag('Applicant__c');
        await tag('Existing Field');
        await tag('Currency');
        await severity('normal');
        await description('Verify that Total_Monthly_Obligation__c exists on Applicant__c with data type Currency(16, 2).');
        const fp = new FieldVerificationPage(request);
        let field: FieldDefinition | null = null;

        await step('Query field from sandbox via Tooling API', async () => {
            field = await fp.getField('Applicant__c', 'Total_Monthly_Obligation__c');
        });

        await testInfo.attach('field-data', {
            contentType: 'application/json',
            body: Buffer.from(JSON.stringify({
                object: 'Applicant__c',
                api: 'Total_Monthly_Obligation__c',
                expected: { DataType: 'Currency(16, 2)' },
                actual: field ?? 'NOT FOUND',
            }, null, 2)),
        });

        await step('Assert field exists in sandbox', async () => {
            expect(field, 'Total_Monthly_Obligation__c not found on Applicant__c').not.toBeNull();
        });
        await step('Assert data type is Currency(16, 2)', async () => {
            expect(
                (field as FieldDefinition).DataType,
                `Expected DataType "Currency(16, 2)" but sandbox has "${(field as FieldDefinition).DataType}"`
            ).toBe('Currency(16, 2)');
        });
    });

});

test.describe('Applicant_Financials__c - Field Verification', () => {

    const salaryFields = [
        { label: 'Latest Month salary', api: 'Latest_Month_salary__c' },
        { label: 'Salary 2nd month',    api: 'Salary_2nd_month__c' },
        { label: 'Salary 3rd month',    api: 'Salary_3rd_month__c' },
        { label: 'Salary 4th month',    api: 'Salary_4th_month__c' },
        { label: 'Salary 5th month',    api: 'Salary_5th_month__c' },
        { label: 'Salary 6th month',    api: 'Salary_6th_month__c' },
    ];

    for (const { label, api } of salaryFields) {
        test(`${label} - Currency(16,2)`, async ({ request }, testInfo) => {
            await owner('QA Team');
            await tag('Applicant_Financials__c');
            await tag('New Field');
            await tag('Currency');
            await severity('normal');
            await description(`Verify that ${api} exists on Applicant_Financials__c with data type Currency(16, 2).`);
            const fp = new FieldVerificationPage(request);
            let field: FieldDefinition | null = null;

            await step('Query field from sandbox via Tooling API', async () => {
                field = await fp.getField('Applicant_Financials__c', api);
            });

            await testInfo.attach('field-data', {
                contentType: 'application/json',
                body: Buffer.from(JSON.stringify({
                    object: 'Applicant_Financials__c',
                    api,
                    expected: { DataType: 'Currency(16, 2)' },
                    actual: field ?? 'NOT FOUND',
                }, null, 2)),
            });

            await step('Assert field exists in sandbox', async () => {
                expect(field, `${api} not found on Applicant_Financials__c`).not.toBeNull();
            });
            await step('Assert data type is Currency(16, 2)', async () => {
                expect(
                    (field as FieldDefinition).DataType,
                    `Expected DataType "Currency(16, 2)" but sandbox has "${(field as FieldDefinition).DataType}"`
                ).toBe('Currency(16, 2)');
            });
        });
    }

});
