import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SubscriptionService } from '../services/subscriptionService.js';
import { prisma } from '../lib/prisma.js';
import { GitHubService } from '../services/githubService.js';
import { EmailService } from '../services/emailService.js';

// Мокаємо всі залежності
vi.mock('../lib/prisma.js', () => ({
  prisma: {
    subscription: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      findMany: vi.fn(),
    },
  },
}));

vi.mock('../services/githubService.js', () => ({
  GitHubService: {
    getRepoData: vi.fn(),
  },
}));

vi.mock('../services/emailService.js', () => ({
  EmailService: {
    sendConfirmation: vi.fn(),
  },
}));

describe('SubscriptionService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createSubscription', () => {
    it('should create a subscription and send confirmation email', async () => {
      (GitHubService.getRepoData as any).mockResolvedValue({
        valid: true,
        lastTag: 'v1.0.0',
      });

      const mockSub = {
        id: 1,
        email: 'test@test.com',
        repo: 'a/b',
        token: 'uuid',
      };
      (prisma.subscription.create as any).mockResolvedValue(mockSub);

      const result = await SubscriptionService.createSubscription(
        'test@test.com',
        'a/b',
      );

      expect(result.success).toBe(true);
      expect(prisma.subscription.create).toHaveBeenCalled();
      expect(EmailService.sendConfirmation).toHaveBeenCalled();
    });

    it('should return error if repository is invalid', async () => {
      (GitHubService.getRepoData as any).mockResolvedValue({
        valid: false,
        reason: 'NOT_FOUND',
      });

      const result = await SubscriptionService.createSubscription(
        'test@test.com',
        'invalid/repo',
      );

      expect(result.success).toBe(false);
      expect(result.reason).toBe('NOT_FOUND');
      expect(prisma.subscription.create).not.toHaveBeenCalled();
    });

    it('should return ALREADY_SUBSCRIBED on Prisma unique constraint error', async () => {
      (GitHubService.getRepoData as any).mockResolvedValue({ valid: true });

      const prismaError = new Error('Unique constraint failed');
      (prismaError as any).code = 'P2002';
      (prisma.subscription.create as any).mockRejectedValue(prismaError);

      const result = await SubscriptionService.createSubscription(
        'test@test.com',
        'a/b',
      );

      expect(result.success).toBe(false);
      expect(result.reason).toBe('ALREADY_SUBSCRIBED');
    });

    it('should rethrow non-P2002 Prisma errors', async () => {
      (GitHubService.getRepoData as any).mockResolvedValue({
        valid: true,
        lastTag: 'v1.0.0',
      });

      const prismaError = new Error('Database unavailable');
      (prismaError as any).code = 'P1001';
      (prisma.subscription.create as any).mockRejectedValue(prismaError);

      await expect(
        SubscriptionService.createSubscription('test@test.com', 'a/b'),
      ).rejects.toThrow('Database unavailable');
    });
  });

  describe('confirmSubscription', () => {
    it('should confirm subscription if token is valid', async () => {
      const mockSub = { id: 123, token: 'valid-token' };
      (prisma.subscription.findUnique as any).mockResolvedValue(mockSub);

      const result =
        await SubscriptionService.confirmSubscription('valid-token');

      expect(result.success).toBe(true);
      expect(prisma.subscription.update).toHaveBeenCalledWith({
        where: { id: 123 },
        data: { confirmed: true },
      });
    });

    it('should return error for non-existent token', async () => {
      (prisma.subscription.findUnique as any).mockResolvedValue(null);

      const result =
        await SubscriptionService.confirmSubscription('fake-token');

      expect(result.success).toBe(false);
      expect(result.reason).toBe('INVALID_TOKEN');
    });

    it('should return INVALID_TOKEN when token is null', async () => {
      const result = await SubscriptionService.confirmSubscription(null);

      expect(result.success).toBe(false);
      expect(result.reason).toBe('INVALID_TOKEN');
      expect(prisma.subscription.findUnique).not.toHaveBeenCalled();
    });
  });

  describe('getSubscriptionsByEmail', () => {
    it('should return selected subscription fields for email', async () => {
      const rows = [
        {
          email: 'test@test.com',
          repo: 'a/b',
          confirmed: true,
          last_seen_tag: 'v1.0.0',
        },
      ];
      (prisma.subscription.findMany as any).mockResolvedValue(rows);

      const result =
        await SubscriptionService.getSubscriptionsByEmail('test@test.com');

      expect(result).toEqual(rows);
      expect(prisma.subscription.findMany).toHaveBeenCalledWith({
        where: { email: 'test@test.com' },
        select: {
          email: true,
          repo: true,
          confirmed: true,
          last_seen_tag: true,
        },
      });
    });
  });

  describe('unsubscribe', () => {
    it('should delete subscription if found', async () => {
      (prisma.subscription.findUnique as any).mockResolvedValue({
        id: 1,
        token: 'unsub-tok',
      });

      const result = await SubscriptionService.unsubscribe('unsub-tok');

      expect(result.success).toBe(true);
      expect(prisma.subscription.delete).toHaveBeenCalled();
    });

    it('should return INVALID_TOKEN when token is null', async () => {
      const result = await SubscriptionService.unsubscribe(null);

      expect(result.success).toBe(false);
      expect(result.reason).toBe('INVALID_TOKEN');
      expect(prisma.subscription.findUnique).not.toHaveBeenCalled();
    });

    it('should return NOT_FOUND when subscription does not exist', async () => {
      (prisma.subscription.findUnique as any).mockResolvedValue(null);

      const result = await SubscriptionService.unsubscribe('missing-token');

      expect(result.success).toBe(false);
      expect(result.reason).toBe('NOT_FOUND');
      expect(prisma.subscription.delete).not.toHaveBeenCalled();
    });

    it('should return NOT_FOUND when delete throws', async () => {
      (prisma.subscription.findUnique as any).mockResolvedValue({
        id: 42,
        token: 'tok',
      });
      (prisma.subscription.delete as any).mockRejectedValue(
        new Error('Delete failed'),
      );

      const result = await SubscriptionService.unsubscribe('tok');

      expect(result.success).toBe(false);
      expect(result.reason).toBe('NOT_FOUND');
    });
  });
});
