import { randomUUID } from 'node:crypto';
import { GitHubService } from './githubService.js';
import { prisma } from '../lib/prisma.js';
import { EmailService } from './emailService.js';

export class SubscriptionService {
  static async createSubscription(email: string, repo: string) {
    const repoStatus = await GitHubService.getRepoData(repo);

    if (!repoStatus.valid) {
      return { success: false, reason: repoStatus.reason };
    }

    try {
      const token = randomUUID();

      const subscription = await prisma.subscription.create({
        data: {
          email,
          repo,
          token: token,
          confirmed: false,
          last_seen_tag: repoStatus.lastTag ?? null,
        },
      });

      EmailService.sendConfirmation(email, repo, token);

      return { success: true, data: subscription };
    } catch (error: any) {
      if (error.code === 'P2002') {
        return { success: false, reason: 'ALREADY_SUBSCRIBED' };
      }
      throw error;
    }
  }

  static async confirmSubscription(token: string | null) {
    if (!token) {
      return { success: false, reason: 'INVALID_TOKEN' };
    }

    const subscription = await prisma.subscription.findUnique({
      where: { token },
    });

    if (!subscription) return { success: false, reason: 'INVALID_TOKEN' };

    await prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        confirmed: true,
      },
    });
    return { success: true };
  }

  static async getSubscriptionsByEmail(email: string) {
    return prisma.subscription.findMany({
      where: { email },
      select: {
        email: true,
        repo: true,
        confirmed: true,
        last_seen_tag: true,
      },
    });
  }

  static async unsubscribe(token: string | null) {
    if (!token) return { success: false, reason: 'INVALID_TOKEN' };

    try {
      const subscription = await prisma.subscription.findUnique({
        where: { token },
      });

      if (!subscription) return { success: false, reason: 'NOT_FOUND' };

      await prisma.subscription.delete({
        where: { id: subscription.id },
      });

      return { success: true };
    } catch (error) {
      return { success: false, reason: 'NOT_FOUND' };
    }
  }
}
