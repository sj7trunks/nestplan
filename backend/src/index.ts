import express from 'express';
import cors from 'cors';
import { config } from './config/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import accountRoutes from './routes/accounts.js';
import yearRoutes from './routes/years.js';
import importExportRoutes from './routes/import-export.js';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Base path handling
const basePath = config.basePath || '';

// Health check
app.get(`${basePath}/health`, (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use(`${basePath}/api/auth`, authRoutes);
app.use(`${basePath}/api/accounts`, accountRoutes);
app.use(`${basePath}/api/years`, yearRoutes);
app.use(`${basePath}/api/import`, importExportRoutes);
app.use(`${basePath}/api/export`, importExportRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
app.listen(config.port, () => {
  console.log(`NestPlan API running on http://localhost:${config.port}${basePath}`);
  console.log(`Environment: ${config.nodeEnv}`);
});
