import { Controller, Post, Body, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IntegrationService, ProcessResult } from './integration.service';

export interface ProcessPoolRequest {
  customObjectId: string;
}

export interface ProcessAllRequest {
  fhaCustomObjectId: string;
  hipotecaCustomObjectId: string;
}

export interface ProcessAllResponse {
  fha: ProcessResult | { error: string };
  hipoteca: ProcessResult | { error: string };
}

@Controller('integration')
export class IntegrationController {
  private readonly logger = new Logger(IntegrationController.name);

  constructor(
    private readonly integrationService: IntegrationService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Procesa el pool de FHA y lo carga a Eloqua
   */
  @Post('process/fha')
  async processFHA(
    @Body('customObjectId') customObjectId: string,
  ): Promise<ProcessResult> {
    this.logger.log(`Procesando FHA pool para Custom Object ${customObjectId}`);
    return await this.integrationService.processPoolToEloqua('fha', customObjectId);
  }

  /**
   * Procesa el pool de Hipoteca y lo carga a Eloqua
   */
  @Post('process/hipoteca')
  async processHipoteca(
    @Body('customObjectId') customObjectId: string,
  ): Promise<ProcessResult> {
    this.logger.log(`Procesando Hipoteca pool para Custom Object ${customObjectId}`);
    return await this.integrationService.processPoolToEloqua('hipoteca', customObjectId);
  }

  /**
   * Procesa ambos pools (FHA e Hipoteca) en paralelo
   */
  @Post('process/all')
  async processAll(
    @Body('fhaCustomObjectId') fhaCustomObjectId: string,
    @Body('hipotecaCustomObjectId') hipotecaCustomObjectId: string,
  ): Promise<ProcessAllResponse> {
    this.logger.log('Procesando todos los pools (FHA + Hipoteca)');

    const results = await Promise.allSettled([
      this.integrationService.processPoolToEloqua('fha', fhaCustomObjectId),
      this.integrationService.processPoolToEloqua('hipoteca', hipotecaCustomObjectId),
    ]);

    return {
      fha: results[0].status === 'fulfilled'
        ? results[0].value
        : { error: results[0].reason.message },
      hipoteca: results[1].status === 'fulfilled'
        ? results[1].value
        : { error: results[1].reason.message },
    };
  }

  /**
   * ⚡ ENDPOINT SIMPLE: Carga FHA automáticamente
   * Ejecuta todo el proceso:
   * 1. Descarga pool de APEX
   * 2. Crea definición de importación en Eloqua
   * 3. Sube datos a staging
   * 4. Inicia y monitorea sincronización
   * 5. Actualiza estado a 1 si es exitoso
   */
  @Post('load/fha')
  async loadFHA(): Promise<ProcessResult> {
    const customObjectId = this.configService.get<string>('ELOQUA_CUSTOM_OBJECT_FHA');

    if (!customObjectId) {
      throw new Error('ELOQUA_CUSTOM_OBJECT_FHA no configurado en .env');
    }

    this.logger.log(`🚀 Cargando FHA pool -> Custom Object ${customObjectId}`);
    return await this.integrationService.processPoolToEloqua('fha', customObjectId);
  }

  /**
   * ⚡ ENDPOINT SIMPLE: Carga Hipoteca automáticamente
   * Ejecuta todo el proceso:
   * 1. Descarga pool de APEX
   * 2. Crea definición de importación en Eloqua
   * 3. Sube datos a staging
   * 4. Inicia y monitorea sincronización
   * 5. Actualiza estado a 1 si es exitoso
   */
  @Post('load/hipoteca')
  async loadHipoteca(): Promise<ProcessResult> {
    const customObjectId = this.configService.get<string>('ELOQUA_CUSTOM_OBJECT_HIPOTECA');

    if (!customObjectId) {
      throw new Error('ELOQUA_CUSTOM_OBJECT_HIPOTECA no configurado en .env');
    }

    this.logger.log(`🚀 Cargando Hipoteca pool -> Custom Object ${customObjectId}`);
    return await this.integrationService.processPoolToEloqua('hipoteca', customObjectId);
  }

  /**
   * ⚡ ENDPOINT SIMPLE: Carga ambos pools automáticamente
   * Ejecuta todo el proceso para FHA e Hipoteca en paralelo
   */
  @Post('load/all')
  async loadAll(): Promise<ProcessAllResponse> {
    const fhaCustomObjectId = this.configService.get<string>('ELOQUA_CUSTOM_OBJECT_FHA');
    const hipotecaCustomObjectId = this.configService.get<string>('ELOQUA_CUSTOM_OBJECT_HIPOTECA');

    if (!fhaCustomObjectId || !hipotecaCustomObjectId) {
      throw new Error('Custom Object IDs no configurados en .env');
    }

    this.logger.log(`🚀 Cargando todos los pools (FHA: ${fhaCustomObjectId}, Hipoteca: ${hipotecaCustomObjectId})`);

    const results = await Promise.allSettled([
      this.integrationService.processPoolToEloqua('fha', fhaCustomObjectId),
      this.integrationService.processPoolToEloqua('hipoteca', hipotecaCustomObjectId),
    ]);

    return {
      fha: results[0].status === 'fulfilled'
        ? results[0].value
        : { error: results[0].reason.message },
      hipoteca: results[1].status === 'fulfilled'
        ? results[1].value
        : { error: results[1].reason.message },
    };
  }
}
