const ExcelJS = require('exceljs');

/**
 * Generate an Excel workbook from a report object
 */
async function exportToExcel(report, res) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'AI Report Generator';
  workbook.created = new Date();

  // --- Summary Sheet ---
  const summarySheet = workbook.addWorksheet('Summary', {
    pageSetup: { paperSize: 9, orientation: 'portrait' },
  });

  // Header styles
  const titleStyle = {
    font: { bold: true, size: 18, color: { argb: 'FF6366F1' } },
    alignment: { horizontal: 'left' },
  };
  const headerStyle = {
    font: { bold: true, size: 12, color: { argb: 'FFFFFFFF' } },
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF6366F1' } },
    alignment: { horizontal: 'center' },
  };
  const kpiLabelStyle = { font: { bold: true, size: 11 } };
  const kpiValueStyle = { font: { size: 11 }, alignment: { horizontal: 'right' } };

  summarySheet.columns = [
    { header: '', key: 'a', width: 30 },
    { header: '', key: 'b', width: 30 },
    { header: '', key: 'c', width: 20 },
  ];

  summarySheet.addRow([report.title]).getCell(1).style = titleStyle;
  summarySheet.addRow([`Generated: ${new Date(report.generatedAt || Date.now()).toLocaleString()}`]);
  summarySheet.addRow([]);

  // Executive Summary
  if (report.executiveSummary) {
    const execRow = summarySheet.addRow(['Executive Summary']);
    execRow.getCell(1).style = { font: { bold: true, size: 13, color: { argb: 'FF4B5563' } } };
    summarySheet.addRow([report.executiveSummary]);
    summarySheet.addRow([]);
  }

  // KPIs
  const kpiHeader = summarySheet.addRow(['KPI', 'Value', 'Trend']);
  kpiHeader.eachCell((cell) => { cell.style = headerStyle; });

  (report.kpis || []).forEach((kpi) => {
    const row = summarySheet.addRow([kpi.label, kpi.value, kpi.trend]);
    row.getCell(1).style = kpiLabelStyle;
    row.getCell(2).style = kpiValueStyle;
    const trendColor = kpi.direction === 'up' ? 'FF10B981' : kpi.direction === 'down' ? 'FFEF4444' : 'FF6B7280';
    row.getCell(3).style = { font: { color: { argb: trendColor } }, alignment: { horizontal: 'center' } };
  });

  summarySheet.addRow([]);

  // Insights
  if (report.insights?.length) {
    const insightHeader = summarySheet.addRow(['Key Insights']);
    insightHeader.getCell(1).style = { font: { bold: true, size: 13, color: { argb: 'FF4B5563' } } };
    report.insights.forEach((insight, i) => {
      summarySheet.addRow([`${i + 1}. ${insight}`]);
    });
  }

  // --- Report Sections Sheet ---
  const sectionsSheet = workbook.addWorksheet('Report');
  sectionsSheet.columns = [{ key: 'heading', width: 25 }, { key: 'content', width: 100 }];

  const secHeader = sectionsSheet.addRow(['Section', 'Content']);
  secHeader.eachCell((cell) => { cell.style = headerStyle; });

  (report.sections || []).forEach((section) => {
    const row = sectionsSheet.addRow([section.heading, section.content]);
    row.getCell(1).style = { font: { bold: true } };
    row.getCell(2).alignment = { wrapText: true };
  });

  // --- Chart Data Sheets ---
  (report.charts || []).forEach((chart, idx) => {
    const chartSheet = workbook.addWorksheet(`Chart ${idx + 1}: ${chart.title.substring(0, 20)}`);
    if (!chart.data?.length) return;

    const cols = Object.keys(chart.data[0]);
    chartSheet.columns = cols.map((c) => ({ header: c, key: c, width: 20 }));

    const colHeader = chartSheet.addRow(cols);
    colHeader.eachCell((cell) => { cell.style = headerStyle; });

    chart.data.forEach((row) => chartSheet.addRow(cols.map((c) => row[c])));
  });

  // Stream to response
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="report-${Date.now()}.xlsx"`);
  await workbook.xlsx.write(res);
}

module.exports = { exportToExcel };
