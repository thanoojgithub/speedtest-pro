import { test, expect } from '@playwright/test';

test.describe('SpeedTest Pro End-to-End Performance Test', () => {
    
    test('should execute full speed test and verify dynamic technical details', async ({ page }) => {
        // 1. Navigate to the application
        // Using a full URL or environment variable is required for Playwright
        const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
        await page.goto(baseUrl);

        // Localhost measures the local machine, so it must not present a false ISP result.
        const startBtn = page.locator('#start-btn');
        const techSection = page.locator('#technical-section');
        const toggleBtn = page.locator('#toggle-tech');
        const hostname = new URL(baseUrl).hostname;
        if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
            await expect(startBtn).toBeDisabled();
            await expect(page.locator('#status')).toContainText('public server URL');
            return;
        }

        // A public deployment starts testing automatically after initialization.
        await expect(techSection).toBeHidden();
        await expect(toggleBtn).toBeHidden();
        await expect(page.locator('#status')).toHaveText('Analysis Complete', { timeout: 60000 });
        await expect(startBtn).toBeEnabled();

        // 6. Reveal technical details
        await expect(toggleBtn).toBeVisible();
        await expect(toggleBtn).toHaveText('Show more info');
        await toggleBtn.click();
        await expect(techSection).toBeVisible();

        // 7. Dynamic Validation of Technical Details
        // We use a more robust check to ensure values are populated
        const technicalMetrics = [
            '#ping', '#jitter', '#dns-ping', '#tcp-ping', 
            '#dl-ping', '#ul-ping', '#main-dl', '#main-ul'
        ];

        for (const selector of technicalMetrics) {
            const value = await page.locator(selector).innerText();
            // We allow '-' for DNS/TCP pings as they are browser-dependent and often unavailable in headless mode
            if (selector === '#dns-ping' || selector === '#tcp-ping') {
                if (value !== '-') {
                    expect(value).toMatch(/\d+/);
                }
            } else {
                expect(value).not.toBe('-');
                expect(value).toMatch(/\d+/);
            }
        }

        // 8. Validate Server and System Info (Non-empty)
        const infoFields = [
            '#srv-isp', '#srv-org', '#srv-ip', '#srv-loc',
            '#dev-os', '#dev-browser', '#dev-conn'
        ];

        for (const selector of infoFields) {
            const value = await page.locator(selector).innerText();
            expect(value).not.toBe('-');
            expect(value.length).toBeGreaterThan(0);
        }

        // 9. Verify Download/Upload Data received/sent
        const dataReceived = await page.locator('#dl-data').innerText();
        const dataSent = await page.locator('#ul-data').innerText();
        
        expect(dataReceived).toMatch(/\d+(\.\d+)?\s*MB/);
        expect(dataSent).toMatch(/\d+(\.\d+)?\s*MB/);
    });
});
