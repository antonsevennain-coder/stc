import cors from 'cors';
import express from 'express';
import { authenticateRequest } from './middleware/authenticate.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import { apiRouter, publicRouter } from './routes/index.js';

const app = express();

app.use(cors());
app.use(express.json());
app.use(publicRouter);
app.use('/api', authenticateRequest, apiRouter);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;