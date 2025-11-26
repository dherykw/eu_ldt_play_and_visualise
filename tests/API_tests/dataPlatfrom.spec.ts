// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import {test, expect} from '@playwright/test';
import {newApiContext} from './utils/apiClient';
import {validateSchema} from "../contract/schemaValidation";

const dataPlatformUrl = 'https://dpl-int.ldttoolbox.app/api/v1/entities?type=NoiseLevelObserved'
const dataSchema = {
    "type": "array",
    "items": {
        "type": "object",
        "properties": {
            "id": {
                "type": "string",
                "pattern": "^urn:ngsi-ld:"
            },
            "type": {
                "type": "string",
                "enum": ["NoiseLevelObserved"]
            },
            "LAeq": {
                "type": "object",
                "properties": {
                    "type": {
                        "type": "string",
                        "enum": ["Property"]
                    },
                    "value": {
                        "type": "string"
                    },
                    "observedAt": {
                        "type": "string"
                    },
                    "unitCode": {
                        "type": "string"
                    }
                },
                "required": ["type", "value"],
                "additionalProperties": false
            },
            "LAmax": {
                "type": "object",
                "properties": {
                    "type": {
                        "type": "string",
                        "enum": ["Property"]
                    },
                    "value": {
                        "type": "string"
                    },
                    "observedAt": {
                        "type": "string"
                    },
                    "unitCode": {
                        "type": "string"
                    }
                },
                "required": ["type", "value"],
                "additionalProperties": false
            },
            "name": {
                "type": "object",
                "properties": {
                    "type": {
                        "type": "string",
                        "enum": ["Property"]
                    },
                    "value": {
                        "type": "string"
                    }
                },
                "required": ["type", "value"],
                "additionalProperties": false
            },
            "location": {
                "type": "object",
                "properties": {
                    "type": {
                        "type": "string",
                        "enum": ["GeoProperty"]
                    },
                    "value": {
                        "type": "object",
                        "properties": {
                            "type": {
                                "type": "string",
                                "enum": ["Point"]
                            },
                            "coordinates": {
                                "type": "array",
                                "items": {
                                    "type": "number"
                                },
                                "minItems": 2,
                                "maxItems": 2
                            }
                        },
                        "required": ["type", "coordinates"],
                        "additionalProperties": false
                    }
                },
                "required": ["type", "value"],
                "additionalProperties": false
            },
            "@context": {
                "type": "array",
                "items": {
                    "type": "string"
                }
            }
        },
        "required": ["id", "type", "LAeq", "LAmax", "name", "location", "@context"],
        "additionalProperties": false
    }
}

test.describe('Check Data Platform Response', () => {
    test('Get Data', async () => {
        const api = await newApiContext();

        const getByName = await api.get(dataPlatformUrl);
        expect([200]).toContain(getByName.status());
        const getData = await getByName.json()
        const schemaError = validateSchema(getData, dataSchema);
        expect(schemaError)
            .toBeUndefined();


    });
});
