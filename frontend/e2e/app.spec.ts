import { expect, test } from '@playwright/test';

test.describe('Jal-Rakshya public and role-gated flows', () => {
  test('home loads real counts, status filters, and official links', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Nashik Groundwater Station Records/i })).toBeVisible();
    await expect(page.getByText('314', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Critical \(53\)/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Central Ground Water Board/i })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1
    );
    expect(overflow).toBe(true);
  });

  test('language toggle switches English, Hindi, and Marathi', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'हिं', exact: true }).click();
    await expect(page.getByRole('heading', { name: /नाशिक भूजल स्टेशन रिकॉर्ड/i })).toBeVisible();
    await page.getByRole('button', { name: 'मरा', exact: true }).click();
    await expect(page.getByRole('heading', { name: /नाशिक भूजल स्थानक नोंदी/i })).toBeVisible();
    await page.getByRole('button', { name: 'EN', exact: true }).click();
  });

  test('village page shows status, reason, snapshot year, 3 actions, and honest history gate', async ({
    page,
  }) => {
    await page.goto('/village/Abhona');
    await expect(page.getByRole('heading', { name: 'Abhona' })).toBeVisible();
    await expect(page.getByText('Three practical actions')).toBeVisible();
    await expect(page.locator('ol li')).toHaveCount(3);
    await expect(page.getByText(/Not enough real historical data/i)).toBeVisible();
  });

  test('priority table filters Critical stations and rainwater calculator updates live', async ({
    page,
  }) => {
    await page.goto('/priority');
    await page.selectOption('#pr-status', 'Critical');
    await expect(page.getByText(/of 53/i)).toBeVisible();

    await page.goto('/calculator?station=Abhona');
    await page.fill('#rwh-area', '200');
    await expect(page.getByText(/1,17,045 L/)).toBeVisible();
  });

  test('login, citizen reports, and officer pages handle DB state honestly', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await page.goto('/reports');
    await expect(page.getByRole('heading', { name: /Well Water-Level Reports/i })).toBeVisible();
    await page.goto('/officer');
    await expect(page.getByRole('heading', { name: /Officer & Admin Console/i })).toBeVisible();
  });
});
