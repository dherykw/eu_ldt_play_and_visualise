import { Page } from "@playwright/test";
import * as fs from "fs";

export async function blockResponses(page: Page, url: string | RegExp) {
  await page.route(url, (route) => {
    route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({
        error: "Internal Server Error",
        message: "Something went wrong",
        statusCode: 500
      })
    });
  });
}

export async function blockEditing(page: Page, url: string | RegExp) {
  await page.route(url, (route) => {
    if(route.request().method() === "PUT"){
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({
          error: "Internal Server Error",
          message: "Something went wrong",
          statusCode: 500
        })
      });
    } else {
      route.continue();
    }
  });
}

export async function serverIsUnreachable(page: Page) {
  const pageUrl = page.url();
  const index = pageUrl.indexOf("code_challenge_method=S256") - 3;
  const updatedPage = pageUrl.slice(0, index) + "AA" + pageUrl.slice(index + 2);
  await page.goto(updatedPage);
}

export function isAuthStateFresh(filePath: string, maxAgeMinutes: number): boolean {
  try {
    if (!fs.existsSync(filePath)) {
      return false;
    }
    const stats = fs.statSync(filePath);
    const fileAgeMinutes = (Date.now() - stats.mtime.getTime()) / 1000 / 60;
    return fileAgeMinutes < maxAgeMinutes;
  } catch (error) {
    console.warn(`Error checking auth state file: ${error.message}`);
    return false;
  }
}

export function toCamelCase(str: string): string {
  return str
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase())
    .replace(/^[A-Z]/, firstChar => firstChar.toLowerCase());
}

