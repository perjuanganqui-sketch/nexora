import { Test } from "@nestjs/testing";
import * as argon2 from "argon2";
import { AuthService } from "./auth.service";
import { EmailService } from "./email.service";
import { PrismaService } from "../prisma/prisma.service";

describe("AuthService", () => {
  const originalNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  });

  it("creates a pending account with an Argon2id hash and a one-time development verification token", async () => {
    process.env.NODE_ENV = "development";
    const tx = {
      role: { upsert: jest.fn().mockResolvedValue({ id: "customer-role" }) },
      user: {
        create: jest.fn().mockResolvedValue({
          id: "user-1",
          username: "jane_dev",
          email: "jane@example.com"
        })
      },
      userRole: { create: jest.fn() },
      wallet: { create: jest.fn() },
      emailVerificationToken: { create: jest.fn() }
    };
    const prisma = {
      $transaction: jest.fn((operation: (transaction: typeof tx) => Promise<unknown>) =>
        operation(tx)
      )
    };
    const email = {
      isConfigured: jest.fn().mockReturnValue(false),
      sendToken: jest.fn().mockResolvedValue(false)
    };
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: EmailService, useValue: email }
      ]
    }).compile();
    const service = module.get(AuthService);

    const result = await service.register({
      username: "Jane_Dev",
      email: "Jane@Example.com",
      password: "A-long-password-123",
      confirmPassword: "A-long-password-123",
      termsAccepted: true,
      privacyAccepted: true
    });

    const userData = tx.user.create.mock.calls[0][0].data;
    expect(await argon2.verify(userData.passwordHash, "A-long-password-123")).toBe(true);
    expect(userData.passwordHash).not.toBe("A-long-password-123");
    expect(userData.status).toBe("PENDING");
    expect(userData.email).toBe("jane@example.com");
    expect(userData.username).toBe("jane_dev");
    expect(result).toHaveProperty("verificationToken");
    expect(tx.emailVerificationToken.create.mock.calls[0][0].data.tokenHash).not.toBe(
      (result as { verificationToken: string }).verificationToken
    );
  });
});
