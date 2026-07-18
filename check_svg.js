const fs = require('fs');
const svg = fs.readFileSync('plano-proyecto-propuesta.svg', 'utf8');

function getGroupContent(id) {
    const pos = svg.indexOf('id="' + id + '"');
    if (pos === -1) return null;
    const gStart = svg.lastIndexOf('<g', pos);
    let depth = 0, p = gStart, end = -1;
    while (p < svg.length) {
        const o = svg.indexOf('<g', p + 1);
        const c = svg.indexOf('</g>', p + 1);
        if (c === -1) break;
        if (o !== -1 && o < c) { depth++; p = o; }
        else { if (depth === 0) { end = c + 4; break; } depth--; p = c; }
    }
    return end !== -1 ? svg.substring(gStart, end) : null;
}

const arbolesContent = getGroupContent('ARBOLES');
const pathReg = /<path([^>]*?)\/>/gi;
const rawPaths = [];
let m, count=0;
while ((m = pathReg.exec(arbolesContent)) !== null && count < 5) {
    rawPaths.push(m[0]);
    count++;
}

console.log("ARBOLES paths:");
rawPaths.forEach((rp, i) => console.log(`${i}: ${rp}`));
