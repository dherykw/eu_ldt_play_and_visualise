// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import {Page} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

export async function checkAccessibility(
    page: Page,
    selector?: string,
    rules?: string[]
) {
    try {
        await page.waitForTimeout(1000);
        let axeBuilder = new AxeBuilder({page})
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag21aaa", "wcag22a", "wcag22aa", "wcag22aaa"]);
        if (selector) {
            axeBuilder = axeBuilder.include(selector);
        }
        if (rules && rules.length > 0) {
            axeBuilder = axeBuilder.withRules(rules);
        }
        const results = await axeBuilder.analyze();
        return results.violations;
    } catch (error) {
        console.error("Accessibility check failed:", error);
        throw error;
    }
}
