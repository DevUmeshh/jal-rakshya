const fs = require('fs');
const path = require('path');
const { Readable } = require('stream');
const csv = require('csv-parser');
const { validateCsvRow } = require('../validators/waterSchema');

function parseStream(stream, sourceName) {
  return new Promise((resolve, reject) => {
    const valid = [];
    const rejected = [];
    let rowNumber = 1; // header is line 1; first data row is 2

    stream
      .pipe(csv())
      .on('data', (rawRow) => {
        rowNumber += 1;
        const result = validateCsvRow(rawRow);
        if (result.ok) {
          valid.push({
            ...result.data,
            source: sourceName,
            isDemoSnapshot: true,
            lastUpdated: new Date().toISOString(),
          });
        } else {
          rejected.push({ row: rowNumber, errors: result.errors });
        }
      })
      .on('end', () => resolve({ valid, rejected, totalRows: valid.length + rejected.length }))
      .on('error', reject);
  });
}

function parseCsvFile(filePath, sourceName) {
  const fullPath = path.resolve(filePath);
  if (!fs.existsSync(fullPath)) {
    return Promise.reject(new Error(`CSV file not found: ${fullPath}`));
  }
  return parseStream(fs.createReadStream(fullPath), sourceName || path.basename(fullPath));
}

function parseCsvBuffer(buffer, sourceName = 'uploaded.csv') {
  const stream = Readable.from(buffer);
  return parseStream(stream, sourceName);
}

module.exports = { parseCsvFile, parseCsvBuffer };
