import { Controller, Get, Logger, Post } from '@nestjs/common';
import {
  EloquaService,
  CreateCustomObjectResult,
  CustomObjectDefinition,
} from './eloqua.service';

@Controller('eloqua')
export class EloquaController {
  private readonly logger = new Logger(EloquaController.name);

  constructor(private readonly eloquaService: EloquaService) {}

  /**
   * Crea el custom object de FHA en Oracle Eloqua
   * @returns Promise con el resultado de la creación
   */
  @Post('custom-object/fha')
  async createFhaCustomObject(): Promise<CreateCustomObjectResult> {
    this.logger.log('Endpoint: Creando custom object FHA en Eloqua');
    return await this.eloquaService.createCustomObjectForPool('fha');
  }

  /**
   * Crea el custom object de Hipoteca en Oracle Eloqua
   * @returns Promise con el resultado de la creación
   */
  @Post('custom-object/hipoteca')
  async createHipotecaCustomObject(): Promise<CreateCustomObjectResult> {
    this.logger.log('Endpoint: Creando custom object Hipoteca en Eloqua');
    return await this.eloquaService.createCustomObjectForPool('hipoteca');
  }

  /**
   * Crea ambos custom objects (FHA e Hipoteca) en Oracle Eloqua
   * @returns Promise con los resultados de ambas creaciones
   */
  @Post('custom-object/all')
  async createAllCustomObjects(): Promise<{
    fha: CreateCustomObjectResult;
    hipoteca: CreateCustomObjectResult;
  }> {
    this.logger.log('Endpoint: Creando todos los custom objects en Eloqua');
    return await this.eloquaService.createAllCustomObjects();
  }

  /**
   * Obtiene la definición del custom object de FHA sin crearlo
   * @returns Definición del custom object
   */
  @Get('definition/fha')
  getFhaDefinition(): CustomObjectDefinition {
    this.logger.log('Endpoint: Obteniendo definición de FHA');
    return this.eloquaService.loadCustomObjectDefinition('fha');
  }

  /**
   * Obtiene la definición del custom object de Hipoteca sin crearlo
   * @returns Definición del custom object
   */
  @Get('definition/hipoteca')
  getHipotecaDefinition(): CustomObjectDefinition {
    this.logger.log('Endpoint: Obteniendo definición de Hipoteca');
    return this.eloquaService.loadCustomObjectDefinition('hipoteca');
  }
}
