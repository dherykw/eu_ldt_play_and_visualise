// import { DataItem } from '../pages/Plots/utils/shared';
// import { IApiService } from '../services/api';

// export default async function fetchLayersData(
//   apiService: IApiService,
//   dataLayerId: string,
// ): Promise<{
//     data: DataItem[] | null;
//     properties: string[];
//     errors: string[];
//   }> {
//   try {
//     const response = await apiService.request<{
//       data: DataItem[] | null;
//       properties: string[];
//       errors?: string[];
//     }>(`dataLayers/${dataLayerId}/updateLayer?type=plot`, 'GET');

//     const { data, properties, errors = [] } = response;
//     return { data, properties, errors };
//   } catch (error: unknown) {
//     return {
//       data: null,
//       properties: [],
//       errors: error instanceof Error ? [error.message] : ['Unknown error'],
//     };
//   }
// }

import { DataItem } from '../pages/Plots/utils/shared';
import { IApiService } from '../services/api';

interface FetchLayersDataResponse {
  data: DataItem[] | null;
  properties: string[];
  errors: string[];
}

export default async function fetchLayersData(
  apiService: IApiService,
  dataLayerId: string,
): Promise<FetchLayersDataResponse> {
  try {
    const response = await apiService.request<{
      data: DataItem[] | null;
      properties: string[];
      errors?: string[];
    }>(`dataLayers/${dataLayerId}/updateLayer?type=plot`, 'GET');

    const { data, properties, errors = [] } = response;
    return { data, properties, errors };
  } catch (error: unknown) {
    return {
      data: null,
      properties: [],
      errors: error instanceof Error ? [error.message] : ['Unknown error'],
    };
  }
}
