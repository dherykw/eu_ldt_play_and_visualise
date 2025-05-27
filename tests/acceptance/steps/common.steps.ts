import {createBdd} from 'playwright-bdd';
import {CommonPage} from "./pageObject/common.page";

const {Given, When, Then} = createBdd();


Given('I am redirected to error page', async ({page}) => {
    const common = new CommonPage(page);
    await common.errorPageDisplayed()
});
