import * as tv4 from 'tv4';

export function validateSchema(data: any, schema: any) {
    const result = tv4.validateMultiple(data, schema, true, true);
    if (!result.valid) {
        const errors: string[] = [];
        result.errors.forEach((errorLine: any) => {
            errors.push(`Path: ${errorLine.dataPath} => ${errorLine.message}`)
        })
        return 'Schema validation failed \n' + errors.join('\n');
    }
}