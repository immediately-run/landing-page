// The brand fonts, as the page of the sandbox has them (`/fonts/brand.css` there). `vite preview`
// has no such page, and in a system font the text has other widths than a visitor sees.
import type { Page, Route } from "@playwright/test";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const SHEETS = [
  "@fontsource-variable/gabarito/index.css",
  "@fontsource-variable/public-sans/index.css",
  "@fontsource/space-mono/400.css",
  "@fontsource/space-mono/700.css",
].map((sheet) => createRequire(import.meta.url).resolve(sheet));

/** Answers a request for one of the fonts, or returns false. */
export const fulfillBrandFont = async (
  route: Route,
  { pathname }: URL,
): Promise<boolean> => {
  if (pathname === "/fonts/brand.css") {
    const css = SHEETS.map((sheet) => fs.readFileSync(sheet, "utf8")).join("\n");
    await route.fulfill({
      contentType: "text/css",
      body: css.replaceAll(" Variable'", "'"),
    });
    return true;
  }
  const file = /^\/fonts\/files\/([\w-]+\.woff2)$/.exec(pathname)?.[1];
  const found = SHEETS.map((sheet) =>
    path.join(path.dirname(sheet), "files", file ?? ""),
  ).find((candidate) => file && fs.existsSync(candidate));
  if (!found) return false;
  await route.fulfill({ contentType: "font/woff2", path: found });
  return true;
};

/** Links the fonts in the open page, and waits until the ones that it draws are there. */
export const linkBrandFonts = async (page: Page): Promise<void> => {
  await page.addStyleTag({ url: "/fonts/brand.css" });
  const { drawn, failed } = await page.evaluate(async () => {
    await document.fonts.ready;
    const faces = [...document.fonts];
    return {
      drawn: faces.some((face) => face.status === "loaded"),
      failed: [...new Set(faces
        .filter((face) => face.status === "error")
        .map((face) => face.family))],
    };
  });
  if (failed.length > 0) {
    throw new Error(`brand fonts failed to load: ${failed.join(", ")}`);
  }
  if (!drawn) throw new Error("the page draws none of the brand fonts");
};
