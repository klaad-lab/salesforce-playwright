import { APIRequestContext } from '@playwright/test';
import { execSync } from 'child_process';
import { org } from '@data/org';
import { urls } from '@data/urls';

export interface FieldDefinition {
    QualifiedApiName: string;
    Label: string;
    DataType: string;
}

export interface PicklistValue {
    value: string;
    isActive: boolean;
}

export interface LayoutSection {
    label: string;
    fields: string[];
}

const credCache = new Map<string, string>();

function getAccessToken(alias: string): string {
    if (credCache.has(alias)) return credCache.get(alias)!;
    const raw = execSync(`sf org display --target-org ${alias} --json`, { encoding: 'utf-8' });
    const clean = raw.replace(/\x1B\[[0-9;]*m/g, '');
    const json = JSON.parse(clean.match(/\{[\s\S]*\}/)![0]);
    const token = json.result.accessToken as string;
    credCache.set(alias, token);
    return token;
}

export class FieldVerificationPage {
    private accessToken: string;
    private instanceUrl: string;
    private request: APIRequestContext;

    constructor(request: APIRequestContext, alias: string = org.sandbox.alias) {
        this.request = request;
        this.accessToken = getAccessToken(alias);
        this.instanceUrl = urls.sandbox.instance;
    }

    async getField(objectApiName: string, fieldApiName: string): Promise<FieldDefinition | null> {
        const query = `SELECT QualifiedApiName, Label, DataType FROM FieldDefinition WHERE EntityDefinition.QualifiedApiName = '${objectApiName}' AND QualifiedApiName = '${fieldApiName}'`;
        const response = await this.request.get(
            `${this.instanceUrl}/services/data/${org.sandbox.apiVersion}/tooling/query?q=${encodeURIComponent(query)}`,
            { headers: { Authorization: `Bearer ${this.accessToken}` } }
        );
        const body = await response.json();
        return body.records?.length > 0 ? body.records[0] : null;
    }

    async getPicklistValues(objectApiName: string, fieldApiName: string): Promise<PicklistValue[]> {
        const query = `SELECT Metadata FROM CustomField WHERE EntityDefinition.QualifiedApiName = '${objectApiName}' AND DeveloperName = '${fieldApiName.replace('__c', '')}'`;
        const response = await this.request.get(
            `${this.instanceUrl}/services/data/${org.sandbox.apiVersion}/tooling/query?q=${encodeURIComponent(query)}`,
            { headers: { Authorization: `Bearer ${this.accessToken}` } }
        );
        const body = await response.json();
        if (!body.records?.length) return [];
        const values = body.records[0]?.Metadata?.valueSet?.valueSetDefinition?.value ?? [];
        return values.map((v: any) => ({ value: v.valueName ?? v.label, isActive: !v.isActive === false }));
    }

    /**
     * Fetches all sections and their fields from a classic page layout.
     * layoutFullName format: "ObjectApiName-Layout Name"  e.g. "Applicant__c-Applicant Layout"
     * Returns a map of  sectionLabel → field API names in that section.
     */
    async getLayoutSections(layoutFullName: string): Promise<Map<string, string[]>> {
        // layoutFullName is just the layout name e.g. "Applicant Layout" (no object prefix)
        const query = `SELECT Metadata FROM Layout WHERE Name = '${layoutFullName}'`;
        const response = await this.request.get(
            `${this.instanceUrl}/services/data/${org.sandbox.apiVersion}/tooling/query?q=${encodeURIComponent(query)}`,
            { headers: { Authorization: `Bearer ${this.accessToken}` } }
        );
        const body = await response.json();
        const sections: Map<string, string[]> = new Map();
        if (!body.records?.length) return sections;

        const layoutSections: any[] = body.records[0]?.Metadata?.layoutSections ?? [];
        for (const section of layoutSections) {
            const label: string = section.label ?? '';
            const fields: string[] = [];
            for (const col of section.layoutColumns ?? []) {
                for (const item of col.layoutItems ?? []) {
                    if (item.field) fields.push(item.field);
                }
            }
            sections.set(label, fields);
        }
        return sections;
    }

    /**
     * Returns the fields inside a specific section of a page layout.
     * Returns null if the layout or section is not found.
     */
    async getSectionFields(layoutFullName: string, sectionLabel: string): Promise<string[] | null> {
        const sections = await this.getLayoutSections(layoutFullName);
        if (!sections.size) return null;
        // Case-insensitive match so minor label variations don't break tests
        for (const [key, fields] of sections.entries()) {
            if (key.toLowerCase().trim() === sectionLabel.toLowerCase().trim()) return fields;
        }
        return null;
    }

    /** Returns all section labels present in a layout (useful for debugging). */
    async getLayoutSectionLabels(layoutFullName: string): Promise<string[]> {
        const sections = await this.getLayoutSections(layoutFullName);
        return Array.from(sections.keys());
    }

    async getFlexipageComponents(flexipageName: string): Promise<string> {
        const query = `SELECT Metadata FROM FlexiPage WHERE DeveloperName = '${flexipageName}'`;
        const response = await this.request.get(
            `${this.instanceUrl}/services/data/${org.sandbox.apiVersion}/tooling/query?q=${encodeURIComponent(query)}`,
            { headers: { Authorization: `Bearer ${this.accessToken}` } }
        );
        const body = await response.json();
        if (!body.records?.length) return '';
        return JSON.stringify(body.records[0]?.Metadata ?? '');
    }
}
