import express from 'express';
import apiRouter from './routes/apiRoutes';

export function createApiApp() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.use('/api', apiRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  return app;
}
