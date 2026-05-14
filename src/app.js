import express from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import mongoose from 'mongoose';
import { AppError } from './utils/AppError.js';
import { errorHandler } from './middleware/error-handler.js';
import { limiter } from './middleware/rate-limit.js';
import { sanitize } from './middleware/sanitize.js';
import { swaggerSpec } from './config/swagger.js';
import apiRouter from './routes/index.js';

const app = express();

app.use(helmet());
if (process.env.NODE_ENV !== 'test') {
  app.use('/api', limiter);
}

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(sanitize);

app.use('/uploads', express.static('uploads'));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get('/health', (req, res) => {
  const dbState = mongoose.connection.readyState;
  res.status(200).json({
    status: 'ok',
    db: dbState === 1 ? 'connected' : 'disconnected',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

app.use('/api', apiRouter);

app.get('/', (req, res) => {
  res.send('BildyApp API is running...');
});

app.use((req, res, next) => {
  next(AppError.notFound(`Can't find ${req.originalUrl} on this server!`));
});

app.use(errorHandler);

export default app;
