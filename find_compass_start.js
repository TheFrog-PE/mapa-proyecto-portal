const fs = require('fs');
const svg = fs.readFileSync('plano-proyecto-propuesta.svg', 'utf8');

const idx = 5284251;
const startSearch = Math.max(0, idx - 4000);
const snippet = svg.substring(startSearch, idx);

// Find the last <g tag that is NOT a nested one, or print the last 2000 chars
console.log(snippet.substring(snippet.length - 2000));
