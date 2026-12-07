import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import routes from './routes';
import { errorMiddleware } from './middlewares/error.middleware';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Coffee Shop Backend API is running',
    timestampUtc: new Date().toISOString(),
  });
});

app.use('/api', routes);
app.use(errorMiddleware);

export default app;