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
