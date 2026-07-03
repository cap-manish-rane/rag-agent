const express = require('express');
const path = require('path');
const prisma = require('../config/database');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const { ingestFile, fetchFromAPI, summarizeDataForPrompt } = require('../services/dataIngestion');

const router = express.Router();

// GET /api/datasources — list all sources for current user
router.get('/', auth, async (req, res) => {
  try {
    const sources = await prisma.dataSource.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json(sources);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/datasources/file — upload a file
router.post('/file', auth, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const { originalname, path: filePath, size } = req.file;
  const { name } = req.body;

  try {
    const parsed = await ingestFile(filePath, originalname);
    const preview = parsed.rows.slice(0, 10);

    const source = await prisma.dataSource.create({
      data: {
        userId: req.user.id,
        type: 'file',
        name: name || originalname,
        config: { originalName: originalname, filePath, size, ext: path.extname(originalname) },
        preview,
        columns: parsed.columns,
        rowCount: parsed.rowCount,
      },
    });

    res.status(201).json({ source, preview, columns: parsed.columns });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/datasources/api — connect a REST API
router.post('/api-source', auth, async (req, res) => {
  const { name, url, method, headers, body: reqBody, dataPath } = req.body;
  if (!name || !url) return res.status(400).json({ error: 'name and url are required' });

  try {
    const config = { url, method: method || 'GET', headers: headers || {}, body: reqBody, dataPath };
    const parsed = await fetchFromAPI(config);
    const preview = parsed.rows.slice(0, 10);

    const source = await prisma.dataSource.create({
      data: {
        userId: req.user.id,
        type: 'api',
        name,
        config,
        preview,
        columns: parsed.columns,
        rowCount: parsed.rowCount,
      },
    });

    res.status(201).json({ source, preview, columns: parsed.columns });
  } catch (err) {
    res.status(500).json({ error: `API fetch failed: ${err.message}` });
  }
});

// POST /api/datasources/database — connect via SQL
router.post('/database', auth, async (req, res) => {
  const { name, connectionString, query } = req.body;
  if (!name || !connectionString || !query) {
    return res.status(400).json({ error: 'name, connectionString, and query are required' });
  }

  try {
    // Dynamic require to avoid loading pg if not needed
    const { Client } = require('pg');
    const client = new Client({ connectionString });
    await client.connect();
    const result = await client.query(query);
    await client.end();

    const rows = result.rows.slice(0, 1000);
    const columns = result.fields.map((f) => f.name);

    const source = await prisma.dataSource.create({
      data: {
        userId: req.user.id,
        type: 'database',
        name,
        config: { connectionString: '***hidden***', query },
        preview: rows.slice(0, 10),
        columns,
        rowCount: result.rowCount,
      },
    });

    res.status(201).json({ source, preview: rows.slice(0, 10), columns });
  } catch (err) {
    res.status(500).json({ error: `Database query failed: ${err.message}` });
  }
});

// GET /api/datasources/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const source = await prisma.dataSource.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!source) return res.status(404).json({ error: 'Data source not found' });
    res.json(source);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/datasources/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const source = await prisma.dataSource.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!source) return res.status(404).json({ error: 'Data source not found' });
    await prisma.dataSource.delete({ where: { id: req.params.id } });
    res.json({ message: 'Data source deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
