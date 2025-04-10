import { FastifyReply, FastifyRequest } from 'fastify';
import { describe, expect, test, vi } from 'vitest';
import { CookiesPolicyController } from '../../../src/controllers/cookies-policy.controller';
import { CookiesPolicyService } from '../../../src/services/cookies-policy.service';
import { CreateUserCookiesPolicyBody } from '../../../src/types/cookies-policy.types';

vi.mock('../../../src/services/cookies-policy.service');

describe('CookiesPolicyController', () => {
  test('Should responde with 200 if the cookie policy is created successfully', async () => {
    const mockRequest = {
      body: {
        userId: '12345',
        date: new Date().toISOString(),
        content: 'I accept the cookie policies',
        municipalityId: '67890',
      } as CreateUserCookiesPolicyBody,
    } as FastifyRequest<{ Body: CreateUserCookiesPolicyBody }>;

    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    (CookiesPolicyService.createUserCookiesPolicy as any).mockResolvedValue(
      mockRequest.body
    );

    await CookiesPolicyController.createUserCookiesPolicy(
      mockRequest,
      mockReply
    );

    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith({
      message: 'Cookie policy created successfully',
      data: mockRequest.body,
    });
  });

  test('Should respond with 400 if an error occurs in the service', async () => {
    const mockRequest = {
      body: {
        userId: '12345',
        date: new Date().toISOString(),
        content: 'I accept the cookie policies',
        municipalityId: '67890',
      } as CreateUserCookiesPolicyBody,
    } as FastifyRequest<{ Body: CreateUserCookiesPolicyBody }>;

    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    (CookiesPolicyService.createUserCookiesPolicy as any).mockRejectedValue(
      new Error('Unexpected Error')
    );

    await CookiesPolicyController.createUserCookiesPolicy(
      mockRequest,
      mockReply
    );

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      message: 'Unexpected Error',
    });
  });
});

describe('CookiesPolicyController - getUserCookiesPolicy', () => {
  test('Should respond with 200 and return cookie policy if found', async () => {
    const mockUserId = '12345';
    const mockRequest = {
      params: { userId: mockUserId },
    } as FastifyRequest<{ Params: { userId: string } }>;

    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    const mockData = {
      user_id: mockUserId,
      municipality_id: '67890',
      content: 'I accept the cookie policies',
      date: new Date().toISOString(),
    };

    (CookiesPolicyService.getUserCookiesPolicy as any).mockResolvedValue(
      mockData
    );

    await CookiesPolicyController.getUserCookiesPolicy(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith({
      message: 'Cookie policy retrieved successfully',
      data: mockData,
    });
  });

  test('Should respond with 404 if no cookie policy found', async () => {
    const mockRequest = {
      params: { userId: 'nonexistent' },
    } as FastifyRequest<{ Params: { userId: string } }>;

    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    (CookiesPolicyService.getUserCookiesPolicy as any).mockResolvedValue(null);

    await CookiesPolicyController.getUserCookiesPolicy(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(404);
    expect(mockReply.send).toHaveBeenCalledWith({
      message: 'User not found',
    });
  });

  test('Should respond with 400 if an error occurs in the service', async () => {
    const mockRequest = {
      params: { userId: '12345' },
    } as FastifyRequest<{ Params: { userId: string } }>;

    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    (CookiesPolicyService.getUserCookiesPolicy as any).mockRejectedValue(
      new Error('Unexpected Error')
    );

    await CookiesPolicyController.getUserCookiesPolicy(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      message: 'Unexpected Error',
    });
  });
});
