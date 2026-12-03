import { Controller, Get, Patch, Body, Param, Query, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, RequirePermissions } from "../auth/auth.decorators";
import { PermissionsGuard } from "../auth/permissions.guard";
import { SessionAuthGuard } from "../auth/session-auth.guard";
import { AuthenticatedUser } from "../auth/auth.types";
import { ListUsersQueryDto, UpdateProfileDto, UpdateUserStatusDto } from "./users.dto";
import { UsersService } from "./users.service";

@ApiTags("Users")
@Controller("users")
@UseGuards(SessionAuthGuard, PermissionsGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get("me")
  @ApiOperation({ summary: "Get the current user's profile" })
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.users.getProfile(user.id);
  }

  @Patch("me")
  @ApiOperation({ summary: "Update the current user's username" })
  updateMe(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateProfileDto) {
    return this.users.updateProfile(user.id, dto.username);
  }

  @Get()
  @RequirePermissions("admin.access", "users.read")
  @ApiOperation({ summary: "List users (requires users.read)" })
  list(@Query() query: ListUsersQueryDto) {
    return this.users.list(query);
  }

  @Patch(":id/status")
  @RequirePermissions("admin.access", "users.manage")
  @ApiOperation({ summary: "Activate or suspend a user (requires users.manage)" })
  updateStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Param("id") userId: string,
    @Body() dto: UpdateUserStatusDto
  ) {
    return this.users.updateStatus(actor.id, userId, dto.status);
  }
}
