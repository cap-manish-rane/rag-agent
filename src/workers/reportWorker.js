const { Worker } = require('bullmq');
const { redisConfig } = require('../config/redis');
const prisma = require('../config/database');
const { runReportPipeline } = require('../services/slmService');
const { summarizeDataForPrompt } = require('../services/dataIngestion');

const worker = new Worker(
  'report-generation',
  async (job) => {
    const { reportId, dataContext, model, userPrompt } = job.data;

    console.log(`[Worker] Processing report ${reportId} with model ${model}`);

    // Mark as processing
    await prisma.report.update({
      where: { id: reportId },
      data: { status: 'processing' },
    });

    try {
      const result = await runReportPipeline(model, dataContext, userPrompt, (progress) => {
        job.updateProgress({ ...progress, percent: getPercent(progress.step) });
      });

      // Update report with results
      await prisma.report.update({
        where: { id: reportId },
        data: {
          status: 'complete',
          title: result.title,
          kpis: result.kpis,
          narrative: result.sections,
          chartSpecs: result.charts,
          updatedAt: new Date(),
        },
      });

      console.log(`[Worker] Report ${reportId} completed successfully`);
      return { reportId, status: 'complete' };
    } catch (err) {
      console.error(`[Worker] Report ${reportId} failed:`, err.message);
      await prisma.report.update({
        where: { id: reportId },
        data: { status: 'failed', errorMsg: err.message },
      });
      throw err;
    }
  },
  {
    connection: redisConfig,
    concurrency: 2, // Process up to 2 reports simultaneously
  }
);

function getPercent(step) {
  const map = { summarizing: 20, generating: 60, parsing: 90, complete: 100 };
  return map[step] || 0;
}

worker.on('completed', (job) => console.log(`[Worker] Job ${job.id} completed`));
worker.on('failed', (job, err) => console.error(`[Worker] Job ${job?.id} failed:`, err.message));
worker.on('error', (err) => console.error('[Worker] Error:', err.message));

console.log('✅ Report worker started');

module.exports = worker;
