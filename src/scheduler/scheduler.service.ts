import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { IntegrationService } from '../integration/integration.service';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);
  private isProcessing = false;

  constructor(
    private readonly configService: ConfigService,
    private readonly integrationService: IntegrationService,
  ) {}

  /**
   * Cron job que se ejecuta cada 30 segundos
   * Patrón cron: star/30 * * * * * (cada 30 segundos)
   */
  @Cron('*/30 * * * * *', {
    name: 'pool-sync-job',
  })
  async handleCronJob() {
    const cronEnabled = this.configService.get<string>('CRON_ENABLED') === 'true';

    if (!cronEnabled) {
      this.logger.verbose('Cron job deshabilitado (CRON_ENABLED=false)');
      return;
    }

    // Evitar ejecuciones concurrentes
    if (this.isProcessing) {
      this.logger.warn('⏳ Proceso anterior aún en ejecución, saltando esta iteración');
      return;
    }

    try {
      this.isProcessing = true;
      this.logger.log('🕒 Iniciando cron job de sincronización...');

      // Obtener pools a procesar desde configuración
      const poolsToProcess = this.getPoolsToProcess();

      if (poolsToProcess.length === 0) {
        this.logger.warn('No hay pools configurados para procesar');
        return;
      }

      // Procesar pools en paralelo
      const results = await Promise.allSettled(
        poolsToProcess.map(poolConfig => this.processPool(poolConfig)),
      );

      // Resumen de resultados
      this.logResults(results, poolsToProcess);

    } catch (error) {
      this.logger.error(`Error en cron job: ${error.message}`, error.stack);
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Obtiene la lista de pools a procesar desde la configuración
   */
  private getPoolsToProcess(): Array<{ type: 'fha' | 'hipoteca', customObjectId: string }> {
    const pools: Array<{ type: 'fha' | 'hipoteca', customObjectId: string }> = [];

    const fhaEnabled = this.configService.get<string>('CRON_POOL_FHA_ENABLED') === 'true';
    const hipotecaEnabled = this.configService.get<string>('CRON_POOL_HIPOTECA_ENABLED') === 'true';

    if (fhaEnabled) {
      const customObjectId = this.configService.get<string>('ELOQUA_CUSTOM_OBJECT_FHA');
      if (customObjectId) {
        pools.push({ type: 'fha', customObjectId });
      }
    }

    if (hipotecaEnabled) {
      const customObjectId = this.configService.get<string>('ELOQUA_CUSTOM_OBJECT_HIPOTECA');
      if (customObjectId) {
        pools.push({ type: 'hipoteca', customObjectId });
      }
    }

    return pools;
  }

  /**
   * Procesa un pool individual
   */
  private async processPool(poolConfig: { type: 'fha' | 'hipoteca', customObjectId: string }) {
    const { type, customObjectId } = poolConfig;

    this.logger.log(`📊 Procesando pool ${type.toUpperCase()}...`);

    try {
      const result = await this.integrationService.processPoolToEloqua(type, customObjectId);

      this.logger.log(
        `✅ ${type.toUpperCase()} completado: ${result.recordsProcessed} registros procesados (${result.syncStatus?.status})`,
      );

      return result;
    } catch (error) {
      this.logger.error(
        `❌ Error procesando ${type.toUpperCase()}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Registra un resumen de los resultados
   */
  private logResults(
    results: PromiseSettledResult<any>[],
    poolsToProcess: Array<{ type: string, customObjectId: string }>,
  ) {
    const successful = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;

    this.logger.log(`\n${'='.repeat(50)}`);
    this.logger.log(`📊 Resumen de Cron Job:`);
    this.logger.log(`   Total pools procesados: ${results.length}`);
    this.logger.log(`   ✅ Exitosos: ${successful}`);
    this.logger.log(`   ❌ Fallidos: ${failed}`);

    results.forEach((result, index) => {
      const poolType = poolsToProcess[index].type;
      if (result.status === 'fulfilled') {
        const data = result.value;
        this.logger.log(
          `   • ${poolType.toUpperCase()}: ${data.recordsProcessed} registros (${data.syncStatus?.status})`,
        );
      } else {
        this.logger.error(`   • ${poolType.toUpperCase()}: Error - ${result.reason.message}`);
      }
    });

    this.logger.log(`${'='.repeat(50)}\n`);
  }

  /**
   * Método para ejecutar manualmente el cron job (útil para testing)
   */
  async runManually() {
    this.logger.log('🚀 Ejecutando cron job manualmente...');
    await this.handleCronJob();
  }
}
