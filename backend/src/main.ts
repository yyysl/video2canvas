import "reflect-metadata";
import { config } from "dotenv";
import { existsSync } from "fs";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

const DEFAULT_PORT = 3001;

async function bootstrap() {
  const envPath = process.env.ENV_PATH ?? "config/env.local";
  if (existsSync(envPath)) {
    config({ path: envPath });
  } else {
    config();
  }
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("api");
  app.enableCors({ origin: true, credentials: true });
  const port = Number(process.env.PORT ?? DEFAULT_PORT);
  await app.listen(port);
}

bootstrap();
