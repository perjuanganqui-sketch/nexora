import type { INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { ValidationPipe } from "@nestjs/common";
import cookieParser = require("cookie-parser");
import { config as loadEnv } from "dotenv";
import { resolve } from "node:path";
import { AppModule } from "../src/app.module";

loadEnv({ path: resolve(__dirname, "../../../../.env") });

let application: INestApplication | undefined;

async function createApplication(): Promise<INestApplication> {
  if (application) return application;

  const app = await NestFactory.create(AppModule);
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true
    })
  );
  app.enableCors({
    origin: process.env.WEB_URL ?? true,
    credentials: true
  });
  app.setGlobalPrefix("api");

  const config = new DocumentBuilder()
    .setTitle("Nexora API")
    .setDescription("REST API platform layanan AI Nexora")
    .setVersion("0.1")
    .addBearerAuth()
    .build();
  SwaggerModule.setup("docs", app, SwaggerModule.createDocument(app, config));

  await app.init();
  application = app;
  return app;
}

export default async function handler(request: any, response: any) {
  const app = await createApplication();
  const httpAdapter = app.getHttpAdapter();
  return httpAdapter.getInstance()(request, response);
}
