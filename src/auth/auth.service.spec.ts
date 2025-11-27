import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { of, throwError } from 'rxjs';
import { AxiosResponse, AxiosError } from 'axios';

describe('AuthService', () => {
  let service: AuthService;
  let httpService: HttpService;
  let configService: ConfigService;

  const mockConfigService = {
    get: jest.fn((key: string) => {
      const config = {
        OAUTH_BASE_URL: 'https://test.example.com',
        OAUTH_TOKEN_PATH: '/oauth/token',
        OAUTH_BASIC_AUTH: 'dGVzdDp0ZXN0',
        OAUTH_GRANT_TYPE: 'client_credentials',
        OAUTH_SCOPE: 'all',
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
        AuthService,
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

    service = module.get<AuthService>(AuthService);
    httpService = module.get<HttpService>(HttpService);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getToken', () => {
    it('should successfully retrieve an OAuth token', async () => {
      // Arrange
      const mockTokenResponse = {
        access_token: 'test_access_token_12345',
        token_type: 'Bearer',
        expires_in: 3600,
      };

      const mockAxiosResponse: AxiosResponse = {
        data: mockTokenResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockHttpService.post.mockReturnValue(of(mockAxiosResponse));

      // Act
      const result = await service.getToken();

      // Assert
      expect(result).toEqual(mockTokenResponse);
      expect(httpService.post).toHaveBeenCalledTimes(1);
      expect(httpService.post).toHaveBeenCalledWith(
        'https://test.example.com/oauth/token',
        'grant_type=client_credentials&scope=all',
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: 'Basic dGVzdDp0ZXN0',
          },
        },
      );
    });

    it('should throw an error when OAuth request fails', async () => {
      // Arrange
      const mockError = {
        response: {
          status: 401,
          data: { error: 'invalid_client' },
        },
      } as AxiosError;

      mockHttpService.post.mockReturnValue(throwError(() => mockError));

      // Act & Assert
      await expect(service.getToken()).rejects.toThrow();
    });

    it('should build correct URL from environment variables', async () => {
      // Arrange
      const mockTokenResponse = {
        access_token: 'test_token',
        token_type: 'Bearer',
        expires_in: 3600,
      };

      const mockAxiosResponse: AxiosResponse = {
        data: mockTokenResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockHttpService.post.mockReturnValue(of(mockAxiosResponse));

      // Act
      await service.getToken();

      // Assert
      expect(configService.get).toHaveBeenCalledWith('OAUTH_BASE_URL');
      expect(configService.get).toHaveBeenCalledWith('OAUTH_TOKEN_PATH');
      expect(configService.get).toHaveBeenCalledWith('OAUTH_BASIC_AUTH');
      expect(configService.get).toHaveBeenCalledWith('OAUTH_GRANT_TYPE');
      expect(configService.get).toHaveBeenCalledWith('OAUTH_SCOPE');
    });

    it('should include correct headers in the request', async () => {
      // Arrange
      const mockTokenResponse = {
        access_token: 'test_token',
        token_type: 'Bearer',
        expires_in: 3600,
      };

      const mockAxiosResponse: AxiosResponse = {
        data: mockTokenResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockHttpService.post.mockReturnValue(of(mockAxiosResponse));

      // Act
      await service.getToken();

      // Assert
      const callArgs = mockHttpService.post.mock.calls[0];
      expect(callArgs[2].headers['Content-Type']).toBe(
        'application/x-www-form-urlencoded',
      );
      expect(callArgs[2].headers['Authorization']).toBe('Basic dGVzdDp0ZXN0');
    });

    it('should format request body correctly', async () => {
      // Arrange
      const mockTokenResponse = {
        access_token: 'test_token',
        token_type: 'Bearer',
        expires_in: 3600,
      };

      const mockAxiosResponse: AxiosResponse = {
        data: mockTokenResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockHttpService.post.mockReturnValue(of(mockAxiosResponse));

      // Act
      await service.getToken();

      // Assert
      const callArgs = mockHttpService.post.mock.calls[0];
      expect(callArgs[1]).toBe('grant_type=client_credentials&scope=all');
    });
  });
});
