// sync-i18n-keys.js (Final "Check-Only" version: brief, English, no-write)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// --- CONFIGURATION ---
const CONFIG = {
  localesPath: 'frontend/public/assets/locales',
  mainLanguage: 'en-GB',
  languages: ['de-DE', 'en-GB', 'es-ES', 'fr-FR'],
  keySeparator: '.',
};

// --- WORKAROUND for __dirname ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- HELPER FUNCTION ---
function flattenKeys(obj, prefix = '') {
  const keys = new Set();
  for (const key of Object.keys(obj)) {
    const newKey = prefix ? `${prefix}${CONFIG.keySeparator}${key}` : key;
    if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
      flattenKeys(obj[key], newKey).forEach(k => keys.add(k));
    } else {
      keys.add(newKey);
    }
  }
  return keys;
}

// --- MAIN "CHECK-ONLY" LOGIC ---

try {
  // 1. Load main language
  const mainLangPath = path.resolve(__dirname, CONFIG.localesPath, `${CONFIG.mainLanguage}.json`);
  if (!fs.existsSync(mainLangPath)) {
    console.error(`Error: Main language file not found at ${mainLangPath}`);
    process.exit(1);
  }
  const mainLangContent = JSON.parse(fs.readFileSync(mainLangPath, 'utf-8'));
  const masterKeys = flattenKeys(mainLangContent);

  const errors = [];
  const secondaryLanguages = CONFIG.languages.filter(l => l !== CONFIG.mainLanguage);

  // 2. Iterate and find discrepancies
  for (const lang of secondaryLanguages) {
    const langFilePath = path.resolve(__dirname, CONFIG.localesPath, `${lang}.json`);
    let translations = {};
    if (fs.existsSync(langFilePath)) {
      translations = JSON.parse(fs.readFileSync(langFilePath, 'utf-8'));
    }
    const currentKeys = flattenKeys(translations);
    const missingKeys = [...masterKeys].filter(key => !currentKeys.has(key));
    if (missingKeys.length > 0) {
      errors.push({ lang, missing: missingKeys });
    }
  }

  // 3. Report results and exit
  if (errors.length > 0) {
    console.error('i18n Sync Check Failed: Missing keys found.');
    for (const error of errors) {
      console.error(`\nIn "${error.lang}.json":`);
      error.missing.forEach(key => console.error(`  - ${key}`));
    }
    process.exit(1); // Exits with an error code
  } else {
    console.log('All translation files are in sync.');
  }

} catch (err) {
  console.error('An unexpected error occurred during the check:', err);
  process.exit(1);
}