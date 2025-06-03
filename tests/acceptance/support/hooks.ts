import { createBdd } from "playwright-bdd";
import { cleanup } from "./commonFunctions";

export const { Given, When, Then, AfterWorker, Before } = createBdd();

AfterWorker(async ({}) => {
  await cleanup()
});
