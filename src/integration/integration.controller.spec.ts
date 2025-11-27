import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { IntegrationController } from './integration.controller';
import { IntegrationService } from './integration.service';

describe('IntegrationController', () => {
  let controller: IntegrationController;
  let service: IntegrationService;
  let configService: ConfigService;

  const mockIntegrationService = {
    processPoolToEloqua: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      const config = {
        ELOQUA_CUSTOM_OBJECT_FHA: '850',
        ELOQUA_CUSTOM_OBJECT_HIPOTECA: '851',
      };
      return config[key];
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [IntegrationController],
      providers: [
        {
          provide: IntegrationService,
          useValue: mockIntegrationService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    controller = module.get<IntegrationController>(IntegrationController);
    service = module.get<IntegrationService>(IntegrationService);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('processFHA', () => {
    it('should process FHA pool to Eloqua', async () => {
      // Arrange
      const customObjectId = '123';
      const mockResult = {
        poolType: 'fha',
        recordsProcessed: 10,
        importDefinitionUri: '/imports/55',
        syncJobUri: '/syncs/88',
        syncStatus: { uri: '/syncs/88', status: 'success', totalRecords: 10 },
      };

      mockIntegrationService.processPoolToEloqua.mockResolvedValue(mockResult);

      // Act
      const result = await controller.processFHA(customObjectId);

      // Assert
      expect(result).toEqual(mockResult);
      expect(service.processPoolToEloqua).toHaveBeenCalledWith('fha', customObjectId);
    });

    it('should handle errors when processing FHA', async () => {
      // Arrange
      const customObjectId = '123';
      mockIntegrationService.processPoolToEloqua.mockRejectedValue(
        new Error('Processing failed'),
      );

      // Act & Assert
      await expect(controller.processFHA(customObjectId)).rejects.toThrow(
        'Processing failed',
      );
    });
  });

  describe('processHipoteca', () => {
    it('should process Hipoteca pool to Eloqua', async () => {
      // Arrange
      const customObjectId = '456';
      const mockResult = {
        poolType: 'hipoteca',
        recordsProcessed: 15,
        importDefinitionUri: '/imports/66',
        syncJobUri: '/syncs/99',
        syncStatus: { uri: '/syncs/99', status: 'success', totalRecords: 15 },
      };

      mockIntegrationService.processPoolToEloqua.mockResolvedValue(mockResult);

      // Act
      const result = await controller.processHipoteca(customObjectId);

      // Assert
      expect(result).toEqual(mockResult);
      expect(service.processPoolToEloqua).toHaveBeenCalledWith('hipoteca', customObjectId);
    });

    it('should handle errors when processing Hipoteca', async () => {
      // Arrange
      const customObjectId = '456';
      mockIntegrationService.processPoolToEloqua.mockRejectedValue(
        new Error('Processing failed'),
      );

      // Act & Assert
      await expect(controller.processHipoteca(customObjectId)).rejects.toThrow(
        'Processing failed',
      );
    });
  });

  describe('processAll', () => {
    it('should process both FHA and Hipoteca pools', async () => {
      // Arrange
      const fhaCustomObjectId = '123';
      const hipotecaCustomObjectId = '456';

      const mockFhaResult = {
        poolType: 'fha',
        recordsProcessed: 10,
        importDefinitionUri: '/imports/55',
        syncJobUri: '/syncs/88',
        syncStatus: { uri: '/syncs/88', status: 'success', totalRecords: 10 },
      };

      const mockHipotecaResult = {
        poolType: 'hipoteca',
        recordsProcessed: 15,
        importDefinitionUri: '/imports/66',
        syncJobUri: '/syncs/99',
        syncStatus: { uri: '/syncs/99', status: 'success', totalRecords: 15 },
      };

      mockIntegrationService.processPoolToEloqua
        .mockResolvedValueOnce(mockFhaResult)
        .mockResolvedValueOnce(mockHipotecaResult);

      // Act
      const result = await controller.processAll(fhaCustomObjectId, hipotecaCustomObjectId);

      // Assert
      expect(result).toEqual({
        fha: mockFhaResult,
        hipoteca: mockHipotecaResult,
      });
      expect(service.processPoolToEloqua).toHaveBeenCalledTimes(2);
      expect(service.processPoolToEloqua).toHaveBeenCalledWith('fha', fhaCustomObjectId);
      expect(service.processPoolToEloqua).toHaveBeenCalledWith('hipoteca', hipotecaCustomObjectId);
    });

    it('should handle partial failures', async () => {
      // Arrange
      const fhaCustomObjectId = '123';
      const hipotecaCustomObjectId = '456';

      const mockFhaResult = {
        poolType: 'fha',
        recordsProcessed: 10,
        importDefinitionUri: '/imports/55',
        syncJobUri: '/syncs/88',
        syncStatus: { uri: '/syncs/88', status: 'success', totalRecords: 10 },
      };

      mockIntegrationService.processPoolToEloqua
        .mockResolvedValueOnce(mockFhaResult)
        .mockRejectedValueOnce(new Error('Hipoteca processing failed'));

      // Act
      const result = await controller.processAll(fhaCustomObjectId, hipotecaCustomObjectId);

      // Assert
      expect(result.fha).toEqual(mockFhaResult);
      expect(result.hipoteca).toEqual({
        error: 'Hipoteca processing failed',
      });
    });
  });

  describe('loadFHA', () => {
    it('should load FHA pool automatically using config', async () => {
      // Arrange
      const mockResult = {
        poolType: 'fha',
        recordsProcessed: 10,
        importDefinitionUri: '/imports/55',
        syncJobUri: '/syncs/88',
        syncStatus: { uri: '/syncs/88', status: 'success', totalRecords: 10 },
      };

      mockIntegrationService.processPoolToEloqua.mockResolvedValue(mockResult);

      // Act
      const result = await controller.loadFHA();

      // Assert
      expect(result).toEqual(mockResult);
      expect(configService.get).toHaveBeenCalledWith('ELOQUA_CUSTOM_OBJECT_FHA');
      expect(service.processPoolToEloqua).toHaveBeenCalledWith('fha', '850');
    });
  });

  describe('loadHipoteca', () => {
    it('should load Hipoteca pool automatically using config', async () => {
      // Arrange
      const mockResult = {
        poolType: 'hipoteca',
        recordsProcessed: 15,
        importDefinitionUri: '/imports/66',
        syncJobUri: '/syncs/99',
        syncStatus: { uri: '/syncs/99', status: 'success', totalRecords: 15 },
      };

      mockIntegrationService.processPoolToEloqua.mockResolvedValue(mockResult);

      // Act
      const result = await controller.loadHipoteca();

      // Assert
      expect(result).toEqual(mockResult);
      expect(configService.get).toHaveBeenCalledWith('ELOQUA_CUSTOM_OBJECT_HIPOTECA');
      expect(service.processPoolToEloqua).toHaveBeenCalledWith('hipoteca', '851');
    });
  });

  describe('loadAll', () => {
    it('should load both pools automatically using config', async () => {
      // Arrange
      const mockFhaResult = {
        poolType: 'fha',
        recordsProcessed: 10,
        importDefinitionUri: '/imports/55',
        syncJobUri: '/syncs/88',
        syncStatus: { uri: '/syncs/88', status: 'success', totalRecords: 10 },
      };

      const mockHipotecaResult = {
        poolType: 'hipoteca',
        recordsProcessed: 15,
        importDefinitionUri: '/imports/66',
        syncJobUri: '/syncs/99',
        syncStatus: { uri: '/syncs/99', status: 'success', totalRecords: 15 },
      };

      mockIntegrationService.processPoolToEloqua
        .mockResolvedValueOnce(mockFhaResult)
        .mockResolvedValueOnce(mockHipotecaResult);

      // Act
      const result = await controller.loadAll();

      // Assert
      expect(result).toEqual({
        fha: mockFhaResult,
        hipoteca: mockHipotecaResult,
      });
      expect(configService.get).toHaveBeenCalledWith('ELOQUA_CUSTOM_OBJECT_FHA');
      expect(configService.get).toHaveBeenCalledWith('ELOQUA_CUSTOM_OBJECT_HIPOTECA');
      expect(service.processPoolToEloqua).toHaveBeenCalledWith('fha', '850');
      expect(service.processPoolToEloqua).toHaveBeenCalledWith('hipoteca', '851');
    });
  });
});
