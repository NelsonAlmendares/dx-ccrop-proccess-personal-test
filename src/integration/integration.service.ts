import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { PoolService, PoolType, PoolData } from '../pool/pool.service';
import { AuthService } from '../auth/auth.service';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';

export interface ImportDefinition {
  uri: string;
  name: string;
  [key: string]: any;
}

export interface SyncJob {
  uri: string;
  status: string;
  syncedInstanceUri: string;
  [key: string]: any;
}

export interface SyncStatus {
  uri: string;
  status: string; // 'pending', 'active', 'success', 'warning', 'error'
  totalRecords?: number;
  successfullySyncedRecords?: number;
  failedSyncedRecords?: number;
  [key: string]: any;
}

export interface ProcessResult {
  poolType: PoolType;
  recordsProcessed: number;
  importDefinitionUri: string | null;
  syncJobUri: string | null;
  syncStatus: SyncStatus | null;
}

@Injectable()
export class IntegrationService {
  private readonly logger = new Logger(IntegrationService.name);

  constructor(
    private readonly poolService: PoolService,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
  ) {}

  /**
   * Obtiene los campos del Custom Object de Eloqua usando Bulk API
   */
  async getCustomObjectFields(customObjectId: string): Promise<any> {
    const baseUrl = this.configService.get<string>('ELOQUA_BASE_URL');
    const url = `${baseUrl}/api/bulk/2.0/customObjects/${customObjectId}/fields`;

    const credentials = this.configService.get<string>('ELOQUA_AUTH');

    try {
      this.logger.log(`Obteniendo campos del Custom Object ${customObjectId}`);

      // Debug: mostrar curl equivalente
      this.logger.debug(`curl -X GET '${url}' \\
  -H 'Authorization: Basic ${credentials}'`);

      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: {
            Authorization: `Basic ${credentials}`,
          },
        }),
      );

      return response.data;
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error(
        `Error obteniendo Custom Object: ${axiosError.message}`,
        axiosError.response?.data,
      );
      throw new Error(
        `Failed to get custom object fields: ${axiosError.message}`,
      );
    }
  }

  /**
   * Paso 1: Crear definición de importación en Eloqua Bulk API
   */
  async createImportDefinition(
    customObjectId: string,
    poolType: PoolType,
  ): Promise<{ definition: ImportDefinition; fieldNames: string[] }> {
    const baseUrl = this.configService.get<string>('ELOQUA_BASE_URL');
    const url = `${baseUrl}/api/bulk/2.0/customObjects/${customObjectId}/imports`;

    const credentials = this.configService.get<string>('ELOQUA_AUTH');

    const importName = `CCROP_${poolType.toUpperCase()}_Import_${Date.now()}`;

    // Obtener campos del Custom Object
    const customObjectFields = await this.getCustomObjectFields(customObjectId);

    // Construir mapeo de campos
    // El Bulk API devuelve un array de campos o un objeto con items
    const fields: Record<string, string> = {};
    const fieldList = Array.isArray(customObjectFields)
      ? customObjectFields
      : customObjectFields.items || [];

    let skippedFields = 0;
    for (const field of fieldList) {
      // Mapear cada campo al formato requerido
      // field.internalName es el nombre del campo, field.uri contiene el ID
      const fieldName = field.internalName || field.name;
      const fieldId = field.uri ? field.uri.split('/').pop() : field.id;

      // Solo agregar si el fieldName y fieldId son válidos (no undefined)
      if (fieldName && fieldId && fieldName !== 'undefined' && fieldId !== 'undefined') {
        fields[fieldName] = `{{CustomObject[${customObjectId}].Field[${fieldId}]}}`;
      } else {
        skippedFields++;
        this.logger.warn(`Campo descartado: ${JSON.stringify(field)}`);
      }
    }

    this.logger.log(`Campos obtenidos: ${fieldList.length}, campos mapeados: ${Object.keys(fields).length}, campos descartados: ${skippedFields}`);
    this.logger.log(`Campos en definición: ${Object.keys(fields).join(', ')}`);

    const payload = {
      name: importName,
      fields: fields,
      identifierFieldName: 'Email11',
      updateRule: 'always',
      dataRetentionDuration: 'P1D',
      isSyncTriggeredOnImport: false,
      mapDataCards: true,
      mapDataCardsEntityType: 'Contact',
      mapDataCardsEntityField: '{{Contact.Field(C_EmailAddress)}}',
      mapDataCardsSourceField: 'Email11',
      mapDataCardsCaseSensitiveMatch: 'false',
    };

    try {
      this.logger.log(`Creando definición de importación: ${importName}`);
      this.logger.log(`Mapeando ${Object.keys(fields).length} campos`);
      this.logger.log(`Vinculando Data Cards con Contact usando Email11 -> C_EmailAddress (case insensitive)`);

      // Debug: mostrar curl equivalente
      this.logger.debug(`curl -X POST '${url}' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Basic ${credentials}' \\
  -d '${JSON.stringify(payload, null, 2)}'`);

      const response = await firstValueFrom(
        this.httpService.post<ImportDefinition>(url, payload, {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Basic ${credentials}`,
          },
        }),
      );

      this.logger.log(`Definición creada: ${response.data.uri}`);

      // Retornar definición y nombres de campos para filtrar datos posteriormente
      return {
        definition: response.data,
        fieldNames: Object.keys(fields),
      };
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error(
        `Error creando definición de importación: ${axiosError.message}`,
        axiosError.response?.data,
      );
      throw new Error(
        `Failed to create import definition: ${axiosError.message}`,
      );
    }
  }

  /**
   * Paso 2: Subir datos al staging de la definición
   */
  async uploadDataToImport(importUri: string, data: any[]): Promise<void> {
    const baseUrl = this.configService.get<string>('ELOQUA_BASE_URL');
    const url = `${baseUrl}/api/bulk/2.0${importUri}/data`;

    const credentials = this.configService.get<string>('ELOQUA_AUTH');

    try {
      this.logger.log(
        `Subiendo ${data.length} registros a ${importUri}`,
      );

      // Log de campos en los datos
      if (data.length > 0) {
        const firstRecord = data[0];
        const fieldNames = Object.keys(firstRecord);
        this.logger.log(`Campos en datos (${fieldNames.length}): ${fieldNames.join(', ')}`);
      }

      // Debug: mostrar curl equivalente (solo primeros 2 registros para no saturar logs)
      const sampleData = data.slice(0, 2);
      this.logger.debug(`curl -X POST '${url}' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Basic ${credentials}' \\
  -d '${JSON.stringify(sampleData, null, 2)}'`);
      if (data.length > 2) {
        this.logger.debug(`... y ${data.length - 2} registros más`);
      }

      await firstValueFrom(
        this.httpService.post(url, data, {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Basic ${credentials}`,
          },
        }),
      );

      this.logger.log(`Datos subidos exitosamente a staging`);
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error(
        `Error subiendo datos: ${axiosError.message}`,
        axiosError.response?.data,
      );
      throw new Error(`Failed to upload data: ${axiosError.message}`);
    }
  }

  /**
   * Paso 3: Iniciar sincronización (mover datos de staging a CDO)
   */
  async syncImport(importUri: string): Promise<SyncJob> {
    const baseUrl = this.configService.get<string>('ELOQUA_BASE_URL');
    const url = `${baseUrl}/api/bulk/2.0/syncs`;

    const credentials = this.configService.get<string>('ELOQUA_AUTH');

    const payload = {
      syncedInstanceUri: importUri,
    };

    try {
      this.logger.log(`Iniciando sincronización para ${importUri}`);

      // Debug: mostrar curl equivalente
      this.logger.debug(`curl -X POST '${url}' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Basic ${credentials}' \\
  -d '${JSON.stringify(payload)}'`);

      const response = await firstValueFrom(
        this.httpService.post<SyncJob>(url, payload, {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Basic ${credentials}`,
          },
        }),
      );

      this.logger.log(`Sync job creado: ${response.data.uri}`);
      return response.data;
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error(
        `Error iniciando sync: ${axiosError.message}`,
        axiosError.response?.data,
      );
      throw new Error(`Failed to start sync: ${axiosError.message}`);
    }
  }

  /**
   * Paso 4: Monitorear estado de sincronización
   */
  async monitorSync(syncUri: string): Promise<SyncStatus> {
    const baseUrl = this.configService.get<string>('ELOQUA_BASE_URL');
    const url = `${baseUrl}/api/bulk/2.0${syncUri}`;

    const credentials = this.configService.get<string>('ELOQUA_AUTH');

    try {
      this.logger.log(`Monitoreando sync: ${syncUri}`);

      // Debug: mostrar curl equivalente (solo en verbose mode, se repite muchas veces)
      this.logger.verbose(`curl -X GET '${url}' \\
  -H 'Authorization: Basic ${credentials}'`);

      const response = await firstValueFrom(
        this.httpService.get<SyncStatus>(url, {
          headers: {
            Authorization: `Basic ${credentials}`,
          },
        }),
      );

      this.logger.log(
        `Estado del sync: ${response.data.status}`,
      );
      return response.data;
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error(
        `Error monitoreando sync: ${axiosError.message}`,
        axiosError.response?.data,
      );
      throw new Error(`Failed to monitor sync: ${axiosError.message}`);
    }
  }

  /**
   * Mapea datos del pool al formato de Eloqua
   */
  mapPoolDataToEloqua(poolData: PoolData, poolType: PoolType): any[] {
    if (!poolData.items || poolData.items.length === 0) {
      this.logger.warn('No hay items para mapear');
      return [];
    }

    const mapped = poolData.items
      .filter((item) => {
        // Filtrar registros sin email
        const email = poolType === 'fha' ? item.email1 : item.email_1;
        return email && email.trim() !== '';
      })
      .map((item) => {
        if (poolType === 'fha') {
          return this.mapFhaItem(item);
        } else {
          return this.mapHipotecaItem(item);
        }
      });

    this.logger.log(`Mapeados ${mapped.length} registros de ${poolType}`);
    return mapped;
  }

  /**
   * Mapea un item de FHA al formato Eloqua
   */
  private mapFhaItem(item: any): any {
    return {
      Email11: item.email1 || '',
      Creditos11: item.creditos || '',
      CodigoPrestamo11: item.codigo_prestamo || '',
      Deudor11: item.deudor || '',
      SaldoCapital11: item.saldo_capital || 0,
      MesesEnMora11: item.meses_en_mora || 0,
      Estatus11: item.estatus || '',
      NombreProyecto11: item.nombre_proyecto || '',
      DireccionInmueble11: item.direccion_del_inmueble || '',
      Constructor11: item.constructor || '',
      TasaInteres11: item.tasa_interes || 0,
      FechaUltimaCuotaPagada11: item.fecha_ultima_cuota_pagada || '',
      CuotaNivelada11: item.cuota_nivelada || 0,
      ValorHipoteca11: item.valor_hipoteca || 0,
      NIT11: item.nit || '',
      DPI11: String(item.dpi || ''),
      CedulaDeudor11: item.cedula_deudor || '',
      FechaVigencia11: item.fecha_vigencia || '',
      FechaVencPrestamo11: item.fecha_venc_prestamo || '',
      Codeudor11: item.codeudor || '',
      CasoFHA11: item.caso_fha || '',
      Plazo11: item.plazo || 0,
      Telefono11: item.telefono || '',
      Departamento11: item.depto || '',
      Municipio11: item.nombre_municipio || '',
      IngresoMensualDeudor11: item.ingresomendeudor || 0,
      FuenteIngresoDeudor11: item.fuenteingresodeudor || '',
      Sector11: item.sector || '',
      ActividadEconomica11: item.actividad_economica || '',
      CuentaAhorros11: item.cuenta_ahorros || '',
      Email21: item.email2 || '',
      Email31: item.email3 || '',
      FechaNacimientoDeudor11: item.fechanacdeudor || '',
      SexoDeudor11: item.sexodeudor || '',
      State11: item.state || 0,
      MORAATRASADO11: String(item.mora_atrasado || ''),
      MES11: String(item.mes || ''),
      ANIO11: String(item.anio || ''),
      TOTAL_EN_MORA11: String(item.total_en_mora || ''),
      CANAL1: String(item.canal || ''),
    };
  }

  /**
   * Mapea un item de Hipoteca al formato Eloqua
   */
  private mapHipotecaItem(item: any): any {
    return {
      Email11: item.email_1 || '',
      Credito11: item.credito || '',
      Empresa11: item.empresa || '',
      TipoMoneda11: item.tipo_moneda || '',
      MontoOriginal11: item.monto_original || 0,
      SaldoActivo11: item.saldo_activo || 0,
      CapitalAtrAde11: item.capital_atr_ade || 0,
      InteresesAcumulado11: item.intereses_acumlado || 0,
      TotalAtraso11: item.total_atraso || 0,
      SumaCuotaMes11: item.suma_cuota_mes || 0,
      Status11: item.status || 0,
      Instancia11: item.instancia || 0,
      InstanciaRiesgo11: item.instancia_riesgo || 0,
      CuotasMesesAtr11: item.cuotas_meses_atr || 0,
      DiasAtraso11: item.dias_atraso || 0,
      Ponente11: item.ponente || 0,
      DescPonente11: item.desc_ponente || '',
      TasaInt11: item.tasa_int || 0,
      Nombre11: item.nombre || '',
      PrimerApellido11: item.primer_apellido || '',
      SegundoApellido11: item.segundo_apellido || '',
      Genero11: item.genero || '',
      Direccion11: item.direccion || '',
      Zona11: item.zona || 0,
      Colonia11: item.colonia || '',
      Localidad11: item.localidad || '',
      Depto11: item.depto || '',
      Telefono11: item.telefono_1 || '',
      Telefono21: item.telefono_2 || '',
      Email21: item.email_2 || '',
      Email31: item.email_3 || '',
      Email41: item.email_4 || '',
      TipoDocCodeudor11: item.tipo_doccodeudor || '',
      NoDocCodeudor11: String(item.nodoccodeudor || ''),
      NombreCodeudor11: item.nombre_codeudor || '',
      CodigoFrecuenciaC11: item.codigo_frecuencia_c || 0,
      DescFrecuenciaC11: item.desc_frecuencia_c || '',
      CodigoFrecuenciaI11: item.codigo_frecuencia_i || 0,
      DescFrecuenciaI11: item.desc_frecuencia_i || '',
      SigPagoCapital11: String(item.sigpagcapital || ''),
      SigPagoInt11: String(item.sigpagoint || ''),
      State11: item.state || 0,
      MES1: String(item.mes),
      ANIO1: String(item.anio),
      CANAL1: String(item.canal || ''),
    };
  }

  /**
   * Proceso completo: Pool -> Estado 1 -> Eloqua
   */
  async processPoolToEloqua(
    poolType: PoolType,
    customObjectId: string,
  ): Promise<ProcessResult> {
    this.logger.log(
      `Iniciando proceso completo para ${poolType} -> Eloqua CDO ${customObjectId}`,
    );

    try {
      // 1. Obtener datos del pool (estado 0)
      const poolData = await this.poolService.getPoolData(poolType);
      const mappedData = this.mapPoolDataToEloqua(poolData, poolType);

      if (mappedData.length === 0) {
        this.logger.warn(`No hay datos válidos para procesar en ${poolType}`);
        return {
          poolType,
          recordsProcessed: 0,
          importDefinitionUri: null,
          syncJobUri: null,
          syncStatus: null,
        };
      }

      // 2. Actualizar estado a 1 inmediatamente (para evitar duplicados en la siguiente ejecución)
      const ids = this.poolService.extractIds(poolData);
      this.logger.log(
        `📝 Marcando ${ids.length} registros como "en proceso" (estado 1) para evitar duplicados...`,
      );
      await this.poolService.updateState(poolType, ids, 1);
      this.logger.log(
        `✅ Registros marcados como "en proceso" (estado 1)`,
      );

      // 3. Crear definición de importación
      const { definition: importDef, fieldNames } = await this.createImportDefinition(
        customObjectId,
        poolType,
      );

      this.logger.log(`Datos a subir: ${mappedData.length} registros con ${Object.keys(mappedData[0] || {}).length} campos cada uno`);

      // 4. Subir datos a staging (todos los campos mapeados)
      await this.uploadDataToImport(importDef.uri, mappedData);

      // 5. Iniciar sincronización
      const syncJob = await this.syncImport(importDef.uri);

      // 6. Esperar y monitorear
      const syncStatus = await this.waitForSyncCompletion(syncJob.uri);

      // 7. Si el sync fue exitoso o con advertencias, actualizar estado a 2 (procesado)
      if (syncStatus.status === 'success' || syncStatus.status === 'warning') {
        this.logger.log(
          `📊 Actualizando estado a 2 (procesado) para ${ids.length} registros de ${poolType}...`,
        );
        await this.poolService.updateState(poolType, ids, 2);
        this.logger.log(
          `✅ Estado actualizado a 2 (procesado completamente) para ${ids.length} registros de ${poolType}`,
        );

        // Log adicional si hubo advertencias
        if (syncStatus.status === 'warning') {
          this.logger.warn(
            `⚠️ Sync completado con advertencias. Registros exitosos: ${syncStatus.successfullySyncedRecords || 0}, Fallidos: ${syncStatus.failedSyncedRecords || 0}`,
          );
        }
      } else {
        // Si el sync falló, los registros quedan en estado 1 para reintentar
        this.logger.error(
          `❌ Sync falló con estado: ${syncStatus.status}. Los registros permanecen en estado 1 para reintentar.`,
        );
        throw new Error(
          `Sync failed with status: ${syncStatus.status}`,
        );
      }

      return {
        poolType,
        recordsProcessed: mappedData.length,
        importDefinitionUri: importDef.uri,
        syncJobUri: syncJob.uri,
        syncStatus,
      };
    } catch (error) {
      this.logger.error(
        `Error en proceso completo: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Espera a que la sincronización termine
   */
  private async waitForSyncCompletion(
    syncUri: string,
    maxAttempts: number = 30,
    delayMs: number = 2000,
  ): Promise<SyncStatus> {
    for (let i = 0; i < maxAttempts; i++) {
      const status = await this.monitorSync(syncUri);

      if (['success', 'warning', 'error'].includes(status.status)) {
        return status;
      }

      this.logger.log(
        `Sync en progreso... intento ${i + 1}/${maxAttempts}`,
      );
      await this.delay(delayMs);
    }

    throw new Error('Sync timeout: exceeded max attempts');
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
