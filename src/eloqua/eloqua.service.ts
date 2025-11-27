import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import * as fs from 'fs';
import * as path from 'path';

export type PoolType = 'fha' | 'hipoteca';

export interface CustomObjectField {
  name: string;
  displayName: string;
  dataType: string;
  internalName: string;
}

export interface CustomObjectDefinition {
  name: string;
  displayName: string;
  description: string;
  folderId: string;
  identifierFieldName: string;
  fields: CustomObjectField[];
}

export interface CustomObjectResponse {
  id: string;
  name: string;
  [key: string]: any;
}

export interface CreateCustomObjectResult {
  poolType: PoolType;
  customObjectId: string;
  customObjectName: string;
  response: CustomObjectResponse;
}

@Injectable()
export class EloquaService {
  private readonly logger = new Logger(EloquaService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Crea un custom object en Oracle Eloqua
   * @param definition Definición del custom object
   * @returns Promise con la respuesta de Eloqua
   */
  async createCustomObject(
    definition: CustomObjectDefinition,
  ): Promise<CustomObjectResponse> {
    const baseUrl = this.configService.get<string>('ELOQUA_BASE_URL');
    const url = `${baseUrl}/assets/customObject`;

    const user = this.configService.get<string>('ELOQUA_USER');
    const password = this.configService.get<string>('ELOQUA_PASSWORD');

    // Codificar credenciales en Base64 para Basic Auth
    const credentials = Buffer.from(`${user}:${password}`).toString('base64');

    try {
      this.logger.log(`Creando custom object: ${definition.name}`);

      const response = await firstValueFrom(
        this.httpService.post<CustomObjectResponse>(url, definition, {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Basic ${credentials}`,
          },
        }),
      );

      this.logger.log(
        `Custom object creado exitosamente: ${definition.name} (ID: ${response.data.id})`,
      );

      return response.data;
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error(
        `Error al crear custom object ${definition.name}: ${axiosError.message}`,
        axiosError.response?.data,
      );
      throw new Error(
        `Failed to create custom object ${definition.name}: ${axiosError.message}`,
      );
    }
  }

  /**
   * Carga la definición de un custom object desde un archivo JSON
   * @param poolType Tipo de pool ('fha' o 'hipoteca')
   * @returns Definición del custom object
   */
  loadCustomObjectDefinition(poolType: PoolType): CustomObjectDefinition {
    this.validatePoolType(poolType);

    const fileName = poolType === 'fha' ? 'CCROP_FHA.json' : 'CCROP_HIPOTECAS.json';
    const filePath = path.join(process.cwd(), fileName);

    try {
      this.logger.log(`Cargando definición desde: ${filePath}`);

      const fileContent = fs.readFileSync(filePath, 'utf-8');
      const definition = JSON.parse(fileContent) as CustomObjectDefinition;

      this.logger.log(
        `Definición cargada: ${definition.name} con ${definition.fields.length} campos`,
      );

      return definition;
    } catch (error) {
      this.logger.error(
        `Error al cargar definición desde ${filePath}: ${error.message}`,
      );
      throw new Error(
        `Failed to load custom object definition from ${fileName}: ${error.message}`,
      );
    }
  }

  /**
   * Crea un custom object para un pool específico
   * @param poolType Tipo de pool ('fha' o 'hipoteca')
   * @returns Promise con el resultado de la creación
   */
  async createCustomObjectForPool(
    poolType: PoolType,
  ): Promise<CreateCustomObjectResult> {
    this.logger.log(`Iniciando creación de custom object para pool: ${poolType}`);

    try {
      // 1. Cargar definición del archivo JSON
      const definition = this.loadCustomObjectDefinition(poolType);

      // 2. Crear custom object en Eloqua
      const response = await this.createCustomObject(definition);

      this.logger.log(
        `Custom object para ${poolType} creado exitosamente (ID: ${response.id})`,
      );

      return {
        poolType,
        customObjectId: response.id,
        customObjectName: response.name,
        response,
      };
    } catch (error) {
      this.logger.error(
        `Error al crear custom object para ${poolType}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Crea ambos custom objects (FHA e Hipoteca)
   * @returns Promise con los resultados de ambas creaciones
   */
  async createAllCustomObjects(): Promise<{
    fha: CreateCustomObjectResult;
    hipoteca: CreateCustomObjectResult;
  }> {
    this.logger.log('Iniciando creación de todos los custom objects');

    try {
      const fhaResult = await this.createCustomObjectForPool('fha');
      const hipotecaResult = await this.createCustomObjectForPool('hipoteca');

      this.logger.log('Todos los custom objects creados exitosamente');

      return {
        fha: fhaResult,
        hipoteca: hipotecaResult,
      };
    } catch (error) {
      this.logger.error(
        `Error al crear custom objects: ${error.message}`,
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
