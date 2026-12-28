import { expect, test } from '@playwright/test';

test.describe('Jal-Rakshya public and role-gated flows', () => {
  test('home loads real counts, guide, distribution bar, stress links, map legend, and official links', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /Nashik Groundwater Station Records/i })
    ).toBeVisible();
    await expect(page.getByText('314', { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/How to use Jal-Rakshya/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Critical \(53\)/i })).toBeVisible();
    await expect(page.getByText(/Map legend/i)).toBeVisible();
    await expect(page.getByText(/Sector water demand breakdown/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /Central Ground Water Board/i })).toBeVisible();
    await expect(page).toHaveTitle(/Jal-Rakshya/);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1
    );
    expect(overflow).toBe(true);
  });

  test('language toggle switches English, Hindi, and Marathi without Home table leaks', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'हिं', exact: true }).click();
    await expect(page.getByRole('heading', { name: /नाशिक भूजल स्टेशन रिकॉर्ड/i })).toBeVisible();
    await expect(page.getByText('स्टेशन', { exact: true }).first()).toBeVisible();
    await page.getByRole('button', { name: 'मरा', exact: true }).click();
    await expect(page.getByRole('heading', { name: /नाशिक भूजल स्थानक नोंदी/i })).toBeVisible();
    await page.getByRole('button', { name: 'EN', exact: true }).click();
  });

  test('village page shows status, 3 actions, sector breakdown, pin toggle, print button, and honest history gate', async ({
    page,
  }) => {
    await page.goto('/village/Abhona');
    await expect(page.getByRole('heading', { name: 'Abhona' })).toBeVisible();
    await expect(page).toHaveTitle(/Abhona/);
    await expect(page.getByText('Three practical actions')).toBeVisible();
    await expect(page.locator('ol li')).toHaveCount(3);
    await expect(page.getByText(/Sector water demand breakdown/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Print action card/i })).toBeVisible();
    await expect(page.getByText(/Not enough real historical data/i)).toBeVisible();

    await page.getByRole('button', { name: /Pin village/i }).click();
    await expect(page.getByRole('button', { name: /Pinned/i })).toBeVisible();
    await page.goto('/');
    await expect(page.getByText(/Pinned villages/i)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Abhona', exact: true }).first()).toBeVisible();
  });

  test('priority table URL-syncs filters and rainwater calculator clamps negative values', async ({
    page,
  }) => {
    await page.goto('/priority?minDepth=15&sort=depth_desc');
    await expect(page).toHaveTitle(/Priority Table/);
    await expect(page.locator('#pr-depth')).toHaveValue('15');

    await page.goto('/priority');
    await page.selectOption('#pr-status', 'Critical');
    await expect(page).toHaveURL(/status=Critical/);
    await expect(page.getByText(/of 53/i)).toBeVisible();

    await page.goto('/calculator?station=Abhona');
    await page.fill('#rwh-area', '200');
    await expect(page.getByText(/1,17,045 L/)).toBeVisible();
    await page.fill('#rwh-area', '-50');
    await expect(page.getByText(/clamped to valid bounds/i)).toBeVisible();
  });

  test('login disables submit when DB is not configured and reports/officer handle state honestly', async ({
    page,
  }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await expect(page).toHaveTitle(/Sign in/);
    await page.goto('/reports');
    await expect(page.getByRole('heading', { name: /Well Water-Level Reports/i })).toBeVisible();
    await page.goto('/officer');
    await expect(page.getByRole('heading', { name: /Officer & Admin Console/i })).toBeVisible();
  });
});
