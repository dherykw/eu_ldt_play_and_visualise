// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import * as multiReporter from "multiple-cucumber-html-reporter";
import * as path from "path";
import * as fs from "fs";
import * as os from "os";
import {glob} from "glob";
import {fileURLToPath} from "url";
import {dirname} from "path";

// @ts-ignore
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const generateMultiReport = () => {
    const jsonDir = path.join(__dirname, `${__dirname}/reports`);
    const jsonFiles = glob.sync(path.join(jsonDir, "*.json"));
    console.log(jsonFiles);
    for (const jsonFile of jsonFiles) {
        const content = fs.readFileSync(jsonFile, "utf-8");
        let browserName = jsonFile.replace(`${__dirname}/reports/acceptance-report-`, '').replace('-desktop.json', '');
        // special to multiple-cucumber-html-reporter "needed" to get data for each browser
        if (browserName == "msedge") {
            browserName = "edge";
        }
        if (browserName == "opera") {
            browserName = "opera";
        }
        if (browserName == "chromium") {
            browserName = "chrome";
        }
        if (browserName == "webkit") {
            browserName = "safari";
        }
        const metadata = {
            browser: {
                name: browserName
            },
            device: "Local Test Machine",
            platform: {
                name: os.platform(),
                version: os.release()
            }
        };
        const cucumberJSON = JSON.parse(content);
        cucumberJSON.forEach(feature => {
            feature.metadata = metadata;
        });
        fs.writeFileSync(jsonFile, JSON.stringify(cucumberJSON, null, 2));
    }
    const metadata = {
        browser: {
            name: "multiple"
        },
        device: "Local Test Machine",
        platform: {
            name: os.platform(),
            version: os.release()
        }
    };

    const currentDate = (new Date()).toISOString();
    const options = {
        jsonDir: "reports",
        files: jsonFiles,
        reportPath: path.join("reports", "acceptance", `master-report-${currentDate}`),
        displayReportTime: true,
        displayDuration: true,
        openReportInBrowser: true,
        metadata: metadata,
        reportName: "Master Report"

    };

    multiReporter.generate(options);
};

const reportsDir = path.join(process.cwd(), "reports", "acceptance");
if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, {recursive: true});
}

generateMultiReport();
