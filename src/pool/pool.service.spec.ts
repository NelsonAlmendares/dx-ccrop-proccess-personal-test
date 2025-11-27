import { Test, TestingModule } from '@nestjs/testing';
import { PoolService } from './pool.service';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth/auth.service';
import { of, throwError } from 'rxjs';
import { AxiosResponse, AxiosError } from 'axios';

describe('PoolService', () => {
  let service: PoolService;
  let httpService: HttpService;
  let configService: ConfigService;
  let authService: AuthService;

  const mockConfigService = {
    get: jest.fn((key: string) => {
      const config = {
        CCROP_BASE_URL: 'https://test.example.com',
        CCROP_POOL_FHA_PATH: '/pool/fha',
        CCROP_POOL_HIPOTECA_PATH: '/pool/hipoteca',
        CCROP_STATE_FHA_PATH: '/state/fha',
        CCROP_STATE_HIPOTECA_PATH: '/state/hipoteca',
      };
      return config[key];
    }),
  };

  const mockAuthService = {
    getToken: jest.fn(),
  };

  const mockHttpService = {
    get: jest.fn(),
    post: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PoolService,
        {
          provide: HttpService,
          useValue: mockHttpService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
      ],
    }).compile();

    service = module.get<PoolService>(PoolService);
    httpService = module.get<HttpService>(HttpService);
    configService = module.get<ConfigService>(ConfigService);
    authService = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getPoolData', () => {
    it('should fetch pool data from fha endpoint', async () => {
      // Arrange
      const mockToken = {
        access_token: 'test_token_123',
        token_type: 'Bearer',
        expires_in: 3600,
      };

      const mockPoolData = {
        items: [
          { id: 33, name: 'Item 1' },
          { id: 34, name: 'Item 2' },
        ],
      };

      const mockAxiosResponse: AxiosResponse = {
        data: mockPoolData,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockAuthService.getToken.mockResolvedValue(mockToken);
      mockHttpService.get.mockReturnValue(of(mockAxiosResponse));

      // Act
      const result = await service.getPoolData('fha');

      // Assert
      expect(result).toEqual(mockPoolData);
      expect(authService.getToken).toHaveBeenCalledTimes(1);
      expect(httpService.get).toHaveBeenCalledWith(
        'https://test.example.com/pool/fha',
        {
          headers: {
            Authorization: 'Bearer test_token_123',
          },
        },
      );
    });

    it('should fetch pool data from hipoteca endpoint', async () => {
      // Arrange
      const mockToken = {
        access_token: 'test_token_123',
        token_type: 'Bearer',
        expires_in: 3600,
      };

      const mockPoolData = {
        items: [{ id: 35, name: 'Item 3' }],
      };

      const mockAxiosResponse: AxiosResponse = {
        data: mockPoolData,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockAuthService.getToken.mockResolvedValue(mockToken);
      mockHttpService.get.mockReturnValue(of(mockAxiosResponse));

      // Act
      const result = await service.getPoolData('hipoteca');

      // Assert
      expect(result).toEqual(mockPoolData);
      expect(httpService.get).toHaveBeenCalledWith(
        'https://test.example.com/pool/hipoteca',
        expect.any(Object),
      );
    });

    it('should throw error when pool type is invalid', async () => {
      // Act & Assert
      await expect(service.getPoolData('invalid' as any)).rejects.toThrow(
        'Invalid pool type',
      );
    });

    it('should throw error when pool fetch fails', async () => {
      // Arrange
      const mockToken = {
        access_token: 'test_token_123',
        token_type: 'Bearer',
        expires_in: 3600,
      };

      const mockError = {
        response: {
          status: 500,
          data: { error: 'Internal server error' },
        },
      } as AxiosError;

      mockAuthService.getToken.mockResolvedValue(mockToken);
      mockHttpService.get.mockReturnValue(throwError(() => mockError));

      // Act & Assert
      await expect(service.getPoolData('fha')).rejects.toThrow();
    });
  });

  describe('extractIds', () => {
    it('should extract ids from items array', () => {
      // Arrange
      const poolData = {
        items: [
          { id: 33, name: 'Item 1' },
          { id: 34, name: 'Item 2' },
          { id: 35, name: 'Item 3' },
        ],
      };

      // Act
      const result = service.extractIds(poolData);

      // Assert
      expect(result).toEqual([33, 34, 35]);
    });

    it('should return empty array when items is empty', () => {
      // Arrange
      const poolData = { items: [] };

      // Act
      const result = service.extractIds(poolData);

      // Assert
      expect(result).toEqual([]);
    });

    it('should return empty array when items is undefined', () => {
      // Arrange
      const poolData = {};

      // Act
      const result = service.extractIds(poolData);

      // Assert
      expect(result).toEqual([]);
    });
  });

  describe('updateState', () => {
    it('should update state for fha pool', async () => {
      // Arrange
      const mockToken = {
        access_token: 'test_token_123',
        token_type: 'Bearer',
        expires_in: 3600,
      };

      const ids = [33, 34];
      const state = 1;

      const mockAxiosResponse: AxiosResponse = {
        data: { success: true },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockAuthService.getToken.mockResolvedValue(mockToken);
      mockHttpService.post.mockReturnValue(of(mockAxiosResponse));

      // Act
      const result = await service.updateState('fha', ids, state);

      // Assert
      expect(result).toEqual({ success: true });
      expect(authService.getToken).toHaveBeenCalledTimes(1);
      expect(httpService.post).toHaveBeenCalledWith(
        'https://test.example.com/state/fha',
        { ids, state },
        {
          headers: {
            Authorization: 'Bearer test_token_123',
            'Content-Type': 'application/json',
          },
        },
      );
    });

    it('should update state for hipoteca pool', async () => {
      // Arrange
      const mockToken = {
        access_token: 'test_token_123',
        token_type: 'Bearer',
        expires_in: 3600,
      };

      const ids = [35, 36];
      const state = 1;

      const mockAxiosResponse: AxiosResponse = {
        data: { success: true },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockAuthService.getToken.mockResolvedValue(mockToken);
      mockHttpService.post.mockReturnValue(of(mockAxiosResponse));

      // Act
      await service.updateState('hipoteca', ids, state);

      // Assert
      expect(httpService.post).toHaveBeenCalledWith(
        'https://test.example.com/state/hipoteca',
        { ids, state },
        expect.any(Object),
      );
    });

    it('should throw error when pool type is invalid', async () => {
      // Act & Assert
      await expect(
        service.updateState('invalid' as any, [1], 1),
      ).rejects.toThrow('Invalid pool type');
    });

    it('should throw error when state update fails', async () => {
      // Arrange
      const mockToken = {
        access_token: 'test_token_123',
        token_type: 'Bearer',
        expires_in: 3600,
      };

      const mockError = {
        response: {
          status: 500,
          data: { error: 'Internal server error' },
        },
      } as AxiosError;

      mockAuthService.getToken.mockResolvedValue(mockToken);
      mockHttpService.post.mockReturnValue(throwError(() => mockError));

      // Act & Assert
      await expect(service.updateState('fha', [1], 1)).rejects.toThrow();
    });
  });

  describe('processPool', () => {
    it('should process fha pool and update state', async () => {
      // Arrange
      const mockToken = {
        access_token: 'test_token_123',
        token_type: 'Bearer',
        expires_in: 3600,
      };

      const mockPoolData = {
        items: [
          { id: 33, name: 'Item 1' },
          { id: 34, name: 'Item 2' },
        ],
      };

      const mockGetResponse: AxiosResponse = {
        data: mockPoolData,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      const mockPostResponse: AxiosResponse = {
        data: { success: true, updated: 2 },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockAuthService.getToken.mockResolvedValue(mockToken);
      mockHttpService.get.mockReturnValue(of(mockGetResponse));
      mockHttpService.post.mockReturnValue(of(mockPostResponse));

      // Act
      const result = await service.processPool('fha');

      // Assert
      expect(result).toEqual({
        poolType: 'fha',
        idsProcessed: [33, 34],
        updateResponse: { success: true, updated: 2 },
      });
      expect(authService.getToken).toHaveBeenCalledTimes(2); // Once for GET, once for POST
      expect(httpService.get).toHaveBeenCalledTimes(1);
      expect(httpService.post).toHaveBeenCalledTimes(1);
    });

    it('should process hipoteca pool and update state', async () => {
      // Arrange
      const mockToken = {
        access_token: 'test_token_123',
        token_type: 'Bearer',
        expires_in: 3600,
      };

      const mockPoolData = {
        items: [{ id: 35, name: 'Item 3' }],
      };

      const mockGetResponse: AxiosResponse = {
        data: mockPoolData,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      const mockPostResponse: AxiosResponse = {
        data: { success: true, updated: 1 },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockAuthService.getToken.mockResolvedValue(mockToken);
      mockHttpService.get.mockReturnValue(of(mockGetResponse));
      mockHttpService.post.mockReturnValue(of(mockPostResponse));

      // Act
      const result = await service.processPool('hipoteca');

      // Assert
      expect(result).toEqual({
        poolType: 'hipoteca',
        idsProcessed: [35],
        updateResponse: { success: true, updated: 1 },
      });
    });

    it('should return empty result when no items in pool', async () => {
      // Arrange
      const mockToken = {
        access_token: 'test_token_123',
        token_type: 'Bearer',
        expires_in: 3600,
      };

      const mockPoolData = { items: [] };

      const mockGetResponse: AxiosResponse = {
        data: mockPoolData,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockAuthService.getToken.mockResolvedValue(mockToken);
      mockHttpService.get.mockReturnValue(of(mockGetResponse));

      // Act
      const result = await service.processPool('fha');

      // Assert
      expect(result).toEqual({
        poolType: 'fha',
        idsProcessed: [],
        updateResponse: null,
      });
      expect(httpService.post).not.toHaveBeenCalled();
    });
  });
});
