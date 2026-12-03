import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { ModelQueryDto } from "./models.dto";
import { ModelsService } from "./models.service";

@ApiTags("Models")
@Controller("models")
export class ModelsController {
  constructor(private readonly models: ModelsService) {}

  @Get()
  @ApiOperation({ summary: "Search and filter active configured models" })
  list(@Query() query: ModelQueryDto) {
    return this.models.list(query);
  }

  @Get(":modelId")
  @ApiOperation({ summary: "Get an active model and its current database price" })
  get(@Param("modelId") modelId: string) {
    return this.models.getByModelId(modelId);
  }
}
