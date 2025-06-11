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

  async fillMunicipalityForm(name:string,) {
    await this.page.getByRole("textbox", { name: "Name" }).fill(name);
  }

  async fillMunicipalityFormWithoutField(emptyFieldName:string,) {
    await this.page.getByRole("textbox", { name: "Name" }).fill('xxxxxxx');
    await this.page.getByRole("textbox", { name: emptyFieldName }).fill('');
  }

  async fillMunicipalityFormWithInvalidFieldValue(invalidFieldName:string,) {
    await this.page.getByRole("textbox", { name: "Name" }).fill('xxxxxxx');
    await this.page.getByRole("textbox", { name: invalidFieldName }).fill('');
  }
}
