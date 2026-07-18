const fs = require('fs');
const svg = fs.readFileSync('plano-proyecto-propuesta.svg', 'utf8');

const textReg = /<text([^>]*?)>([^<]*?)<\/text>/gi;
let m;
const found = [];
while ((m = textReg.exec(svg)) !== null) {
    const txt = m[2].trim();
    if (txt === 'N' || txt === 'n' || txt.startsWith('N')) {
        found.push({
            tag: m[0],
            text: txt,
            index: m.index
        });
    }
}

console.log("Found N texts:", found);
