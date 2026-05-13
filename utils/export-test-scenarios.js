const XLSX = require('xlsx');
const path = require('path');
const fs   = require('fs');

const outputDir  = path.join(__dirname, '../reports');
const outputFile = path.join(outputDir, 'test-scenarios.xlsx');
if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

// ── Test Scenarios ────────────────────────────────────────────────────────────

const scenarios = [

    // ── Asset Inspection — API Field Verification ────────────────────────────
    {
        'Module':       'PL Asset Inspection',
        'Test Suite':   'API Field Verification',
        'Test Case':    'Asset Name field exists',
        'Object':       'Query_Verification__c',
        'Field API':    'Asset_Name__c',
        'Expected Type':'Lookup(Loan Asset)',
        'Test Type':    'API',
        'Priority':     'High',
    },
    {
        'Module':       'PL Asset Inspection',
        'Test Suite':   'API Field Verification',
        'Test Case':    'Vehicle Registration No field exists',
        'Object':       'Query_Verification__c',
        'Field API':    'Vehicle_Registration_No__c',
        'Expected Type':'Text(20)',
        'Test Type':    'API',
        'Priority':     'High',
    },
    {
        'Module':       'PL Asset Inspection',
        'Test Suite':   'API Field Verification',
        'Test Case':    'Verification Type field exists as Picklist',
        'Object':       'Query_Verification__c',
        'Field API':    'Verification_Type__c',
        'Expected Type':'Picklist',
        'Test Type':    'API',
        'Priority':     'High',
    },
    {
        'Module':       'PL Asset Inspection',
        'Test Suite':   'API Field Verification',
        'Test Case':    'Verification Type picklist contains Asset Inspection',
        'Object':       'Query_Verification__c',
        'Field API':    'Verification_Type__c',
        'Expected Type':'Picklist Value: Asset Inspection',
        'Test Type':    'API',
        'Priority':     'High',
    },
    {
        'Module':       'PL Asset Inspection',
        'Test Suite':   'API Field Verification',
        'Test Case':    'Asset Inspection Declaration field exists as Picklist',
        'Object':       'Query_Verification__c',
        'Field API':    'Asset_Inspection_Declaration__c',
        'Expected Type':'Picklist',
        'Test Type':    'API',
        'Priority':     'High',
    },

    // ── Asset Inspection — UI Field Verification ─────────────────────────────
    {
        'Module':       'PL Asset Inspection',
        'Test Suite':   'UI Field Visibility',
        'Test Case':    'Navigate to PL Asset Inspection record and verify page loads',
        'Object':       'Query_Verification__c',
        'Field API':    '-',
        'Expected Type':'-',
        'Test Type':    'UI',
        'Priority':     'High',
    },
    {
        'Module':       'PL Asset Inspection',
        'Test Suite':   'UI Field Visibility',
        'Test Case':    'Asset Name is visible on UI',
        'Object':       'Query_Verification__c',
        'Field API':    'Asset_Name__c',
        'Expected Type':'Visible on Record Page',
        'Test Type':    'UI',
        'Priority':     'High',
    },
    {
        'Module':       'PL Asset Inspection',
        'Test Suite':   'UI Field Visibility',
        'Test Case':    'Vehicle Registration No is visible on UI',
        'Object':       'Query_Verification__c',
        'Field API':    'Vehicle_Registration_No__c',
        'Expected Type':'Visible on Record Page',
        'Test Type':    'UI',
        'Priority':     'High',
    },
    {
        'Module':       'PL Asset Inspection',
        'Test Suite':   'UI Field Visibility',
        'Test Case':    'Verification Type is visible on UI',
        'Object':       'Query_Verification__c',
        'Field API':    'Verification_Type__c',
        'Expected Type':'Visible on Record Page',
        'Test Type':    'UI',
        'Priority':     'High',
    },
    {
        'Module':       'PL Asset Inspection',
        'Test Suite':   'UI Field Visibility',
        'Test Case':    'Asset Inspection Declaration is visible on UI',
        'Object':       'Query_Verification__c',
        'Field API':    'Asset_Inspection_Declaration__c',
        'Expected Type':'Visible on Record Page',
        'Test Type':    'UI',
        'Priority':     'High',
    },

    // ── Personal Discussion — Object & Relationship ──────────────────────────
    {
        'Module':       'Personal Discussion',
        'Test Suite':   'Object Existence',
        'Test Case':    'Personal_Discussion__c object exists in sandbox',
        'Object':       'Personal_Discussion__c',
        'Field API':    '-',
        'Expected Type':'-',
        'Test Type':    'API',
        'Priority':     'Critical',
    },
    {
        'Module':       'Personal Discussion',
        'Test Suite':   'Relationship Verification',
        'Test Case':    'Applicant__c is Master-Detail with Applicant object',
        'Object':       'Personal_Discussion__c',
        'Field API':    'Applicant__c',
        'Expected Type':'Master-Detail(Applicant)',
        'Test Type':    'API',
        'Priority':     'Critical',
    },

    // ── Personal Discussion — Field Existence ────────────────────────────────
    ...[
        { tc: 'Group Company Name field exists',                         api: 'Group_Company_Name__c',                 type: 'Text(100)' },
        { tc: 'Designation field exists',                                api: 'Designation__c',                        type: 'Text(100)' },
        { tc: 'Grade & Employee ID field exists',                        api: 'Grade_And_Employee_ID__c',              type: 'Text(20)' },
        { tc: 'Employment Type (Contractual/Permanent) field exists',    api: 'Employment_Type__c',                    type: 'Text(100)' },
        { tc: 'Joining Date field exists',                               api: 'Joining_Date__c',                       type: 'Date' },
        { tc: 'Previous Organization Name & Designation field exists',   api: 'Previous_Org_Name_And_Designation__c',  type: 'Text(100)' },
        { tc: 'Total Work Experience (in years) field exists',           api: 'Total_Work_Experience__c',              type: 'Number(16, 2)' },
        { tc: 'Highest Qualification & Passing Year field exists',       api: 'Highest_Qualification_Passing_Year__c', type: 'Text(104)' },
        { tc: 'Current Residence (Owned/Rented) field exists',           api: 'Current_Residence__c',                  type: 'Picklist' },
        { tc: 'Staying Since field exists',                              api: 'Staying_Since__c',                      type: 'Number(16, 2)' },
        { tc: 'Family Members field exists',                             api: 'Family_Members__c',                     type: 'Number(2, 0)' },
        { tc: 'Earning Members field exists',                            api: 'Earning_Members__c',                    type: 'Number(2, 0)' },
        { tc: 'Ownership of Permanent Address field exists',             api: 'Ownership_of_Permanent_Address__c',     type: 'Picklist' },
        { tc: 'Loan Amount & Tenure field exists',                       api: 'Loan_Amount_And_Tenure__c',             type: 'Number(18, 0)' },
        { tc: 'Address Proof (Current & Permanent) field exists',        api: 'Address_Proof_Documents__c',            type: 'Text(100)' },
        { tc: 'Observations in CIBIL / Banking field exists',            api: 'Observations_in_CIBIL_Banking__c',      type: 'Long Text Area(400)' },
        { tc: 'End Use of Loan field exists',                            api: 'End_Use_of_Loan__c',                    type: 'Text(100)' },
        { tc: 'Notice Period Served field exists',                       api: 'Notice_Period_Served__c',               type: 'Picklist' },
        { tc: 'Payslip Collected from Customer field exists',            api: 'Payslip_Collected_from_Customer__c',    type: 'Text(100)' },
    ].map(({ tc, api, type }) => ({
        'Module':       'Personal Discussion',
        'Test Suite':   'Field Existence Verification',
        'Test Case':    tc,
        'Object':       'Personal_Discussion__c',
        'Field API':    api,
        'Expected Type': type,
        'Test Type':    'API',
        'Priority':     'High',
    })),
];

