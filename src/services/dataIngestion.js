const csv = require('csv-parser');
const xlsx = require('xlsx');
const pdfParse = require('pdf-parse');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

/**
 * Parse a CSV file and return { columns, rows, rowCount }
 */
async function parseCSV(filePath) {
  return new Promise((resolve, reject) => {
    const rows = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row) => rows.push(row))
      .on('end', () => {
        const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
        resolve({ columns, rows: rows.slice(0, 1000), rowCount: rows.length });
      })
      .on('error', reject);
  });
}

/**
 * Parse an Excel file (.xlsx / .xls)
 */
function parseExcel(filePath) {
  const workbook = xlsx.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = xlsx.utils.sheet_to_json(sheet);
  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
  return { columns, rows: rows.slice(0, 1000), rowCount: rows.length };
}

/**
 * Parse a PDF file and extract text
 */
async function parsePDF(filePath) {
  const buffer = fs.readFileSync(filePath);
  const data = await pdfParse(buffer);
  return {
    columns: ['text'],
    rows: [{ text: data.text.substring(0, 8000) }],
    rowCount: 1,
    rawText: data.text,
  };
}

/**
 * Fetch data from a REST API endpoint
 */
async function fetchFromAPI(config) {
  const { url, method = 'GET', headers = {}, body = null, dataPath = null } = config;
  const response = await axios({
    url,
    method,
    headers,
    data: body,
    timeout: 15000,
  });

  let data = response.data;
  if (dataPath) {
    const keys = dataPath.split('.');
    for (const key of keys) {
      data = data?.[key];
    }
  }

  const rows = Array.isArray(data) ? data.slice(0, 1000) : [data];
  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
  return { columns, rows, rowCount: rows.length };
}

/**
 * Dispatch to the correct parser based on file extension
 */
async function ingestFile(filePath, originalName) {
  const ext = path.extname(originalName).toLowerCase();
  switch (ext) {
    case '.csv':
      return parseCSV(filePath);
    case '.xlsx':
    case '.xls':
      return parseExcel(filePath);
    case '.pdf':
      return parsePDF(filePath);
    default:
      throw new Error(`Unsupported file type: ${ext}`);
  }
}

/**
 * Summarise data for SLM context (keep within token budget)
 */
function summarizeDataForPrompt(data, maxRows = 50) {
  const { columns, rows, rowCount } = data;
  const sample = rows.slice(0, maxRows);
  const csvLines = [
    columns.join(','),
    ...sample.map((row) => columns.map((c) => String(row[c] ?? '')).join(',')),
  ].join('\n');

  return {
    summary: `Dataset with ${rowCount} rows and ${columns.length} columns: ${columns.join(', ')}`,
    sampleCsv: csvLines,
    columns,
    rowCount,
  };
}

module.exports = { ingestFile, fetchFromAPI, summarizeDataForPrompt, parseCSV, parseExcel, parsePDF };
