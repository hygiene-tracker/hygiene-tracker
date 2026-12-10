import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * The vertical slice (PRD-4, PRD-5): a new user logs a shower and sees the streak, score and
 * history update. Signs in through the API's test-only `POST /api/test/token` (e2e profile only),
 * because GitHub and Google sign-in can't be automated (Appendix I, 6.2).
 */
const apiUrl = process.env.E2E_API_URL ?? 'http://localhost:8080';
const AUTH_STORAGE_KEY = 'hygiene-tracker.auth-response';

/** Fails on any serious or critical accessibility violation on the current page. */
async function expectNoSeriousA11yViolations(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === 'serious' || violation.impact === 'critical'
  );
  // On failure, lists each rule with the offending elements' HTML and axe's explanation.
  expect(
    serious.map(({ id, help, nodes }) => ({
      id,
      help,
      nodes: nodes.map((node) => `${node.html}\n${node.failureSummary}`),
    }))
  ).toEqual([]);
}

test('a new user logs a shower and sees the streak, score and history update', async ({ page, request }) => {
  // Arrange: a fresh test account, signed in before the app loads.
  const email = `playwright-${Date.now()}@example.test`;
  const signIn = await request.post(`${apiUrl}/api/test/token`, { params: { email } });
  expect(signIn.ok()).toBe(true);
  const auth = JSON.stringify(await signIn.json());
  await page.addInitScript(
    ([key, value]) => window.localStorage.setItem(key, value),
    [AUTH_STORAGE_KEY, auth]
  );

  await page.goto('/');
  await expect(page.getByText('No showers logged yet')).toBeVisible();
  await expect(page.getByText('Your logged showers will show up here.')).toBeVisible();
  await expectNoSeriousA11yViolations(page);

  // Invalid input is rejected and nothing is logged (PRD-4).
  const duration = page.getByLabel('Shower duration in minutes');
  await duration.fill('0');
  await page.getByRole('button', { name: 'Log shower' }).click();
  await expect(page.getByText('Enter a duration between 1 and 120 minutes.')).toBeVisible();

  // Act: log a 10-minute shower with shampoo.
  await duration.fill('10');
  await page.getByRole('checkbox', { name: 'Shampoo' }).click();
  await page.getByRole('button', { name: 'Log shower' }).click();

  // Assert: the stats and history update without a reload (PRD-4, PRD-5).
  await expect(page.getByText('Shower logged successfully!')).toBeVisible();
  await expect(page.getByLabel('Streak: 1 day')).toBeVisible();
  await expect(page.getByLabel('Score (30 days): 10')).toBeVisible();
  await expect(page.getByLabel('Last shower: Showered today')).toBeVisible();
  await expect(page.getByText('10 min, Shampoo')).toBeVisible();
  await expectNoSeriousA11yViolations(page);
});
