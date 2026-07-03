const { Queue } = require('bullmq');
const { redisConfig } = require('../config/redis');

const reportQueue = new Queue('report-generation', {
  connection: redisConfig,
  defaultJobOptions: {
    attempts: 2,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

async function enqueueReport(reportId, payload) {
  const job = await reportQueue.add(
    'generate-report',
    { reportId, ...payload },
    { jobId: reportId }
  );
  return job.id;
}

module.exports = { reportQueue, enqueueReport };
