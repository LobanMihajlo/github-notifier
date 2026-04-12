import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EmailService } from '../services/emailService.js';
import nodemailer from 'nodemailer';

vi.mock('nodemailer', () => ({
  default: {
    createTransport: vi.fn().mockReturnValue({
      sendMail: vi.fn(),
    }),
    getTestMessageUrl: vi
      .fn()
      .mockReturnValue('https://ethereal.email/message/test'),
  },
}));

describe('EmailService', () => {
  const mockedTransport = vi.mocked(nodemailer.createTransport());

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('sendConfirmation', () => {
    it('should return success: true and send confirmation with correct links', async () => {
      mockedTransport.sendMail.mockResolvedValue({
        messageId: 'conf-123',
      } as any);

      const repo = 'owner/repo';
      const token = 'token-xyz';
      const result = await EmailService.sendConfirmation(
        'user@test.com',
        repo,
        token,
      );

      expect(result.success).toBe(true);
      const mailOptions = mockedTransport.sendMail.mock.calls[0]![0];

      expect(mailOptions.to).toBe('user@test.com');
      expect(mailOptions.subject).toContain(repo);
      expect(mailOptions.html).toContain(
        `http://localhost:3000/api/confirm/${token}`,
      );
    });

    it('should return success: false and log error when confirmation fails', async () => {
      mockedTransport.sendMail.mockRejectedValue(new Error('SMTP Down'));
      const consoleSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      const result = await EmailService.sendConfirmation('a@b.com', 'r', 't');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });
  });

  describe('sendUpdateNotification', () => {
    it('should send update notification with valid GitHub and unsubscribe links', async () => {
      mockedTransport.sendMail.mockResolvedValue({
        messageId: 'upd-456',
      } as any);

      const repo = 'facebook/react';
      const tag = 'v19.0.0';
      const token = 'unsub-789';

      const result = await EmailService.sendUpdateNotification(
        'sub@test.com',
        repo,
        tag,
        token,
      );

      expect(result.success).toBe(true);
      const mailOptions = mockedTransport.sendMail.mock.calls[0]![0];

      expect(mailOptions.html).toContain(
        `https://github.com/${repo}/tree/${tag}`,
      );
      expect(mailOptions.html).toContain(
        `http://localhost:3000/api/unsubscribe/${token}`,
      );
    });

    it('should return success: false and catch error when update fails', async () => {
      mockedTransport.sendMail.mockRejectedValue(
        new Error('Rate limit reached'),
      );
      const consoleSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      const result = await EmailService.sendUpdateNotification(
        'u@e.com',
        'r',
        't',
        'tok',
      );

      expect(result.success).toBe(false);
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Failed to send update'),
        expect.any(Error),
      );

      consoleSpy.mockRestore();
    });
  });
});
