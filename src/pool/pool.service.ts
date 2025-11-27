import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth/auth.service';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';

export type PoolType = 'fha' | 'hipoteca';

export interface PoolData {
  items?: Array<{ id: number; [key: string]: any }>;
  [key: string]: any;
}

export interface StateUpdateRequest {
  ids: number[];
  state: number;
}

export interface ProcessPoolResult {
  poolType: PoolType;
  idsProcessed: number[];
  updateResponse: any;
}

@Injectable()
export class PoolService {
  private readonly logger = new Logger(PoolService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
  ) {}

  /**
   * Obtiene datos del pool según el tipo especificado
   * @param poolType Tipo de pool ('fha' o 'hipoteca')
   * @returns Promise con los datos del pool
   */
  async getPoolData(poolType: PoolType): Promise<PoolData> {
    this.validatePoolType(poolType);

    const baseUrl = this.configService.get<string>('CCROP_BASE_URL');
    const pathKey =
      poolType === 'fha' ? 'CCROP_POOL_FHA_PATH' : 'CCROP_POOL_HIPOTECA_PATH';
    const path = this.configService.get<string>(pathKey);
    const url = `${baseUrl}${path}`;

    try {
      this.logger.log(`Obteniendo datos del pool: ${poolType}`);

      // Obtener token OAuth
      const tokenResponse = await this.authService.getToken();

      // Hacer petición GET con el token
      const response = await firstValueFrom(
        this.httpService.get<PoolData>(url, {
          headers: {
            Authorization: `Bearer ${tokenResponse.access_token}`,
          },
        }),
      );

      this.logger.log(`Datos del pool ${poolType} obtenidos exitosamente`);

      return response.data;
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error(
        `Error al obtener datos del pool ${poolType}: ${axiosError.message}`,
        axiosError.response?.data,
      );
      throw new Error(
        `Failed to fetch pool data for ${poolType}: ${axiosError.message}`,
      );
    }
  }

  /**
   * Extrae los IDs de los items del pool
   * @param poolData Datos del pool
   * @returns Array de IDs
   */
  extractIds(poolData: PoolData): number[] {
    if (!poolData.items || poolData.items.length === 0) {
      this.logger.warn('No se encontraron items en los datos del pool');
      return [];
    }

    const ids = poolData.items.map((item) => item.id);
    this.logger.log(`IDs extraídos: [${ids.join(', ')}]`);

    return ids;
  }

  /**
   * Actualiza el estado de los IDs en el pool especificado
   * @param poolType Tipo de pool ('fha' o 'hipoteca')
   * @param ids Array de IDs a actualizar
   * @param state Estado a establecer (por defecto 1)
   * @returns Promise con la respuesta del servidor
   */
  async updateState(
    poolType: PoolType,
    ids: number[],
    state: number = 1,
  ): Promise<any> {
    this.validatePoolType(poolType);

    const baseUrl = this.configService.get<string>('CCROP_BASE_URL');
    const pathKey =
      poolType === 'fha'
        ? 'CCROP_STATE_FHA_PATH'
        : 'CCROP_STATE_HIPOTECA_PATH';
    const path = this.configService.get<string>(pathKey);
    const url = `${baseUrl}${path}`;

    const body: StateUpdateRequest = { ids, state };

    try {
      this.logger.log(
        `Actualizando estado para ${poolType}: ${ids.length} IDs a estado ${state}`,
      );

      // Obtener token OAuth
      const tokenResponse = await this.authService.getToken();

      // Hacer petición POST con el token
      const response = await firstValueFrom(
        this.httpService.post(url, body, {
          headers: {
            Authorization: `Bearer ${tokenResponse.access_token}`,
            'Content-Type': 'application/json',
          },
        }),
      );

      this.logger.log(
        `Estado actualizado exitosamente para ${poolType}: ${ids.length} IDs`,
      );

      return response.data;
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error(
        `Error al actualizar estado para ${poolType}: ${axiosError.message}`,
        axiosError.response?.data,
      );
      throw new Error(
        `Failed to update state for ${poolType}: ${axiosError.message}`,
      );
    }
  }

  /**
   * Procesa un pool completo: obtiene los datos, extrae IDs y actualiza el estado
   * @param poolType Tipo de pool ('fha' o 'hipoteca')
   * @returns Promise con el resultado del procesamiento
   */
  async processPool(poolType: PoolType): Promise<ProcessPoolResult> {
    this.logger.log(`Iniciando procesamiento del pool: ${poolType}`);

    try {
      // 1. Obtener datos del pool
      const poolData = await this.getPoolData(poolType);

      // 2. Extraer IDs
      const ids = this.extractIds(poolData);

      // 3. Si no hay IDs, retornar resultado vacío
      if (ids.length === 0) {
        this.logger.warn(
          `No hay IDs para procesar en el pool ${poolType}`,
        );
        return {
          poolType,
          idsProcessed: [],
          updateResponse: null,
        };
      }

      // 4. Actualizar estado
      const updateResponse = await this.updateState(poolType, ids, 1);

      this.logger.log(
        `Pool ${poolType} procesado exitosamente: ${ids.length} IDs actualizados`,
      );

      return {
        poolType,
        idsProcessed: ids,
        updateResponse,
      };
    } catch (error) {
      this.logger.error(
        `Error al procesar pool ${poolType}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Valida que el tipo de pool sea válido
   * @param poolType Tipo de pool a validar
   * @throws Error si el tipo de pool no es válido
   */
  private validatePoolType(poolType: string): void {
    if (poolType !== 'fha' && poolType !== 'hipoteca') {
      throw new Error(
        `Invalid pool type: ${poolType}. Must be 'fha' or 'hipoteca'`,
      );
    }
  }
}
