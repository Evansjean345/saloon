import cors from 'cors';
import express from 'express';
import { config } from './config.js';
import { pool } from './db.js';
import { errorHandler, notFound } from './errors.js';
import { bookingsRouter } from './routes/bookings.js';
import { slotsRouter } from './routes/slots.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '10kb' }));

  app.get('/health', async (_req, res) => {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  });
  app.use('/slots', slotsRouter);
  app.use('/bookings', bookingsRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
