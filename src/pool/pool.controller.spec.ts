import { Test, TestingModule } from '@nestjs/testing';
import { PoolController } from './pool.controller';
import { PoolService } from './pool.service';

describe('PoolController', () => {
  let controller: PoolController;
  let poolService: PoolService;

  const mockPoolService = {
    processPool: jest.fn(),
    getPoolData: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PoolController],
      providers: [
        {
          provide: PoolService,
          useValue: mockPoolService,
        },
      ],
    }).compile();

    controller = module.get<PoolController>(PoolController);
    poolService = module.get<PoolService>(PoolService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('processFhaPool', () => {
    it('should process fha pool successfully', async () => {
      // Arrange
      const mockResult = {
        poolType: 'fha' as const,
        idsProcessed: [33, 34],
        updateResponse: { success: true, updated: 2 },
      };

      mockPoolService.processPool.mockResolvedValue(mockResult);

      // Act
      const result = await controller.processFhaPool();

      // Assert
      expect(result).toEqual(mockResult);
      expect(poolService.processPool).toHaveBeenCalledWith('fha');
      expect(poolService.processPool).toHaveBeenCalledTimes(1);
    });

    it('should throw error when processing fails', async () => {
      // Arrange
      mockPoolService.processPool.mockRejectedValue(
        new Error('Failed to process pool'),
      );

      // Act & Assert
      await expect(controller.processFhaPool()).rejects.toThrow(
        'Failed to process pool',
      );
    });
  });

  describe('processHipotecaPool', () => {
    it('should process hipoteca pool successfully', async () => {
      // Arrange
      const mockResult = {
        poolType: 'hipoteca' as const,
        idsProcessed: [35, 36, 37],
        updateResponse: { success: true, updated: 3 },
      };

      mockPoolService.processPool.mockResolvedValue(mockResult);

      // Act
      const result = await controller.processHipotecaPool();

      // Assert
      expect(result).toEqual(mockResult);
      expect(poolService.processPool).toHaveBeenCalledWith('hipoteca');
      expect(poolService.processPool).toHaveBeenCalledTimes(1);
    });

    it('should throw error when processing fails', async () => {
      // Arrange
      mockPoolService.processPool.mockRejectedValue(
        new Error('Failed to process pool'),
      );

      // Act & Assert
      await expect(controller.processHipotecaPool()).rejects.toThrow(
        'Failed to process pool',
      );
    });
  });

  describe('processAllPools', () => {
    it('should process both fha and hipoteca pools', async () => {
      // Arrange
      const mockFhaResult = {
        poolType: 'fha' as const,
        idsProcessed: [33, 34],
        updateResponse: { success: true, updated: 2 },
      };

      const mockHipotecaResult = {
        poolType: 'hipoteca' as const,
        idsProcessed: [35],
        updateResponse: { success: true, updated: 1 },
      };

      mockPoolService.processPool
        .mockResolvedValueOnce(mockFhaResult)
        .mockResolvedValueOnce(mockHipotecaResult);

      // Act
      const result = await controller.processAllPools();

      // Assert
      expect(result).toEqual({
        fha: mockFhaResult,
        hipoteca: mockHipotecaResult,
      });
      expect(poolService.processPool).toHaveBeenCalledTimes(2);
      expect(poolService.processPool).toHaveBeenCalledWith('fha');
      expect(poolService.processPool).toHaveBeenCalledWith('hipoteca');
    });

    it('should handle partial failures gracefully', async () => {
      // Arrange
      const mockFhaResult = {
        poolType: 'fha' as const,
        idsProcessed: [33, 34],
        updateResponse: { success: true, updated: 2 },
      };

      mockPoolService.processPool
        .mockResolvedValueOnce(mockFhaResult)
        .mockRejectedValueOnce(new Error('Hipoteca pool failed'));

      // Act & Assert
      await expect(controller.processAllPools()).rejects.toThrow(
        'Hipoteca pool failed',
      );
    });
  });

  describe('getFhaPool', () => {
    it('should get fha pool data', async () => {
      // Arrange
      const mockPoolData = {
        items: [
          { id: 33, name: 'Item 1' },
          { id: 34, name: 'Item 2' },
        ],
      };

      mockPoolService.getPoolData.mockResolvedValue(mockPoolData);

      // Act
      const result = await controller.getFhaPool();

      // Assert
      expect(result).toEqual(mockPoolData);
      expect(poolService.getPoolData).toHaveBeenCalledWith('fha');
      expect(poolService.getPoolData).toHaveBeenCalledTimes(1);
    });
  });

  describe('getHipotecaPool', () => {
    it('should get hipoteca pool data', async () => {
      // Arrange
      const mockPoolData = {
        items: [{ id: 35, name: 'Item 3' }],
      };

      mockPoolService.getPoolData.mockResolvedValue(mockPoolData);

      // Act
      const result = await controller.getHipotecaPool();

      // Assert
      expect(result).toEqual(mockPoolData);
      expect(poolService.getPoolData).toHaveBeenCalledWith('hipoteca');
      expect(poolService.getPoolData).toHaveBeenCalledTimes(1);
    });
  });
});
