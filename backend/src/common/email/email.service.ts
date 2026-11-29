import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailStatus } from '@prisma/client';
import { createTransport, type Transporter } from 'nodemailer';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: Transporter | null = null;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const host = this.config.get<string>('SMTP_HOST')?.trim();
    const user = this.config.get<string>('SMTP_USER')?.trim();
    const pass = this.config.get<string>('SMTP_PASS')?.trim();

    if (host && user && pass) {
      const port = Number(this.config.get<string | number>('SMTP_PORT') ?? 587);
      const secureEnv = String(this.config.get<string>('SMTP_SECURE') ?? 'false').toLowerCase();
      const secure = secureEnv === 'true' || port === 465;

      this.transporter = createTransport({
        host,
        port,
        secure,
        auth: { user, pass },
      });
      this.logger.log(`Email transporter initialized (${host}:${port})`);
    } else {
      this.logger.warn(
        'SMTP credentials not set — email delivery is disabled (emails will be logged as SKIPPED). ' +
          'Set SMTP_HOST, SMTP_USER, and SMTP_PASS in backend/.env to enable live email sending.',
      );
    }
  }

  private get from(): string {
    return (
      this.config.get<string>('SMTP_FROM')?.trim() ||
      '"SkillSwap" <noreply@skillswap.app>'
    );
  }

  private get frontendUrl(): string {
    return (this.config.get<string>('FRONTEND_URL') || 'http://localhost:5173').replace(/\/+$/, '');
  }

  isConfigured(): boolean {
    return this.transporter !== null;
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async sendMail(opts: {
    to: string;
    subject: string;
    html: string;
    eventType: string;
    userId?: string;
    ignoreUserPreference?: boolean;
  }) {
    let status: EmailStatus = EmailStatus.SKIPPED;
    let errorMsg: string | null = null;
    let sentAt: Date | null = null;

    try {
      if (opts.userId && !opts.ignoreUserPreference) {
        const userPref = await this.prisma.user.findUnique({
          where: { id: opts.userId },
          select: { emailNotifications: true },
        });
        if (userPref && userPref.emailNotifications === false) {
          errorMsg = 'Recipient disabled email notifications';
          await this.recordLog({ ...opts, status: EmailStatus.SKIPPED, error: errorMsg, sentAt: null });
          return;
        }
      }

      if (!this.transporter) {
        errorMsg = 'SMTP credentials not configured';
        await this.recordLog({ ...opts, status: EmailStatus.SKIPPED, error: errorMsg, sentAt: null });
        return;
      }

      await this.transporter.sendMail({
        from: this.from,
        to: opts.to,
        subject: opts.subject,
        html: opts.html,
      });

      status = EmailStatus.SENT;
      sentAt = new Date();
      this.logger.debug(`Email sent to ${opts.to}: ${opts.subject}`);
    } catch (err) {
      status = EmailStatus.FAILED;
      errorMsg = (err as Error).message;
      this.logger.error(`Failed to send email to ${opts.to}: ${errorMsg}`);
    }

    await this.recordLog({
      to: opts.to,
      subject: opts.subject,
      eventType: opts.eventType,
      userId: opts.userId,
      status,
      error: errorMsg,
      sentAt,
    });
  }

  private async recordLog(entry: {
    to: string;
    subject: string;
    eventType: string;
    userId?: string;
    status: EmailStatus;
    error: string | null;
    sentAt: Date | null;
  }) {
    try {
      await this.prisma.emailLog.create({
        data: {
          userId: entry.userId ?? null,
          recipientEmail: entry.to,
          subject: entry.subject,
          eventType: entry.eventType,
          status: entry.status,
          error: entry.error,
          sentAt: entry.sentAt,
        },
      });
    } catch (logErr) {
      this.logger.warn(`Failed to write EmailLog: ${(logErr as Error).message}`);
    }
  }

  async getUserEmailLogs(userId: string, limit = 10) {
    return this.prisma.emailLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  // ─── Pre-built notification templates ────────────────────────────────────────

  async sendExchangeRequest(opts: {
    userId: string;
    toEmail: string;
    toName: string;
    senderName: string;
    offeredSkill: string;
    requestedSkill: string;
    requestId?: string;
  }) {
    const ctaPath = opts.requestId ? `/app/requests/${opts.requestId}` : '/app/requests';
    await this.sendMail({
      userId: opts.userId,
      eventType: 'EXCHANGE_REQUEST',
      to: opts.toEmail,
      subject: `New Skill Exchange Request from ${opts.senderName}`,
      html: this.wrap(`
        <h2 style="color:#4f46e5;margin-top:0">New Skill Exchange Request</h2>
        <p>Hi ${this.escapeHtml(opts.toName)},</p>
        <p><strong>${this.escapeHtml(opts.senderName)}</strong> wants to exchange skills with you on SkillSwap!</p>
        <div style="background:#f5f3ff;border-radius:12px;padding:16px;margin:16px 0">
          <p style="margin:0"><strong>They offer to teach:</strong> ${this.escapeHtml(opts.offeredSkill)}</p>
          <p style="margin:8px 0 0"><strong>They want to learn:</strong> ${this.escapeHtml(opts.requestedSkill)}</p>
        </div>
        <p>Log in to review their profile and accept or decline the request.</p>
        <a href="${this.frontendUrl}${ctaPath}" style="display:inline-block;background:#4f46e5;color:white;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600">Review Request</a>
      `),
    });
  }

  async sendExchangeAccepted(opts: {
    userId: string;
    toEmail: string;
    toName: string;
    acceptorName: string;
    offeredSkill: string;
    requestedSkill: string;
    requestId?: string;
  }) {
    const ctaPath = opts.requestId ? `/app/sessions/new?exchangeId=${opts.requestId}` : '/app/sessions/new';
    await this.sendMail({
      userId: opts.userId,
      eventType: 'EXCHANGE_ACCEPTED',
      to: opts.toEmail,
      subject: `${opts.acceptorName} accepted your skill exchange!`,
      html: this.wrap(`
        <h2 style="color:#4f46e5;margin-top:0">Exchange Request Accepted</h2>
        <p>Hi ${this.escapeHtml(opts.toName)},</p>
        <p>Great news! <strong>${this.escapeHtml(opts.acceptorName)}</strong> accepted your skill exchange request.</p>
        <div style="background:#f0fdf4;border-radius:12px;padding:16px;margin:16px 0">
          <p style="margin:0"><strong>Exchange:</strong> ${this.escapeHtml(opts.offeredSkill)} &harr; ${this.escapeHtml(opts.requestedSkill)}</p>
        </div>
        <p>You can now schedule your first online or in-person learning session together.</p>
        <a href="${this.frontendUrl}${ctaPath}" style="display:inline-block;background:#4f46e5;color:white;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600">Schedule Session</a>
      `),
    });
  }

  async sendExchangeRejected(opts: {
    userId: string;
    toEmail: string;
    toName: string;
    rejectorName: string;
    offeredSkill: string;
    requestedSkill: string;
  }) {
    await this.sendMail({
      userId: opts.userId,
      eventType: 'EXCHANGE_DECLINED',
      to: opts.toEmail,
      subject: `Exchange request update from ${opts.rejectorName}`,
      html: this.wrap(`
        <h2 style="color:#4f46e5;margin-top:0">Exchange Request Update</h2>
        <p>Hi ${this.escapeHtml(opts.toName)},</p>
        <p><strong>${this.escapeHtml(opts.rejectorName)}</strong> declined your skill exchange request (${this.escapeHtml(opts.offeredSkill)} &harr; ${this.escapeHtml(opts.requestedSkill)}).</p>
        <p>Check Smart Matches to connect with other peers who match your learning goals.</p>
        <a href="${this.frontendUrl}/app/matches" style="display:inline-block;background:#4f46e5;color:white;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600">Explore Matches</a>
      `),
    });
  }

  async sendSessionScheduled(opts: {
    userId: string;
    toEmail: string;
    toName: string;
    schedulerName: string;
    skillName: string;
    scheduledAt: Date;
    duration: number;
    mode: string;
    meetingLink?: string | null;
    location?: string | null;
    sessionId?: string;
  }) {
    await this.sendSessionEmail({
      ...opts,
      eventType: 'SESSION_SCHEDULED',
      subject: `New ${opts.skillName} session scheduled`,
      heading: 'Session Scheduled',
      intro: `<strong>${this.escapeHtml(opts.schedulerName)}</strong> scheduled a <strong>${this.escapeHtml(opts.skillName)}</strong> session with you.`,
    });
  }

  async sendSessionRescheduled(opts: {
    userId: string;
    toEmail: string;
    toName: string;
    schedulerName: string;
    skillName: string;
    scheduledAt: Date;
    duration: number;
    mode: string;
    meetingLink?: string | null;
    location?: string | null;
    sessionId?: string;
  }) {
    await this.sendSessionEmail({
      ...opts,
      eventType: 'SESSION_REMINDER',
      subject: `Session rescheduled: ${opts.skillName}`,
      heading: 'Session Rescheduled',
      intro: `<strong>${this.escapeHtml(opts.schedulerName)}</strong> updated the schedule for your <strong>${this.escapeHtml(opts.skillName)}</strong> session.`,
    });
  }

  private async sendSessionEmail(opts: {
    userId: string;
    toEmail: string;
    toName: string;
    skillName: string;
    scheduledAt: Date;
    duration: number;
    mode: string;
    meetingLink?: string | null;
    location?: string | null;
    sessionId?: string;
    eventType: string;
    subject: string;
    heading: string;
    intro: string;
  }) {
    const dateStr = opts.scheduledAt.toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const locationLine =
      opts.mode === 'ONLINE'
        ? opts.meetingLink
          ? `<strong>Video Room:</strong> <a href="${this.escapeHtml(opts.meetingLink)}" style="color:#4f46e5">${this.escapeHtml(opts.meetingLink)}</a>`
          : '<strong>Format:</strong> Online Session'
        : `<strong>Location:</strong> ${this.escapeHtml(opts.location || 'In-Person')}`;

    const ctaPath = opts.sessionId ? `/app/sessions/${opts.sessionId}` : '/app/sessions';

    await this.sendMail({
      userId: opts.userId,
      eventType: opts.eventType,
      to: opts.toEmail,
      subject: opts.subject,
      html: this.wrap(`
        <h2 style="color:#4f46e5;margin-top:0">${this.escapeHtml(opts.heading)}</h2>
        <p>Hi ${this.escapeHtml(opts.toName)},</p>
        <p>${opts.intro}</p>
        <div style="background:#f5f3ff;border-radius:12px;padding:16px;margin:16px 0">
          <p style="margin:0"><strong>When:</strong> ${this.escapeHtml(dateStr)}</p>
          <p style="margin:8px 0 0"><strong>Duration:</strong> ${opts.duration} minutes</p>
          <p style="margin:8px 0 0">${locationLine}</p>
        </div>
        <a href="${this.frontendUrl}${ctaPath}" style="display:inline-block;background:#4f46e5;color:white;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600">View Session</a>
      `),
    });
  }

  async sendSessionCompleted(opts: {
    userId: string;
    toEmail: string;
    toName: string;
    actorName: string;
    skillName: string;
    sessionId?: string;
  }) {
    const ctaPath = opts.sessionId ? `/app/sessions/${opts.sessionId}` : '/app/reviews';
    await this.sendMail({
      userId: opts.userId,
      eventType: 'SESSION_COMPLETED',
      to: opts.toEmail,
      subject: `Session completed: ${opts.skillName} — leave a review`,
      html: this.wrap(`
        <h2 style="color:#4f46e5;margin-top:0">Session Completed</h2>
        <p>Hi ${this.escapeHtml(opts.toName)},</p>
        <p><strong>${this.escapeHtml(opts.actorName)}</strong> marked your <strong>${this.escapeHtml(opts.skillName)}</strong> session as completed.</p>
        <p>You can now leave a peer rating and review to help strengthen trust across the SkillSwap community.</p>
        <a href="${this.frontendUrl}${ctaPath}" style="display:inline-block;background:#4f46e5;color:white;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600">Leave a Review</a>
      `),
    });
  }

  async sendSessionCancelled(opts: {
    userId: string;
    toEmail: string;
    toName: string;
    cancellerName: string;
    skillName: string;
    scheduledAt: Date;
  }) {
    const dateStr = opts.scheduledAt.toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    await this.sendMail({
      userId: opts.userId,
      eventType: 'SESSION_CANCELLED',
      to: opts.toEmail,
      subject: `Session cancelled: ${opts.skillName}`,
      html: this.wrap(`
        <h2 style="color:#4f46e5;margin-top:0">Session Cancelled</h2>
        <p>Hi ${this.escapeHtml(opts.toName)},</p>
        <p><strong>${this.escapeHtml(opts.cancellerName)}</strong> cancelled the <strong>${this.escapeHtml(opts.skillName)}</strong> session scheduled for <strong>${this.escapeHtml(dateStr)}</strong>.</p>
        <p>You can schedule another session anytime.</p>
        <a href="${this.frontendUrl}/app/sessions/new" style="display:inline-block;background:#4f46e5;color:white;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600">Schedule Another</a>
      `),
    });
  }

  async sendNewReview(opts: {
    userId: string;
    toEmail: string;
    toName: string;
    authorName: string;
    skillName: string;
    rating: number;
    comment?: string | null;
  }) {
    await this.sendMail({
      userId: opts.userId,
      eventType: 'NEW_REVIEW',
      to: opts.toEmail,
      subject: `You received a ${opts.rating}-star review on SkillSwap`,
      html: this.wrap(`
        <h2 style="color:#4f46e5;margin-top:0">New Peer Review Received</h2>
        <p>Hi ${this.escapeHtml(opts.toName)},</p>
        <p><strong>${this.escapeHtml(opts.authorName)}</strong> left you a <strong>${opts.rating}/5</strong> star review for <strong>${this.escapeHtml(opts.skillName)}</strong>.</p>
        ${
          opts.comment
            ? `<blockquote style="border-left:3px solid #a855f7;margin:16px 0;padding:8px 14px;background:#faf5ff;border-radius:0 8px 8px 0;color:#334155">"${this.escapeHtml(opts.comment)}"</blockquote>`
            : ''
        }
        <a href="${this.frontendUrl}/app/reviews" style="display:inline-block;background:#4f46e5;color:white;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600">View Reviews</a>
      `),
    });
  }

  async sendPasswordReset(opts: {
    userId: string;
    toEmail: string;
    resetToken: string;
  }) {
    const resetLink = `${this.frontendUrl}/reset-password?token=${encodeURIComponent(opts.resetToken)}`;
    await this.sendMail({
      userId: opts.userId,
      eventType: 'PASSWORD_RESET',
      ignoreUserPreference: true,
      to: opts.toEmail,
      subject: 'Reset your SkillSwap password',
      html: this.wrap(`
        <h2 style="color:#4f46e5;margin-top:0">Reset Your Password</h2>
        <p>We received a request to reset the password for your SkillSwap account.</p>
        <p>Click the button below to choose a new password. This link expires in 1 hour.</p>
        <a href="${resetLink}" style="display:inline-block;background:#4f46e5;color:white;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600">Reset Password</a>
        <p style="margin-top:16px;font-size:12px;color:#64748b">If you did not request a password reset, you can safely ignore this email.</p>
      `),
    });
  }

  private wrap(body: string): string {
    return `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width"/></head>
      <body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a">
        <div style="max-width:580px;margin:40px auto;background:white;border-radius:16px;padding:32px;box-shadow:0 4px 24px rgba(79,70,229,0.08)">
          <div style="text-align:center;margin-bottom:24px">
            <span style="display:inline-block;background:linear-gradient(135deg,#4f46e5,#a855f7);color:white;font-weight:700;font-size:18px;padding:8px 20px;border-radius:999px">SkillSwap</span>
          </div>
          ${body}
          <hr style="margin:24px 0;border:none;border-top:1px solid #e2e8f0"/>
          <p style="color:#94a3b8;font-size:12px;text-align:center;margin:0">
            You can manage email notification preferences in SkillSwap Settings.<br/>
            &copy; ${new Date().getFullYear()} SkillSwap &mdash; Peer-to-peer student skill exchange
          </p>
        </div>
      </body>
      </html>
    `;
  }
}
