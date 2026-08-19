import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { addDays, subDays, subMonths } from "date-fns";

const prisma = new PrismaClient();

async function hashPassword(password: string) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function runSeed() {
  console.log("🌱 Starting database seed for Vendor & Contract Renewal Tracker...");

  // 1. Clean existing test data
  await prisma.alertLog.deleteMany({});
  await prisma.contract.deleteMany({});
  await prisma.vendor.deleteMany({});
  await prisma.notificationSetting.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.organization.deleteMany({});

  // 2. Create Organization
  const org = await prisma.organization.create({
    data: {
      name: "Acme Technologies Inc.",
      billingPlan: "ENTERPRISE",
    },
  });
  console.log(`✅ Created Organization: ${org.name} (${org.id})`);

  // 3. Create Admin and Finance Users
  const passwordHash = await hashPassword("Password123!");

  const adminUser = await prisma.user.create({
    data: {
      orgId: org.id,
      email: "admin@acme.com",
      name: "Sarah Connor (CTO & Admin)",
      passwordHash,
      role: "ADMIN",
    },
  });

  const financeUser = await prisma.user.create({
    data: {
      orgId: org.id,
      email: "finance@acme.com",
      name: "David Miller (Finance Lead)",
      passwordHash,
      role: "MEMBER",
    },
  });
  console.log(`✅ Created Users: ${adminUser.email} (ADMIN), ${financeUser.email} (MEMBER)`);

  // 4. Create Notification Settings
  await prisma.notificationSetting.create({
    data: {
      orgId: org.id,
      alertChannels: JSON.stringify(["EMAIL", "SLACK"]),
      leadTimesInDays: JSON.stringify([90, 60, 30, 14, 7]),
    },
  });
  console.log("✅ Created Notification Settings");

  const now = new Date();

  // 5. Create 5 Realistic Sample Vendors & Contracts
  const sampleData = [
    {
      vendor: {
        name: "Amazon Web Services (AWS)",
        category: "SAAS" as const,
        website: "https://aws.amazon.com",
        supportContact: "enterprise-support@amazon.com",
      },
      contract: {
        cost: 48000.0,
        currency: "USD",
        billingCycle: "MULTI_YEAR" as const,
        startDate: subMonths(now, 18),
        renewalDate: addDays(now, 180), // 6 months from now
        cancellationNoticeDays: 60,
        autoRenews: true,
        status: "ACTIVE" as const,
        ownerUserId: adminUser.id,
      },
      alerts: [
        {
          channel: "EMAIL" as const,
          status: "SENT" as const,
          alertDate: subDays(now, 10),
          message: "AWS 3-Year Enterprise Discount Plan: 190-day courtesy renewal reminder sent.",
        },
      ],
    },
    {
      vendor: {
        name: "Slack Enterprise Grid",
        category: "SAAS" as const,
        website: "https://slack.com",
        supportContact: "renewals@slack-corp.com",
      },
      contract: {
        cost: 14400.0,
        currency: "USD",
        billingCycle: "ANNUAL" as const,
        startDate: subMonths(now, 11),
        renewalDate: addDays(now, 22), // 22 days from now (Within 30-day notice window!)
        cancellationNoticeDays: 30,
        autoRenews: true,
        status: "REVIEWING" as const,
        ownerUserId: financeUser.id,
      },
      alerts: [
        {
          channel: "SLACK" as const,
          status: "SENT" as const,
          alertDate: subDays(now, 8),
          message: "URGENT: Slack Enterprise Grid renewal is in 30 days. Cancellation notice deadline is active!",
        },
        {
          channel: "EMAIL" as const,
          status: "SENT" as const,
          alertDate: subDays(now, 1),
          message: "Renewal Reminder: Contract under review by Finance team.",
        },
      ],
    },
    {
      vendor: {
        name: "WeWork Financial Center HQ",
        category: "LEASE" as const,
        website: "https://wework.com",
        supportContact: "buildingops-ny@wework.com",
      },
      contract: {
        cost: 72000.0,
        currency: "USD",
        billingCycle: "ANNUAL" as const,
        startDate: subMonths(now, 9),
        renewalDate: addDays(now, 75), // 75 days from now
        cancellationNoticeDays: 60,
        autoRenews: false,
        status: "ACTIVE" as const,
        ownerUserId: adminUser.id,
      },
      alerts: [
        {
          channel: "EMAIL" as const,
          status: "SENT" as const,
          alertDate: subDays(now, 15),
          message: "WeWork Lease 90-day pre-renewal notification: 60-day notice required to opt-out.",
        },
      ],
    },
    {
      vendor: {
        name: "Chubb Cyber & Tech E&O Policy",
        category: "INSURANCE" as const,
        website: "https://chubb.com",
        supportContact: "corporate-risk@chubb.com",
      },
      contract: {
        cost: 9600.0,
        currency: "USD",
        billingCycle: "ANNUAL" as const,
        startDate: subMonths(now, 8),
        renewalDate: addDays(now, 115), // 115 days from now
        cancellationNoticeDays: 45,
        autoRenews: true,
        status: "ACTIVE" as const,
        ownerUserId: financeUser.id,
      },
      alerts: [
        {
          channel: "EMAIL" as const,
          status: "SENT" as const,
          alertDate: subDays(now, 5),
          message: "Annual Cyber Policy Audit & Underwriting schedule dispatched.",
        },
      ],
    },
    {
      vendor: {
        name: "Cloudflare Enterprise Security & DNS",
        category: "DOMAIN" as const,
        website: "https://cloudflare.com",
        supportContact: "enterprise-support@cloudflare.com",
      },
      contract: {
        cost: 300.0,
        currency: "USD",
        billingCycle: "MONTHLY" as const,
        startDate: subMonths(now, 5),
        renewalDate: addDays(now, 12), // 12 days from now
        cancellationNoticeDays: 14,
        autoRenews: true,
        status: "ACTIVE" as const,
        ownerUserId: adminUser.id,
      },
      alerts: [
        {
          channel: "SLACK" as const,
          status: "SENT" as const,
          alertDate: subDays(now, 2),
          message: "Monthly Cloudflare Enterprise bill scheduled for automated charge.",
        },
      ],
    },
  ];

  for (const item of sampleData) {
    const vendor = await prisma.vendor.create({
      data: {
        orgId: org.id,
        name: item.vendor.name,
        category: item.vendor.category,
        website: item.vendor.website,
        supportContact: item.vendor.supportContact,
      },
    });

    const contract = await prisma.contract.create({
      data: {
        orgId: org.id,
        vendorId: vendor.id,
        cost: item.contract.cost,
        currency: item.contract.currency,
        billingCycle: item.contract.billingCycle,
        startDate: item.contract.startDate,
        renewalDate: item.contract.renewalDate,
        cancellationNoticeDays: item.contract.cancellationNoticeDays,
        autoRenews: item.contract.autoRenews,
        status: item.contract.status,
        ownerUserId: item.contract.ownerUserId,
      },
    });

    for (const alert of item.alerts) {
      await prisma.alertLog.create({
        data: {
          contractId: contract.id,
          channel: alert.channel,
          status: alert.status,
          alertDate: alert.alertDate,
          message: alert.message,
        },
      });
    }

    console.log(`✅ Seeded Vendor: ${vendor.name} with ${contract.billingCycle} Contract ($${contract.cost})`);
  }

  console.log("🎉 Seeding complete! Database ready for multi-tenant queries.");
}

// Execute if run directly
if (require.main === module) {
  runSeed()
    .then(async () => {
      await prisma.$disconnect();
    })
    .catch(async (e) => {
      console.error(e);
      await prisma.$disconnect();
      process.exit(1);
    });
}
