// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Elena Mengual Mesa
 */
import i18n from 'i18next';
import HttpApi from 'i18next-http-backend';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import i18nConfig from './config';

const setupI18n = i18n.use(HttpApi).use(LanguageDetector).use(initReactI18next).init(i18nConfig);

export default setupI18n;
