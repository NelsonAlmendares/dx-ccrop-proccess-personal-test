import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthService;

  const mockAuthService = {
    getToken: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getToken', () => {
    it('should return an OAuth token', async () => {
      // Arrange
      const mockTokenResponse = {
        access_token: 'test_token_12345',
        token_type: 'Bearer',
        expires_in: 3600,
      };

      mockAuthService.getToken.mockResolvedValue(mockTokenResponse);

      // Act
      const result = await controller.getToken();

      // Assert
      expect(result).toEqual(mockTokenResponse);
      expect(authService.getToken).toHaveBeenCalledTimes(1);
    });

    it('should throw an error when token retrieval fails', async () => {
      // Arrange
      mockAuthService.getToken.mockRejectedValue(
        new Error('Failed to obtain OAuth token'),
      );

      // Act & Assert
      await expect(controller.getToken()).rejects.toThrow(
        'Failed to obtain OAuth token',
      );
    });
  });
});
