import { Test, TestingModule } from '@nestjs/testing';
import { SchedulerService } from './scheduler.service';
import { ConfigService } from '@nestjs/config';
import { IntegrationService } from '../integration/integration.service';

describe('SchedulerService', () => {
  let service: SchedulerService;
  let configService: ConfigService;
  let integrationService: IntegrationService;

  const mockConfigService = {
    get: jest.fn((key: string) => {
      const config = {
        CRON_ENABLED: 'true',
        CRON_POOL_FHA_ENABLED: 'true',
        CRON_POOL_HIPOTECA_ENABLED: 'true',
        ELOQUA_CUSTOM_OBJECT_FHA: '850',
        ELOQUA_CUSTOM_OBJECT_HIPOTECA: '851',
      };
      return config[key];
    }),
  };

  const mockIntegrationService = {
    processPoolToEloqua: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SchedulerService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: IntegrationService,
          useValue: mockIntegrationService,
        },
      ],
    }).compile();

    service = module.get<SchedulerService>(SchedulerService);
    configService = module.get<ConfigService>(ConfigService);
    integrationService = module.get<IntegrationService>(IntegrationService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('handleCronJob', () => {
    it('should skip execution when cron is disabled', async () => {
      // Arrange
      mockConfigService.get.mockImplementation((key: string) => {
        if (key === 'CRON_ENABLED') return 'false';
        return null;
      });

      // Act
      await service.handleCronJob();

      // Assert
      expect(integrationService.processPoolToEloqua).not.toHaveBeenCalled();
    });

    it('should skip execution when already processing', async () => {
      // Arrange
      mockConfigService.get.mockImplementation((key: string) => {
        const config = {
          CRON_ENABLED: 'true',
          CRON_POOL_FHA_ENABLED: 'true',
          ELOQUA_CUSTOM_OBJECT_FHA: '850',
        };
        return config[key];
      });

      // Simulate concurrent execution
      mockIntegrationService.processPoolToEloqua.mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 1000)),
      );

      // Act - Start two jobs simultaneously
      const job1 = service.handleCronJob();
      const job2 = service.handleCronJob();

      await Promise.all([job1, job2]);

      // Assert - Only one should have executed
      expect(integrationService.processPoolToEloqua).toHaveBeenCalledTimes(1);
    });

    it('should process FHA pool when enabled', async () => {
      // Arrange
      mockConfigService.get.mockImplementation((key: string) => {
        const config = {
          CRON_ENABLED: 'true',
          CRON_POOL_FHA_ENABLED: 'true',
          CRON_POOL_HIPOTECA_ENABLED: 'false',
          ELOQUA_CUSTOM_OBJECT_FHA: '850',
        };
        return config[key];
      });

      const mockResult = {
        poolType: 'fha',
        recordsProcessed: 10,
        syncStatus: { status: 'success' },
      };

      mockIntegrationService.processPoolToEloqua.mockResolvedValue(mockResult);

      // Act
      await service.handleCronJob();

      // Assert
      expect(integrationService.processPoolToEloqua).toHaveBeenCalledWith('fha', '850');
      expect(integrationService.processPoolToEloqua).toHaveBeenCalledTimes(1);
    });

    it('should process HIPOTECA pool when enabled', async () => {
      // Arrange
      mockConfigService.get.mockImplementation((key: string) => {
        const config = {
          CRON_ENABLED: 'true',
          CRON_POOL_FHA_ENABLED: 'false',
          CRON_POOL_HIPOTECA_ENABLED: 'true',
          ELOQUA_CUSTOM_OBJECT_HIPOTECA: '851',
        };
        return config[key];
      });

      const mockResult = {
        poolType: 'hipoteca',
        recordsProcessed: 15,
        syncStatus: { status: 'success' },
      };

      mockIntegrationService.processPoolToEloqua.mockResolvedValue(mockResult);

      // Act
      await service.handleCronJob();

      // Assert
      expect(integrationService.processPoolToEloqua).toHaveBeenCalledWith('hipoteca', '851');
      expect(integrationService.processPoolToEloqua).toHaveBeenCalledTimes(1);
    });

    it('should process both pools when both are enabled', async () => {
      // Arrange
      mockConfigService.get.mockImplementation((key: string) => {
        const config = {
          CRON_ENABLED: 'true',
          CRON_POOL_FHA_ENABLED: 'true',
          CRON_POOL_HIPOTECA_ENABLED: 'true',
          ELOQUA_CUSTOM_OBJECT_FHA: '850',
          ELOQUA_CUSTOM_OBJECT_HIPOTECA: '851',
        };
        return config[key];
      });

      const mockFhaResult = {
        poolType: 'fha',
        recordsProcessed: 10,
        syncStatus: { status: 'success' },
      };

      const mockHipotecaResult = {
        poolType: 'hipoteca',
        recordsProcessed: 15,
        syncStatus: { status: 'success' },
      };

      mockIntegrationService.processPoolToEloqua
        .mockResolvedValueOnce(mockFhaResult)
        .mockResolvedValueOnce(mockHipotecaResult);

      // Act
      await service.handleCronJob();

      // Assert
      expect(integrationService.processPoolToEloqua).toHaveBeenCalledWith('fha', '850');
      expect(integrationService.processPoolToEloqua).toHaveBeenCalledWith('hipoteca', '851');
      expect(integrationService.processPoolToEloqua).toHaveBeenCalledTimes(2);
    });

    it('should continue processing other pools if one fails', async () => {
      // Arrange
      mockConfigService.get.mockImplementation((key: string) => {
        const config = {
          CRON_ENABLED: 'true',
          CRON_POOL_FHA_ENABLED: 'true',
          CRON_POOL_HIPOTECA_ENABLED: 'true',
          ELOQUA_CUSTOM_OBJECT_FHA: '850',
          ELOQUA_CUSTOM_OBJECT_HIPOTECA: '851',
        };
        return config[key];
      });

      const mockHipotecaResult = {
        poolType: 'hipoteca',
        recordsProcessed: 15,
        syncStatus: { status: 'success' },
      };

      mockIntegrationService.processPoolToEloqua
        .mockRejectedValueOnce(new Error('FHA processing failed'))
        .mockResolvedValueOnce(mockHipotecaResult);

      // Act
      await service.handleCronJob();

      // Assert - Both should have been attempted
      expect(integrationService.processPoolToEloqua).toHaveBeenCalledTimes(2);
    });

    it('should skip when no pools are configured', async () => {
      // Arrange
      mockConfigService.get.mockImplementation((key: string) => {
        const config = {
          CRON_ENABLED: 'true',
          CRON_POOL_FHA_ENABLED: 'false',
          CRON_POOL_HIPOTECA_ENABLED: 'false',
        };
        return config[key];
      });

      // Act
      await service.handleCronJob();

      // Assert
      expect(integrationService.processPoolToEloqua).not.toHaveBeenCalled();
    });
  });

  describe('runManually', () => {
    it('should execute cron job manually', async () => {
      // Arrange
      mockConfigService.get.mockImplementation((key: string) => {
        const config = {
          CRON_ENABLED: 'true',
          CRON_POOL_FHA_ENABLED: 'true',
          ELOQUA_CUSTOM_OBJECT_FHA: '850',
        };
        return config[key];
      });

      const mockResult = {
        poolType: 'fha',
        recordsProcessed: 10,
        syncStatus: { status: 'success' },
      };

      mockIntegrationService.processPoolToEloqua.mockResolvedValue(mockResult);

      // Act
      await service.runManually();

      // Assert
      expect(integrationService.processPoolToEloqua).toHaveBeenCalledWith('fha', '850');
    });
  });
});
