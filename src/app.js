require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const authRoutes = require('./routes/auth');
const datasourceRoutes = require('./routes/datasources');
const reportRoutes = require('./routes/reports');
const exportRoutes = require('./routes/export');
const { checkOllamaHealth } = require('./config/ollama');

const app = express();

// Security & logging middleware
app.use(helmet({ crossOriginEmbedderPolicy: false }));
app.use(morgan('dev'));
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Health check
app.get('/health', async (req, res) => {
  const ollama = await checkOllamaHealth();
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    ollama,
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/datasources', datasourceRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/export', exportRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

module.exports = app;
