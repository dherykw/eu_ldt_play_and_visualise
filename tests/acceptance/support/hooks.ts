import { createBdd } from "playwright-bdd";

export const { Given, When, Then, AfterAll, Before } = createBdd();

AfterAll(async ({}) => {

});
