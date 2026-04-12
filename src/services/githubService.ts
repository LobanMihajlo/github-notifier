import 'dotenv/config';

interface GitHubTag {
  name: string;
}

export class GitHubService {
  private static readonly BASE_URL = 'https://api.github.com';
  private static readonly HEADERS = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'github-notifier-app',
    Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
  };

  private static logRateLimit(headers: Headers) {
    const limit = headers.get('x-ratelimit-limit');
    const remaining = headers.get('x-ratelimit-remaining');
    const reset = headers.get('x-ratelimit-reset');

    if (reset) {
      const resetDate = new Date(Number(reset) * 1000).toLocaleTimeString();
      console.log(
        `[GitHub API] Limit: ${remaining}/${limit} | Resets at: ${resetDate}`,
      );
    }
  }

  static async getRepoData(repo: string) {
    const repoRegex = /^[a-zA-Z0-9-._]+\/[a-zA-Z0-9-._]+$/;
    if (!repoRegex.test(repo)) {
      return { valid: false, reason: 'INVALID_FORMAT' };
    }

    try {
      const response = await fetch(`${this.BASE_URL}/repos/${repo}/tags`, {
        headers: this.HEADERS,
      });

      this.logRateLimit(response.headers);

      if (response.ok) {
        const tags = (await response.json()) as GitHubTag[];
        const lastTag = tags[0]?.name ?? null;

        return { valid: true, lastTag };
      }

      if (response.status === 404) {
        return { valid: false, reason: 'NOT_FOUND' };
      }

      if (response.status === 403 || response.status === 429) {
        return { valid: false, reason: 'RATE_LIMIT' };
      }

      return { valid: false, reason: 'GITHUB_ERROR' };
    } catch (error) {
      return { valid: false, reason: 'NETWORK_ERROR' };
    }
  }
}
