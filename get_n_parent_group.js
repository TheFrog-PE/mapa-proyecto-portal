const fs = require('fs');
const svg = fs.readFileSync('plano-proyecto-propuesta.svg', 'utf8');

const idx = 5284251;
const startSearch = Math.max(0, idx - 1000);
const snippet = svg.substring(startSearch, idx + 300);

console.log("Snippet around N text:");
console.log(snippet);
