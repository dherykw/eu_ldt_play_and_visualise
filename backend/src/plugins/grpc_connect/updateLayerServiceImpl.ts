import {
  UpdateLayerRequest,
  LayerUpdateEvent,
} from '@eu-ldt-play-and-visualize/grpc-client';

// How to test this service from the root of the project using PowerShell
// '{"dataSourceUrl": "http://example.com/data", "geoJsonData": {}}' | npx buf curl --schema backend/grpc/layer_update.proto --protocol grpcweb --data '@-' http://localhost:3000/api/layerupdate.UpdateLayerService/UpdateLayer

// Returns a mock data object for the POC
function getPOCData(startIndex: number): object {
  const baseDate = new Date();
  baseDate.setMinutes(baseDate.getMinutes() + startIndex * 5); // Increment by 5 minutes per index

  const windDirections = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const windDirectionIndex = Math.floor(startIndex / 5) % windDirections.length; // Change every 5 iterations

  return {
    id: `urn:ngsi-ld:SensorObservation:station001-${startIndex}`,
    type: 'SensorObservation',
    dateObserved: {
      type: 'Property',
      value: baseDate.toISOString(),
    },
    temperature: {
      type: 'Property',
      value: parseFloat((15.2 + (startIndex % 10) * 0.1 - 0.5).toFixed(2)),
      unitCode: 'CEL',
    },
    humidity: {
      type: 'Property',
      value: parseFloat((78.5 + (startIndex % 7) * 0.2 - 0.7).toFixed(2)),
      unitCode: 'P1',
    },
    pressure: {
      type: 'Property',
      value: parseFloat((1012.3 + (startIndex % 5) * 0.3 - 0.6).toFixed(2)),
      unitCode: 'HPA',
    },
    illuminance: {
      type: 'Property',
      value: parseFloat((350 + (startIndex % 12) * 5 - 25).toFixed(2)),
      unitCode: 'LUX',
    },
    precipitation: {
      type: 'Property',
      value: parseFloat(
        Math.max(0.0, 0.0 + (startIndex % 3) * 0.05 - 0.1).toFixed(2)
      ),
      unitCode: 'MMT',
    },
    windSpeed: {
      type: 'Property',
      value: parseFloat((2.3 + (startIndex % 8) * 0.05 - 0.2).toFixed(2)),
      unitCode: 'MTR_PER_SEC',
    },
    windDirection: {
      type: 'Property',
      value: windDirections[windDirectionIndex],
    },
    location: {
      type: 'GeoProperty',
      value: {
        type: 'Point',
        coordinates: [-0.4419, 39.5167], // Static location
      },
    },
  };
}

async function* generatePOCData(
  req: UpdateLayerRequest,
  startIndex: number,
  maxIterations?: number | null
): AsyncGenerator<LayerUpdateEvent> {
  if (
    maxIterations !== undefined &&
    maxIterations !== null &&
    startIndex >= maxIterations
  ) {
    return;
  }

  await new Promise((resolve) => {
    setTimeout(resolve, 1000);
  }); // 1 second delay

  yield {
    dataSource: req.dataSourceUrl,
    data: getPOCData(startIndex),
  } as LayerUpdateEvent;

  yield* generatePOCData(req, startIndex + 1, maxIterations);
}

const updateLayerServiceImpl = {
  async *updateLayer(req: UpdateLayerRequest) {
    yield* generatePOCData(req, 0, null); // Start with index 0 and no max iterations
  },
};

export default updateLayerServiceImpl;
