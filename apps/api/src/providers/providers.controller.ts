import { Body, Controller, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, RequirePermissions } from "../auth/auth.decorators";
import { AuthenticatedUser } from "../auth/auth.types";
import { PermissionsGuard } from "../auth/permissions.guard";
import { SessionAuthGuard } from "../auth/session-auth.guard";
import {
  CreateProviderModelDto,
  ModelAvailabilityDto,
  UpdateProviderModelDto
} from "./providers.dto";
import { ProvidersService } from "./providers.service";

@ApiTags("Provider management")
@Controller("admin/providers")
@UseGuards(SessionAuthGuard, PermissionsGuard)
export class ProvidersController {
  constructor(private readonly providers: ProvidersService) {}

  @Get()
  @RequirePermissions("admin.access", "providers.read")
  @ApiOperation({ summary: "List supported providers and configured models" })
  list() {
    return this.providers.list();
  }

  @Post(":providerSlug/models")
  @RequirePermissions("admin.access", "providers.manage")
  @ApiOperation({ summary: "Add an inactive model with IDR costs and markup" })
  createModel(
    @CurrentUser() actor: AuthenticatedUser,
    @Param("providerSlug") providerSlug: string,
    @Body() dto: CreateProviderModelDto
  ) {
    return this.providers.createModel(providerSlug, dto, actor.id);
  }

  @Patch(":providerSlug/models/:modelId")
  @RequirePermissions("admin.access", "providers.manage")
  @ApiOperation({ summary: "Update model details or append a new price version" })
  updateModel(
    @CurrentUser() actor: AuthenticatedUser,
    @Param("providerSlug") providerSlug: string,
    @Param("modelId") modelId: string,
    @Body() dto: UpdateProviderModelDto
  ) {
    return this.providers.updateModel(providerSlug, modelId, dto, actor.id);
  }

  @Post(":providerSlug/models/:modelId/verify")
  @RequirePermissions("admin.access", "providers.manage")
  @ApiOperation({ summary: "Test LiteLLM and provider credentials before activation" })
  verifyModel(
    @CurrentUser() actor: AuthenticatedUser,
    @Param("providerSlug") providerSlug: string,
    @Param("modelId") modelId: string
  ) {
    return this.providers.verifyModel(providerSlug, modelId, actor.id);
  }

  @Patch(":providerSlug/models/:modelId/availability")
  @RequirePermissions("admin.access", "providers.manage")
  @ApiOperation({ summary: "Disable a model or test it before reactivation" })
  setAvailability(
    @CurrentUser() actor: AuthenticatedUser,
    @Param("providerSlug") providerSlug: string,
    @Param("modelId") modelId: string,
    @Body() dto: ModelAvailabilityDto
  ) {
    return this.providers.setAvailability(providerSlug, modelId, dto.isAvailable, actor.id);
  }
}
