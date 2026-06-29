import { expect, test } from "@playwright/test";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

test.describe("SSR-01: catalog", () => {
  test("guest catalog HTML contains product grid without client JS", async ({
    request,
  }) => {
    const apiRes = await request.get(`${API_URL}/api/v1/catalog?scope=in_stock&limit=1`);
    expect(apiRes.ok()).toBeTruthy();
    const apiBody = (await apiRes.json()) as { items?: { name?: string }[] };
    const sampleName = apiBody.items?.[0]?.name;
    expect(sampleName).toBeTruthy();

    const pageRes = await request.get("/catalog");
    expect(pageRes.ok()).toBeTruthy();
    const html = await pageRes.text();
    expect(html).toContain('data-testid="catalog-grid"');
    expect(html).toContain(sampleName!);
  });
});
