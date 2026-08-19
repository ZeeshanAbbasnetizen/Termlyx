import { evaluateContractAlerts } from "../src/lib/alerts/alertEngine";
import { startAlertCronJob } from "../src/lib/alerts/cron";
import { prisma } from "../src/lib/db";

async function main() {
  const args = process.argv.slice(2);
  const isOnce = args.includes("--once") || args.length === 0;
  const isDaemon = args.includes("--daemon");

  console.log("==========================================================");
  console.log("🚀 Vendor & Contract Renewal Alert Worker");
  console.log("==========================================================\n");

  if (isOnce && !isDaemon) {
    console.log("⚡ Executing one-time contract deadline evaluation...\n");
    try {
      const result = await evaluateContractAlerts();
      console.log("\n----------------------------------------------------------");
      console.log("📊 Alert Evaluation Summary:");
      console.log(`- Evaluated Contracts: ${result.evaluatedContractsCount}`);
      console.log(`- Alerts Triggered:    ${result.alertsTriggeredCount}`);
      console.log(`- Emails Dispatched:   ${result.alertsSentCount}`);
      console.log(`- Deduplicated/Skipped: ${result.alertsSkippedDeduplicationCount}`);
      console.log(`- Failed Dispatches:   ${result.alertsFailedCount}`);
      console.log(`- Execution Latency:   ${result.executionTimeMs}ms`);
      console.log("----------------------------------------------------------\n");

      if (result.logs.length > 0) {
        console.log("📋 Dispatched Alert Logs:");
        result.logs.forEach((log, idx) => {
          console.log(`  [${idx + 1}] [${log.status}] ${log.vendorName} -> ${log.recipientEmail}`);
          console.log(`      Tag: ${log.thresholdTag}`);
          console.log(`      Message: ${log.message}\n`);
        });
      }

      await prisma.$disconnect();
      process.exit(0);
    } catch (error) {
      console.error("❌ Evaluation failed:", error);
      await prisma.$disconnect();
      process.exit(1);
    }
  }

  if (isDaemon) {
    console.log("⏰ Starting continuous background worker (Daily at 00:00 UTC)...");
    startAlertCronJob("0 0 * * *");

    // Also run an initial evaluation on startup
    console.log("🔍 Running initial startup evaluation...");
    evaluateContractAlerts()
      .then((res) => {
        console.log(`✅ Initial startup run complete: ${res.alertsSentCount} sent, ${res.alertsSkippedDeduplicationCount} deduplicated.`);
      })
      .catch((err) => {
        console.error("Initial run error:", err);
      });

    // Keep process alive
    process.on("SIGINT", async () => {
      console.log("\n🛑 Shutting down alert worker daemon...");
      await prisma.$disconnect();
      process.exit(0);
    });
  }
}

main().catch(console.error);
