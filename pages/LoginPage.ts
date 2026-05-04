import { Page, Locator, expect } from '@playwright/test';
import { execSync } from 'child_process';

export class LoginPage {
    readonly page: Page;
    readonly usernameInput: Locator;
    readonly passwordInput: Locator;
    readonly loginButton: Locator;
    readonly errorMessage: Locator;

    constructor(page: Page) {
        this.page = page;
        this.usernameInput = page.locator('#username');
        this.passwordInput = page.locator('#password');
        this.loginButton = page.locator('#Login');
        this.errorMessage = page.locator('#error');
    }

    async navigate() {
        await this.page.goto('/');
    }

    async login(username: string, password: string) {
        await this.usernameInput.fill(username);
        await this.passwordInput.fill(password);
        await this.loginButton.click();
    }

    async loginAndVerify(username: string, password: string) {
        await this.login(username, password);
        // Wait for Salesforce home page after successful login
        await expect(this.page).toHaveURL(/\/lightning\/page\/home|\/home\/home\.jsp/, { timeout: 15000 });
    }

    async getErrorMessage(): Promise<string> {
        await this.errorMessage.waitFor({ state: 'visible' });
        return (await this.errorMessage.textContent()) ?? '';
    }

    async loginViaCLI(alias: string = 'fesqa') {
        const raw = execSync(`sf org open --url-only --target-org ${alias}`, { encoding: 'utf-8' });
        const clean = raw.replace(/\x1B\[[0-9;]*m/g, '');
        const match = clean.match(/https:\/\/\S+/);
        if (!match) throw new Error(`Could not extract URL from sf CLI output:\n${raw}`);
        await this.page.goto(match[0]);
        await this.page.waitForLoadState('domcontentloaded');
        // Frontdoor may land on Classic — force Lightning
        if (!this.page.url().includes('lightning')) {
            await this.page.goto('/lightning/page/home');
        }
        await expect(this.page).toHaveURL(/lightning/, { timeout: 15000 });
    }
}
