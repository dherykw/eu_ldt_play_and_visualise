import {Given, When, Then, Before} from "../support/hooks";
import {CommonPage} from "./pageObject/common.page";
import {checkAccessibility} from "../support/checkAccessibility";
import {expect} from "@playwright/test";
import {blockResponses, mockGetTools} from "../support/commonFunctions";

let commonPage: CommonPage;

Before(async ({page}) => {
    commonPage = new CommonPage(page);
});

Given("I am redirected to error page", async ({page, $tags, browser}) => {
    await commonPage.errorPageDisplayed();
    if ($tags.includes("@axe") && browser.browserType().name() === 'chromium') {
        const violations = await checkAccessibility(page);
        expect.soft(violations)
            .toHaveLength(0);
    }
});

Then("no permission error appear", async ({}) => {
    await commonPage.noPermissionAppear()
});

When("I click {string} button", async ({}, name: string) => {
    await commonPage.clickButton(name)
});

Then("{string} message is( not) displayed", async ({page, $tags, $step, browser}, message: string) => {
    await page.waitForLoadState('networkidle')
    if ($step.title.includes("not")) {
        let retry = 0
        while (!await commonPage.alertDialog.isVisible() && retry < 5) {
            await page.waitForTimeout(1000)
            retry++
        }
        await page.waitForLoadState('networkidle')
        await commonPage.alertDisplayed("success", message, false);
    } else {
        await commonPage.alertDisplayed("success", message, true);
    }
    if ($tags.includes("@axe") && browser.browserType().name() === 'chromium') {
        const violations = await checkAccessibility(page);
        expect.soft(violations)
            .toHaveLength(0);
    }
});

Then("error message {string} appear", async ({}, message: string) => {
    await commonPage.alertDisplayed("error", message, true);

});

Then("error message {string} appear for (required )field", async ({page, $tags, browser}, message: string) => {
    await commonPage.errorMessageUnderFieldAppear(message);
    if ($tags.includes("@axe") && browser.browserType().name() === 'chromium') {
        const violations = await checkAccessibility(page);
        expect.soft(violations)
            .toHaveLength(0);
    }
});

Then("warning message {string} appear", async ({}, message: string) => {
    await commonPage.alertDisplayed("warning", message, true);
});

Then("warning dialog {string} appear", async ({}, message: string) => {
    await commonPage.dialogDisplayed(message, true);
});

Then("I can see delete dialog", async ({page, $tags, browser}) => {
    await commonPage.dialogDisplayed("Delete ");
    await commonPage.dialogDisplayed("Are you sure you want to delete this ");
    if ($tags.includes("@axe") && browser.browserType().name() === 'chromium') {
        const violations = await checkAccessibility(page);
        expect.soft(violations)
            .toHaveLength(0);
    }
});

Then('I can see Cancel dialog', async ({}) => {
    await commonPage.dialogDisplayed("Discard changes");
});

Given('I close displayed dialog', async () => {
    await commonPage.closeAlertDialog()
});

Given('Mock response from getTools with (no )applications', async ({page, $step}) => {
    if ($step.title.includes(' no')) {
        await mockGetTools(page, false)
    } else {
        await mockGetTools(page, true)
    }
});

Then('I can see Confirmation dialog', async ({}) => {
    await commonPage.dialogDisplayed("Confirmation");
});


When("I click {string} menu item", async ({}, name: string) => {
    await commonPage.clickMenuItem(name);
});

Given('I open more {string} in table', async ({}, name: string) => {
    await commonPage.openMoreInTable(name)
});

Given('I set filter with {string}', async ({}, name) => {
    await commonPage.setFilterWith(name);
});

Then(/^I can see "([^"]*)" information$/, async ({page}, information: string) => {
    await expect(page.getByText(information)).toBeVisible()
});

Then(/^I can see "([^"]*)" header$/, async ({page}, headerName: string) => {
    await expect(page.getByRole('heading', {name: headerName})).toBeVisible()
});

Then(/^I see button "([^"]*)" is (disabled|enabled)$/, async ({}, buttonName: string, isDiabled: string) => {
    await commonPage.buttonIsDisabled(commonPage.button(buttonName), isDiabled === 'disabled')
});

Given(/^requests for "([^"]*)" are blocked$/, async ({page}, urlAddress: string) => {
    await blockResponses(page, new RegExp(urlAddress, 'i'))
});
Then(/^map error message "([^"]*)" appear$/, async ({page, $tags, browser}, errorText: string) => {
    await expect(page.getByTestId('map-error')).toContainText(errorText)
    if ($tags.includes("@axe") && browser.browserType().name() === 'chromium') {
        const violations = await checkAccessibility(page);
        expect.soft(violations)
            .toHaveLength(0);
    }
});
