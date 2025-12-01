// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import {test, expect} from '@playwright/test';
import {newApiContext} from './utils/apiClient';
import {validateSchema} from "../contract/schemaValidation";

const usedUrl = 'https://ucs-int.ldttoolbox.app/api/v1/experiment-executions/874e725b-236e-4159-888c-c7b41f68ed53'
const dataSchema = {
    "type": "object",
    "properties": {
        "id": {
            "type": "string",
            "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
        },
        "scenarioId": {
            "type": "string",
            "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
        },
        "experimentId": {
            "type": "string",
            "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
        },
        "experimentVersion": {
            "type": "integer",
            "minimum": 1
        },
        "dataSources": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "id": {
                        "type": "string",
                        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
                    },
                    "name": {
                        "type": "string"
                    },
                    "externalId": {
                        "type": "string"
                    },
                    "connectorType": {
                        "type": "string"
                    },
                    "scope": {
                        "type": "string"
                    },
                    "type": {
                        "type": "string"
                    },
                    "dataType": {
                        "type": "string"
                    },
                    "scenarioId": {
                        "type": "string",
                        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
                    },
                    "version": {
                        "type": "integer",
                        "minimum": 1
                    },
                    "status": {
                        "type": "string"
                    },
                    "author": {
                        "type": "string",
                    },
                    "authorGroup": {
                        "type": ["string", "null"]
                    },
                    "trinoSchema": {
                        "type": ["string", "null"]
                    },
                    "trinoCatalog": {
                        "type": ["string", "null"]
                    },
                    "trinoQuery": {
                        "type": ["string", "null"]
                    },
                    "createdAt": {
                        "type": "string",
                        "pattern": "^\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])T(?:[01]\\d|2[0-3]):[0-5]\\d:[0-5]\\d\\.\\d{3}Z$"
                    },
                    "updatedAt": {
                        "type": "string",
                        "pattern": "^\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])T(?:[01]\\d|2[0-3]):[0-5]\\d:[0-5]\\d\\.\\d{3}Z$"
                    },
                    "scenario_id": {
                        "type": "string",
                        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
                    }
                },
                "required": [
                    "id",
                    "name",
                    "externalId",
                    "connectorType",
                    "scope",
                    "type",
                    "dataType",
                    "scenarioId",
                    "version",
                    "status",
                    "author",
                    "createdAt",
                    "updatedAt",
                    "scenario_id"
                ],
                "additionalProperties": false
            }
        },
        "dataModel": {
            "type": "object",
            "properties": {
                "id": {
                    "type": "string",
                    "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
                },
                "name": {
                    "type": "string"
                },
                "namespace": {
                    "type": "string"
                },
                "input": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "name": {
                                "type": "string"
                            },
                            "shape": {
                                "type": "array",
                                "items": {
                                    "type": "integer"
                                }
                            },
                            "datatype": {
                                "type": "string"
                            }
                        },
                        "required": ["name", "shape", "datatype"],
                        "additionalProperties": false
                    }
                },
                "output": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "name": {
                                "type": "string"
                            },
                            "shape": {
                                "type": "array",
                                "items": {
                                    "type": "integer"
                                }
                            },
                            "datatype": {
                                "type": "string"
                            }
                        },
                        "required": ["name", "shape", "datatype"],
                        "additionalProperties": false
                    }
                },
                "version": {
                    "type": "integer",
                    "minimum": 1
                },
                "status": {
                    "type": "string"
                },
                "author": {
                    "type": "string",

                },
                "authorGroup": {
                    "type": ["string", "null"]
                },
                "inferenceUrl": {
                    "type": "string",
                },
                "scenarioId": {
                    "type": "string",
                    "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
                },
                "createdAt": {
                    "type": "string",
                    "pattern": "^\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])T(?:[01]\\d|2[0-3]):[0-5]\\d:[0-5]\\d\\.\\d{3}Z$"
                },
                "updatedAt": {
                    "type": "string",
                    "pattern": "^\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])T(?:[01]\\d|2[0-3]):[0-5]\\d:[0-5]\\d\\.\\d{3}Z$"
                },
                "scenario_id": {
                    "type": "string",
                    "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
                }
            },
            "required": [
                "id",
                "name",
                "namespace",
                "input",
                "output",
                "version",
                "status",
                "author",
                "inferenceUrl",
                "scenarioId",
                "createdAt",
                "updatedAt",
                "scenario_id"
            ],
            "additionalProperties": false
        },
        "inferenceRequest": {
            "type": ["object", "null"]
        },
        "inferenceResponse": {
            "type": ["object", "null"],
            "properties": {
                "id": {
                    "type": "string"
                },
                "model_name": {
                    "type": "string"
                },
                "outputs": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "name": {
                                "type": "string"
                            },
                            "datatype": {
                                "type": "string"
                            },
                            "shape": {
                                "type": "array",
                                "items": {
                                    "type": "integer"
                                }
                            },
                            "data": {
                                "type": "array",
                                "items": {
                                    "type": "string"
                                }
                            },
                            "parameters": {
                                "type": "object",
                                "properties": {
                                    "content_type": {
                                        "type": "string"
                                    }
                                },
                                "additionalProperties": true
                            }
                        },
                        "required": ["name", "datatype", "shape", "data"],
                        "additionalProperties": false
                    }
                }
            },
            "required": ["id", "model_name", "outputs"],
            "additionalProperties": false
        },
        "status": {
            "type": "string"
        },
        "errorMessage": {
            "type": ["string", "null"]
        },
        "createdAt": {
            "type": "string",

            "pattern": "^\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])T(?:[01]\\d|2[0-3]):[0-5]\\d:[0-5]\\d\\.\\d{3}Z$"
        },
        "updatedAt": {
            "type": "string",
            "pattern": "^\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])T(?:[01]\\d|2[0-3]):[0-5]\\d:[0-5]\\d\\.\\d{3}Z$"
        }
    },
    "required": [
        "id",
        "scenarioId",
        "experimentId",
        "experimentVersion",
        "dataSources",
        "dataModel",
        "status",
        "createdAt",
        "updatedAt"
    ],
    "additionalProperties": false
}

test.describe('Check Use Case & Scenario', () => {
    test('Get Data', async () => {
        const api = await newApiContext();
        const apiResponse = await api.get(usedUrl);
        expect([200]).toContain(apiResponse.status());
        const getData = await apiResponse.json()
        const schemaError = validateSchema(getData, dataSchema);
        expect(schemaError)
            .toBeUndefined();
    });
});
