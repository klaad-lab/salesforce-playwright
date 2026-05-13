/**
 * Loan Application Creation — Salesforce Composite Graph API
 * Replaces Postman. Creates Opportunity + Applicant + Financials + Banking + Address + Repayment in one API call.
 * Token is obtained via OAuth 2.0 Client Credentials flow (creates records as FOS Integration User).
 * Add new API helpers in this file as new flows are built.
 */
import { APIRequestContext } from '@playwright/test';
import { execSync } from 'child_process';
import { urls } from '@data/urls';
import { org } from '@data/org';

export interface CompositeResult {
    opportunityId: string;
    applicantId: string;
    applicantFinancialsId: string;
    bankingDetailId: string;
    addressId: string;
    repaymentDetailId: string;
}

export class SalesforceApiHelper {
    private accessToken: string;
    private instanceUrl: string;
    readonly request: APIRequestContext;

    private constructor(request: APIRequestContext, accessToken: string) {
        this.request = request;
        this.accessToken = accessToken;
        this.instanceUrl = urls.sandbox.instance;
    }

    /**
     * Factory — fetches an OAuth token via Client Credentials before constructing the helper.
     * Set SF_CLIENT_ID and SF_CLIENT_SECRET in your .env file.
     */
    static async create(request: APIRequestContext): Promise<SalesforceApiHelper> {
        const clientId     = process.env.SF_CLIENT_ID;
        const clientSecret = process.env.SF_CLIENT_SECRET;

        if (!clientId || !clientSecret) {
            throw new Error('SF_CLIENT_ID and SF_CLIENT_SECRET must be set in .env');
        }

        const tokenResponse = await request.post(
            `${urls.sandbox.instance}/services/oauth2/token`,
            {
                form: {
                    grant_type:    'client_credentials',
                    client_id:     clientId,
                    client_secret: clientSecret,
                },
            }
        );

        if (!tokenResponse.ok()) {
            const body = await tokenResponse.text();
            throw new Error(`OAuth token request failed (${tokenResponse.status()}): ${body}`);
        }

        const { access_token } = await tokenResponse.json();
        return new SalesforceApiHelper(request, access_token);
    }