// ── Build Workbook ────────────────────────────────────────────────────────────

const wb = XLSX.utils.book_new();

// Sheet 1 — All scenarios
const ws1 = XLSX.utils.json_to_sheet(scenarios);
ws1['!cols'] = [
    { wch: 22 },  // Module
    { wch: 30 },  // Test Suite
    { wch: 60 },  // Test Case
    { wch: 30 },  // Object
    { wch: 42 },  // Field API
    { wch: 30 },  // Expected Type
    { wch: 8  },  // Test Type
    { wch: 10 },  // Priority
];
XLSX.utils.book_append_sheet(wb, ws1, 'All Test Scenarios');

// Sheet 2 — Asset Inspection only
const assetRows = scenarios.filter(s => s['Module'] === 'PL Asset Inspection');
const ws2 = XLSX.utils.json_to_sheet(assetRows);
ws2['!cols'] = ws1['!cols'];
XLSX.utils.book_append_sheet(wb, ws2, 'PL Asset Inspection');

// Sheet 3 — Personal Discussion only
const pdRows = scenarios.filter(s => s['Module'] === 'Personal Discussion');
const ws3 = XLSX.utils.json_to_sheet(pdRows);
ws3['!cols'] = ws1['!cols'];
XLSX.utils.book_append_sheet(wb, ws3, 'Personal Discussion');

XLSX.writeFile(wb, outputFile);
console.log(`Excel exported → ${outputFile}`);
console.log(`Total scenarios: ${scenarios.length}`);
