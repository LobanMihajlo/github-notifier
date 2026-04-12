import cron from 'node-cron';
import { prisma } from '../lib/prisma.js';
import { GitHubService } from './githubService.js';
import { EmailService } from './emailService.js';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class ScannerService {
  static init() {
    cron.schedule('* * * * *', async () => {
      console.log('[Scanner]: Starting release check...');
      await this.checkUpdates();
    });

    console.log('[Scanner]: Initialized successfully');
  }

  private static async checkUpdates() {
    try {
      const subscriptions = await prisma.subscription.findMany({
        where: { confirmed: true },
      });

      const repoCache = new Map<string, string | null>();

      for (const sub of subscriptions) {
        try {
          let latestTag = repoCache.get(sub.repo);

          if (latestTag === undefined) {
            const repoData = await GitHubService.getRepoData(sub.repo);
            latestTag = repoData.lastTag || null;
            repoCache.set(sub.repo, latestTag);
          }

          if (latestTag && latestTag !== sub.last_seen_tag) {
            console.log(
              `[Scanner]: New release found for ${sub.repo}: ${latestTag}`,
            );

            await EmailService.sendUpdateNotification(
              sub.email,
              sub.repo,
              latestTag,
              sub.token!,
            );

            await prisma.subscription.update({
              where: { id: sub.id },
              data: { last_seen_tag: latestTag },
            });

            await sleep(1000);
          }
        } catch (err) {
          console.error(
            `[Scanner]: Failed to process ${sub.email} for ${sub.repo}`,
            err,
          );
        }
      }
    } catch (error) {
      console.error('[Scanner Error]:', error);
    }
  }
}
