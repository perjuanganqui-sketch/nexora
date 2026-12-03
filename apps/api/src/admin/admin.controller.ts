import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, RequirePermissions } from "../auth/auth.decorators";
import { AuthenticatedUser } from "../auth/auth.types";
import { PermissionsGuard } from "../auth/permissions.guard";
import { SessionAuthGuard } from "../auth/session-auth.guard";
import {
  AdminListQueryDto,
  AdminRangeQueryDto,
  AssignAdminRoleDto,
  BulkPricingDto,
  WalletAdjustmentDto
} from "./admin.dto";
import { AdminService } from "./admin.service";

@ApiTags("Admin")
@Controller("admin")
@UseGuards(SessionAuthGuard, PermissionsGuard)
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get("overview")
  @RequirePermissions("admin.access")
  @ApiOperation({ summary: "Aggregate real platform usage and financial records" })
  overview(@Query() query: AdminRangeQueryDto) {
    return this.admin.getOverview(query);
  }

  @Get("usage")
  @RequirePermissions("admin.access", "usage.read")
  @ApiOperation({ summary: "List safely redacted recorded completion usage" })
  usage(@Query() query: AdminListQueryDto) {
    return this.admin.listUsage(query);
  }

  @Get("transactions")
  @RequirePermissions("admin.access", "transactions.read")
  @ApiOperation({ summary: "Read payment transactions and wallet ledger entries" })
  transactions(@Query() query: AdminListQueryDto) {
    return this.admin.listTransactions(query);
  }

  @Get("api-keys")
  @RequirePermissions("admin.access", "users.read")
  @ApiOperation({ summary: "List safe API key metadata without hashes or secret values" })
  apiKeys(@Query() query: AdminListQueryDto) {
    return this.admin.listApiKeys(query);
  }

  @Get("audit-logs")
  @RequirePermissions("admin.access", "audit.read")
  @ApiOperation({ summary: "List administrative audit events without raw metadata" })
  auditLogs(@Query() query: AdminListQueryDto) {
    return this.admin.listAuditLogs(query);
  }

  @Get("roles")
  @RequirePermissions("admin.access", "admin.roles.manage")
  @ApiOperation({ summary: "List available administrative roles and permissions" })
  roles() {
    return this.admin.listRoles();
  }

  @Get("models/:modelId/pricing-history")
  @RequirePermissions("admin.access", "pricing.read")
  @ApiOperation({ summary: "Read a model's price versions and the admin who recorded them" })
  pricingHistory(@Param("modelId") modelId: string) {
    return this.admin.getPricingHistory(modelId);
  }

  @Patch("pricing/bulk")
  @RequirePermissions("admin.access", "pricing.manage")
  @ApiOperation({ summary: "Apply a percentage markup to selected models atomically" })
  bulkUpdatePricing(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: BulkPricingDto
  ) {
    return this.admin.bulkUpdatePricing(actor.id, dto);
  }

  @Post("users/:userId/roles")
  @RequirePermissions("admin.access", "admin.roles.manage")
  @ApiOperation({ summary: "Assign an administrative role to a user" })
  assignRole(
    @CurrentUser() actor: AuthenticatedUser,
    @Param("userId") userId: string,
    @Body() dto: AssignAdminRoleDto
  ) {
    return this.admin.assignRole(actor.id, userId, dto);
  }

  @Delete("users/:userId/roles/:roleName")
  @RequirePermissions("admin.access", "admin.roles.manage")
  @ApiOperation({ summary: "Remove an administrative role without removing the last super admin" })
  removeRole(
    @CurrentUser() actor: AuthenticatedUser,
    @Param("userId") userId: string,
    @Param("roleName") roleName: string
  ) {
    return this.admin.removeRole(actor.id, userId, roleName);
  }

  @Post("users/:userId/wallet-adjustments")
  @RequirePermissions("admin.access", "wallets.manage")
  @ApiOperation({ summary: "Record an audited wallet balance adjustment in the ledger" })
  adjustWallet(
    @CurrentUser() actor: AuthenticatedUser,
    @Param("userId") userId: string,
    @Body() dto: WalletAdjustmentDto
  ) {
    return this.admin.adjustWallet(actor.id, userId, dto);
  }

  @Get("settings")
  @RequirePermissions("admin.access", "settings.read")
  @ApiOperation({ summary: "Read the non-secret platform status setting" })
  settings() {
    return this.admin.listSettings();
  }
}
