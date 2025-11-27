import { Test, TestingModule } from '@nestjs/testing';
import { IntegrationService } from './integration.service';
import { PoolService } from '../pool/pool.service';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth/auth.service';
import { of, throwError } from 'rxjs';
import { AxiosResponse, AxiosError } from 'axios';

describe('IntegrationService', () => {
  let service: IntegrationService;
  let poolService: PoolService;
  let httpService: HttpService;
  let authService: AuthService;
  let configService: ConfigService;

  const mockPoolService = {
    getPoolData: jest.fn(),
    extractIds: jest.fn(),
    updateState: jest.fn(),
  };

  const mockHttpService = {
    post: jest.fn(),
    get: jest.fn(),
  };

  const mockAuthService = {
    getToken: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      const config = {
        ELOQUA_AUTH: 'dGVzdFxcdXNlcjpwYXNzd29yZA==',
        ELOQUA_BASE_URL: 'https://secure.p04.eloqua.com',
      };
      return config[key];
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IntegrationService,
        {
          provide: PoolService,
          useValue: mockPoolService,
        },
        {
          provide: HttpService,
          useValue: mockHttpService,
        },
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<IntegrationService>(IntegrationService);
    poolService = module.get<PoolService>(PoolService);
    httpService = module.get<HttpService>(HttpService);
    authService = module.get<AuthService>(AuthService);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createImportDefinition', () => {
    it('should create an import definition successfully', async () => {
      // Arrange
      const customObjectId = '123';
      const poolType = 'fha';

      // Mock GET Custom Object fields (Bulk API format)
      const mockCustomObject = {
        items: [
          { internalName: 'Email11', uri: '/customObjects/123/fields/1001' },
          { internalName: 'Creditos11', uri: '/customObjects/123/fields/1002' },
          { internalName: 'Deudor11', uri: '/customObjects/123/fields/1003' },
        ],
      };

      const mockGetResponse: AxiosResponse = {
        data: mockCustomObject,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockHttpService.get.mockReturnValue(of(mockGetResponse));

      // Mock POST import definition
      const mockResponse = {
        uri: '/imports/55',
        name: 'CCROP_FHA_Import',
        status: 'success',
      };

      const mockPostResponse: AxiosResponse = {
        data: mockResponse,
        status: 201,
        statusText: 'Created',
        headers: {},
        config: {} as any,
      };

      mockHttpService.post.mockReturnValue(of(mockPostResponse));

      // Act
      const result = await service.createImportDefinition(customObjectId, poolType);

      // Assert
      expect(result.definition).toEqual(mockResponse);
      expect(result.fieldNames).toContain('Email11');
      expect(result.fieldNames).toContain('Creditos11');
      expect(result.fieldNames).toContain('Deudor11');
      expect(httpService.get).toHaveBeenCalledWith(
        expect.stringContaining('/api/bulk/2.0/customObjects/123/fields'),
        expect.any(Object),
      );
      expect(httpService.post).toHaveBeenCalledWith(
        expect.stringContaining('/api/bulk/2.0/customObjects/123/imports'),
        expect.objectContaining({
          name: expect.stringContaining('CCROP_FHA'),
          identifierFieldName: 'Email11',
          fields: expect.any(Object),
          mapDataCardsEntityType: 'Contact',
          mapDataCardsEntityField: '{{Contact.Field(C_EmailAddress)}}',
          mapDataCardsSourceField: 'Email11',
          mapDataCardsCaseSensitiveMatch: 'false',
        }),
        expect.any(Object),
      );
    });
  });

  describe('uploadDataToImport', () => {
    it('should upload data to import definition', async () => {
      // Arrange
      const importUri = '/imports/55';
      const data = [
        { Email1: 'test@test.com', Creditos1: 'AFUL-66' },
      ];

      const mockAxiosResponse: AxiosResponse = {
        data: {},
        status: 204,
        statusText: 'No Content',
        headers: {},
        config: {} as any,
      };

      mockHttpService.post.mockReturnValue(of(mockAxiosResponse));

      // Act
      await service.uploadDataToImport(importUri, data);

      // Assert
      expect(httpService.post).toHaveBeenCalledWith(
        expect.stringContaining(`/api/bulk/2.0${importUri}/data`),
        data,
        expect.any(Object),
      );
    });
  });

  describe('syncImport', () => {
    it('should start sync job', async () => {
      // Arrange
      const importUri = '/imports/55';
      const mockResponse = {
        uri: '/syncs/88',
        status: 'pending',
        syncedInstanceUri: importUri,
      };

      const mockAxiosResponse: AxiosResponse = {
        data: mockResponse,
        status: 201,
        statusText: 'Created',
        headers: {},
        config: {} as any,
      };

      mockHttpService.post.mockReturnValue(of(mockAxiosResponse));

      // Act
      const result = await service.syncImport(importUri);

      // Assert
      expect(result).toEqual(mockResponse);
      expect(httpService.post).toHaveBeenCalledWith(
        expect.stringContaining('/api/bulk/2.0/syncs'),
        { syncedInstanceUri: importUri },
        expect.any(Object),
      );
    });
  });

  describe('monitorSync', () => {
    it('should monitor sync status', async () => {
      // Arrange
      const syncUri = '/syncs/88';
      const mockResponse = {
        uri: syncUri,
        status: 'success',
        totalRecords: 10,
        successfullySyncedRecords: 10,
        failedSyncedRecords: 0,
      };

      const mockAxiosResponse: AxiosResponse = {
        data: mockResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockHttpService.get.mockReturnValue(of(mockAxiosResponse));

      // Act
      const result = await service.monitorSync(syncUri);

      // Assert
      expect(result).toEqual(mockResponse);
      expect(httpService.get).toHaveBeenCalledWith(
        expect.stringContaining(`/api/bulk/2.0${syncUri}`),
        expect.any(Object),
      );
    });
  });

  describe('mapPoolDataToEloqua', () => {
    it('should map FHA pool data to Eloqua format', () => {
      // Arrange
      const poolData = {
        items: [
          {
            id: 35,
            email1: 'test@test.com',
            creditos: 'AFUL-66',
            deudor: 'Juan Perez',
            saldo_capital: 62865.39,
            state: 0,
          },
        ],
      };

      // Act
      const result = service.mapPoolDataToEloqua(poolData, 'fha');

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('Email11', 'test@test.com');
      expect(result[0]).toHaveProperty('Creditos11', 'AFUL-66');
      expect(result[0]).toHaveProperty('Deudor11', 'Juan Perez');
    });

    it('should skip records without email', () => {
      // Arrange
      const poolData = {
        items: [
          { id: 35, email1: null, creditos: 'AFUL-66' },
          { id: 36, email1: 'valid@test.com', creditos: 'AFUL-67' },
        ],
      };

      // Act
      const result = service.mapPoolDataToEloqua(poolData, 'fha');

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].Email11).toBe('valid@test.com');
    });
  });

  describe('processPoolToEloqua', () => {
    it('should process complete workflow: pool -> eloqua', async () => {
      // Arrange
      const poolType = 'fha';
      const customObjectId = '123';

      const mockPoolData = {
        items: [
          {
            id: 35,
            email1: 'test@test.com',
            creditos: 'AFUL-66',
            deudor: 'Juan Perez',
            saldo_capital: 62865.39,
            state: 0,
          },
        ],
      };

      const mockCustomObject = {
        items: [
          { internalName: 'Email11', uri: '/customObjects/123/fields/1001' },
          { internalName: 'Creditos11', uri: '/customObjects/123/fields/1002' },
          { internalName: 'Deudor11', uri: '/customObjects/123/fields/1003' },
          { internalName: 'SaldoCapital11', uri: '/customObjects/123/fields/1004' },
        ],
      };
      const mockImportDef = { uri: '/imports/55' };
      const mockSyncJob = { uri: '/syncs/88', status: 'pending' };
      const mockSyncStatus = { uri: '/syncs/88', status: 'success', totalRecords: 1 };

      mockPoolService.getPoolData.mockResolvedValue(mockPoolData);
      mockPoolService.extractIds.mockReturnValue([35]);
      mockPoolService.updateState.mockResolvedValue({ success: true });

      // Mock GET para Custom Object (primera llamada) y sync status (segunda llamada)
      mockHttpService.get
        .mockReturnValueOnce(of({ data: mockCustomObject, status: 200 } as AxiosResponse))
        .mockReturnValue(of({ data: mockSyncStatus, status: 200 } as AxiosResponse));

      mockHttpService.post
        .mockReturnValueOnce(of({ data: mockImportDef, status: 201 } as AxiosResponse))
        .mockReturnValueOnce(of({ data: {}, status: 204 } as AxiosResponse))
        .mockReturnValueOnce(of({ data: mockSyncJob, status: 201 } as AxiosResponse));

      // Act
      const result = await service.processPoolToEloqua(poolType, customObjectId);

      // Assert
      expect(result.poolType).toBe(poolType);
      expect(result.recordsProcessed).toBe(1);
      expect(result.syncStatus).toBeDefined();
      expect(result.syncStatus?.status).toBe('success');
      expect(poolService.getPoolData).toHaveBeenCalledWith(poolType);
      // Debe actualizar primero a 1 (en proceso) y luego a 2 (procesado)
      expect(poolService.updateState).toHaveBeenCalledTimes(2);
      expect(poolService.updateState).toHaveBeenNthCalledWith(1, poolType, [35], 1);
      expect(poolService.updateState).toHaveBeenNthCalledWith(2, poolType, [35], 2);
    });

    it('should handle empty pool data', async () => {
      // Arrange
      const poolType = 'fha';
      const customObjectId = '123';

      mockPoolService.getPoolData.mockResolvedValue({ items: [] });

      // Act
      const result = await service.processPoolToEloqua(poolType, customObjectId);

      // Assert
      expect(result.recordsProcessed).toBe(0);
      expect(result.syncStatus).toBeNull();
      expect(poolService.updateState).not.toHaveBeenCalled();
    });

    it('should not update state if sync fails', async () => {
      // Arrange
      const poolType = 'fha';
      const customObjectId = '123';

      const mockPoolData = {
        items: [
          { id: 35, email1: 'test@test.com', creditos: 'AFUL-66' },
        ],
      };

      const mockCustomObject = {
        items: [
          { internalName: 'Email11', uri: '/customObjects/123/fields/1001' },
          { internalName: 'Creditos11', uri: '/customObjects/123/fields/1002' },
          { internalName: 'Deudor11', uri: '/customObjects/123/fields/1003' },
          { internalName: 'SaldoCapital11', uri: '/customObjects/123/fields/1004' },
        ],
      };
      const mockImportDef = { uri: '/imports/55' };
      const mockSyncJob = { uri: '/syncs/88', status: 'pending' };
      const mockSyncStatus = { uri: '/syncs/88', status: 'error', totalRecords: 1 };

      mockPoolService.getPoolData.mockResolvedValue(mockPoolData);
      mockPoolService.extractIds.mockReturnValue([35]);

      // Mock GET para Custom Object (primera llamada) y sync status (segunda llamada)
      mockHttpService.get
        .mockReturnValueOnce(of({ data: mockCustomObject, status: 200 } as AxiosResponse))
        .mockReturnValue(of({ data: mockSyncStatus, status: 200 } as AxiosResponse));

      mockHttpService.post
        .mockReturnValueOnce(of({ data: mockImportDef, status: 201 } as AxiosResponse))
        .mockReturnValueOnce(of({ data: {}, status: 204 } as AxiosResponse))
        .mockReturnValueOnce(of({ data: mockSyncJob, status: 201 } as AxiosResponse));

      // Act & Assert
      await expect(
        service.processPoolToEloqua(poolType, customObjectId),
      ).rejects.toThrow('Sync failed');

      // Debe haber actualizado a estado 1 pero NO a estado 2
      expect(poolService.updateState).toHaveBeenCalledTimes(1);
      expect(poolService.updateState).toHaveBeenCalledWith(poolType, [35], 1);
    });

    it('should update state if sync completes with warning', async () => {
      // Arrange
      const poolType = 'fha';
      const customObjectId = '123';

      const mockPoolData = {
        items: [
          { id: 35, email1: 'test@test.com', creditos: 'AFUL-66' },
        ],
      };

      const mockCustomObject = {
        items: [
          { internalName: 'Email11', uri: '/customObjects/123/fields/1001' },
          { internalName: 'Creditos1', uri: '/customObjects/123/fields/1002' },
        ],
      };
      const mockImportDef = { uri: '/imports/55' };
      const mockSyncJob = { uri: '/syncs/88', status: 'pending' };
      const mockSyncStatus = {
        uri: '/syncs/88',
        status: 'warning',
        totalRecords: 1,
        successfullySyncedRecords: 1,
        failedSyncedRecords: 0,
      };

      mockPoolService.getPoolData.mockResolvedValue(mockPoolData);
      mockPoolService.extractIds.mockReturnValue([35]);
      mockPoolService.updateState.mockResolvedValue({ success: true });

      // Mock GET para Custom Object (primera llamada) y sync status (segunda llamada)
      mockHttpService.get
        .mockReturnValueOnce(of({ data: mockCustomObject, status: 200 } as AxiosResponse))
        .mockReturnValue(of({ data: mockSyncStatus, status: 200 } as AxiosResponse));

      mockHttpService.post
        .mockReturnValueOnce(of({ data: mockImportDef, status: 201 } as AxiosResponse))
        .mockReturnValueOnce(of({ data: {}, status: 204 } as AxiosResponse))
        .mockReturnValueOnce(of({ data: mockSyncJob, status: 201 } as AxiosResponse));

      // Act
      const result = await service.processPoolToEloqua(poolType, customObjectId);

      // Assert
      expect(result.poolType).toBe(poolType);
      expect(result.recordsProcessed).toBe(1);
      expect(result.syncStatus).toBeDefined();
      expect(result.syncStatus?.status).toBe('warning');
      expect(poolService.getPoolData).toHaveBeenCalledWith(poolType);
      // Debe actualizar primero a 1 (en proceso) y luego a 2 (procesado)
      expect(poolService.updateState).toHaveBeenCalledTimes(2);
      expect(poolService.updateState).toHaveBeenNthCalledWith(1, poolType, [35], 1);
      expect(poolService.updateState).toHaveBeenNthCalledWith(2, poolType, [35], 2);
    });
  });
});
