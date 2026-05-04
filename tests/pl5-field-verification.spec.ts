import { test, expect } from '@playwright/test';
import { FieldVerificationPage } from '@pages/FieldVerificationPage';

/**
 * PL-5: Verify fields exist on Applicant__c object
 */

const OBJECT_NAME = 'Applicant__c';

test.describe('PL-5: Applicant__c — Field Existence Verification', () => {

    test('Mahindra_Staff__c exists with Picklist data type', async ({ request }) => {
        const fp = new FieldVerificationPage(request);
        const field = await fp.getField(OBJECT_NAME, 'Mahindra_Staff__c');
        expect(field, 'Mahindra_Staff__c not found on Applicant__c').not.toBeNull();
        expect(field!.DataType).toBe('Picklist');
    });

    test('Mahindra_Staff__c label is unchanged', async ({ request }) => {
        const fp = new FieldVerificationPage(request);
        const field = await fp.getField(OBJECT_NAME, 'Mahindra_Staff__c');
        expect(field, 'Mahindra_Staff__c not found').not.toBeNull();
        expect(field!.Label).toBe('Are you a Mahindra Group Employee?');
    });

    test('Mahindra_Staff__c picklist values are exactly Yes and No', async ({ request }) => {
        const fp = new FieldVerificationPage(request);
        const values = await fp.getPicklistValues(OBJECT_NAME, 'Mahindra_Staff__c');
        const labels = values.map(v => v.value);
        expect(labels, 'Should contain Yes').toContain('Yes');
        expect(labels, 'Should contain No').toContain('No');
        expect(labels.length, 'Should have exactly 2 picklist values').toBe(2);
    });

    test('PL_Company_Name__c exists with Text data type', async ({ request }) => {
        const fp = new FieldVerificationPage(request);
        const field = await fp.getField(OBJECT_NAME, 'PL_Company_Name__c');
        expect(field, 'PL_Company_Name__c not found — field not yet deployed').not.toBeNull();
        expect(field!.DataType).toMatch(/^Text/);
    });

    test('PL_Company_Name__c has PL prefix in API name', async ({ request }) => {
        const fp = new FieldVerificationPage(request);
        const field = await fp.getField(OBJECT_NAME, 'PL_Company_Name__c');
        expect(field, 'PL_Company_Name__c not found').not.toBeNull();
        expect(field!.QualifiedApiName).toMatch(/^PL_/);
    });

    test('Company_Email_ID__c exists with Email data type', async ({ request }) => {
        const fp = new FieldVerificationPage(request);
        const field = await fp.getField(OBJECT_NAME, 'Company_Email_ID__c');
        expect(field, 'Company_Email_ID__c not found on Applicant__c').not.toBeNull();
        expect(field!.DataType).toBe('Email');
    });

    test('Total_Monthly_Income__c exists with Currency(16,2) data type', async ({ request }) => {
        const fp = new FieldVerificationPage(request);
        const field = await fp.getField(OBJECT_NAME, 'Total_Monthly_Income__c');
        expect(field, 'Total_Monthly_Income__c not found on Applicant__c').not.toBeNull();
        expect(field!.DataType).toBe('Currency(16, 2)');
    });

    test('Total_Monthly_Obligation__c exists with Currency(16,2) data type', async ({ request }) => {
        const fp = new FieldVerificationPage(request);
        const field = await fp.getField(OBJECT_NAME, 'Total_Monthly_Obligation__c');
        expect(field, 'Total_Monthly_Obligation__c not found on Applicant__c').not.toBeNull();
        expect(field!.DataType).toBe('Currency(16, 2)');
    });

});
