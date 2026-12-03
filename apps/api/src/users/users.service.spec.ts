import { ConflictException, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { UsersService } from "./users.service";

describe("UsersService.updateStatus", () => {
  const transaction = {
    user: {
      findUnique: jest.fn(),
      update: jest.fn()
    },
    userSession: { updateMany: jest.fn() },
    role: { findUnique: jest.fn() },
    userRole: { count: jest.fn() },
    auditLog: { create: jest.fn() }
  };
  const prisma = { $transaction: jest.fn() };
  const service = new UsersService(prisma as unknown as PrismaService);

  beforeEach(() => {
    jest.clearAllMocks();
    transaction.user.findUnique.mockResolvedValue({
      id: "customer-id",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
      roles: []
    });
    transaction.user.update.mockResolvedValue({
      id: "customer-id",
      username: "customer",
      email: "customer@example.test",
      status: "SUSPENDED"
    });
    transaction.userSession.updateMany.mockResolvedValue({ count: 1 });
    transaction.auditLog.create.mockResolvedValue({});
    prisma.$transaction.mockImplementation((operation) => operation(transaction));
  });

  it("does not activate an account before its email is verified", async () => {
    transaction.user.findUnique.mockResolvedValue({
      id: "customer-id",
      status: "PENDING",
      emailVerifiedAt: null,
      roles: []
    });

    await expect(service.updateStatus("admin-id", "customer-id", "ACTIVE"))
      .rejects.toBeInstanceOf(ConflictException);
    expect(transaction.user.update).not.toHaveBeenCalled();
  });

  it("prevents a non-super-admin from suspending a super admin", async () => {
    transaction.user.findUnique
      .mockResolvedValueOnce({
        id: "target-id",
        status: "ACTIVE",
        emailVerifiedAt: new Date(),
        roles: [{ role: { name: "SUPER_ADMIN" } }]
      })
      .mockResolvedValueOnce({ roles: [{ role: { name: "ADMIN" } }] });

    await expect(service.updateStatus("admin-id", "target-id", "SUSPENDED"))
      .rejects.toBeInstanceOf(ForbiddenException);
    expect(transaction.userRole.count).not.toHaveBeenCalled();
    expect(transaction.user.update).not.toHaveBeenCalled();
  });

  it("prevents suspending the last active super admin", async () => {
    transaction.user.findUnique
      .mockResolvedValueOnce({
        id: "target-id",
        status: "ACTIVE",
        emailVerifiedAt: new Date(),
        roles: [{ role: { name: "SUPER_ADMIN" } }]
      })
      .mockResolvedValueOnce({ roles: [{ role: { name: "SUPER_ADMIN" } }] });
    transaction.role.findUnique.mockResolvedValue({ id: "super-admin-role" });
    transaction.userRole.count.mockResolvedValue(1);

    await expect(service.updateStatus("admin-id", "target-id", "SUSPENDED"))
      .rejects.toBeInstanceOf(ConflictException);
    expect(transaction.user.update).not.toHaveBeenCalled();
    expect(transaction.auditLog.create).not.toHaveBeenCalled();
  });
});
