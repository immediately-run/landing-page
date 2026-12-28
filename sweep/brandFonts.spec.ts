import { expect, test } from "@playwright/test";
import { fulfillBrandFont, linkBrandFonts } from "./brandFonts";

test("the layout sweep names a missing brand font even when another loads", async ({ page }) => {
  await page.route("**/font-check", (route) => route.fulfill({
    contentType: "text/html",
    body: `<!doctype html>
      <p style="font-family: Gabarito">Gabarito sample</p>
      <p style="font-family: 'Public Sans'">Public Sans sample</p>`,
  }));
  await page.route("**/fonts/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname !== "/fonts/files/public-sans-latin-wght-normal.woff2"
      && await fulfillBrandFont(route, url)) return;
    await route.fulfill({ status: 404 });
  });
  await page.goto("/font-check");

  await expect(linkBrandFonts(page)).rejects.toThrow("Public Sans");
  expect(await page.evaluate(() =>
    [...document.fonts].filter((face) => face.status === "loaded").map((face) => face.family),
  )).toContain("Gabarito");
});
