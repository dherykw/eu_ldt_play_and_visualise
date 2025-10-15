import {When, Then, Before} from "../support/hooks";
import {checkAccessibility} from "../support/checkAccessibility";
import {DataTable} from "playwright-bdd";
import {expect} from "@playwright/test";
import {blockResponses, updateResponse} from "../support/commonFunctions";
import {PlotsPage} from "./pageObject/plots.page";


let plotsPage: PlotsPage

Before(async ({page}) => {
    plotsPage = new PlotsPage(page);
});


Then('a form to add a new plot is displayed', async ({page, $tags}) => {
    await expect(plotsPage.plotsForm).toBeVisible()
    if ($tags.includes("@axe")) {
        await page.waitForLoadState('networkidle')
        // await page.waitForTimeout(500)
        const violations = await checkAccessibility(page);
        expect.soft(violations)
            .toHaveLength(0);
    }
});
