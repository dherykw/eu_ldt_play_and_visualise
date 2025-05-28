import {createBdd} from 'playwright-bdd';
import {CommonPage} from "./pageObject/common.page";

const {Given, When, Then} = createBdd();


Given('I am redirected to error page', async ({page}) => {
    const common = new CommonPage(page);
    await common.errorPageDisplayed()
});

Then('no permission error appear', async ({}) => {
//TODO add step implementation
    expect(false).toBeTruthy();
});

When('I click {string} button', async ({page}, name: string) => {
    await page.getByRole('button', {name}).click();
});


Then('{string} message is( not) displayed', async ({}, arg: string) => {
    // Step: Then "A new Data Source has been added as an asset" message is displayed
    // From: tests/acceptance/features/data_source-create.feature:15:5
});


Then('error message {string} appear', async ({}, arg: string) => {
    // Step: Then error message "" appear
    // From: tests/acceptance/features/data_source-create.feature:39:5
});


Then('warning message {string} appear', async ({}, arg: string) => {
    // Step: Then warning message "The Data Source already exists." appear
    // From: tests/acceptance/features/data_source-create.feature:65:5
});

When('I filled required fields for data source except {string}', async ({}, arg: string) => {
    // Step: When I filled required fields for data source except ""
    // From: tests/acceptance/features/data_source-create.feature:37:5
});

Then('new {string} data source is not displayed in list', async ({}, arg: string) => {
    // Step: And new "EU LDT Data Platform" data source is not displayed in list
    // From: tests/acceptance/features/data_source-create.feature:79:5
});

Then('I can see delete dialog', async ({}) => {
    // Step: Then I can see delete dialog
    // From: tests/acceptance/features/data_source-delete.feature:12:5
});
