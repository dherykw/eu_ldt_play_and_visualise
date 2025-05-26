import { FastifyReply } from "fastify";
import { beforeEach, describe, expect, test, vi } from "vitest";
import {
  insertMunicipalityBBDD,
  listMunicipalities,
  findMunicipalityById,
  deleteMunicipality,
} from '../../../src/services/municipality.service';
import { deleteMunicipalityById, getAllMunicipalities, getMunicipalityById, insertMunicipality } from "../../../src/controllers/municipality.controller";

vi.mock('../../../src/services/municipality.service', () => ({
  insertMunicipalityBBDD: vi.fn(),
  listMunicipalities: vi.fn(),
  findMunicipalityById: vi.fn(),
  deleteMunicipality: vi.fn(),
}));

beforeEach(() => {
    vi.resetAllMocks();
});

describe('municipalityController', () => {
  test('should return the municipality inserted', async () => {
    const requestBody = {
      name: 'Test Municipality',
      region: 'Test Region',
      geographicalBoundary: {
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
      },
      dataSources: ['Source1', 'Source2'],
    };

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    const mockMunicipality = {
      dataValues: {
        id: '1',
        name: 'Test Municipality',
        region: 'Test Region',
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
        dataSources : ['Source1', 'Source2'],
      }
    };

    (insertMunicipalityBBDD as ReturnType<typeof vi.fn>).mockResolvedValue(mockMunicipality);

    await insertMunicipality({ body: requestBody } as any, reply);
    
    expect(reply.status).toHaveBeenCalledWith(201);
    expect(reply.send).toHaveBeenCalledWith({
      success: true,
      data: {
        id: '1',
        name: 'Test Municipality',
        region: 'Test Region',
        geographicalBoundary: {
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
        dataSources: ['Source1', 'Source2'],
      },
    });
  });

  test('should return status 400 when mandatory information is missing', async () => {
    const invalidRequestBody = {
      name: '',
      region: 'Test Region',
      geographicalBoundary: {
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
      },
    };

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await insertMunicipality({ body: invalidRequestBody } as any, reply);

    expect(reply.status).toHaveBeenCalledWith(400);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Mandatory information is missing',
    });
  });

  test('should return status 500 if service insertMunicipality throws error', async () => {
    const requestBody = {
      name: 'Test Municipality',
      region: 'Test Region',
      geographicalBoundary: {
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
      },
      dataSources: ['Source1', 'Source2'],
    };

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    (insertMunicipalityBBDD as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('DB error'));

    await insertMunicipality({ body: requestBody } as any, reply);

    expect(reply.status).toHaveBeenCalledWith(500);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error creating municipality',
      details: 'DB error',
    });
  });

  test('should return all municipalities with status 200', async () => {
    const mockMunicipalities = [
        {
          dataValues: {
            id: '1',
            name: 'Test Municipality1',
            region: 'Test Region1',
            minLatitude: 10,
            minLongitude: 20,
            maxLatitude: 30,
            maxLongitude: 40,
            dataSources: ['Source1'],
          }
        },
        {
          dataValues: {
            id: '2',
            name: 'Test Municipality2',
            region: 'Test Region2',
            minLatitude: 11,
            minLongitude: 21,
            maxLatitude: 31,
            maxLongitude: 41,
            dataSources: ['Source2', 'Source3'],
          }
        },
    ];

    (listMunicipalities as ReturnType<typeof vi.fn>).mockResolvedValue(mockMunicipalities);

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    await getAllMunicipalities({} as any, reply);

    expect(reply.status).toHaveBeenCalledWith(200);
    expect(reply.send).toHaveBeenCalledWith({
      success: true,
      data: mockMunicipalities.map(m => ({
        id: m.dataValues.id,
        name: m.dataValues.name,
        region: m.dataValues.region,
        geographicalBoundary: {
          minLatitude: m.dataValues.minLatitude,
          minLongitude: m.dataValues.minLongitude,
          maxLatitude: m.dataValues.maxLatitude,
          maxLongitude: m.dataValues.maxLongitude,
        },
        dataSources: m.dataValues.dataSources,
      })),
      total: mockMunicipalities.length,
    });
  });

  test('should return status 500 if service findAll throws error', async () => {
    (listMunicipalities as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('DB failure'));

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    await getAllMunicipalities({} as any, reply);

    expect(reply.status).toHaveBeenCalledWith(500);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error fetching municipalities',
      details: 'DB failure',
    });
  });

  test('should return municipality with status 200 if found', async () => {
    const mockMunicipality = {
      dataValues: {
        id: '1',
        name: 'Test Municipality',
        region: 'Test Region',
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
        dataSources: ['Source1', 'Source2'],
      },
    };

    const request = {
      params: { id: '1' },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    (findMunicipalityById as ReturnType<typeof vi.fn>).mockResolvedValue(mockMunicipality);

    await getMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(200);
    expect(reply.send).toHaveBeenCalledWith({
      success: true,
      data: {
        id: mockMunicipality.dataValues.id,
        name: mockMunicipality.dataValues.name,
        region: mockMunicipality.dataValues.region,
        geographicalBoundary: {
          minLatitude: mockMunicipality.dataValues.minLatitude,
          minLongitude: mockMunicipality.dataValues.minLongitude,
          maxLatitude: mockMunicipality.dataValues.maxLatitude,
          maxLongitude: mockMunicipality.dataValues.maxLongitude,
        },
        dataSources: mockMunicipality.dataValues.dataSources,
      },
    });
  });

  test('should return 400 if no id param', async () => {
    const request = {
      params: {},
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    await getMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(400);
    expect(reply.send).toHaveBeenCalledWith({ error: 'ID is required' });
  });

  test('should return 404 if municipality not found', async () => {

    const request = {
      params: { id: 'notfound' },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    (findMunicipalityById as ReturnType<typeof vi.fn>).mockResolvedValue(null);

    await getMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(404);
    expect(reply.send).toHaveBeenCalledWith({ error: 'Municipality not found' });
  });

  test('should return 500 if service findById throws error', async () => {
    const request = {
      params: { id: '1' },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    (findMunicipalityById as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('DB error'));

    await getMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(500);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error fetching municipality',
      details: 'DB error',
    });
  });

  test('should return status 204 if delete the municipality', async () => {
    const mockMunicipality = {
      dataValues: {
        id: '1',
        name: 'Test Municipality',
        region: 'Test Region',
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
        dataSources: ['Source1', 'Source2'],
      },
    };

    const request = {
      params: { id: '1' },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    (deleteMunicipality as ReturnType<typeof vi.fn>).mockResolvedValue(mockMunicipality);

    await deleteMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(204);
  });

  test('should return 400 if service deleteMunicipalityById not have id param', async () => {
    const request = {
      params: {},
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    await deleteMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(400);
    expect(reply.send).toHaveBeenCalledWith({ error: 'ID is required' });
  });

  test('should return 500 if service deleteMunicipalityById throws error', async () => {
    const request = {
      params: { id: '1' },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    (deleteMunicipality as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('DB error'));

    await deleteMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(500);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error deleting municipality',
      details: 'DB error',
    });
  });
});