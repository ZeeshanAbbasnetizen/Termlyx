import cron, { ScheduledTask } from "node-cron";
import { evaluateContractAlerts } from "./alertEngine";

let scheduledTask: ScheduledTask | null = null;

/**
 * Start background cron scheduler running daily at 00:00 UTC
 * Cron expression: '0 0 * * *' (Minute 0, Hour 0, every day)
 */
export function startAlertCronJob(cronExpression = "0 0 * * *") {
  if (scheduledTask) {
    console.log("ℹ️ Alert Cron Job is already running.");
    return scheduledTask;
  }

  console.log(`⏰ Starting Vendor Renewal Alert Cron Job with schedule: "${cronExpression}" (Daily at 00:00 UTC)`);

  scheduledTask = cron.schedule(
    cronExpression,
    async () => {
      const runTime = new Date().toISOString();
      console.log(`\n🔔 [CRON TRIGGER - ${runTime}] Starting daily contract deadline evaluation...`);
      try {
        const result = await evaluateContractAlerts();
        console.log(
          `✅ [CRON FINISHED] Evaluated: ${result.evaluatedContractsCount} contracts | Triggered: ${result.alertsTriggeredCount} | Sent: ${result.alertsSentCount} | Deduplicated: ${result.alertsSkippedDeduplicationCount} | Failed: ${result.alertsFailedCount} (${result.executionTimeMs}ms)`
        );
      } catch (error) {
        console.error("❌ [CRON ERROR] Daily contract evaluation failed:", error);
      }
    },
    {
      timezone: "UTC",
    }
  );

  return scheduledTask;
}

/**
 * Stop background cron job
 */
export function stopAlertCronJob() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
    console.log("🛑 Vendor Renewal Alert Cron Job stopped.");
  }
}
