import { Given, When, Then, Before } from "../support/hooks";
import { MunicipalityPage } from "./pageObject/municipality.page";

let municipalityPage: MunicipalityPage;

Before(async ({ page }) => {
  municipalityPage = new MunicipalityPage(page);
});
