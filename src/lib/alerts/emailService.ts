import nodemailer from "nodemailer";
import { renderRenewalAlertEmail, RenewalEmailParams } from "./emailTemplate";

export { renderRenewalAlertEmail };
export type { RenewalEmailParams };

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  previewUrl?: string;
  error?: string;
  mode: "smtp" | "test-stream" | "mock";
}

/**
 * Dispatch renewal alert email via SMTP / Resend / Nodemailer or local mock stream
 */
export async function sendEmail(params: RenewalEmailParams): Promise<SendEmailResult> {
  const { subject, html, text } = renderRenewalAlertEmail(params);

  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = Number(process.env.SMTP_PORT) || 587;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const fromEmail = process.env.EMAIL_FROM || "renewals@vendorrenewer.com";

  // 1. If live SMTP credentials exist in environment
  if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });

      const info = await transporter.sendMail({
        from: `Vendor Renewal Tracker <${fromEmail}>`,
        to: params.recipientEmail,
        subject,
        text,
        html,
      });

      return {
        success: true,
        messageId: info.messageId,
        mode: "smtp",
      };
    } catch (err: any) {
      console.error("SMTP send error:", err);
      return {
        success: false,
        error: err.message,
        mode: "smtp",
      };
    }
  }

  // 2. In dev/test mode without external SMTP credentials
  // Generate a mock dispatch log and return preview metadata
  console.log(`\n📧 [EMAIL DISPATCH - DEV/TEST MODE]`);
  console.log(`To: ${params.recipientEmail}`);
  console.log(`Subject: ${subject}`);
  console.log(`Vendor: ${params.vendorName} ($${params.cost} / ${params.billingCycle})`);
  console.log(`Action Deadline: ${new Date(params.cancellationDeadline).toLocaleDateString()} (${params.daysUntilDeadline}d remaining)`);
  console.log(`Status: DISPATCHED SIMULATED EMAIL\n`);

  const mockMessageId = `mock-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

  return {
    success: true,
    messageId: mockMessageId,
    previewUrl: `http://localhost:3000/api/alerts/preview?contractId=${params.contractId}`,
    mode: "mock",
  };
}
