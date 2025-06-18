import { Page } from "@playwright/test";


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
