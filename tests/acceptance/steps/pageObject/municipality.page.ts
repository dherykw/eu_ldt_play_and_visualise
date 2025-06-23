import { Locator, Page, expect } from "@playwright/test";
import { CommonPage } from "./common.page";

export class MunicipalityPage extends CommonPage {
  private municipalityForm: Locator;

  constructor(page: Page) {
    super(page);
    this.municipalityForm = page.getByTestId("municipality-form");
  }

  async municipalityFormDisplayed() {
    await expect(this.municipalityForm)
      .toBeVisible();
  }

  async fillMunicipalityForm(name: string) {
    await this.page.getByRole("textbox", { name: "Name" })
      .fill(name);
    await this.page.getByRole("textbox", { name: "Region" })
      .fill("AT_test");
    await this.page.getByRole("combobox", { name: "Data Sources" })
      .fill("AT_test");
  }

  async fillMunicipalityFormWithoutField(emptyFieldName: string) {
    await this.fillMunicipalityForm("AT_testName");
    if (emptyFieldName === "Data Sources") {
      await this.page.getByRole("combobox", { name: "Data Sources" })
        .clear();
    } else if (emptyFieldName.includes("Min") || emptyFieldName.includes("Max")) {
      await this.page.getByRole("spinbutton", { name: emptyFieldName })
        .fill("");
    } else {
      await this.page.getByRole("textbox", { name: emptyFieldName })
        .clear();
    }
  }

  async fillMunicipalityFormWithInvalidFieldValue(invalidFieldName: string) {
    await this.page.getByRole("textbox", { name: "Name" })
      .fill("xxxxxxx");
    await this.page.getByRole("textbox", { name: invalidFieldName })
      .fill("");
  }
}
