import { Controller, Get, Logger, Post } from '@nestjs/common';
import { PoolService, ProcessPoolResult, PoolData } from './pool.service';

@Controller('pool')
export class PoolController {
  private readonly logger = new Logger(PoolController.name);

  constructor(private readonly poolService: PoolService) {}

  /**
   * Procesa el pool de FHA: obtiene los datos, extrae IDs y actualiza el estado a 1
   * @returns Promise con el resultado del procesamiento
   */
  @Post('process/fha')
  async processFhaPool(): Promise<ProcessPoolResult> {
    this.logger.log('Endpoint: Procesando pool FHA');
    return await this.poolService.processPool('fha');
  }

  /**
   * Procesa el pool de Hipoteca: obtiene los datos, extrae IDs y actualiza el estado a 1
   * @returns Promise con el resultado del procesamiento
   */
  @Post('process/hipoteca')
  async processHipotecaPool(): Promise<ProcessPoolResult> {
    this.logger.log('Endpoint: Procesando pool Hipoteca');
    return await this.poolService.processPool('hipoteca');
  }

  /**
   * Procesa ambos pools (FHA e Hipoteca) en secuencia
   * @returns Promise con los resultados de ambos procesamientos
   */
  @Post('process/all')
  async processAllPools(): Promise<{
    fha: ProcessPoolResult;
    hipoteca: ProcessPoolResult;
  }> {
    this.logger.log('Endpoint: Procesando todos los pools');

    const fhaResult = await this.poolService.processPool('fha');
    const hipotecaResult = await this.poolService.processPool('hipoteca');

    return {
      fha: fhaResult,
      hipoteca: hipotecaResult,
    };
  }

  /**
   * Obtiene los datos del pool FHA sin procesar
   * @returns Promise con los datos del pool
   */
  @Get('fha')
  async getFhaPool(): Promise<PoolData> {
    this.logger.log('Endpoint: Obteniendo datos del pool FHA');
    return await this.poolService.getPoolData('fha');
  }

  /**
   * Obtiene los datos del pool Hipoteca sin procesar
   * @returns Promise con los datos del pool
   */
  @Get('hipoteca')
  async getHipotecaPool(): Promise<PoolData> {
    this.logger.log('Endpoint: Obteniendo datos del pool Hipoteca');
    return await this.poolService.getPoolData('hipoteca');
  }
}
