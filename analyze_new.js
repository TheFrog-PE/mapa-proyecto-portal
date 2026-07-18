const fs = require('fs');
const content = fs.readFileSync('plano-proyecto-propuesta.svg', 'utf8');

// ViewBox & dimensions
const vb = content.match(/viewBox="([^"]+)"/);
const w  = content.match(/\swidth="([^"]+)"/);
const h  = content.match(/\sheight="([^"]+)"/);
console.log('ViewBox:', vb ? vb[1] : 'none');
console.log('Width:',   w  ? w[1]  : 'none');
console.log('Height:',  h  ? h[1]  : 'none');

// All layer groups with IDs
console.log('\n=== ALL LAYER IDs ===');
const groupReg = /<g[^>]+id="([^"]+)"/gi;
let m;
while ((m = groupReg.exec(content)) !== null) {
    console.log(' -', m[1]);
}

// All unique top-level IDs
console.log('\n=== ALL ELEMENT IDs (first 60) ===');
const idReg = /\sid="([^"]+)"/gi;
const ids = [];
while ((m = idReg.exec(content)) !== null) ids.push(m[1]);
console.log('Total IDs:', ids.length);
ids.slice(0, 60).forEach(id => console.log(' -', id));
