import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/index.js';
import { logger } from './utils/logger.js';
import { interactionsRouter } from './routes/interactions.js';
import { errorHandler } from './middleware/error-handler.js';

const app = express();

// INTERVIEW: Security middleware stack — helmet sets secure HTTP headers (CSP, HSTS, X-Frame),
// cors restricts cross-origin access to known origins.
app.use(helmet());
app.use(cors({
  origin: env.NODE_ENV === 'production'
    ? ['https://med-rag.example.com']
    : ['http://localhost:4000', 'http://localhost:4200'],
  credentials: true,
}));
app.use(morgan('combined', {
  stream: { write: (msg) => logger.http(msg.trim()) },
}));
app.use(express.json({ limit: '10kb' }));

// Swagger API docs
const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: { title: 'MedRAG API', version: '1.0.0' },
    servers: [{ url: `http://localhost:${env.PORT}` }],
  },
  apis: ['./src/routes/*.ts'],
});
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Routes
app.use('/api/interactions', interactionsRouter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    data: { status: 'ok', version: '1.0.0', uptime: process.uptime(), env: env.NODE_ENV },
  });
});

// Error handler must be last
app.use(errorHandler);

app.listen(env.PORT, () => {
  logger.info(`RAG API server running on http://localhost:${env.PORT}`);
  logger.info(`API docs: http://localhost:${env.PORT}/api/docs`);
});

export default app;
