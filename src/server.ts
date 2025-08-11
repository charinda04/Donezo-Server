import express from 'express';
import dotenv from 'dotenv';
import { 
  securityMiddleware, 
  corsMiddleware, 
  requestLogger, 
  rateLimit, 
  errorHandler, 
  notFoundHandler 
} from './middleware';
import routes from './routes';

// Load environment variables
dotenv.config();

const server = express();

// Security middleware
server.use(securityMiddleware);
server.use(corsMiddleware);

// Rate limiting
server.use(rateLimit(100, 15 * 60 * 1000)); // 100 requests per 15 minutes

// Request logging
server.use(requestLogger);

// Body parsing
server.use(express.json({ limit: '10mb' }));
server.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Root endpoint
server.get('/', (_req, res) => {
  res.json({ 
    message: 'Donezo API Server',
    version: '1.0.0',
    status: 'running',
    timestamp: new Date().toISOString()
  });
});

// API routes
server.use('/api/v1', routes);

// 404 handler
server.use(notFoundHandler);

// Global error handler (must be last)
server.use(errorHandler);

export default server;