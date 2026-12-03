import { config as loadEnv } from "dotenv";
import { resolve } from "node:path";
import { PrismaClient } from "@prisma/client";

loadEnv({ path: resolve(__dirname, "../../../.env") });

const prisma = new PrismaClient();

async function main() {
  const supportedProviders = [
    { name: "Google Gemini", slug: "gemini", credentialRef: "GEMINI_API_KEY" },
    { name: "Groq", slug: "groq", credentialRef: "GROQ_API_KEY" },
    { name: "OpenRouter", slug: "openrouter", credentialRef: "OPENROUTER_API_KEY" }
  ];

  for (const provider of supportedProviders) {
    await prisma.provider.upsert({
      where: { slug: provider.slug },
      update: { name: provider.name, credentialRef: provider.credentialRef },
      create: provider
    });
  }

  await prisma.role.createMany({
    data: [
      { name: "CUSTOMER", description: "Pengguna pelanggan" },
      { name: "SUPER_ADMIN", description: "Full platform administration" },
      { name: "ADMIN", description: "Operational platform administration" },
      { name: "SUPPORT", description: "Read-only customer support access" }
    ],
    skipDuplicates: true
  });

  const permissionNames = [
    "admin.access",
    "admin.roles.manage",
    "users.read",
    "users.manage",
    "wallets.read",
    "wallets.manage",
    "transactions.read",
    "audit.read",
    "settings.read",
    "settings.manage",
    "usage.read",
    "models.read",
    "models.manage",
    "pricing.read",
    "pricing.manage",
    "providers.read",
    "providers.manage",
    "billing.manage"
  ];
  await prisma.permission.createMany({
    data: permissionNames.map((name) => ({ name })),
    skipDuplicates: true
  });

  const [allRoles, allPermissions] = await Promise.all([
    prisma.role.findMany({
      where: { name: { in: ["SUPER_ADMIN", "ADMIN", "SUPPORT"] } },
      select: { id: true, name: true }
    }),
    prisma.permission.findMany({ where: { name: { in: permissionNames } }, select: { id: true, name: true } })
  ]);
  const permissionsByName = new Map(allPermissions.map((permission) => [permission.name, permission.id]));
  const allPermissionNames = new Set(permissionNames);
  const grantsByRole: Record<string, string[]> = {
    SUPER_ADMIN: permissionNames,
    ADMIN: permissionNames.filter((name) => name !== "admin.roles.manage"),
    SUPPORT: [
      "admin.access",
      "users.read",
      "transactions.read",
      "usage.read",
      "models.read",
      "providers.read"
    ]
  };

  for (const role of allRoles) {
    const grants = (grantsByRole[role.name] ?? []).filter((name) => allPermissionNames.has(name));
    await prisma.rolePermission.createMany({
      data: grants.flatMap((name) => {
        const permissionId = permissionsByName.get(name);
        return permissionId ? [{ roleId: role.id, permissionId }] : [];
      }),
      skipDuplicates: true
    });
  }

  const initialSuperAdminEmail = process.env.INITIAL_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  if (initialSuperAdminEmail) {
    const [user, role] = await Promise.all([
      prisma.user.findUnique({
        where: { email: initialSuperAdminEmail },
        select: { id: true, status: true, emailVerifiedAt: true }
      }),
      prisma.role.findUnique({
        where: { name: "SUPER_ADMIN" },
        select: { id: true }
      })
    ]);
    if (user && user.status === "ACTIVE" && user.emailVerifiedAt && role) {
      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: role.id } },
        update: {},
        create: { userId: user.id, roleId: role.id }
      });
    } else {
      console.warn("INITIAL_SUPER_ADMIN_EMAIL did not match an active verified account; no role was assigned.");
    }
  }

  await prisma.systemSetting.upsert({
    where: { key: "platform.status" },
    update: { value: { mode: "development", payment: "sandbox-required" } },
    create: { key: "platform.status", value: { mode: "development", payment: "sandbox-required" } }
  });

  console.log("Nexora database seed completed.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
