import { Page } from "@playwright/test";
import axios from "axios";

const baseurl = process.env.API_URL;
const dataPaths = ["api/dataSources"];

export async function blockResponses(page: Page, url: string | RegExp) {
  await page.route(url, route => {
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

export async function serverIsUnreachable(page: Page) {
  const pageUrl = page.url();
  const index = pageUrl.indexOf("code_challenge_method=S256") - 3;
  const updatedPage = pageUrl.slice(0, index) + "AA" + pageUrl.slice(index + 2);
  await page.goto(updatedPage);
}

export async function cleanup() {
  for (const path of dataPaths) {
    const usedUrl = baseurl + path;
    const getResponse = await axios.get(usedUrl);
    const listOfDS = getResponse.data.map(item => {
      if (item.name.startsWith("AT_")) {
        return item.id;
      }
    })
      .filter(id => id !== undefined);
    if (listOfDS.length > 0) {
      console.log("Cleaning up: " + path);
    }
    for (const element of listOfDS) {
      await axios.delete(usedUrl + "/" + element);
    }
  }
}
