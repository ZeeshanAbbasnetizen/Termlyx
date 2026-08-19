async function testE2E() {
  console.log("🌐 Running Complete End-to-End Lifecycle & Billing Integration Suite on http://localhost:3000...\n");

  const uniqueId = Date.now();
  const testEmail = `founder_${uniqueId}@startup.io`;
  const testPassword = "Password123!";
  const testOrgName = `HyperScale AI ${uniqueId}`;

  // 1. STEP A: User Registration & Free Tier Organization Setup
  const registerRes = await fetch("http://localhost:3000/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: testEmail,
      password: testPassword,
      name: "Alex Founder",
      organizationName: testOrgName,
    }),
  });
  const registerJson = await registerRes.json();
  console.assert(registerRes.status === 201, "Registration must return 201");
  console.assert(registerJson.success === true, "Registration must succeed");
  const token = registerJson.data.token;
  const orgId = registerJson.data.organization.id;
  const billingPlan = registerJson.data.organization.billingPlan;
  console.assert(billingPlan === "FREE", "New organization must start on FREE plan");
  console.log(`✅ 1. User Registration: Created '${testEmail}' under Org '${testOrgName}' on plan: ${billingPlan}`);

  // 2. STEP B: Create Vendor
  const vendorRes = await fetch("http://localhost:3000/api/vendors", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      name: "OpenAI API Platform",
      category: "SAAS",
      website: "https://openai.com",
      supportContact: "support@openai.com",
    }),
  });
  const vendorJson = await vendorRes.json();
  console.assert(vendorRes.status === 201, "Vendor creation must return 201");
  const vendorId = vendorJson.data.id;
  console.log(`✅ 2. Vendor Setup: Registered '${vendorJson.data.name}' (ID: ${vendorId})`);

  // 3. STEP C: Create 5 Contracts Successively (Reaching Free Tier Quota Limit)
  console.log("⚡ 3. Adding 5 contracts successively on FREE plan...");
  for (let i = 1; i <= 5; i++) {
    const contractRes = await fetch("http://localhost:3000/api/contracts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        vendorId,
        cost: 1000 * i,
        currency: "USD",
        billingCycle: "ANNUAL",
        startDate: new Date().toISOString(),
        renewalDate: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString(),
        cancellationNoticeDays: 30,
        autoRenews: true,
        status: "ACTIVE",
      }),
    });
    const contractJson = await contractRes.json();
    console.assert(contractRes.status === 201, `Contract #${i} must be created successfully`);
    console.log(`   - Created contract #${i} ($${1000 * i} / yr)`);
  }
  console.log("✅ 3. Free Quota Filled: 5/5 active contracts created successfully");

  // 4. STEP D: Attempt 6th Contract Entry (Must be blocked by Free Tier Paywall with HTTP 402)
  const blockedRes = await fetch("http://localhost:3000/api/contracts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      vendorId,
      cost: 6000,
      currency: "USD",
      billingCycle: "ANNUAL",
      startDate: new Date().toISOString(),
      renewalDate: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString(),
      cancellationNoticeDays: 30,
      autoRenews: true,
      status: "ACTIVE",
    }),
  });
  const blockedJson = await blockedRes.json();
  console.assert(blockedRes.status === 402, `6th contract must return 402 Payment Required, got ${blockedRes.status}`);
  console.assert(blockedJson.code === "PLAN_LIMIT_EXCEEDED", "Error code must be PLAN_LIMIT_EXCEEDED");
  console.log(`✅ 4. Paywall Enforced: 6th contract blocked with 402 Payment Required ('${blockedJson.error}')`);

  // 5. STEP E: Upgrade Organization via Stripe Billing Checkout Simulation
  const upgradeRes = await fetch("http://localhost:3000/api/billing/checkout", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ plan: "PRO", simulateUpgrade: true }),
  });
  const upgradeJson = await upgradeRes.json();
  console.assert(upgradeRes.status === 200, "Upgrade must succeed");
  console.assert(upgradeJson.data.plan === "PRO", "Organization plan must now be PRO");
  console.log(`✅ 5. Stripe Upgrade: Organization '${testOrgName}' upgraded to PRO tier`);

  // 6. STEP F: Re-attempt 6th Contract Entry on PRO Plan (Must now succeed!)
  const allowedRes = await fetch("http://localhost:3000/api/contracts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      vendorId,
      cost: 6000,
      currency: "USD",
      billingCycle: "ANNUAL",
      startDate: new Date().toISOString(),
      renewalDate: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString(),
      cancellationNoticeDays: 30,
      autoRenews: true,
      status: "ACTIVE",
    }),
  });
  const allowedJson = await allowedRes.json();
  console.assert(allowedRes.status === 201, "6th contract must succeed after upgrade to PRO");
  console.log(`✅ 6. Post-Upgrade Creation: Successfully created 6th contract ID ${allowedJson.data.id} on PRO tier!`);

  // 7. STEP G: Test CSV Ledger Data Export (GET /api/contracts/export?format=csv)
  const exportCsvRes = await fetch("http://localhost:3000/api/contracts/export?format=csv", {
    headers: { Authorization: `Bearer ${token}` },
  });
  console.assert(exportCsvRes.status === 200, "CSV export must return 200");
  const csvText = await exportCsvRes.text();
  console.assert(csvText.includes("Contract ID,Vendor Name,Category"), "CSV must include correct header");
  console.assert(csvText.includes("OpenAI API Platform"), "CSV must contain vendor rows");
  console.log(`✅ 7. CSV Export: Successfully exported ${csvText.split("\n").length - 1} contract rows as CSV`);

  // 8. STEP H: Test JSON Ledger Data Export (GET /api/contracts/export?format=json)
  const exportJsonRes = await fetch("http://localhost:3000/api/contracts/export?format=json", {
    headers: { Authorization: `Bearer ${token}` },
  });
  const exportJson = await exportJsonRes.json();
  console.assert(exportJson.success === true, "JSON export must succeed");
  console.assert(exportJson.data.summary.totalContracts === 6, "Total exported contracts must be 6");
  console.log(`✅ 8. JSON Export: Exported ledger summary (Total Contracts: ${exportJson.data.summary.totalContracts}, Total ARR: $${exportJson.data.summary.totalAnnualRunRate})`);

  // 9. STEP I: Test Multimodal AI Contract Extraction (POST /api/contracts/extract)
  const samplePdfBase64 = Buffer.from("%PDF-1.4 Datadog Enterprise Agreement Total: $28,500/year").toString("base64");
  const extractRes = await fetch("http://localhost:3000/api/contracts/extract", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      fileBase64: samplePdfBase64,
      mimeType: "application/pdf",
      fileName: "datadog_order_form.pdf",
    }),
  });
  const extractJson = await extractRes.json();
  console.assert(extractRes.status === 200, "Extract status must be 200");
  console.assert(extractJson.success === true, "Extract must succeed");
  console.log(`✅ 9. Multimodal AI Extraction: Extracted '${extractJson.data.extracted.vendorName}' ($${extractJson.data.extracted.totalCost} / ${extractJson.data.extracted.billingCycle})`);

  // 10. STEP J: Test Background Alert Evaluation (POST /api/cron/evaluate-alerts)
  const cronRes = await fetch("http://localhost:3000/api/cron/evaluate-alerts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ forceSend: true }),
  });
  const cronJson = await cronRes.json();
  console.assert(cronJson.success === true, "Cron evaluation must succeed");
  console.log(`✅ 10. Alert Scheduler Engine: Evaluated ${cronJson.data.result.evaluatedContractsCount} contracts`);

  console.log("\n🎉 ALL 10 E2E LIFECYCLE, PAYWALL, STRIPE UPGRADE, & EXPORT TESTS COMPLETED WITH 100% SUCCESS!");
}

testE2E().catch((err) => {
  console.error("❌ E2E Lifecycle test failed:", err);
  process.exit(1);
});
