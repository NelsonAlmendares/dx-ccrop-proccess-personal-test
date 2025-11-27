import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';

export interface OAuthTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Obtiene un token OAuth usando el flujo client_credentials
   * @returns Promise con la respuesta del token OAuth
   * @throws Error si la petición falla
   */
  async getToken(): Promise<OAuthTokenResponse> {
    const baseUrl = this.configService.get<string>('OAUTH_BASE_URL');
    const tokenPath = this.configService.get<string>('OAUTH_TOKEN_PATH');
    const basicAuth = this.configService.get<string>('OAUTH_BASIC_AUTH');
    const grantType = this.configService.get<string>('OAUTH_GRANT_TYPE');
    const scope = this.configService.get<string>('OAUTH_SCOPE');

    const url = `${baseUrl}${tokenPath}`;
    const body = `grant_type=${grantType}&scope=${scope}`;

    const headers = {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${basicAuth}`,
    };

    try {
      this.logger.log('Solicitando token OAuth...');

      const response = await firstValueFrom(
        this.httpService.post<OAuthTokenResponse>(url, body, { headers }),
      );

      this.logger.log('Token OAuth obtenido exitosamente');

      return response.data;
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error(
        `Error al obtener token OAuth: ${axiosError.message}`,
        axiosError.response?.data,
      );
      throw new Error(
        `Failed to obtain OAuth token: ${axiosError.message}`,
      );
    }
  }
}
