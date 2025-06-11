import { Locator, Page, expect } from "@playwright/test";

type AlertType = "success" | "error" | "warning" | "info";

export class CommonPage {
  readonly page: Page;
  readonly button: (name: string) => Locator;
  readonly errorCode: Locator;
  readonly menuLocator: Locator;
  readonly userMenuLocator: Locator;
  readonly logoutDialog: Locator;
  readonly sidebarLocator: Locator;
  readonly alertLocator: (type: AlertType) => Locator;
  readonly errorLocator: Locator;
  readonly dialogLocator: Locator;
  readonly toolbar: Locator;

  constructor(page: Page) {
    this.page = page;
    this.button = (name: string) => page.getByRole("button", { name });
    this.errorCode = page.getByText(/Error Code:/);
    this.menuLocator = page.getByRole("menu");
    this.toolbar = page.getByTestId("toolbar");
    this.userMenuLocator = this.toolbar.getByTestId("account-button");
    this.logoutDialog = page.getByRole("dialog");
    this.sidebarLocator = page.locator(".sidebar");
    this.alertLocator = (type: string) => page.getByTestId(`pv-snackbar-${type}`);
    this.dialogLocator = page.getByRole("dialog");
  }

  async clickButton(name: string) {
    await this.button(name)
      .click();
  }

  async clickMenuItem(name: string) {
    await this.page.getByRole("menuitem", { name })
      .click();
  }

  async errorPageDisplayed() {
    await expect(this.errorCode)
      .toBeVisible();
  }

  async openUserMenu() {
    await this.userMenuLocator.click();
    await expect(this.menuLocator)
      .toBeVisible();
  }

  async logoutDialogDisplayed() {
    await expect(this.logoutDialog)
      .toBeVisible();
    await expect(this.logoutDialog.getByRole("heading"))
      .toContainText("Log out");
  }

  async sidebarNavigateTo(name: string) {
    await this.sidebarLocator.getByRole("link", { name })
      .click();
  }

  async errorMessageUnderFieldAppear(message: string) {
    await expect(this.page.getByText(message)).toBeVisible();
  }

  async alertDisplayed(type: AlertType, message: string, visible: boolean = true) {
    if (visible) {
      await expect(this.alertLocator(type))
        .toBeVisible();
      await expect(this.alertLocator(type))
        .toContainText(message);
    } else {
      await expect(this.alertLocator(type))
        .not
        .toBeVisible();
    }
  }
  async verifyItemIsInList(name: string) {
    await expect(this.page.getByRole("gridcell", { name })
      .first())
      .toBeVisible();
  }

  async dialogDisplayed(message: string, visible: boolean = true) {
    if (visible) {
      await expect(this.dialogLocator)
        .toBeVisible();
      await expect(this.dialogLocator)
        .toContainText(message);
    } else {
      await expect(this.dialogLocator)
        .not
        .toBeVisible();
    }
  }

  async openMoreInTable(name: string) {
    await this.page.getByRole("row")
      .filter({ hasText: name })
      .first()
      .getByTestId("MoreVertIcon")
      .click();
  }

  async nameInList(name: string, visible: boolean = true) {
    if (visible) {
      await expect(this.page.getByRole("row")
        .filter({ hasText: name }))
        .toBeVisible();
    }else{
      await expect(this.page.getByRole("row")
        .filter({ hasText: name }))
        .not.toBeVisible();
    }
  }
}
