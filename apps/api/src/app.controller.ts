import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { AppService } from "./app.service";

@ApiTags("System")
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get("health")
  @ApiOperation({ summary: "Periksa status API" })
  @ApiResponse({ status: 503, description: "Database tidak tersedia" })
  async health() {
    return this.appService.health();
  }
}
