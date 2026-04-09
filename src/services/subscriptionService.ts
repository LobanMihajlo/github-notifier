import { randomUUID } from 'node:crypto';
import { GitHubService } from "./githubService.js";
import { prisma } from "../lib/prisma.js";

export class SubscriptionService {
  static async createSubscription(email: string, repo: string) {
    const repoStatus = await GitHubService.getRepoData(repo);

    if (!repoStatus.valid) {
      return { success: false, reason: repoStatus.reason };
    }

    try {
      const subscription = await prisma.subscription.create({
        data: {
          email,
          repo,
          token: randomUUID(),
          confirmed: false,
          last_seen_tag: repoStatus.lastTag ?? null,
        },
      });

      return { success: true, data: subscription };
    } catch (error: any) {
      if (error.code === 'P2002') {
        return { success: false, reason: 'ALREADY_SUBSCRIBED' };
      }
      throw error;
    }
  }
}