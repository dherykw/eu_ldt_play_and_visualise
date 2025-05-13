export interface AuthProvider {
  getLoginUrl(): Promise<string>;
  exchangeCodeForTokens(code: string): Promise<AuthTokens>;
  //   refreshToken(refreshToken: string): Promise<AuthTokens>;
  logout(idToken: string): Promise<void>;
  getUserInfo(code: any): Promise<any>;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  idToken?: string;
}
