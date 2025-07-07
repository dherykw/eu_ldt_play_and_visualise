import { Locator, Page, expect } from "@playwright/test";
import { CommonPage } from "./common.page";
import { validateSchema } from "../../../contract/schemaValidation";
import * as fs from "fs";
import { fileURLToPath } from "url";
import { dirname } from "path";

// @ts-ignore
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export class LoginPage extends CommonPage {
  readonly usernameLocator: Locator;
  readonly passwordLocator: Locator;
  readonly errorMessageLocator: Locator;
  readonly playAndVisualizeLinkLocator: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameLocator = page.locator("#username-label");
    this.passwordLocator = page.getByRole("textbox", { name: "password" });
    this.errorMessageLocator = page.locator("#username-error");
    this.playAndVisualizeLinkLocator = page.getByRole("link", { name: "Play & Visualize" });

  }

  async loginPageDisplayed() {
    await expect(this.usernameLocator)
      .toBeVisible();
    await expect(this.passwordLocator)
      .toBeVisible();
  }

  async fillLoginDetails(username: string) {
    await this.usernameLocator.fill(username);
    const userPassword = process.env[username.toUpperCase()] || "InvalidPassword";
    await this.passwordLocator.fill(userPassword);
  }

  async errorMessageDisplayed(errorMessage: string) {
    await expect(this.errorMessageLocator)
      .toContainText(errorMessage);
  }

  async loginWithSchemaValidation() {
    const requestPromise = this.page.waitForRequest(request =>
      request.url()
        .includes("realms/LDT/login-actions/") &&
      request.method() === "POST"
    );
    const loginSchema = JSON.parse(fs.readFileSync(__dirname + "/../../../contract/schemas/login.json", "utf8"));
    await this.button("Sign In")
      .click();
    const request = await requestPromise;
    const loginData = await request.postDataJSON();
    const schemaError = validateSchema(loginData, loginSchema);
    expect(schemaError)
      .toBeUndefined();
  }

  async verifyUserIsLoggedIn(login: boolean, titleName?: string) {
    if (login) {
      await expect(this.logoIconLocator)
        .toBeVisible();
      await expect(this.playAndVisualizeLinkLocator)
        .toBeVisible();
    } else {
      await expect(this.logoIconLocator)
        .not
        .toBeVisible();
      await expect(this.playAndVisualizeLinkLocator)
        .not
        .toBeVisible();
    }
    if (titleName) {
      await this.verifyTitlePage(titleName);
    }
  }

}
