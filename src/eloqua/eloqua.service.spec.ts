import { Test, TestingModule } from '@nestjs/testing';
import { EloquaService } from './eloqua.service';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { of, throwError } from 'rxjs';
import { AxiosResponse, AxiosError } from 'axios';
import * as fs from 'fs';

// Mock fs module
jest.mock('fs');

describe('EloquaService', () => {
  let service: EloquaService;
  let httpService: HttpService;
  let configService: ConfigService;

  const mockConfigService = {
    get: jest.fn((key: string) => {
      const config = {
        ELOQUA_USER: 'BANCOGTCONTINENTAL\\testuser',
        ELOQUA_PASSWORD: 'testpassword',
        ELOQUA_BASE_URL: 'https://test.eloqua.com/API/REST/2.0',
        ELOQUA_FOLDER_ID: '18520',
      };
      return config[key];
    }),
  };

  const mockHttpService = {
    post: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EloquaService,
        {
          provide: HttpService,
          useValue: mockHttpService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<EloquaService>(EloquaService);
    httpService = module.get<HttpService>(HttpService);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createCustomObject', () => {
    it('should create a custom object successfully', async () => {
      // Arrange
      const mockDefinition = {
        name: 'TEST_OBJECT',
        displayName: 'Test Object',
        description: 'Test description',
        folderId: '18520',
        identifierFieldName: 'Email1',
        fields: [
          {
            name: 'Email1',
            displayName: 'Email',
            dataType: 'text',
            internalName: 'Email1',
          },
        ],
      };

      const mockResponse = {
        id: '123',
        name: 'TEST_OBJECT',
        createdAt: '2025-01-01T00:00:00Z',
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
      const result = await service.createCustomObject(mockDefinition);

      // Assert
      expect(result).toEqual(mockResponse);
      expect(httpService.post).toHaveBeenCalledTimes(1);
      expect(httpService.post).toHaveBeenCalledWith(
        'https://test.eloqua.com/API/REST/2.0/assets/customObject',
        mockDefinition,
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: expect.stringContaining('Basic '),
          },
        },
      );
    });

    it('should encode Basic Auth credentials correctly', async () => {
      // Arrange
      const mockDefinition = {
        name: 'TEST',
        displayName: 'Test',
        description: 'Test',
        folderId: '18520',
        identifierFieldName: 'Email1',
        fields: [],
      };

      const mockAxiosResponse: AxiosResponse = {
        data: { id: '123' },
        status: 201,
        statusText: 'Created',
        headers: {},
        config: {} as any,
      };

      mockHttpService.post.mockReturnValue(of(mockAxiosResponse));

      // Act
      await service.createCustomObject(mockDefinition);

      // Assert
      const callArgs = mockHttpService.post.mock.calls[0];
      const authHeader = callArgs[2].headers.Authorization;

      // Decode and verify credentials
      const base64Credentials = authHeader.replace('Basic ', '');
      const credentials = Buffer.from(base64Credentials, 'base64').toString(
        'utf-8',
      );

      expect(credentials).toBe('BANCOGTCONTINENTAL\\testuser:testpassword');
    });

    it('should throw error when custom object creation fails', async () => {
      // Arrange
      const mockDefinition = {
        name: 'TEST',
        displayName: 'Test',
        description: 'Test',
        folderId: '18520',
        identifierFieldName: 'Email1',
        fields: [],
      };

      const mockError = {
        response: {
          status: 400,
          data: { error: 'Invalid request' },
        },
      } as AxiosError;

      mockHttpService.post.mockReturnValue(throwError(() => mockError));

      // Act & Assert
      await expect(service.createCustomObject(mockDefinition)).rejects.toThrow();
    });
  });

  describe('loadCustomObjectDefinition', () => {
    it('should load FHA custom object definition', () => {
      // Arrange
      const mockDefinition = {
        name: 'CCROP_FHA',
        displayName: 'CCROP - FHA Loans',
        description: 'Test',
        folderId: '18520',
        identifierFieldName: 'Email1',
        fields: [],
      };

      (fs.readFileSync as jest.Mock).mockReturnValue(
        JSON.stringify(mockDefinition),
      );

      // Act
      const result = service.loadCustomObjectDefinition('fha');

      // Assert
      expect(result).toEqual(mockDefinition);
      expect(fs.readFileSync).toHaveBeenCalledWith(
        expect.stringContaining('CCROP_FHA.json'),
        'utf-8',
      );
    });

    it('should load Hipoteca custom object definition', () => {
      // Arrange
      const mockDefinition = {
        name: 'CCROP_HIPOTECAS',
        displayName: 'CCROP - Hipotecas',
        description: 'Test',
        folderId: '18520',
        identifierFieldName: 'Email1',
        fields: [],
      };

      (fs.readFileSync as jest.Mock).mockReturnValue(
        JSON.stringify(mockDefinition),
      );

      // Act
      const result = service.loadCustomObjectDefinition('hipoteca');

      // Assert
      expect(result).toEqual(mockDefinition);
      expect(fs.readFileSync).toHaveBeenCalledWith(
        expect.stringContaining('CCROP_HIPOTECAS.json'),
        'utf-8',
      );
    });

    it('should throw error for invalid pool type', () => {
      // Act & Assert
      expect(() =>
        service.loadCustomObjectDefinition('invalid' as any),
      ).toThrow('Invalid pool type');
    });

    it('should throw error when file cannot be read', () => {
      // Arrange
      (fs.readFileSync as jest.Mock).mockImplementation(() => {
        throw new Error('File not found');
      });

      // Act & Assert
      expect(() => service.loadCustomObjectDefinition('fha')).toThrow();
    });
  });

  describe('createCustomObjectForPool', () => {
    it('should create custom object for FHA pool', async () => {
      // Arrange
      const mockDefinition = {
        name: 'CCROP_FHA',
        displayName: 'CCROP - FHA Loans',
        description: 'Test',
        folderId: '18520',
        identifierFieldName: 'Email1',
        fields: [],
      };

      const mockResponse = {
        id: '123',
        name: 'CCROP_FHA',
        createdAt: '2025-01-01T00:00:00Z',
      };

      const mockAxiosResponse: AxiosResponse = {
        data: mockResponse,
        status: 201,
        statusText: 'Created',
        headers: {},
        config: {} as any,
      };

      (fs.readFileSync as jest.Mock).mockReturnValue(
        JSON.stringify(mockDefinition),
      );
      mockHttpService.post.mockReturnValue(of(mockAxiosResponse));

      // Act
      const result = await service.createCustomObjectForPool('fha');

      // Assert
      expect(result).toEqual({
        poolType: 'fha',
        customObjectId: '123',
        customObjectName: 'CCROP_FHA',
        response: mockResponse,
      });
    });

    it('should create custom object for Hipoteca pool', async () => {
      // Arrange
      const mockDefinition = {
        name: 'CCROP_HIPOTECAS',
        displayName: 'CCROP - Hipotecas',
        description: 'Test',
        folderId: '18520',
        identifierFieldName: 'Email1',
        fields: [],
      };

      const mockResponse = {
        id: '456',
        name: 'CCROP_HIPOTECAS',
        createdAt: '2025-01-01T00:00:00Z',
      };

      const mockAxiosResponse: AxiosResponse = {
        data: mockResponse,
        status: 201,
        statusText: 'Created',
        headers: {},
        config: {} as any,
      };

      (fs.readFileSync as jest.Mock).mockReturnValue(
        JSON.stringify(mockDefinition),
      );
      mockHttpService.post.mockReturnValue(of(mockAxiosResponse));

      // Act
      const result = await service.createCustomObjectForPool('hipoteca');

      // Assert
      expect(result).toEqual({
        poolType: 'hipoteca',
        customObjectId: '456',
        customObjectName: 'CCROP_HIPOTECAS',
        response: mockResponse,
      });
    });
  });

  describe('createAllCustomObjects', () => {
    it('should create both FHA and Hipoteca custom objects', async () => {
      // Arrange
      const mockFhaDefinition = {
        name: 'CCROP_FHA',
        displayName: 'CCROP - FHA Loans',
        description: 'Test',
        folderId: '18520',
        identifierFieldName: 'Email1',
        fields: [],
      };

      const mockHipotecaDefinition = {
        name: 'CCROP_HIPOTECAS',
        displayName: 'CCROP - Hipotecas',
        description: 'Test',
        folderId: '18520',
        identifierFieldName: 'Email1',
        fields: [],
      };

      const mockFhaResponse = {
        id: '123',
        name: 'CCROP_FHA',
        createdAt: '2025-01-01T00:00:00Z',
      };

      const mockHipotecaResponse = {
        id: '456',
        name: 'CCROP_HIPOTECAS',
        createdAt: '2025-01-01T00:00:00Z',
      };

      (fs.readFileSync as jest.Mock)
        .mockReturnValueOnce(JSON.stringify(mockFhaDefinition))
        .mockReturnValueOnce(JSON.stringify(mockHipotecaDefinition));

      mockHttpService.post
        .mockReturnValueOnce(
          of({
            data: mockFhaResponse,
            status: 201,
            statusText: 'Created',
            headers: {},
            config: {} as any,
          }),
        )
        .mockReturnValueOnce(
          of({
            data: mockHipotecaResponse,
            status: 201,
            statusText: 'Created',
            headers: {},
            config: {} as any,
          }),
        );

      // Act
      const result = await service.createAllCustomObjects();

      // Assert
      expect(result).toEqual({
        fha: {
          poolType: 'fha',
          customObjectId: '123',
          customObjectName: 'CCROP_FHA',
          response: mockFhaResponse,
        },
        hipoteca: {
          poolType: 'hipoteca',
          customObjectId: '456',
          customObjectName: 'CCROP_HIPOTECAS',
          response: mockHipotecaResponse,
        },
      });
    });
  });
});
