import nodemailer from 'nodemailer';
import 'dotenv/config';

export class EmailService {
  private static transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT),
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  static async sendConfirmation(email: string, repo: string, token: string) {
    const confirmUrl = `http://localhost:3000/api/confirm/${token}`;

    const mailOptions = {
      from: '"GitHub Notifier" <noreply@github-notifier.com>',
      to: email,
      subject: `Confirm Subscription: ${repo}`,
      text: `Please confirm your subscription to ${repo} by clicking this link: ${confirmUrl}`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e1e4e8; border-radius: 6px; padding: 32px;">
          <h2 style="color: #24292e; margin-top: 0;">Confirm your subscription</h2>
          <p style="color: #586069; font-size: 16px; line-height: 1.5;">
            You've requested to receive email notifications whenever a new release is published for 
            <strong style="color: #24292e;">${repo}</strong>.
          </p>
          <div style="margin: 32px 0;">
            <a href="${confirmUrl}" 
               style="background-color: #2da44e; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; display: inline-block;">
               Confirm Subscription
            </a>
          </div>
          <hr style="border: 0; border-top: 1px solid #e1e4e8; margin: 32px 0;" />
          <p style="font-size: 12px; color: #6a737d; margin-bottom: 0;">
            If you didn't request this email, you can safely ignore it. 
            This link will expire soon.
          </p>
        </div>
      `,
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);

      console.log(`[Email Service] Confirmation sent to ${email}`);
      const testUrl = nodemailer.getTestMessageUrl(info);
      if (testUrl) {
        console.log(`[Email Service] Preview URL: ${testUrl}`);
      }

      return { success: true };
    } catch (error) {
      console.error('[Email Service Error]:', error);
      return { success: false, error };
    }
  }

  static async sendUpdateNotification(
    email: string,
    repo: string,
    newTag: string,
    token: string,
  ) {
    const unsubscribeUrl = `http://localhost:3000/api/unsubscribe/${token}`;
    const releaseUrl = `https://github.com/${repo}/tree/${newTag}`;

    const mailOptions = {
      from: '"GitHub Notifier" <noreply@github-notifier.com>',
      to: email,
      subject: `New Release: ${repo} ${newTag}`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e1e4e8; border-radius: 6px; padding: 32px;">
          <h2 style="color: #24292e; margin-top: 0;">New release available!</h2>
          <p style="color: #586069; font-size: 16px; line-height: 1.5;">
            Great news! A new version 
            <strong style="color: #2da44e;">${newTag}</strong> 
            has just been published for 
            <strong style="color: #24292e;">${repo}</strong>.
          </p>
          <div style="margin: 32px 0;">
            <a href="${releaseUrl}" 
               style="background-color: #24292e; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; display: inline-block;">
               View Release Notes
            </a>
          </div>
          <hr style="border: 0; border-top: 1px solid #e1e4e8; margin: 32px 0;" />
          <p style="font-size: 12px; color: #6a737d; margin-bottom: 0;">
            You received this notification because you're subscribed to updates for ${repo}. 
            No longer want these emails? 
            <a href="${unsubscribeUrl}" style="color: #0366d6; text-decoration: none;">Unsubscribe here</a>.
          </p>
        </div>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(
        `[Email Service] Update notification sent to ${email} for ${repo}`,
      );
      return { success: true };
    } catch (error) {
      console.error(
        `[Email Service Error] Failed to send update to ${email}:`,
        error,
      );
      return { success: false, error };
    }
  }
}
