import morgan from 'morgan';
import { Request, Response } from 'express';

// Custom token for user ID in logs
morgan.token('userId', (req: Request) => {
  const authenticatedReq = req as any;
  return authenticatedReq.user?.id || 'anonymous';
});

// Custom token for request ID (if you want to add request tracing)
morgan.token('requestId', (req: Request) => {
  return (req as any).requestId || 'unknown';
});

// Development logging format
const developmentFormat = morgan(
  ':method :url :status :response-time ms - :res[content-length] - User: :userId',
  {
    skip: (req: Request, res: Response) => {
      // Skip logging for health checks and static assets
      return req.url === '/health' || req.url.startsWith('/static');
    }
  }
);

// Production logging format (more structured)
const productionFormat = morgan(
  '{"method":":method","url":":url","status":":status","responseTime":":response-time","contentLength":":res[content-length]","userId":":userId","userAgent":":user-agent","timestamp":":date[iso]"}',
  {
    skip: (req: Request, res: Response) => {
      return req.url === '/health' || req.url.startsWith('/static');
    }
  }
);

// Export appropriate logger based on environment
export const requestLogger = process.env.NODE_ENV === 'production' 
  ? productionFormat 
  : developmentFormat;