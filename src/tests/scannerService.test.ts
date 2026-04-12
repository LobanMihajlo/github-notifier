import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ScannerService } from '../services/scannerService.js';
import { prisma } from '../lib/prisma.js';
import { GitHubService } from '../services/githubService.js';
import { EmailService } from '../services/emailService.js';

vi.mock('../lib/prisma.js', () => ({
  prisma: {
    subscription: {
      findMany: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock('../services/githubService.js', () => ({
  GitHubService: { getRepoData: vi.fn() },
}));

vi.mock('../services/emailService.js', () => ({
  EmailService: { sendUpdateNotification: vi.fn() },
}));

describe('ScannerService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  describe('checkUpdates', () => {
    it('should notify users and update tag when a new version is found', async () => {
      (prisma.subscription.findMany as any).mockResolvedValue([
        {
          id: 1,
          email: 'user@test.com',
          repo: 'owner/repo',
          last_seen_tag: 'v1.0.0',
          token: 'tok',
        },
      ]);
      (GitHubService.getRepoData as any).mockResolvedValue({
        lastTag: 'v1.1.0',
      });

      await (ScannerService as any).checkUpdates();

      expect(EmailService.sendUpdateNotification).toHaveBeenCalled();
      expect(prisma.subscription.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { last_seen_tag: 'v1.1.0' },
      });
    });

    it('should NOT notify if the tag has not changed', async () => {
      (prisma.subscription.findMany as any).mockResolvedValue([
        {
          id: 2,
          email: 'user@test.com',
          repo: 'owner/repo',
          last_seen_tag: 'v1.0.0',
        },
      ]);
      (GitHubService.getRepoData as any).mockResolvedValue({
        lastTag: 'v1.0.0',
      });

      await (ScannerService as any).checkUpdates();

      expect(EmailService.sendUpdateNotification).not.toHaveBeenCalled();
      expect(prisma.subscription.update).not.toHaveBeenCalled();
    });

    it('should continue processing other subscriptions if one fails', async () => {
      (prisma.subscription.findMany as any).mockResolvedValue([
        {
          id: 1,
          email: 'fail@test.com',
          repo: 'bad/repo',
          last_seen_tag: 'v1',
          token: 'tok1',
        },
        {
          id: 2,
          email: 'ok@test.com',
          repo: 'good/repo',
          last_seen_tag: 'v1',
          token: 'tok2',
        },
      ]);

      (GitHubService.getRepoData as any)
        .mockRejectedValueOnce(new Error('GitHub Down'))
        .mockResolvedValueOnce({ lastTag: 'v2' });

      await (ScannerService as any).checkUpdates();

      expect(EmailService.sendUpdateNotification).toHaveBeenCalledWith(
        'ok@test.com',
        'good/repo',
        'v2',
        expect.any(String),
      );
    });

    it('should call GitHub only once for duplicate repos in the same scan', async () => {
      (prisma.subscription.findMany as any).mockResolvedValue([
        {
          id: 1,
          email: 'a@test.com',
          repo: 'same/repo',
          last_seen_tag: 'v1.0.0',
          token: 'tok1',
        },
        {
          id: 2,
          email: 'b@test.com',
          repo: 'same/repo',
          last_seen_tag: 'v1.0.0',
          token: 'tok2',
        },
      ]);
      (GitHubService.getRepoData as any).mockResolvedValue({
        lastTag: 'v1.1.0',
      });

      await (ScannerService as any).checkUpdates();

      expect(GitHubService.getRepoData).toHaveBeenCalledTimes(1);
      expect(EmailService.sendUpdateNotification).toHaveBeenCalledTimes(2);
      expect(prisma.subscription.update).toHaveBeenCalledTimes(2);
    });

    it('should handle top-level subscription query failure gracefully', async () => {
      (prisma.subscription.findMany as any).mockRejectedValue(
        new Error('DB unavailable'),
      );

      await expect(
        (ScannerService as any).checkUpdates(),
      ).resolves.toBeUndefined();

      expect(console.error).toHaveBeenCalledWith(
        '[Scanner Error]:',
        expect.any(Error),
      );
      expect(GitHubService.getRepoData).not.toHaveBeenCalled();
      expect(EmailService.sendUpdateNotification).not.toHaveBeenCalled();
    });
  });
});