    /**
     * Factory — gets token via SF CLI (runs as your personal admin user).
     * Use this when the OAuth integration user lacks visibility on certain records (e.g. Cases owned by queues).
     */
    static createWithCliToken(request: APIRequestContext, alias = org.sandbox.alias): SalesforceApiHelper {
        const raw   = execSync(`sf org display --target-org ${alias} --json`, { encoding: 'utf-8' });
        const clean = raw.replace(/\x1B\[[0-9;]*m/g, '');
        const json  = JSON.parse(clean.match(/\{[\s\S]*\}/)![0]);
        return new SalesforceApiHelper(request, json.result.accessToken);
    }

    async createLoanApplication(applicationId: string): Promise<CompositeResult> {
        const response = await this.request.post(
            `${this.instanceUrl}/services/data/v57.0/composite/graph`,
            {
                headers: {
                    Authorization: `Bearer ${this.accessToken}`,
                    'Content-Type': 'application/json',
                },
                data: {
                    graphs: [
                        {
                            graphId: '1',
                            compositeRequest: [
                                {
                                    url: `/services/data/v57.0/sobjects/Opportunity/Application_Id__c/${applicationId}`,
                                    method: 'PATCH',
                                    referenceId: 'refOpp',
                                    body: {
                                        StageName: 'Sanction',
                                        Sub_Stage__c: 'Deviation',
                                        Lead_Id__c: 'LEAD0005',
                                        Lead_Source_Type__c: '3',
                                        Sector__c: 'BPL',
                                        Contract_Type__c: 'New',
                                        Requested_Loan_Amount__c: 900000,
                                        Tenure__c: 60,
                                        EMI_Frequency__c: '1',
                                        EMI_Dues_Date__c: '05th',
                                        Dealer_Subvention__c: 10000,
                                        Repayment_Mode__c: 'ACH',
                                        EMI_Start_Date__c: '2024-03-10',
                                        Credit_Days__c: 2,
                                        DateTimeCreated__c: '2023-11-28',
                                        MMFSL_Executive_Name__c: 'Mahindra BE',
                                        LastModifiedDate__c: new Date().toISOString().slice(0, 19),
                                        FCU_Required__c: true,
                                        BE_Code__c: 'BE0006',
                                        Branch__r: { Branch_CODE__c: 'ATM' },
                                        BRE_Trigger__c: 'BRE-1',
                                        BRE_Trigger_Count__c: 2,
                                        BRE_Trigger_Reason__c: 'Send for Offer check',
                                        Sanctioned_Loan_Amount__c: 500000,
                                        Margin_Collectible__c: 'No',
                                        Margin_Amount__c: 0,
                                        Cash_Flow_Collectible__c: 'No',
                                        Total_No_of_Units__c: 6,
                                        Total_Asset_Cost__c: 900000,
                                        Total_Finance_Amount__c: 800000,
                                        Assets_to_be_Disbursed__c: 4,
                                        Group_Exposure__c: 7500000,
                                    },
                                },
                                {
                                    url: '/services/data/v57.0/sobjects/Repayment_Detail__c',
                                    method: 'POST',
                                    referenceId: 'refRepaymentDetail',
                                    body: {
                                        Balloon_Amount__c: 7000,
                                        Balloon_Percentage__c: 10,
                                        Broken_Period_Adjustment__c: 'Yes',
                                        Finance_Amount__c: 400000,
                                        Finance_Charges__c: 4000,
                                        First_Installment_Month__c: '2024-12-10',
                                        Loan_Application__c: '@{refOpp.id}',
                                        Graded_Based_On__c: 'Installment amount',
                                        Installment_Mode__c: 'Arrear',
                                        Installment_Type__c: 'Equated installment/Rentals',
                                        Interest_Charge_Type__c: 'Adjust in first installment/rental',
                                        Moratorium__c: 'No',
                                        Rate__c: 15,
                                        Repayment_Frequency__c: 'Monthly',
                                        Tenure_in_months__c: 60,
                                        Due_Day__c: 10,
                                        Installment_Based_On__c: 'REPAYMENT_RATE_BASED',
                                    },
                                },
                                {
                                    url: '/services/data/v57.0/sobjects/Applicant__c',
                                    method: 'POST',
                                    referenceId: 'refApplicant',
                                    body: {
                                        Loan__c: '@{refOpp.id}',
                                        Title__c: 'Mrs',
                                        First_Name__c: 'Kushagra',
                                        Last_Name__c: 'Singh',
                                        Entity_Type__c: 'Individual',
                                        Entity_Name__c: 'Entity Name Test',
                                        Constitution__c: 'Indiv',
                                        Mobile_Number__c: 8296977442,
                                        Mode_of_Consent__c: 'Link',
                                        Consent_Language_Preference__c: 'English',
                                        Employment_Type__c: 'Short-Term',
                                        Applicant_Type__c: 'Applicant',
                                        Category__c: 'General',
                                        Date_of_Birth__c: '1994-07-14',
                                        Gender__c: 'Female',
                                        Marital_Status__c: 'Married',
                                        POA_Type__c: 'Driving_Licence',
                                        POA_ID__c: 8905463286,
                                        POI_Type__c: 'Driving_Licence',
                                        POI_ID__c: 8905463286,
                                        Virtual_ID__c: 'VIRT00001',
                                        POA_KYC_Verification_Date__c: '2023-05-15',
                                        POI_KYC_Verification_Date__c: '2023-05-15',
                                        PAN_KYC_Verification_Date__c: '2023-05-15',
                                        POI_Expiry_Date__c: '2030-05-15',
                                        POA_Expiry_Date__c: '2030-05-15',
                                        Customer_Segment__c: 'Salaried',
                                        Customer_Sub_Segment__c: 'Police',
                                        Total_Employment__c: 2,
                                        Declared_Annual_Gross_Income__c: 700000,
                                        Declared_Annual_Gross_Obligations__c: 100000,
                                        Nationality__c: 'Indian',
                                        Politically_Exposed_Person__c: 'No',
                                        Use_Form_60__c: true,
                                        Party_Relationship__c: 'Sister',
                                        Mahindra_Staff__c: 'No',
                                        PSL_Category__c: 'Loan for Distress person up to Rs 1 lac',
                                        Landholding__c: 'Above 5 Acre (2 ha)',
                                        Purpose_of_Loan__c: 'PL to distress person to repay debt to non-institutional lender',
                                        Allied_Activity_Details__c: 'Bee Keeping',
                                        Turnover__c: 'Not more than Rs 5 Cr',
                                        Agriculture_Category__c: 'Share Cropper',
                                        Plant_Machinery_Equipment_Investment__c: 'Above Rs 10 Cr up to Rs 50 Cr',
                                        UDYAM_Registration_Number__c: '123',
                                    },
                                },
                                {
                                    url: '/services/data/v57.0/sobjects/Banking_Detail__c',
                                    method: 'POST',
                                    referenceId: 'refBankingDetail',
                                    body: {
                                        Applicant__c: '@{refApplicant.id}',
                                        Account_Holders_Name__c: 'Simranjit Singh',
                                        Account_Number__c: '12345678765',
                                        Account_Type__c: 'Savings',
                                        Bank_details_for__c: 'Borrower',
                                        Bank_Name__c: 'HDFC Bank',
                                        IFSC_Code__c: 'HDFC0000064',
                                        Income_Verification_Type__c: 'Digital API',
                                        Bank_Branch_Master__r: { IFSC_Code__c: 'HDFC0000064' },
                                    },
                                },
                                {
                                    url: '/services/data/v57.0/sobjects/Address__c',
                                    method: 'POST',
                                    referenceId: 'refAddress',
                                    body: {
                                        Residence_Type__c: 'Flat',
                                        Address_Line_1__c: '184, 2nd floor',
                                        Address_Line_2__c: 'Ananda Society',
                                        Ownership__c: 'Rented',
                                        Applicant__c: '@{refApplicant.id}',
                                        Communication_Address__c: 'Yes',
                                        Same_as_Residence_Address__c: true,
                                        No_of_Years_in_Current_Address__c: 5,
                                        Rented_Resi_cum_Office__c: false,
                                        Same_as_Permanent_address__c: true,
                                        No_of_years_in_Registered_address__c: 1,
                                        Zip_Code_Value__c: '481449',
                                        Related_City__r: { Code__c: '01002' },
                                        Residential_Status__c: 'SELF',
                                        Address_Type__c: 'Registered Office Address',
                                    },
                                },
                                {
                                    url: '/services/data/v57.0/sobjects/Applicant_Financials__c',
                                    method: 'POST',
                                    referenceId: 'refApplicantFinancials',
                                    body: {
                                        Applicant__c: '@{refApplicant.id}',
                                    },
                                },
                                {
                                    "url": "/services/data/v57.0/sobjects/Query_Verification__c",
                                    "method": "POST",
                                    "referenceId": "refQueryVerification",
                                    "body": {
                                     Applicant__c: '@{refApplicant.id}',
                                     Address__c: '@{refAddress.id}',
                                     //Address_Type__c:'Permanent',
                                     Community_Dominated_Area__c:'Yes',
                                     Entry_Permitted_In_House__c:'Yes',
                                     Landmark__c:'Near manjulika house opposite to bhootbangla',
                                     FI_Outcome__c:'Positive',
                                     FI_Remarks__c: 'Positive Remark',
                                     FI_Submission_Date__c:'2026-05-06',
                                     Relationship_of_person_met_during_FI__c:'Brother',
                                     Verification_Type__c:'Permanent Address'

                                    //"Asset_Inspection_AI_Verified__c": "Green",
                                    //"Asset_Inspection_AI_SendBack__c": "No Send Back",
                                    //"Asset_Inspection_AI_Remarks__c": ""
                                            },
                 
                                },
                            ],
                        },
                    ],
                },
            }
        );

        const body = await response.json();
        if (!response.ok() || body.graphs?.[0]?.isSuccessful === false) {
            const errors = JSON.stringify(body.graphs?.[0]?.graphResponse?.compositeResponse ?? body, null, 2);
            throw new Error(`Composite API failed:\n${errors}`);
        }
        const results = body.graphs?.[0]?.graphResponse?.compositeResponse ?? [];

        const get = (refId: string) => results.find((r: any) => r.referenceId === refId)?.body?.id;

        return {
            opportunityId:        get('refOpp') ?? body.graphs?.[0]?.graphResponse?.compositeResponse?.[0]?.body?.id,
            applicantId:          get('refApplicant'),
            applicantFinancialsId: get('refApplicantFinancials'),
            bankingDetailId:      get('refBankingDetail'),
            addressId:            get('refAddress'),
            repaymentDetailId:    get('refRepaymentDetail'),
        };
    }

    async getOpportunityId(applicationId: string): Promise<string | null> {
        const response = await this.request.get(
            `${this.instanceUrl}/services/data/v57.0/query?q=${encodeURIComponent(
                `SELECT Id FROM Opportunity WHERE Application_Id__c = '${applicationId}' LIMIT 1`
            )}`,
            { headers: { Authorization: `Bearer ${this.accessToken}` } }
        );
        const body = await response.json();
        return body.records?.[0]?.Id ?? null;
    }

    /** Runs a SOQL query and returns the first record, or null if none found. */
    async queryOne(soql: string): Promise<any | null> {
        const response = await this.request.get(
            `${this.instanceUrl}/services/data/v57.0/query?q=${encodeURIComponent(soql)}`,
            { headers: { Authorization: `Bearer ${this.accessToken}` } }
        );
        const body = await response.json();
        return body.records?.[0] ?? null;
    }

    /** Runs a SOQL query and returns the first record (alias used by tests that name it query). */
    async query(soql: string): Promise<any | null> {
        return this.queryOne(soql);
    }

    /** Runs a SOQL query and returns all records. */
    async queryAll(soql: string): Promise<any[]> {
        const response = await this.request.get(
            `${this.instanceUrl}/services/data/v57.0/query?q=${encodeURIComponent(soql)}`,
            { headers: { Authorization: `Bearer ${this.accessToken}` } }
        );
        const body = await response.json();
        return body.records ?? [];
    }

    /** Fetches specific fields from a single SObject record. */
    async getRecord(objectName: string, recordId: string, fields: string[]): Promise<Record<string, any>> {
        const response = await this.request.get(
            `${this.instanceUrl}/services/data/v57.0/sobjects/${objectName}/${recordId}?fields=${fields.join(',')}`,
            { headers: { Authorization: `Bearer ${this.accessToken}` } }
        );
        if (!response.ok()) {
            const err = await response.text();
            throw new Error(`getRecord ${objectName}/${recordId} failed: ${err}`);
        }
        return response.json();
    }

    /** Updates fields on a single SObject record via PATCH. */
    async updateRecord(objectName: string, recordId: string, data: Record<string, any>): Promise<void> {
        const response = await this.request.patch(
            `${this.instanceUrl}/services/data/v57.0/sobjects/${objectName}/${recordId}`,
            {
                headers: {
                    Authorization: `Bearer ${this.accessToken}`,
                    'Content-Type': 'application/json',
                },
                data,
            }
        );
        if (!response.ok()) {
            const err = await response.text();
            throw new Error(`updateRecord ${objectName}/${recordId} failed: ${err}`);
        }
    }

    /**
     * Returns a Lightning frontdoor URL that logs in as the given userId.
     * Requires the current token to belong to a System Administrator with "Login As" permission.
     */
    async loginAs(userId: string): Promise<string> {
        const orgId = await this.getOrgId();
        return `${this.instanceUrl}/servlet/servlet.su?oid=${orgId}&suorgadminid=${userId}&targetURL=%2Flightning%2Fpage%2Fhome&retURL=%2F`;
    }

    /** Retrieves the org ID from the token's identity endpoint. */
    private async getOrgId(): Promise<string> {
        const response = await this.request.get(
            `${this.instanceUrl}/services/oauth2/userinfo`,
            { headers: { Authorization: `Bearer ${this.accessToken}` } }
        );
        const body = await response.json();
        // organization_id is the 15-char org ID
        return body.organization_id;
    }
}
