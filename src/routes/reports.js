const express = require('express');
const prisma = require('../config/database');
const auth = require('../middleware/auth');
const { enqueueReport } = require('../services/queueService');
const { ingestFile, fetchFromAPI, summarizeDataForPrompt } = require('../services/dataIngestion');
const { reportQueue } = require('../services/queueService');

const router = express.Router();

// GET /api/reports — list all reports for current user
router.get('/', auth, async (req, res) => {
  try {
    const reports = await prisma.report.findMany({
      where: { userId: req.user.id },
      include: { source: { select: { name: true, type: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(reports);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/reports/:id — get a single report
router.get('/:id', auth, async (req, res) => {
  try {
    const report = await prisma.report.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: { source: { select: { name: true, type: true } } },
    });
    if (!report) return res.status(404).json({ error: 'Report not found' });
    res.json(report);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/reports — create & queue a new report
router.post('/', auth, async (req, res) => {
  const { sourceId, model = 'llama3.2', prompt: userPrompt } = req.body;
  if (!sourceId) return res.status(400).json({ error: 'sourceId is required' });

  try {
    // Verify source belongs to user
    const source = await prisma.dataSource.findFirst({
      where: { id: sourceId, userId: req.user.id },
    });
    if (!source) return res.status(404).json({ error: 'Data source not found' });

    // Build data context from the stored source
    let dataContext;
    if (source.type === 'file') {
      const { ingestFile } = require('../services/dataIngestion');
      const parsed = await ingestFile(source.config.filePath, source.config.originalName);
      dataContext = summarizeDataForPrompt(parsed);
    } else if (source.type === 'api') {
      const parsed = await fetchFromAPI(source.config);
      dataContext = summarizeDataForPrompt(parsed);
    } else {
      // Use cached preview for DB sources
      dataContext = summarizeDataForPrompt({
        columns: source.columns || [],
        rows: source.preview || [],
        rowCount: source.rowCount || 0,
      });
    }

    // Create the report record
    const report = await prisma.report.create({
      data: {
        userId: req.user.id,
        sourceId,
        title: `Report - ${source.name}`,
        status: 'queued',
        model,
        prompt: userPrompt || null,
        rawData: dataContext,
      },
    });

    // Enqueue generation job
    const jobId = await enqueueReport(report.id, {
      dataContext,
      model,
      userPrompt: userPrompt || '',
    });

    await prisma.report.update({ where: { id: report.id }, data: { jobId } });

    res.status(201).json({ report, jobId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/reports/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const report = await prisma.report.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!report) return res.status(404).json({ error: 'Report not found' });
    await prisma.report.delete({ where: { id: req.params.id } });
    res.json({ message: 'Report deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/reports/:id/status — job queue status + SSE progress
router.get('/:id/status', auth, async (req, res) => {
  const { id } = req.params;

  // SSE setup
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const sendEvent = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);

  // Poll report status every 2s
  const interval = setInterval(async () => {
    try {
      const report = await prisma.report.findFirst({
        where: { id, userId: req.user.id },
        select: { status: true, errorMsg: true, jobId: true },
      });

      if (!report) {
        sendEvent({ error: 'Report not found' });
        clearInterval(interval);
        res.end();
        return;
      }

      // Get BullMQ job progress if still processing
      let progress = null;
      if (report.jobId && (report.status === 'queued' || report.status === 'processing')) {
        const job = await reportQueue.getJob(report.jobId);
        progress = job ? await job.progress : null;
      }

      sendEvent({ status: report.status, progress, errorMsg: report.errorMsg });

      if (report.status === 'complete' || report.status === 'failed') {
        clearInterval(interval);
        setTimeout(() => res.end(), 500);
      }
    } catch (err) {
      sendEvent({ error: err.message });
      clearInterval(interval);
      res.end();
    }
  }, 2000);

  req.on('close', () => clearInterval(interval));
});

module.exports = router;
