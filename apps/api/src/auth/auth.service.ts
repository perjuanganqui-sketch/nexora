import {
  BadRequestException,
  ConflictException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException
} from "@nestjs/common";
import * as argon2 from "argon2";
import { randomBytes, createHash } from "node:crypto";
import { Prisma, UserStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { EmailService } from "./email.service";
import {
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  TokenDto
} from "./auth.dto";

const EMAIL_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function createToken(): string {
  return randomBytes(32).toString("base64url");
}

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService
  ) {}

  async register(dto: RegisterDto) {
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException("Passwords do not match");
    }
    if (process.env.NODE_ENV === "production" && !this.email.isConfigured()) {
      throw new ServiceUnavailableException("Email delivery is not configured");
    }

    const email = dto.email.trim().toLowerCase();
    const username = dto.username.trim().toLowerCase();
    const token = createToken();
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + EMAIL_TOKEN_TTL_MS);
    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1
    });

    let user;
    try {
      user = await this.prisma.$transaction(async (transaction) => {
        const role = await transaction.role.upsert({
          where: { name: "CUSTOMER" },
          update: {},
          create: { name: "CUSTOMER", description: "Customer account" }
        });
        const created = await transaction.user.create({
          data: {
            username,
            email,
            passwordHash,
            status: UserStatus.PENDING,
            termsAcceptedAt: new Date(),
            privacyAcceptedAt: new Date()
          },
          select: { id: true, username: true, email: true }
        });
        await transaction.userRole.create({
          data: { userId: created.id, roleId: role.id }
        });
        await transaction.wallet.create({ data: { userId: created.id } });
        await transaction.emailVerificationToken.create({
          data: { userId: created.id, tokenHash, expiresAt }
        });
        return created;
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException("Username or email is already registered");
      }
      throw error;
    }

    const sent = await this.email.sendToken(
      email,
      "Verify your Nexora email",
      "verify-email",
      token
    );
    return {
      message: "Account created. Verify your email before logging in.",
      user,
      ...(sent || process.env.NODE_ENV === "production" ? {} : { verificationToken: token })
    };
  }

  async verifyEmail(dto: TokenDto) {
    const tokenHash = hashToken(dto.token);
    const now = new Date();
    const token = await this.prisma.emailVerificationToken.findUnique({
      where: { tokenHash }
    });
    if (!token || token.expiresAt <= now) {
      throw new BadRequestException("Verification token is invalid or expired");
    }

    await this.prisma.$transaction(async (transaction) => {
      const consumed = await transaction.emailVerificationToken.deleteMany({
        where: { id: token.id, expiresAt: { gt: now } }
      });
      if (consumed.count !== 1) {
        throw new BadRequestException("Verification token is invalid or expired");
      }
      await transaction.user.update({
        where: { id: token.userId },
        data: { status: UserStatus.ACTIVE, emailVerifiedAt: now }
      });
      await transaction.emailVerificationToken.deleteMany({
        where: { userId: token.userId }
      });
    });

    return { message: "Email verified. You can now log in." };
  }

  async resendVerification(dto: ForgotPasswordDto) {
    const email = dto.email.trim().toLowerCase();
    if (process.env.NODE_ENV === "production" && !this.email.isConfigured()) {
      throw new ServiceUnavailableException("Email delivery is not configured");
    }

    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, status: true }
    });
    if (!user || user.status !== UserStatus.PENDING) {
      return { message: "If the account needs verification, an email will be sent." };
    }

    const token = createToken();
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + EMAIL_TOKEN_TTL_MS);
    await this.prisma.$transaction([
      this.prisma.emailVerificationToken.deleteMany({ where: { userId: user.id } }),
      this.prisma.emailVerificationToken.create({
        data: { userId: user.id, tokenHash, expiresAt }
      })
    ]);
    const sent = await this.email.sendToken(email, "Verify your Nexora email", "verify-email", token);
    return {
      message: "If the account needs verification, an email will be sent.",
      ...(sent || process.env.NODE_ENV === "production" ? {} : { verificationToken: token })
    };
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || user.status !== UserStatus.ACTIVE || user.deletedAt) {
      throw new UnauthorizedException("Invalid email or password");
    }

    const valid = await argon2.verify(user.passwordHash, dto.password);
    if (!valid) {
      throw new UnauthorizedException("Invalid email or password");
    }

    const token = createToken();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await this.prisma.userSession.create({
      data: { userId: user.id, tokenHash: hashToken(token), expiresAt }
    });

    return {
      token,
      expiresAt,
      user: { id: user.id, username: user.username, email: user.email }
    };
  }

  async logout(token?: string) {
    if (token) {
      await this.prisma.userSession.updateMany({
        where: { tokenHash: hashToken(token), revokedAt: null },
        data: { revokedAt: new Date() }
      });
    }
    return { message: "Logged out" };
  }

  async requestPasswordReset(dto: ForgotPasswordDto) {
    if (process.env.NODE_ENV === "production" && !this.email.isConfigured()) {
      throw new ServiceUnavailableException("Email delivery is not configured");
    }

    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, status: true }
    });
    if (!user || user.status !== UserStatus.ACTIVE) {
      return { message: "If the account exists, reset instructions will be sent." };
    }

    const token = createToken();
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
    await this.prisma.$transaction([
      this.prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
      this.prisma.passwordResetToken.create({
        data: { userId: user.id, tokenHash, expiresAt }
      })
    ]);
    const sent = await this.email.sendToken(email, "Reset your Nexora password", "reset-password", token);
    return {
      message: "If the account exists, reset instructions will be sent.",
      ...(sent || process.env.NODE_ENV === "production" ? {} : { resetToken: token })
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException("Passwords do not match");
    }

    const now = new Date();
    const tokenHash = hashToken(dto.token);
    const token = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash }
    });
    if (!token || token.expiresAt <= now) {
      throw new BadRequestException("Reset token is invalid or expired");
    }

    const passwordHash = await argon2.hash(dto.newPassword, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1
    });
    await this.prisma.$transaction(async (transaction) => {
      const consumed = await transaction.passwordResetToken.deleteMany({
        where: { id: token.id, expiresAt: { gt: now } }
      });
      if (consumed.count !== 1) {
        throw new BadRequestException("Reset token is invalid or expired");
      }
      await transaction.user.update({
        where: { id: token.userId },
        data: { passwordHash }
      });
      await transaction.userSession.updateMany({
        where: { userId: token.userId, revokedAt: null },
        data: { revokedAt: now }
      });
      await transaction.auditLog.create({
        data: {
          actorId: token.userId,
          action: "password.reset",
          entity: "user",
          entityId: token.userId
        }
      });
    });
    return { message: "Password reset. Please log in again." };
  }
}
