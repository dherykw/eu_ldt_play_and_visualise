import { describe, expect, test, vi } from "vitest";
import { deleteMunicipality, findMunicipalityById, insertMunicipalityBBDD, listMunicipalities } from "../../../src/services/municipality.service";
import { Municipality } from '../../../src/models/municipality.model';
import { DataSource } from '../../../src/models/dataSource.model';
import { Op } from "sequelize";

describe('municipalityService', () => {
  test('insertMunicipalityBBDD should create municipality and link datasources', async () => {
    const mockMunicipality = {
      id: '1',
      name: 'Test Municipality',
      region: 'Test Region',
      minLatitude: 10,
      minLongitude: 20,
      maxLatitude: 30,
      maxLongitude: 40,
      dataSources: ['Source1', 'Source2'],
    };

    const mockMunicipalityInstance = {
      setDatasources: vi.fn().mockResolvedValue(undefined),
      reload: vi.fn().mockResolvedValue({
        id: '1',
        name: 'Test Municipality',
        region: 'Test Region',
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
        dataSources: [{ id: 'Source1' }, { id: 'Source2' }],
      }),
    };

    vi.spyOn(Municipality, 'create').mockResolvedValue(mockMunicipalityInstance as any);

    vi.spyOn(DataSource, 'findAll').mockResolvedValue([{ id: 'Source1' }, { id: 'Source2' }] as any);

    const result = await insertMunicipalityBBDD(mockMunicipality);

    expect(Municipality.create).toHaveBeenCalledWith({
      name: 'Test Municipality',
      region: 'Test Region',
      minLatitude: 10,
      minLongitude: 20,
      maxLatitude: 30,
      maxLongitude: 40,
    });

    expect(DataSource.findAll).toHaveBeenCalledWith({
      where: { id: { [Op.in]: ['Source1', 'Source2'] } },
    });

    expect(mockMunicipalityInstance.setDatasources).toHaveBeenCalledWith([{ id: 'Source1' }, { id: 'Source2' }]);
    expect(mockMunicipalityInstance.reload).toHaveBeenCalled();

    expect(result).toEqual({
      id: '1',
      name: 'Test Municipality',
      region: 'Test Region',
      minLatitude: 10,
      minLongitude: 20,
      maxLatitude: 30,
      maxLongitude: 40,
      dataSources: [{ id: 'Source1' }, { id: 'Source2' }],
    });
  });

  test('listMunicipalities should return list of municipalities', async () => {
    const mockMunicipalities = [
      { id: '1', name: 'Test Municipality1' },
      { id: '2', name: 'Test Municipality2' },
    ];

    vi.spyOn(Municipality, 'findAll').mockResolvedValue(mockMunicipalities as any);

    const params = [];

    const result = await listMunicipalities(params);

    expect(Municipality.findAll).toHaveBeenCalled();
    expect(result).toEqual(mockMunicipalities);
  });

  test('listMunicipalities should return filtered list of municipalities', async () => {
    const mockMunicipalities = [
      { id: '1', name: 'Test Municipality1' },
    ];

    vi.spyOn(Municipality, 'getAttributes').mockReturnValue({
      name: { type: { constructor: { name: 'STRING' } } },
    } as any);

    const filters = [
      {
        field: 'name',
        op: 'lk',
        value: 'Test',
      },
    ];

    const expectedWhere = {
      name: {
        [Op.like]: '%Test%',
      },
    };

    const findAllSpy = vi
      .spyOn(Municipality, 'findAll')
      .mockResolvedValue(mockMunicipalities as any);

    const result = await listMunicipalities(filters);

    expect(findAllSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expectedWhere,
      })
    );

    expect(result).toEqual(mockMunicipalities);
  });

  test('findMunicipalityById should return municipality if found', async () => {
    const mockMunicipality = { id: '1', name: 'Test Municipality' };

    vi.spyOn(Municipality, 'findByPk').mockResolvedValue(mockMunicipality as any);

    const result = await findMunicipalityById('1');

    expect(Municipality.findByPk).toHaveBeenCalledWith('1', {
      include: [{ model: DataSource}],
    });
    expect(result).toEqual(mockMunicipality);
  });

  test('findMunicipalityById should return null if not found', async () => {
    vi.spyOn(Municipality, 'findByPk').mockResolvedValue(null);

    const result = await findMunicipalityById('unknown');

    expect(result).toBeNull();
  });

  test('deleteMunicipality should delete the municipality', async () => {
    const mockId = '1';

    vi.spyOn(Municipality, 'destroy').mockResolvedValue(1);

    await deleteMunicipality(mockId);

    expect(Municipality.destroy).toHaveBeenCalledTimes(1);
    expect(Municipality.destroy).toHaveBeenCalledWith({
      where: { id: mockId },
    });
  });
});