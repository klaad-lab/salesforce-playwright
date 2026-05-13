import { test, expect } from '@playwright/test';
import { FieldVerificationPage } from '@pages/FieldVerificationPage';

const OBJECT_NAME = 'Query_Verification__c';

test.describe('PL Asset Inspection (Query_Verification__c) — Field Existence Verification', () => {

    test('Asset Name exists as Lookup field', async ({ request }) => {
        const fp = new FieldVerificationPage(request);
        const field = await fp.getField(OBJECT_NAME, 'Asset_Name__c');
        expect(field, 'Asset_Name__c not found on Query_Verification__c').not.toBeNull();
        expect(field!.DataType).toMatch(/^Lookup/);
    });

    test('Vehicle Registration No exists with Text data type', async ({ request }) => {
        const fp = new FieldVerificationPage(request);
        const field = await fp.getField(OBJECT_NAME, 'Vehicle_Registration_No__c');
        expect(field, 'Vehicle_Registration_No__c not found on Query_Verification__c').not.toBeNull();
        expect(field!.DataType).toMatch(/^Text/);
    });

    test('Verification Type exists with Picklist data type', async ({ request }) => {
        const fp = new FieldVerificationPage(request);
        const field = await fp.getField(OBJECT_NAME, 'Verification_Type__c');
        expect(field, 'Verification_Type__c not found on Query_Verification__c').not.toBeNull();
        expect(field!.DataType).toBe('Picklist');
    });

    test('Verification Type picklist contains Asset Inspection', async ({ request }) => {
        const fp = new FieldVerificationPage(request);
        const values = await fp.getPicklistValues(OBJECT_NAME, 'Verification_Type__c');
        const labels = values.map(v => v.value);
        expect(labels, 'Should contain Asset Inspection').toContain('Asset Inspection');
    });

    test('Asset Inspection Declaration exists with Picklist data type', async ({ request }) => {
        const fp = new FieldVerificationPage(request);
        const field = await fp.getField(OBJECT_NAME, 'Asset_Inspection_Declaration__c');
        expect(field, 'Asset_Inspection_Declaration__c not found on Query_Verification__c').not.toBeNull();
        expect(field!.DataType).toBe('Picklist');
    });

});
