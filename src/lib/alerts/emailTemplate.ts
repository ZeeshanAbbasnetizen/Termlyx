import { formatCurrency } from "../spendMetrics";

export interface RenewalEmailParams {
  vendorName: string;
  vendorCategory: string;
  cost: number;
  currency?: string;
  billingCycle: string;
  renewalDate: Date | string;
  cancellationDeadline: Date | string;
  daysUntilDeadline: number;
  daysUntilRenewal: number;
  isNoticeWindowActive: boolean;
  autoRenews: boolean;
  organizationName: string;
  recipientName?: string | null;
  recipientEmail: string;
  contractId: string;
  dashboardUrl?: string;
}

/**
 * Generate responsive, modern HTML email template for Contract Renewal Alerts
 * Pure string generation with zero Node-specific runtime dependencies (Client & Server safe)
 */
export function renderRenewalAlertEmail(params: RenewalEmailParams): {
  subject: string;
  html: string;
  text: string;
} {
  const formattedCost = formatCurrency(params.cost, params.currency || "USD");
  const renewalDateStr = new Date(params.renewalDate).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const deadlineDateStr = new Date(params.cancellationDeadline).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const isUrgent = params.isNoticeWindowActive || params.daysUntilDeadline <= 14;
  const baseUrl = params.dashboardUrl || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const reviewUrl = `${baseUrl}?contractId=${params.contractId}`;

  const subject = params.isNoticeWindowActive
    ? `🚨 URGENT: Opt-out deadline active for ${params.vendorName} renewal (${formattedCost})`
    : `⚠️ Renewal Alert: ${params.vendorName} renewal in ${params.daysUntilRenewal} days (${params.organizationName})`;

  const text = `
RENEWAL REMINDER: ${params.vendorName} (${params.vendorCategory})
Organization: ${params.organizationName}
Recipient: ${params.recipientName || params.recipientEmail}

Upcoming Renewal Cost: ${formattedCost} / ${params.billingCycle}
Renewal Date: ${renewalDateStr} (${params.daysUntilRenewal} days remaining)
Cancellation/Opt-out Deadline: ${deadlineDateStr} (${params.daysUntilDeadline} days remaining)
Auto-renews: ${params.autoRenews ? "YES" : "NO"}

${params.isNoticeWindowActive ? "URGENT NOTICE: You are inside the cancellation notice window. Action is required immediately." : ""}

Review this contract and manage terms in your command center:
${reviewUrl}
  `.trim();

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#090d16;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#f1f5f9;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#090d16;padding:30px 15px;">
    <tr>
      <td align="center">
        <!-- Main Card Container -->
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width:580px;background-color:#0f172a;border:1px solid #1e293b;border-radius:16px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,0.5);">
          
          <!-- Header Banner -->
          <tr>
            <td style="padding:28px 32px 20px;background:linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%);border-bottom:1px solid #1e293b;">
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <div style="display:inline-block;padding:4px 10px;background:rgba(99,102,241,0.2);border:1px solid rgba(99,102,241,0.4);border-radius:6px;font-size:11px;font-weight:700;color:#a5b4fc;text-transform:uppercase;letter-spacing:0.5px;">
                      ${params.organizationName} • Renewal Notice
                    </div>
                    <h1 style="margin:12px 0 4px;font-size:20px;font-weight:800;color:#ffffff;line-height:1.3;">
                      ${params.vendorName}
                    </h1>
                    <p style="margin:0;font-size:13px;color:#94a3b8;">
                      Category: <span style="color:#c7d2fe;font-weight:600;">${params.vendorCategory}</span>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Alert Urgency Banner -->
          <tr>
            <td style="padding:16px 32px 0;">
              ${
                params.isNoticeWindowActive
                  ? `<div style="padding:14px 18px;background:rgba(225,29,72,0.15);border:1px solid rgba(244,63,94,0.4);border-radius:10px;color:#fecdd3;">
                      <div style="font-size:13px;font-weight:700;color:#fda4af;margin-bottom:2px;">🚨 Cancellation Notice Window Active</div>
                      <div style="font-size:12px;color:#cbd5e1;line-height:1.4;">
                        The opt-out cutoff deadline is <strong>${deadlineDateStr}</strong> (${params.daysUntilDeadline <= 0 ? "PASSED / TODAY" : params.daysUntilDeadline + " days remaining"}). To prevent automatic charge, notice must be served immediately.
                      </div>
                    </div>`
                  : `<div style="padding:12px 18px;background:rgba(99,102,241,0.1);border:1px solid rgba(99,102,241,0.3);border-radius:10px;color:#c7d2fe;">
                      <div style="font-size:12px;color:#e0e7ff;line-height:1.4;">
                        Upcoming renewal in <strong>${params.daysUntilRenewal} days</strong>. Notice to cancel or renegotiate must be submitted by <strong>${deadlineDateStr}</strong>.
                      </div>
                    </div>`
              }
            </td>
          </tr>

          <!-- Key Financial & Contract Terms Grid -->
          <tr>
            <td style="padding:20px 32px;">
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#090d16;border:1px solid #1e293b;border-radius:12px;overflow:hidden;">
                <tr>
                  <td width="50%" style="padding:14px 16px;border-right:1px solid #1e293b;border-bottom:1px solid #1e293b;">
                    <span style="font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;">Upcoming Renewal Cost</span>
                    <div style="font-size:17px;font-weight:800;color:#ffffff;margin-top:2px;">${formattedCost}</div>
                    <span style="font-size:11px;color:#94a3b8;">${params.billingCycle} cycle</span>
                  </td>
                  <td width="50%" style="padding:14px 16px;border-bottom:1px solid #1e293b;">
                    <span style="font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;">Action / Opt-out Deadline</span>
                    <div style="font-size:15px;font-weight:700;color:${isUrgent ? "#fda4af" : "#ffffff"};margin-top:2px;">${deadlineDateStr}</div>
                    <span style="font-size:11px;color:${isUrgent ? "#fb7185" : "#94a3b8"};font-weight:600;">${params.daysUntilDeadline} days remaining</span>
                  </td>
                </tr>
                <tr>
                  <td width="50%" style="padding:14px 16px;border-right:1px solid #1e293b;">
                    <span style="font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;">Scheduled Renewal Date</span>
                    <div style="font-size:14px;font-weight:600;color:#e2e8f0;margin-top:2px;">${renewalDateStr}</div>
                    <span style="font-size:11px;color:#94a3b8;">${params.daysUntilRenewal} days remaining</span>
                  </td>
                  <td width="50%" style="padding:14px 16px;">
                    <span style="font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;">Auto-Renew Policy</span>
                    <div style="font-size:14px;font-weight:700;color:${params.autoRenews ? "#34d399" : "#cbd5e1"};margin-top:2px;">
                      ${params.autoRenews ? "Auto-Renews Enabled" : "Manual Renewal Only"}
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Direct Review CTA Button -->
          <tr>
            <td style="padding:0 32px 28px;text-align:center;">
              <table role="presentation" border="0" cellspacing="0" cellpadding="0" style="margin:0 auto;">
                <tr>
                  <td align="center" style="background-color:#4f46e5;border-radius:10px;box-shadow:0 4px 14px rgba(79,70,229,0.4);">
                    <a href="${reviewUrl}" target="_blank" style="display:inline-block;padding:12px 28px;font-size:13px;font-weight:700;color:#ffffff;text-decoration:none;letter-spacing:0.3px;">
                      Review Contract &amp; Take Action &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:18px 32px;background-color:#0b0f19;border-top:1px solid #1e293b;text-align:center;font-size:11px;color:#64748b;line-height:1.5;">
              This automated notification was generated by the <strong>Vendor &amp; Contract Renewal Tracker</strong> for <strong>${params.organizationName}</strong>.<br>
              To configure lead times and notification channels, visit your Organization Notification Settings.
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  return { subject, html, text };
}
