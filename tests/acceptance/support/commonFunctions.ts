// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import {Page, Locator, expect} from "@playwright/test";
import * as fs from "fs";
import {fileURLToPath} from "url";
import {dirname} from "path";
// @ts-ignore
import RandExp from "randexp";
import pixelmatch from 'pixelmatch';
import {PNG} from 'pngjs';
import {checkAccessibility} from "./checkAccessibility";

// @ts-ignore
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export async function blockResponses(page: Page, url: string | RegExp) {
    await page.route(url, (route) => {
        route.fulfill({
            status: 500,
            contentType: "application/json",
            body: JSON.stringify({
                error: "Internal Server Error",
                message: "Something went wrong",
                // statusCode: 500
            })
        });
    });
}
export async function abortResponses(page: Page, url: string | RegExp) {
    await page.route(url, (route) => {
        route.abort()
    });
}

export async function blockEditing(page: Page, url: string | RegExp, method: string = "PUT") {
    await page.route(url, (route) => {
        if (route.request().method() === method) {
            route.fulfill({
                status: 500,
                contentType: "application/json",
                body: JSON.stringify({
                    error: "Internal Server Error",
                    message: "Something went wrong",
                    statusCode: 500
                })
            });
        } else {
            route.continue();
        }
    });
}


export function isAuthStateFresh(filePath: string, maxAgeMinutes: number): boolean {
    try {
        if (!fs.existsSync(filePath)) {
            return false;
        }
        const stats = fs.statSync(filePath);
        const fileAgeMinutes = (Date.now() - stats.mtime.getTime()) / 1000 / 60;
        return fileAgeMinutes < maxAgeMinutes;
    } catch (error) {
        console.warn(`Error checking auth state file: ${error.message}`);
        return false;
    }
}

export function toCamelCase(str: string): string {
    return str
        .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase())
        .replace(/^[A-Z]/, firstChar => firstChar.toLowerCase());
}

export async function mockGetTools(page: Page, withTool: boolean) {
    let mockObject: any = false
    if (withTool) {
        mockObject = JSON.parse(fs.readFileSync(__dirname + "/getTools-response.json", "utf8"));
    }
    await page.route(/api\/getTools/, async (route) => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(mockObject)
        });
    });
}

export async function mockPolicy(page: Page) {
    await page.route(/api\/cookies\/cookiePolicy/, route => {
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
                    "message": "Cookie policy retrieved successfully",
                    "data": {
                        "user_id": "7400ddd7-a76d-479a-804e-af46cd2a3d54",
                        "cookie_id": [],
                        "acceptance_datetime": "2025-05-20T12:33:38.077Z",
                        "id": "a4c0ce87-c915-4e89-8c77-1e9edcc31418"
                    }
                }
            )
        });
    });
}

function generateStringFromRegex(regex: RegExp): string {
    const randExp = new RandExp(regex);
    return randExp.gen();
}

export function createRegexString(obj: any) {
    const updatedObj = {...obj};

    Object.entries(obj).forEach(([key, value]) => {
        if (typeof value === 'string' && value.startsWith('REGEX-')) {
            const newValue = value.replace('REGEX-', '');
            updatedObj[key] = generateStringFromRegex(new RegExp(newValue));
        }
    });
    return updatedObj;
}

export async function updateResponse(page: Page, url: string | RegExp, responseObject: any) {
    await page.route(url, (route) => {
        route.fulfill(responseObject);
    });
}

export async function draggingItems({page, fromLocator, toLocator}: {
    page: Page,
    fromLocator: Locator,
    toLocator: Locator
}) {
    const box = await toLocator.boundingBox();
    await fromLocator.hover();
    await page.mouse.down();
    await page.mouse.move(box.x + 20, box.y - 20, {steps: 2})
    await page.waitForTimeout(100)
    await page.mouse.up();
    await page.waitForTimeout(2000)
    await page.waitForLoadState('networkidle');
}

export async function compareImages(image1: any, image2: any, isSame?: boolean, tolerancePixels?: number) {
    const img1 = PNG.sync.read(image1);
    const img2 = PNG.sync.read(image2);
    const {width, height} = img1;
    const diff = new PNG({width, height});
    if (width !== img2.width || height !== img2.height) {
        throw new Error(
            `Images have different dimensions: ${width}x${height} vs ${img2.width}x${img2.height}`
        );
    }

    const pixelDiff = pixelmatch(img1.data, img2.data, diff.data, width, height, {
        threshold: 0.1, // 0-1, lower = more sensitive
        includeAA: false, // Ignore anti-aliasing differences
        alpha: 0.1, // Opacity of original image in diff output
        aaColor: [255, 255, 0], // Color of anti-aliased pixels in diff output
        diffColor: [255, 0, 255], // Color of different pixels in diff output
        diffColorAlt: null, // Alternative color to use for different pixels
    });

    console.log(`Pixel difference count: ${pixelDiff}`);
    const tolerancePixelsValue = tolerancePixels || Math.floor((width * height) * 0.001); // 0.1% tolerance
    if (isSame) {
        expect(pixelDiff).toBeLessThanOrEqual(tolerancePixelsValue);
    } else {
        expect(pixelDiff).toBeGreaterThan(tolerancePixelsValue);
    }

    // Optional: Save diff image for debugging
    if (pixelDiff > 0 && process.env.DEBUG) {
        const diffBuffer = PNG.sync.write(diff);
        const diffFilename = `diff-${Date.now()}.png`;
        fs.writeFileSync(diffFilename, diffBuffer);
    }
}

export async function checkAxeIfTagged(page: Page, opts: {
    tags?: string[];
    browserName?: string;
    waitForNetworkIdle?: boolean;
    force?: boolean
} = {}) {
    const {tags, browserName, waitForNetworkIdle, force} = opts;
    if (!force) {
        if (!tags?.includes("@axe")) return;
        if (browserName && browserName !== 'chromium') return;
    }
    if (waitForNetworkIdle) await page.waitForLoadState('networkidle');
    const violations = await checkAccessibility(page);
    expect.soft(violations).toHaveLength(0);
}

export function extractNumbers(str: string): number[] {
    const matches = str.match(/\d+\.?\d*/g);
    return matches ? matches.map(Number) : [];
}
