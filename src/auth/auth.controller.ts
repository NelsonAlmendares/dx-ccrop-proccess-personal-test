import { Controller, Get, Logger } from '@nestjs/common';
import { AuthService, OAuthTokenResponse } from './auth.service';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private readonly authService: AuthService) {}

  /**
   * Endpoint para obtener un token OAuth
   * @returns Promise con la respuesta del token OAuth
   */
  @Get('token')
  async getToken(): Promise<OAuthTokenResponse> {
    this.logger.log('Solicitando token OAuth desde endpoint');
    return await this.authService.getToken();
  }
}
