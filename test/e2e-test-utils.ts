import { INestApplication, Logger, VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { AppModule } from '../src/app.module';

export async function createE2eApp(): Promise<{
  app: INestApplication;
  logSpy: jest.SpyInstance;
}> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication();
  app.enableVersioning({
    type: VersioningType.URI,
    prefix: 'v',
    defaultVersion: '1',
  });
  const logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();
  await app.init();

  return { app, logSpy };
}
