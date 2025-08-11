import express, { Request, Response } from 'express';

const server = express();

server.use(express.json());

server.get('/', (_req: Request, res: Response) => {
  res.json({ message: 'Hello World! Express + TypeScript server is running.' });
});

server.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

export default server;