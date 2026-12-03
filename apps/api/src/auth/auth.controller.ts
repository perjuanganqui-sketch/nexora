import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request, Response } from "express";
import {
  CurrentUser
} from "./auth.decorators";
import {
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  TokenDto
} from "./auth.dto";
import { AuthService } from "./auth.service";
import { SessionAuthGuard } from "./session-auth.guard";
import { AuthenticatedUser } from "./auth.types";

const SESSION_COOKIE = "nexora_session";

function cookieOptions(maxAge?: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/api",
    ...(maxAge === undefined ? {} : { maxAge })
  };
}

@ApiTags("Authentication")
@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("register")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: "Register a customer account" })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post("verify-email")
  @HttpCode(200)
  @ApiOperation({ summary: "Verify an email with a one-time token" })
  verifyEmail(@Body() dto: TokenDto) {
    return this.auth.verifyEmail(dto);
  }

  @Post("resend-verification")
  @HttpCode(200)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  resendVerification(@Body() dto: ForgotPasswordDto) {
    return this.auth.resendVerification(dto);
  }

  @Post("login")
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: "Log in and create a secure browser session" })
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) response: Response) {
    const session = await this.auth.login(dto);
    response.cookie(
      SESSION_COOKIE,
      session.token,
      cookieOptions(session.expiresAt.getTime() - Date.now())
    );
    return { user: session.user, expiresAt: session.expiresAt };
  }

  @Post("logout")
  @HttpCode(200)
  @ApiOperation({ summary: "Revoke the current browser session" })
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.auth.logout(request.cookies?.[SESSION_COOKIE]);
    response.clearCookie(SESSION_COOKIE, cookieOptions());
    return { message: "Logged out" };
  }

  @Get("me")
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: "Get the current authenticated account" })
  me(@CurrentUser() user: AuthenticatedUser) {
    return { user };
  }

  @Post("forgot-password")
  @HttpCode(200)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.auth.requestPasswordReset(dto);
  }

  @Post("reset-password")
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto);
  }
}
