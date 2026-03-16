// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import {When, Then, Before, Given} from "../support/hooks";
import {FilterPage} from "./pageObject/filter.page";

let filterPage: FilterPage;

Before(async ({page}) => {
    filterPage = new FilterPage(page);
});

When("I open the filter panel", async ({}) => {
    await filterPage.openFilterPanel();
});

When("I filter by {string} with {string}", async ({}, field: string, value: string) => {
    await filterPage.setFilterField(field, value);
});

When("I select filter {string} with {string}", async ({}, field: string, value: string) => {
    await filterPage.selectFilterField(field, value);
});

When("I apply the filters", async ({}) => {
    await filterPage.applyFiltersClick();
});

When("I clear all filters", async ({}) => {
    await filterPage.clearFiltersClick();
});

Then("at least {int} records are displayed in list", async ({}, count: number) => {
    await filterPage.verifyMinimumRecordsInList(count);
});

Then("applied filter {string} with {string} is visible", async ({}, field: string, value: string) => {
    await filterPage.verifyAppliedFilter(field, value);
});

Then("applied filter {string} with {string} is not visible", async ({}, field: string, value: string) => {
    await filterPage.verifyAppliedFilterNotVisible(field, value);
});

Then("all displayed records show {string} in column {string}", async ({}, expectedValue: string, columnName: string) => {
    await filterPage.verifyAllRecordsShowValueInColumn(expectedValue, columnName);
});

Given("I switch to list view", async ({}) => {
    await filterPage.switchToListView();
});
