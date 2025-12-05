// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import Ajv from 'ajv';

export function validateSchema(data: any, schema: any) {
    const ajv = new Ajv({ allErrors: true });
    const validate = ajv.compile(schema);
    const valid = validate(data);

    if (!valid) {
        const errors: string[] = [];
        validate.errors?.forEach((errorLine) => {
            const path = errorLine.instancePath || '';
            errors.push(`Path: ${path} => ${errorLine.message}`);
        });
        return 'Schema validation failed \n' + errors.join('\n');
    }
}
