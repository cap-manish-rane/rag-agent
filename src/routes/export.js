const express = require('express');
const prisma = require('../config/database');
const auth = require('../middleware/auth');
const { exportToExcel } = require('../services/exportService');

const router = express.Router();

// GET /api/export/:reportId/excel
router.get('/:reportId/excel', auth, async (req, res) => {
  try {
    const report = await prisma.report.findFirst({
      where: { id: req.params.reportId, userId: req.user.id },
    });
    if (!report) return res.status(404).json({ error: 'Report not found' });
    if (report.status !== 'complete') return res.status(400).json({ error: 'Report not yet complete' });

    const reportData = {
      title: report.title,
      kpis: report.kpis,
      sections: report.narrative,
      charts: report.chartSpecs,
      insights: report.kpis?.map((k) => k.description).filter(Boolean) || [],
      generatedAt: report.updatedAt,
    };

    await exportToExcel(reportData, res);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/export/:reportId/pdf — returns report data for client-side PDF generation
router.get('/:reportId/pdf-data', auth, async (req, res) => {
  try {
    const report = await prisma.report.findFirst({
      where: { id: req.params.reportId, userId: req.user.id },
      include: { source: { select: { name: true, type: true } } },
    });
    if (!report) return res.status(404).json({ error: 'Report not found' });
    if (report.status !== 'complete') return res.status(400).json({ error: 'Report not yet complete' });
    res.json(report);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
