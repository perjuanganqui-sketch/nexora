import { Test } from "@nestjs/testing";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { PrismaService } from "./prisma/prisma.service";

describe("AppController", () => {
  it("returns an OK health response", async () => {
    const module = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        { provide: PrismaService, useValue: { $queryRaw: jest.fn().mockResolvedValue([{ "?column?": 1 }]) } }
      ]
    }).compile();
    const controller = module.get(AppController);
    await expect(controller.health()).resolves.toMatchObject({
      status: "ok",
      service: "nexora-api",
      database: "connected"
    });
  });

  it("reports database unavailability without exposing connection details", async () => {
    const module = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        { provide: PrismaService, useValue: { $queryRaw: jest.fn().mockRejectedValue(new Error("connection failed")) } }
      ]
    }).compile();
    const controller = module.get(AppController);

    await expect(controller.health()).rejects.toMatchObject({
      status: 503,
      response: { message: "Database unavailable" }
    });
  });
});
