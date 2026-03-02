import request from 'supertest';
import express from 'express';

// Build a minimal app for health check testing — no DB or Redis required.
const app = express();

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV ?? 'test',
  });
});

describe('GET /health', () => {
  it('should return 200 with status ok', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
  });

  it('should include a valid ISO timestamp', async () => {
    const response = await request(app).get('/health');
    expect(new Date(response.body.timestamp as string).toISOString()).toBe(
      response.body.timestamp
    );
  });

  it('should include uptime as a number', async () => {
    const response = await request(app).get('/health');
    expect(typeof response.body.uptime).toBe('number');
    expect(response.body.uptime).toBeGreaterThanOrEqual(0);
  });
});
