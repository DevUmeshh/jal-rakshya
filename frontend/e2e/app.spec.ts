import { expect, test } from '@playwright/test';

test.describe('Jal-Rakshya redesign journeys (EN & MR)', () => {
  test('home displays promise, village search, 3 key district figures, and shortcuts', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /Know if your village groundwater is safe/i })
    ).toBeVisible();
    await expect(page.getByText('314', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Open priority list/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Harvesting calculator/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /District insights/i })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1
    );
    expect(overflow).toBe(true);
  });

  test('language toggle switches between English and Marathi and persists choice', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'मराठी', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: /तुमच्या गावाचे पाणी सुरक्षित आहे का/i })
    ).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole('heading', { name: /तुमच्या गावाचे पाणी सुरक्षित आहे का/i })
    ).toBeVisible();
    await page.getByRole('button', { name: 'EN', exact: true }).click();
  });

  test('village page renders status first, well SVG cross-section, comparison, actions, and report card', async ({
    page,
  }) => {
    await page.goto('/village/Abhona');
    await expect(page.getByRole('heading', { name: 'Abhona' })).toBeVisible();
    await expect(page.getByText(/Well water-depth cross-section/i)).toBeVisible();
    await expect(page.getByText(/vs Nashik district average/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /Open report card/i })).toBeVisible();

    await page.getByRole('link', { name: /Open report card/i }).click();
    await expect(page).toHaveURL(/\/report-card\/Abhona/);
    await expect(page.getByRole('link', { name: /Share on WhatsApp/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Print \/ Save PDF/i })).toBeVisible();
  });

  test('priority, insights, and tools load cleanly', async ({ page }) => {
    await page.goto('/priority?status=Critical');
    await expect(page.getByText(/of 53/i)).toBeVisible();

    await page.goto('/insights');
    await expect(page.getByRole('heading', { name: /District Insights/i })).toBeVisible();
    await expect(page.getByText(/Sector water demand breakdown/i)).toBeVisible();

    await page.goto('/tools/water-budget');
    await expect(page.getByRole('heading', { name: /Water Budget Estimator/i })).toBeVisible();

    await page.goto('/tools/simulator');
    await expect(page.getByRole('heading', { name: /What-If Simulator/i })).toBeVisible();

    await page.goto('/tools/crop-advisor');
    await expect(page.getByRole('heading', { name: /Crop Water-Need Reference/i })).toBeVisible();

    await page.goto('/tools/schemes');
    await expect(
      page.getByRole('heading', { name: /Official Scheme & Portal Finder/i })
    ).toBeVisible();
  });
});
