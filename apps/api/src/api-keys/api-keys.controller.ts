import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../auth/auth.decorators";
import { SessionAuthGuard } from "../auth/session-auth.guard";
import { AuthenticatedUser } from "../auth/auth.types";
import { ApiKeysService } from "./api-keys.service";
import { CreateApiKeyDto, UpdateApiKeyDto } from "./api-keys.dto";

@ApiTags("API Keys")
@Controller("api-keys")
@UseGuards(SessionAuthGuard)
export class ApiKeysController {
  constructor(private readonly apiKeys: ApiKeysService) {}

  @Post()
  @ApiOperation({ summary: "Create an API key; the secret is shown only once" })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateApiKeyDto) {
    return this.apiKeys.create(user.id, dto);
  }

  @Get()
  @ApiOperation({ summary: "List the current user's masked API keys" })
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.apiKeys.list(user.id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Rename a key or update its limits" })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") keyId: string,
    @Body() dto: UpdateApiKeyDto
  ) {
    return this.apiKeys.update(user.id, keyId, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Revoke an API key" })
  revoke(@CurrentUser() user: AuthenticatedUser, @Param("id") keyId: string) {
    return this.apiKeys.revoke(user.id, keyId);
  }

  @Post(":id/rotate")
  @ApiOperation({ summary: "Revoke a key and return one replacement secret" })
  rotate(@CurrentUser() user: AuthenticatedUser, @Param("id") keyId: string) {
    return this.apiKeys.rotate(user.id, keyId);
  }
}
