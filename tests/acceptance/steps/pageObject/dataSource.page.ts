import { Locator, Page, expect } from "@playwright/test";
import { CommonPage } from "./common.page";

export interface DataSourceConfiguration {
  Name: string;
  "Source Configuration Type": string;
  "Source Configuration Url": string;
  "Security Configuration Type": string;
  "Auth Server": string;
  "Client ID": string;
  "Client Secret": string;
}

export class DataSourcePage extends CommonPage {
  readonly dataSourceForm: Locator;
  readonly dataSourceName: Locator;
  readonly dataSourceType: Locator;
  readonly securityConfiguration: Locator;
  readonly securityConfigurationType: Locator;
  readonly securityConfigurationServer: Locator;
  readonly securityConfigurationClientId: Locator;
  readonly clearButton: (label: string) => Locator;

  constructor(page: Page) {
    super(page);
    this.dataSourceForm = page.getByTestId("data-source-form");
    this.dataSourceName = page.getByLabel("Name");
    this.dataSourceType = page.getByLabel("Type");
    this.securityConfiguration = page.getByText("Security Configuration");
    this.securityConfigurationType = this.page.getByRole("combobox", { name: "Security Type" });
    this.securityConfigurationServer = this.securityConfiguration.getByLabel("Server");
    this.securityConfigurationClientId = this.securityConfiguration.getByLabel("Client ID");
    this.clearButton = (label: string) => this.page.getByRole('region').filter({ hasText: new RegExp(label) }).getByLabel('Clear')

  }

  async dataSourcePageDisplayed() {
    await expect(this.dataSourceForm)
      .toBeVisible();
  }

  async fillDataSourceDetails(name: string, type: string, sourceUrl: string) {
    await this.page.getByRole("textbox", { name: "Name" })
      .fill(name);
    if (type !== "") {
      await this.page.getByRole("combobox", { name: "Source Type" })
        .click();
      await this.page.getByRole("option", { name: type })
        .click();
    } else {
      await this.page.getByRole("combobox", { name: "Source Type" })
        .focus();
      if (await this.clearButton("Source Type").isVisible()) {
        await this.clearButton("Source Type").click();
      }
    }
    await this.page.getByRole("textbox", { name: "Source URL" })
      .fill(sourceUrl);
  }

  async fillSecurityConfigurationDetails(type: string, server: string, clientId: string, clientSecret: string) {
    if (type !== "") {
      await this.securityConfigurationType.click();
      await this.page.getByRole("option", { name: type })
        .click();
    } else {
      await this.page.getByRole("combobox", { name: "Security Type" })
        .focus();
      if (await this.clearButton("Security Type").isVisible()) {
        await this.clearButton("Security Type").click();
      }
    }
    await this.page.getByRole("textbox", { name: "Auth Server" })
      .fill(server);
    await this.page.getByRole("textbox", { name: "Client ID" })
      .fill(clientId);
    await this.page.getByRole("textbox", { name: "Client Secret" })
      .fill(clientSecret);
    await this.page.getByRole("textbox", { name: "Client Secret" }).press("Tab");
  }

  async fillDataSourceForm(data: DataSourceConfiguration) {
    await this.fillDataSourceDetails(data.Name, data["Source Configuration Type"], data["Source Configuration Url"]);
    await this.fillSecurityConfigurationDetails(data["Security Configuration Type"], data["Auth Server"], data["Client ID"], data["Client Secret"]);
  }

  async verifyDataSourceInList(name: string, visible: boolean = true) {
    if (visible) {
      await expect(this.page.getByRole("gridcell", { name })
        .first())
        .toBeVisible();
    } else {
      await expect(this.page.getByRole("gridcell", { name })
        .first())
        .not
        .toBeVisible();
    }
  }

  async openMoreDataSource(name: string) {
    await this.page.getByRole("row")
      .filter({ hasText: name })
      .first()
      .locator("[id^=\"long-button-\"]")
      .click();
  }

  async dataSourceInList(name: string, visible: boolean = true) {
    if (visible) {
      await expect(this.page.getByRole("row")
        .filter({ hasText: name }))
        .toBeVisible();
    } else {
      await expect(this.page.getByRole("row")
        .filter({ hasText: name }))
        .not
        .toBeVisible();
    }
  }
}
