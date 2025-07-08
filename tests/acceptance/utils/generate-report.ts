import * as multiReporter from "multiple-cucumber-html-reporter";
import * as path from "path";
import * as fs from "fs";
import * as os from "os";
import { glob } from "glob";
import { fileURLToPath } from "url";
import { dirname } from "path";

// @ts-ignore
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const generateMultiReport = () => {
  const jsonDir = path.join(__dirname, "../../../frontend/reports", "acceptance", "**", "json");
  const jsonFiles = glob.sync(path.join(jsonDir, "*.json"));
  for (const jsonFile of jsonFiles) {
    const content = fs.readFileSync(jsonFile, "utf-8");
    let browserName = path.basename(path.dirname(path.dirname(jsonFile)));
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
    jsonDir: "reports/acceptance",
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
  fs.mkdirSync(reportsDir, { recursive: true });
}

generateMultiReport();
