import { randomUUID } from "node:crypto";
import { GitHubService } from "./githubService.js";
import { prisma } from "../lib/prisma.js";
import { EmailService } from "./emailService.js";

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
      if (error.code === "P2002") {
        return { success: false, reason: "ALREADY_SUBSCRIBED" };
      }
      throw error;
    }
  }

  static async confirmSubscription(token: string | null) {
    if (!token) {
      return { success: false, reason: "INVALID_TOKEN" };
    }

    const subscription = await prisma.subscription.findUnique({
      where: { token },
    });

    if (!subscription) return { success: false, reason: "INVALID_TOKEN" };

    await prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        confirmed: true,
        token: null,
      },
    });
    return { success: true };
  }
}
