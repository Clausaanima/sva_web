import { expect, test } from "@playwright/test";

const DEMO_USER = process.env.E2E_DEMO_USER ?? "demo";
const DEMO_PASSWORD = process.env.E2E_DEMO_PASSWORD ?? "SvaDemo_2026!";

test.describe("Smoke: preorder transit", () => {
  test("login → transit catalog → cart → preorder checkout", async ({ page }) => {
    await page.goto("/login");
    await page.getByTestId("login-username").fill(DEMO_USER);
    await page.getByTestId("login-password").fill(DEMO_PASSWORD);
    await page.getByTestId("login-submit").click();
    await expect(page).toHaveURL(/\/catalog/, { timeout: 30_000 });

    await page.goto("/transit");
    await expect(page.getByTestId("catalog-search-input")).toBeVisible({
      timeout: 30_000,
    });

    const addButton = page.getByTestId("catalog-add").first();
    await expect(addButton).toBeVisible({ timeout: 30_000 });
    await addButton.click();

    await page.goto("/cart/transit");
    await expect(page.getByTestId("cart-line").first()).toBeVisible();

    await page.getByTestId("cart-checkout-transit").first().click();
    await expect(page).toHaveURL(/\/checkout.*scope=transit/);

    await page.getByTestId("checkout-date-preset").first().click();
    await page.getByTestId("checkout-slot-second_half").check();

    const address = page.locator("#delivery-address");
    if ((await address.inputValue()).trim().length < 5) {
      await address.fill("Moscow, preorder smoke address 1");
    }

    await page.getByTestId("checkout-submit").click();
    await expect(page.getByTestId("checkout-success")).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByText("Предзаказ")).toBeVisible();
  });
});
