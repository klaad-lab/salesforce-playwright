import { test, expect } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';

test.describe('Salesforce Login', () => {

    test('successful login via CLI (no MFA)', async ({ page }) => {
        const loginPage = new LoginPage(page);
        await loginPage.loginViaCLI('fesqa');
        await page.screenshot({ path: 'reports/screenshots/login-success.png', fullPage: true });
    });

    test('failed login with invalid credentials', async ({ page }) => {
        const loginPage = new LoginPage(page);
        await loginPage.navigate();
        await loginPage.login('invalid@example.com', 'wrongpassword');
        const error = await loginPage.getErrorMessage();
        expect(error.length).toBeGreaterThan(0);
        await page.screenshot({ path: 'reports/screenshots/login-failure.png', fullPage: true });
    });

});
