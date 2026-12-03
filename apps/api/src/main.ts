import { NestFactory } from "@nestjs/core";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { ValidationPipe } from "@nestjs/common";
import cookieParser = require("cookie-parser");
import { config as loadEnv } from "dotenv";
import { resolve } from "node:path";
import { AppModule } from "./app.module";

loadEnv({ path: resolve(__dirname, "../../../.env") });

async function bootstrap() {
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
    origin: process.env.WEB_URL ?? "http://localhost:3000",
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

  await app.listen(Number(process.env.API_PORT ?? process.env.PORT ?? 4000), "0.0.0.0");
}

bootstrap();
