import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import routes from './routes';
import { errorMiddleware } from './middlewares/error.middleware';
import swaggerUi from 'swagger-ui-express';
import { swaggerDocument } from './docs/swagger';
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

app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(swaggerDocument, {
    customSiteTitle: 'Coffee Shop API Docs',
    swaggerOptions: {
      persistAuthorization: true, // Giữ nguyên token khi F5 trang
    },
  })
);
export default app;