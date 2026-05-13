import { test, expect } from '@playwright/test';
import { FieldVerificationPage, FieldDefinition } from '@pages/FieldVerificationPage';

const OBJECT_NAME = 'Personal_Discussion__c';

test.setTimeout(60000);

// ── Test 1: Object exists ────────────────────────────────────────────────────

test.describe('Personal Discussion — Object Existence', () => {

    test('Personal_Discussion__c object exists in sandbox', async ({ request }) => {
        const fp = new FieldVerificationPage(request);
        const field = await fp.getField(OBJECT_NAME, 'Name');
        expect(field, 'Personal_Discussion__c object not found — object may not be deployed').not.toBeNull();
    });

});

// ── Test 2: Master-Detail with Applicant ────────────────────────────────────

test.describe('Personal Discussion — Relationship Verification', () => {

    test('Applicant__c is a Master-Detail relationship with Applicant object', async ({ request }) => {
        const fp = new FieldVerificationPage(request);
        const field = await fp.getField(OBJECT_NAME, 'Applicant__c');
        expect(field, 'Applicant__c relationship field not found on Personal_Discussion__c').not.toBeNull();
        expect(
            (field as FieldDefinition).DataType,
            `Expected Master-Detail(Applicant) but got "${(field as FieldDefinition).DataType}"`
        ).toBe('Master-Detail(Applicant)');
    });

});

// ── Test 3: Required fields exist ───────────────────────────────────────────

const REQUIRED_FIELDS: { label: string; api: string; expectedType: string | RegExp }[] = [
    { label: 'Group Company Name',                         api: 'Group_Company_Name__c',                 expectedType: /^Text/ },
    { label: 'Designation',                                api: 'Designation__c',                        expectedType: /^Text/ },
    { label: 'Grade & Employee ID',                        api: 'Grade_And_Employee_ID__c',              expectedType: /^Text/ },
    { label: 'Employment Type (Contractual/Permanent)',    api: 'Employment_Type__c',                    expectedType: /^Text/ },
    { label: 'Joining Date',                               api: 'Joining_Date__c',                       expectedType: 'Date' },
    { label: 'Previous Organization Name & Designation',   api: 'Previous_Org_Name_And_Designation__c',  expectedType: /^Text/ },
    { label: 'Total Work Experience (in years)',           api: 'Total_Work_Experience__c',              expectedType: /^Number/ },
    { label: 'Highest Qualification & Passing Year',       api: 'Highest_Qualification_Passing_Year__c', expectedType: /^Text/ },
    { label: 'Current Residence (Owned / Rented)',         api: 'Current_Residence__c',                  expectedType: 'Picklist' },
    { label: 'Staying Since (in years)',                   api: 'Staying_Since__c',                      expectedType: /^Number/ },
    { label: 'Family Members',                             api: 'Family_Members__c',                     expectedType: /^Number/ },
    { label: 'Earning Members',                            api: 'Earning_Members__c',                    expectedType: /^Number/ },
    { label: 'Ownership of Permanent Address',             api: 'Ownership_of_Permanent_Address__c',     expectedType: 'Picklist' },
    { label: 'Loan Amount & Tenure',                       api: 'Loan_Amount_And_Tenure__c',             expectedType: /^Number/ },
    { label: 'Address Proof (Current & Permanent)',        api: 'Address_Proof_Documents__c',            expectedType: /^Text/ },
    { label: 'Observations in CIBIL / Banking',            api: 'Observations_in_CIBIL_Banking__c',      expectedType: /^Long Text Area/ },
    { label: 'End Use of Loan',                            api: 'End_Use_of_Loan__c',                    expectedType: /^Text/ },
    { label: 'Notice Period Served?',                      api: 'Notice_Period_Served__c',               expectedType: 'Picklist' },
    { label: 'Payslip Collected from Customer',            api: 'Payslip_Collected_from_Customer__c',    expectedType: /^Text/ },
];

test.describe('Personal Discussion — Field Existence Verification', () => {

    for (const { label, api, expectedType } of REQUIRED_FIELDS) {
        test(`"${label}" (${api}) exists with correct data type`, async ({ request }) => {
            const fp = new FieldVerificationPage(request);
            const field = await fp.getField(OBJECT_NAME, api);
            expect(field, `${api} not found on Personal_Discussion__c`).not.toBeNull();
            if (typeof expectedType === 'string') {
                expect(
                    (field as FieldDefinition).DataType,
                    `Expected DataType "${expectedType}" but got "${(field as FieldDefinition).DataType}"`
                ).toBe(expectedType);
            } else {
                expect(
                    (field as FieldDefinition).DataType,
                    `DataType "${(field as FieldDefinition).DataType}" did not match expected pattern`
                ).toMatch(expectedType);
            }
        });
    }

});
