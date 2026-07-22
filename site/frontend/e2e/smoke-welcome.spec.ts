import { expect, test, type APIRequestContext } from "@playwright/test";

const API_BASE = (
  process.env.PLAYWRIGHT_API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://127.0.0.1:8000"
).replace(/\/$/, "");

const STAFF_USER = process.env.E2E_STAFF_USER ?? "staff";
const STAFF_PASSWORD = process.env.E2E_STAFF_PASSWORD ?? "SvaStaff_2026!";
const E2E_SANDBOX_CLIENT_ID =
  process.env.E2E_SANDBOX_CLIENT_ID ??
  "e2000003-0001-4001-8001-000000000003";

type AdminClient = {
  id: string;
  user_count?: number;
  linked_usernames?: string | null;
};

async function staffHeaders(
  request: APIRequestContext,
  staffToken: string,
): Promise<Record<string, string>> {
  return {
    Authorization: `Bearer ${staffToken}`,
    "X-Request-ID": crypto.randomUUID(),
  };
}

/** Освобождает seed-контрагента e2e-sandbox для повторных прогонов. */
async function ensureSandboxClientFree(
  request: APIRequestContext,
  staffToken: string,
): Promise<string> {
  const headers = await staffHeaders(request, staffToken);
  const clientsRes = await request.get(
    `${API_BASE}/api/v1/admin/clients?q=e2e-sandbox`,
    { headers },
  );
  expect(clientsRes.ok()).toBeTruthy();
  const clients = (await clientsRes.json()) as AdminClient[];
  const sandbox =
    clients.find((c) => c.id === E2E_SANDBOX_CLIENT_ID) ?? clients[0];
  test.skip(!sandbox?.id, "e2e sandbox client not seeded");

  if ((sandbox.user_count ?? 0) > 0 && sandbox.linked_usernames?.trim()) {
    const linkedName = sandbox.linked_usernames.split(",")[0]?.trim();
    if (linkedName) {
      const usersRes = await request.get(
        `${API_BASE}/api/v1/admin/users?q=${encodeURIComponent(linkedName)}`,
        { headers },
      );
      expect(usersRes.ok()).toBeTruthy();
      const users = (await usersRes.json()) as { id: string; username: string }[];
      const linkedUser = users.find((u) => u.username === linkedName);
      if (linkedUser) {
        const unlinkRes = await request.delete(
          `${API_BASE}/api/v1/admin/users/${linkedUser.id}/clients/${sandbox.id}`,
          { headers },
        );
        expect(unlinkRes.ok()).toBeTruthy();
      }
    }
  }

  return sandbox.id;
}

test.describe("Smoke: welcome first login", () => {
  test("staff issues code → welcome → catalog", async ({ page, request }) => {
    const loginRes = await request.post(`${API_BASE}/api/v1/auth/login`, {
      data: { username: STAFF_USER, password: STAFF_PASSWORD },
      headers: { "X-Request-ID": crypto.randomUUID() },
    });
    test.skip(!loginRes.ok(), "staff user not seeded");
    const { access_token: staffToken } = await loginRes.json();
    const headers = await staffHeaders(request, staffToken);

    const clientId = await ensureSandboxClientFree(request, staffToken);

    const username = `e2e_${Date.now().toString(36)}`;
    const createRes = await request.post(`${API_BASE}/api/v1/admin/users`, {
      data: {
        username,
        full_name: "E2E Welcome User",
        email: `${username}@example.local`,
        is_approved: true,
        client_id: clientId,
      },
      headers,
    });
    expect(createRes.ok()).toBeTruthy();
    const created = await createRes.json();
    const userId = created.id as string;

    const codeRes = await request.post(
      `${API_BASE}/api/v1/admin/users/${userId}/access-code`,
      {
        data: { purpose: "first_access" },
        headers,
      },
    );
    expect(codeRes.ok()).toBeTruthy();
    const { access_code: code } = await codeRes.json();

    await page.goto(`/welcome?code=${encodeURIComponent(code)}`);
    await expect(page.getByTestId("welcome-clients")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("welcome-password")).toBeVisible();

    const cookieAccept = page.getByRole("button", { name: "Принять" });
    if (await cookieAccept.isVisible()) {
      await cookieAccept.click();
    }

    await page.getByTestId("welcome-password").fill("E2eWelcome_2026!");
    await page.locator("#new-password2").fill("E2eWelcome_2026!");
    await page
      .getByRole("checkbox", {
        name: /Согласен с политикой ПДн/,
      })
      .check();
    await page.getByTestId("welcome-submit").click();

    await expect(page).toHaveURL(/\/catalog/, { timeout: 30_000 });
  });
});
