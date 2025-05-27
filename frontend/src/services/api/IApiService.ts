export interface GetAllParams {
  limit?: number;
}

export interface GetAllResponse<T> {
  total: number;
  data: T[];
}

export interface ErrorType {
  code: string;
  message: string;
}

export class CustomError extends Error implements ErrorType {
  code: string;

  message: string;

  constructor(message: string, code: string) {
    super(message);
    this.code = code;
    this.message = message;
  }
}

export interface IApiService {
  getAll<T>(resourceName: string, params?: GetAllParams): Promise<GetAllResponse<T>>;
  create<T, R>(resourceName: string, data: T): Promise<R>;
}
