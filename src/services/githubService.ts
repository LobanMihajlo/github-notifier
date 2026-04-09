import 'dotenv/config';

interface GitHubRelease {
  tag_name: string;
}

export class GitHubService {
  private static readonly BASE_URL = 'https://api.github.com';
  private static readonly HEADERS = {
    'Accept': 'application/vnd.github+json',
    'User-Agent': 'github-notifier-app',
    'Authorization': `Bearer ${process.env.GITHUB_TOKEN}`
  };

  private static logRateLimit(headers: Headers) {
    const limit = headers.get('x-ratelimit-limit');
    const remaining = headers.get('x-ratelimit-remaining');
    const reset = headers.get('x-ratelimit-reset');

    if (reset) {
      const resetDate = new Date(Number(reset) * 1000).toLocaleTimeString();
      console.log(`[GitHub API] Limit: ${remaining}/${limit} | Resets at: ${resetDate}`);
    }
  }

  static async getRepoData(repo: string) {
    try {
      const releaseRes = await fetch(`${this.BASE_URL}/repos/${repo}/releases/latest`, {
        headers: this.HEADERS
      });

      this.logRateLimit(releaseRes.headers);

      if (releaseRes.ok) {
        const data = (await releaseRes.json()) as GitHubRelease;
        return { valid: true, exists: true, lastTag: data.tag_name };
      }

      if (releaseRes.status === 404) {
        const repoRes = await fetch(`${this.BASE_URL}/repos/${repo}`, {
          headers: this.HEADERS
        });
        
        if (repoRes.ok) {
          return { valid: true, exists: true, lastTag: null };
        }
        
        if (repoRes.status === 404) {
          return { valid: false, exists: false, reason: 'NOT_FOUND' };
        }
      }

      if (releaseRes.status === 429) return { valid: false, reason: 'RATE_LIMIT' };
      
      return { valid: false, reason: 'GITHUB_ERROR' };
    } catch (error) {
      return { valid: false, reason: 'NETWORK_ERROR' };
    }
  }
}