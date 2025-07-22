import { FastifySchema } from 'fastify';

// Base schemas for reuse
export const sourceConfigurationSchema = {
  type: 'object',
  required: ['type', 'url'],
  properties: {
    type: {
      type: 'string',
      enum: [
        'EU_LDT_DATA_PLATFORM',
        'EU_LDT_USE_CASES_&_SCENARIOS',
        'EXTERNAL',
      ],
      description: 'Type of the data source',
    },
    url: {
      type: 'string',
      format: 'uri',
      description: 'URL of the data source',
    },
  },
};

export const securityConfigurationSchema = {
  type: 'object',
  required: ['type', 'clientId', 'clientSecret'],
  properties: {
    type: {
      type: 'string',
      enum: ['EU_LDT_IDENTITY_MANAGEMENT', 'EXTERNAL_OAUTH2'],
      description: 'Type of security configuration',
    },
    authServer: {
      type: 'string',
      format: 'uri',
      description: 'URL of the authentication server',
    },
    clientId: {
      type: 'string',
      description: 'Client ID for authentication',
    },
    clientSecret: {
      type: 'string',
      description: 'Client secret for authentication',
    },
  },
};

// Response schemas
export const dataSourceItemSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string' },
    sourceConfiguration: sourceConfigurationSchema,
    securityConfiguration: securityConfigurationSchema,
    municipalities: {
      type: 'array',
      items: { type: 'object' },
    },
    dataLayers: {
      type: 'array',
      items: { type: 'object' },
    },
  },
  required: ['id', 'name'],
};

export const dataSourceTechnicianSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string' },
  },
  required: ['id', 'name'],
};

export const listResponseSchema = {
  type: 'array',
  items: {
    oneOf: [dataSourceItemSchema, dataSourceTechnicianSchema],
  },
};

export const singleResponseSchema = {
  oneOf: [dataSourceItemSchema, dataSourceTechnicianSchema],
};

export const errorResponseSchema = {
  type: 'object',
  properties: {
    error: { type: 'string' },
    details: { type: 'string' },
    message: { type: 'string' },
  },
  required: ['error'],
};

// Main schema
// Schema for delete operation
export const deleteDataSourceSchema = {
  tags: ['DataSources'],
  summary: 'Delete a data source',
  description: 'Deletes a data source by its ID',
  params: {
    type: 'object',
    properties: {
      dataSourceId: { type: 'string', format: 'uuid' },
    },
    required: ['dataSourceId'],
  },
  response: {
    204: {
      type: 'null',
      description: 'Data source deleted successfully',
    },
    400: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
  },
} as const;

export const DataSourceSchema: FastifySchema = {
  tags: ['DataSources'],
  summary: 'Data Source management',
  description: 'Schema for managing data sources',
  body: {
    type: 'object',
    required: ['name', 'sourceConfiguration', 'securityConfiguration'],
    properties: {
      name: {
        type: 'string',
        minLength: 1,
        description: 'Name of the data source',
      },
      sourceConfiguration: sourceConfigurationSchema,
      securityConfiguration: securityConfigurationSchema,
    },
  },
  response: {
    201: singleResponseSchema,
    200: listResponseSchema,
    400: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
  },
};

// Schema for getting a single data source
export const getDataSourceSchema: FastifySchema = {
  tags: ['DataSources'],
  summary: 'Get data source by ID',
  description: 'Returns a single data source by its ID',
  params: {
    type: 'object',
    required: ['dataSourceId'],
    properties: {
      dataSourceId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the data source to retrieve',
      },
    },
  },
  response: {
    200: singleResponseSchema,
    400: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
  },
};

export const getDataSourceByNameSchema: FastifySchema = {
  tags: ['DataSources'],
  summary: 'Get a data source by name',
  description:
    'Returns a specific data source by searching for its name, ignoring case and accents',
  params: {
    type: 'object',
    required: ['name'],
    properties: {
      name: {
        type: 'string',
        minLength: 1,
        description: 'Name of the data source to search for',
      },
    },
  },
  response: {
    200: {
      type: 'array',
      items: singleResponseSchema,
    },
    400: errorResponseSchema,
    500: errorResponseSchema,
  },
};

export const updateDataSourceSchema: FastifySchema = {
  tags: ['DataSources'],
  summary: 'Update a data source',
  description: 'Updates an existing data source by its ID',
  params: {
    type: 'object',
    required: ['dataSourceId'],
    properties: {
      dataSourceId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the data source to update',
      },
    },
  },
  body: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        minLength: 1,
        description: 'Name of the data source',
      },
      sourceConfiguration: sourceConfigurationSchema,
      securityConfiguration: securityConfigurationSchema,
    },
  },
  response: {
    200: singleResponseSchema,
    400: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
  },
};

export const findDataSourceById = {
  tags: ['DataSources'],
  summary: 'Get a data source by ID',
  description: 'Returns a specific data source by its ID',
  params: {
    type: 'object',
    required: ['dataSourceId'],
    properties: {
      dataSourceId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the data source to retrieve',
      },
    },
  },
  response: {
    200: singleResponseSchema,
    400: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
  },
};

export const findAllDataSource = {
  tags: ['DataSources'],
  summary: 'Get all data sources',
  description: 'Returns a list of all data sources',
  params: {
    type: 'object',
    required: [],
    properties: {},
  },
  response: {
    200: {
      type: 'array',
      items: singleResponseSchema,
    },
    400: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
  },
};
