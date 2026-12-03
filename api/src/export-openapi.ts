import 'reflect-metadata';
import { writeFile } from 'node:fs/promises';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { createOpenApiDocument } from './swagger.js';

const output = new URL('../openapi.json', import.meta.url);

const app = await NestFactory.create(AppModule, { logger: ['error'] });
await writeFile(output, `${JSON.stringify(createOpenApiDocument(app), null, 2)}\n`);
await app.close();
console.log(`OpenAPI document written to ${output.pathname}`);
