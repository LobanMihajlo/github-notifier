import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GitHubService } from '../services/githubService.js';

describe('GitHubService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getRepoData', () => {
    
    it('should return valid: true and the latest tag for a valid repository', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        headers: new Headers({
          'x-ratelimit-remaining': '4999',
          'x-ratelimit-reset': '1672531200'
        }),
        json: async () => [
          { name: 'v2.1.0' },
          { name: 'v2.0.0' }
        ]
      });

      const result = await GitHubService.getRepoData('fastify/fastify');

      expect(result).toEqual({
        valid: true,
        lastTag: 'v2.1.0'
      });
      
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/repos/fastify/fastify/tags'),
        expect.any(Object)
      );
    });

    it('should return lastTag: null if the repository exists but has no tags', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        headers: new Headers({ 'x-ratelimit-remaining': '4999' }),
        json: async () => []
      });

      const result = await GitHubService.getRepoData('user/new-repo');

      expect(result.valid).toBe(true);
      expect(result.lastTag).toBeNull();
    });

    it('should return valid: false and reason: INVALID_FORMAT for incorrect repo strings', async () => {
      const result = await GitHubService.getRepoData('invalid-format');

      expect(result.valid).toBe(false);
      expect(result.reason).toBe('INVALID_FORMAT');
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('should return valid: false and reason: NOT_FOUND for 404 status', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        headers: new Headers({ 'x-ratelimit-remaining': '4999' })
      });

      const result = await GitHubService.getRepoData('nonexistent/repo');

      expect(result.valid).toBe(false);
      expect(result.reason).toBe('NOT_FOUND');
    });

    it('should return valid: false and reason: RATE_LIMIT for 429 status', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        headers: new Headers({})
      });

      const result = await GitHubService.getRepoData('any/repo');

      expect(result.valid).toBe(false);
      expect(result.reason).toBe('RATE_LIMIT');
    });

    it('should return valid: false and reason: RATE_LIMIT for 403 status', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        headers: new Headers({})
      });

      const result = await GitHubService.getRepoData('any/repo');

      expect(result.valid).toBe(false);
      expect(result.reason).toBe('RATE_LIMIT');
    });

    it('should return valid: false and reason: GITHUB_ERROR for unknown statuses', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        headers: new Headers({})
      });

      const result = await GitHubService.getRepoData('any/repo');

      expect(result.valid).toBe(false);
      expect(result.reason).toBe('GITHUB_ERROR');
    });

    it('should handle network failures gracefully', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('Connection timeout'));

      const result = await GitHubService.getRepoData('any/repo');

      expect(result.valid).toBe(false);
      expect(result.reason).toBe('NETWORK_ERROR');
    });
  });
});