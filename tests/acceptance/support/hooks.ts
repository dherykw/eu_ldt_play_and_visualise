// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import { createBdd } from "playwright-bdd";

export const { Given, When, Then, AfterAll, Before } = createBdd();

AfterAll(async () => {

});
