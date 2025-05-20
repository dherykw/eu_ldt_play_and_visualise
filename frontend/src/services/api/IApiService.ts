export interface GetAllParams {
  limit?: number;
}

export interface GetAllResponse<T> {
  total: number;
  data: T[];
}

export interface IApiService {
  getAll<T>(resourceName: string, params?: GetAllParams): Promise<GetAllResponse<T>>;
}
