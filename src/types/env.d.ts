declare global {
  namespace NodeJS {
    interface ProcessEnv {
      NODE_ENV: 'development' | 'production' | 'test';
      PORT?: string;
      DB_HOST: string;
      DB_PORT: string;
      DB_NAME: string;
      DB_USER: string;
      DB_PASSWORD: string;
      REDIS_HOST: string;
      REDIS_PORT: string;
      REDIS_PASSWORD?: string;
      JWT_SECRET_KEY: string;
      JWT_EXPIRES_IN?: string;
      HSTS_MAX_AGE?: string;
      ALLOWED_ORIGINS?: string;
      SENDGRID_API_KEY?: string;
      SENDGRID_FROM_EMAIL?: string;
      SMTP_HOST?: string;
      SMTP_PORT?: string;
      SMTP_USER?: string;
      SMTP_PASSWORD?: string;
      SMTP_FROM_EMAIL?: string;
      REFRESH_TOKEN_SECRET: string;
      REFRESH_TOKEN_EXPIRES_IN?: string;
      EMAIL_VERIFICATION_REQUIRED?: string;
    }
  }
}

export {};
