const { createOllamaClient } = require('../config/ollama');
const { HumanMessage, SystemMessage } = require('@langchain/core/messages');

const SYSTEM_PROMPT = `You are an expert business intelligence analyst. Your task is to analyze the provided dataset and generate a comprehensive business report in valid JSON format.

You MUST respond with ONLY valid JSON matching this exact schema:
{
  "title": "string - descriptive report title",
  "executiveSummary": "string - 2-3 sentence high-level summary",
  "kpis": [
    {
      "label": "string - KPI name",
      "value": "string - formatted value with unit",
      "trend": "string - change e.g. +12% or -3.4K",
      "direction": "up | down | neutral",
      "description": "string - brief explanation"
    }
  ],
  "sections": [
    {
      "heading": "string - section title",
      "content": "string - detailed analysis paragraph"
    }
  ],
  "charts": [
    {
      "type": "bar | line | pie | area",
      "title": "string - chart title",
      "xKey": "string - x-axis field name from data",
      "yKey": "string - y-axis field name from data",
      "data": [{ "key": "value" }],
      "description": "string - what this chart shows"
    }
  ],
  "insights": ["string - actionable insight or recommendation"],
  "generatedAt": "string - ISO timestamp"
}

Rules:
- Extract real KPIs from the data (totals, averages, min/max, growth rates)
- Generate 3-5 KPI objects
- Generate 3-4 report sections (Executive Summary, Key Findings, Trend Analysis, Recommendations)
- Generate 2-3 charts with actual data values extracted from the dataset
- Provide 3-5 actionable insights
- All chart data arrays must contain actual numbers from the dataset
- Respond with ONLY the JSON object, no markdown, no explanation`;

/**
 * Step 1: Summarize raw data into a digestible context
 */
async function summarizeData(model, dataContext) {
  const client = createOllamaClient(model);
  const response = await client.invoke([
    new SystemMessage('You are a data analyst. Summarize the following dataset statistics and patterns in 3-5 sentences. Focus on distributions, outliers, and key trends. Be concise.'),
    new HumanMessage(`Dataset info:\n${dataContext.summary}\n\nSample data (CSV format):\n${dataContext.sampleCsv.substring(0, 3000)}`),
  ]);
  return response.content;
}

/**
 * Step 2: Generate full structured report JSON
 */
async function generateReportJSON(model, dataContext, dataSummary, userPrompt = '') {
  // Create a plain text client for JSON output
  const client = new (require('@langchain/ollama').ChatOllama)({
    baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
    model,
    temperature: 0.2,
    format: 'json',
  });

  const userInstructions = userPrompt ? `\nAdditional instructions from the user: ${userPrompt}` : '';

  const response = await client.invoke([
    new SystemMessage(SYSTEM_PROMPT),
    new HumanMessage(
      `Dataset Summary:\n${dataSummary}\n\nDataset Details:\n- Columns: ${dataContext.columns.join(', ')}\n- Total Rows: ${dataContext.rowCount}\n\nSample Data (CSV):\n${dataContext.sampleCsv.substring(0, 4000)}${userInstructions}\n\nGenerate the complete business report JSON now:`
    ),
  ]);

  return response.content;
}

/**
 * Parse and validate the SLM JSON output
 */
function parseReportOutput(rawOutput) {
  let parsed;
  try {
    // Handle cases where SLM wraps JSON in markdown code blocks
    const jsonMatch = rawOutput.match(/```(?:json)?\s*([\s\S]*?)```/);
    const jsonStr = jsonMatch ? jsonMatch[1].trim() : rawOutput.trim();
    parsed = JSON.parse(jsonStr);
  } catch (err) {
    throw new Error(`Failed to parse SLM output as JSON: ${err.message}`);
  }

  // Validate required fields
  const required = ['title', 'kpis', 'sections', 'charts'];
  for (const field of required) {
    if (!parsed[field]) {
      throw new Error(`Missing required field in report output: ${field}`);
    }
  }

  return {
    title: parsed.title || 'Business Report',
    executiveSummary: parsed.executiveSummary || '',
    kpis: Array.isArray(parsed.kpis) ? parsed.kpis : [],
    sections: Array.isArray(parsed.sections) ? parsed.sections : [],
    charts: Array.isArray(parsed.charts) ? parsed.charts : [],
    insights: Array.isArray(parsed.insights) ? parsed.insights : [],
    generatedAt: parsed.generatedAt || new Date().toISOString(),
  };
}

/**
 * Main orchestration: run the full SLM pipeline
 */
async function runReportPipeline(model, dataContext, userPrompt = '', onProgress = null) {
  onProgress?.({ step: 'summarizing', message: 'Analyzing dataset structure...' });
  const dataSummary = await summarizeData(model, dataContext);

  onProgress?.({ step: 'generating', message: 'Generating report with AI...' });
  const rawOutput = await generateReportJSON(model, dataContext, dataSummary, userPrompt);

  onProgress?.({ step: 'parsing', message: 'Extracting report structure...' });
  const report = parseReportOutput(rawOutput);

  onProgress?.({ step: 'complete', message: 'Report generation complete!' });
  return report;
}

module.exports = { runReportPipeline, summarizeData, generateReportJSON, parseReportOutput };
