import { Test, TestingModule } from '@nestjs/testing';
import { EloquaController } from './eloqua.controller';
import { EloquaService } from './eloqua.service';

describe('EloquaController', () => {
  let controller: EloquaController;
  let eloquaService: EloquaService;

  const mockEloquaService = {
    createCustomObjectForPool: jest.fn(),
    createAllCustomObjects: jest.fn(),
    loadCustomObjectDefinition: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EloquaController],
      providers: [
        {
          provide: EloquaService,
          useValue: mockEloquaService,
        },
      ],
    }).compile();

    controller = module.get<EloquaController>(EloquaController);
    eloquaService = module.get<EloquaService>(EloquaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('createFhaCustomObject', () => {
    it('should create FHA custom object successfully', async () => {
      // Arrange
      const mockResult = {
        poolType: 'fha' as const,
        customObjectId: '123',
        customObjectName: 'CCROP_FHA',
        response: {
          id: '123',
          name: 'CCROP_FHA',
        },
      };

      mockEloquaService.createCustomObjectForPool.mockResolvedValue(mockResult);

      // Act
      const result = await controller.createFhaCustomObject();

      // Assert
      expect(result).toEqual(mockResult);
      expect(eloquaService.createCustomObjectForPool).toHaveBeenCalledWith('fha');
      expect(eloquaService.createCustomObjectForPool).toHaveBeenCalledTimes(1);
    });

    it('should throw error when creation fails', async () => {
      // Arrange
      mockEloquaService.createCustomObjectForPool.mockRejectedValue(
        new Error('Failed to create custom object'),
      );

      // Act & Assert
      await expect(controller.createFhaCustomObject()).rejects.toThrow(
        'Failed to create custom object',
      );
    });
  });

  describe('createHipotecaCustomObject', () => {
    it('should create Hipoteca custom object successfully', async () => {
      // Arrange
      const mockResult = {
        poolType: 'hipoteca' as const,
        customObjectId: '456',
        customObjectName: 'CCROP_HIPOTECAS',
        response: {
          id: '456',
          name: 'CCROP_HIPOTECAS',
        },
      };

      mockEloquaService.createCustomObjectForPool.mockResolvedValue(mockResult);

      // Act
      const result = await controller.createHipotecaCustomObject();

      // Assert
      expect(result).toEqual(mockResult);
      expect(eloquaService.createCustomObjectForPool).toHaveBeenCalledWith(
        'hipoteca',
      );
      expect(eloquaService.createCustomObjectForPool).toHaveBeenCalledTimes(1);
    });

    it('should throw error when creation fails', async () => {
      // Arrange
      mockEloquaService.createCustomObjectForPool.mockRejectedValue(
        new Error('Failed to create custom object'),
      );

      // Act & Assert
      await expect(controller.createHipotecaCustomObject()).rejects.toThrow(
        'Failed to create custom object',
      );
    });
  });

  describe('createAllCustomObjects', () => {
    it('should create both custom objects successfully', async () => {
      // Arrange
      const mockResult = {
        fha: {
          poolType: 'fha' as const,
          customObjectId: '123',
          customObjectName: 'CCROP_FHA',
          response: { id: '123', name: 'CCROP_FHA' },
        },
        hipoteca: {
          poolType: 'hipoteca' as const,
          customObjectId: '456',
          customObjectName: 'CCROP_HIPOTECAS',
          response: { id: '456', name: 'CCROP_HIPOTECAS' },
        },
      };

      mockEloquaService.createAllCustomObjects.mockResolvedValue(mockResult);

      // Act
      const result = await controller.createAllCustomObjects();

      // Assert
      expect(result).toEqual(mockResult);
      expect(eloquaService.createAllCustomObjects).toHaveBeenCalledTimes(1);
    });

    it('should handle partial failures', async () => {
      // Arrange
      mockEloquaService.createAllCustomObjects.mockRejectedValue(
        new Error('Failed to create one or more custom objects'),
      );

      // Act & Assert
      await expect(controller.createAllCustomObjects()).rejects.toThrow(
        'Failed to create one or more custom objects',
      );
    });
  });

  describe('getFhaDefinition', () => {
    it('should return FHA custom object definition', () => {
      // Arrange
      const mockDefinition = {
        name: 'CCROP_FHA',
        displayName: 'CCROP - FHA Loans',
        description: 'Test',
        folderId: '18520',
        identifierFieldName: 'Email1',
        fields: [],
      };

      mockEloquaService.loadCustomObjectDefinition.mockReturnValue(
        mockDefinition,
      );

      // Act
      const result = controller.getFhaDefinition();

      // Assert
      expect(result).toEqual(mockDefinition);
      expect(eloquaService.loadCustomObjectDefinition).toHaveBeenCalledWith('fha');
    });
  });

  describe('getHipotecaDefinition', () => {
    it('should return Hipoteca custom object definition', () => {
      // Arrange
      const mockDefinition = {
        name: 'CCROP_HIPOTECAS',
        displayName: 'CCROP - Hipotecas',
        description: 'Test',
        folderId: '18520',
        identifierFieldName: 'Email1',
        fields: [],
      };

      mockEloquaService.loadCustomObjectDefinition.mockReturnValue(
        mockDefinition,
      );

      // Act
      const result = controller.getHipotecaDefinition();

      // Assert
      expect(result).toEqual(mockDefinition);
      expect(eloquaService.loadCustomObjectDefinition).toHaveBeenCalledWith(
        'hipoteca',
      );
    });
  });
});
