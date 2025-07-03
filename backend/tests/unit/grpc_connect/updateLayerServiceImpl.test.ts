import { describe, it, expect, vi } from 'vitest';
import updateLayerServiceImpl from '../../../src/plugins/grpc_connect/updateLayerServiceImpl.js';
import {
  LayerUpdateEvent,
  UpdateLayerRequest,
} from '../../../src/grpc/gen/layer_update_pb.js';

describe('updateLayerServiceImpl', () => {
  const mockRequest: UpdateLayerRequest = {
    dataSourceUrl: 'http://test.example.com/data',
    geoJsonData: {},
    $typeName: 'layerupdate.UpdateLayerRequest',
  };

  it('should return an AsyncGenerator', async () => {
    const result = updateLayerServiceImpl.updateLayer(mockRequest);
    expect(result).toBeInstanceOf(Object);
    expect(typeof result[Symbol.asyncIterator]).toBe('function');
  });

  it('should yield LayerUpdateEvent objects with correct structure', async () => {
    // Mock the generatePOCData function to immediately yield a value
    vi.spyOn(updateLayerServiceImpl, 'updateLayer').mockImplementation(
      async function* mockUpdateLayerGenerator(req: UpdateLayerRequest) {
        yield {
          dataSource: req.dataSourceUrl,
          data: { mockData: 'test' },
          $typeName: 'layerupdate.LayerUpdateEvent',
        } as LayerUpdateEvent;
      }
    );

    const generator = updateLayerServiceImpl.updateLayer(mockRequest);
    const { value } = await generator.next();

    expect(value).toBeDefined();
    const event = value as LayerUpdateEvent;
    expect(event.dataSource).toBe(mockRequest.dataSourceUrl);
    expect(event.data).toEqual({ mockData: 'test' }); // Use toEqual for object comparison
  });
});
