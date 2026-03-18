import { Injectable } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';

@Injectable()
export class ConfigService {
  constructor(private readonly config: NestConfigService) {}

  get nodeEnv(): string {
    return this.config.get<string>('NODE_ENV') ?? 'development';
  }

  get appPort(): number {
    return Number(this.config.get<number>('APP_PORT') ?? 3000);
  }

  get databaseUrl(): string {
    return this.config.get<string>('DATABASE_URL') ?? '';
  }

  get redisUrl(): string {
    const explicitUrl = this.config.get<string>('REDIS_URL');
    if (explicitUrl) {
      return explicitUrl;
    }

    const host = this.config.get<string>('REDIS_HOST') ?? 'localhost';
    const port = this.config.get<number>('REDIS_PORT') ?? 6379;
    return `redis://${host}:${port}`;
  }

  get websocketCorsOrigin(): string | boolean {
    const value = this.config.get<string>('WS_CORS_ORIGIN');
    if (!value || value === '*') {
      return true;
    }
    return value;
  }
}