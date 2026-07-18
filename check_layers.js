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

const areaVerde = getGroupContent('AREA_VERDE');
const polys = (areaVerde.match(/<polygon/g) || []).length;
const paths = (areaVerde.match(/<path/g) || []).length;
const rects = (areaVerde.match(/<rect/g) || []).length;
console.log('AREA_VERDE size:', areaVerde.length, 'polys:', polys, 'paths:', paths, 'rects:', rects);

// Check what's in the bottom half of the SVG (y > 2500)
// Extract all polygon coords and find complex ones near bottom
let bigPolys = 0;
const polyReg = /<polygon[^>]*points="([^"]+)"/g;
let m;
while ((m = polyReg.exec(areaVerde)) !== null) {
    const pts = m[1].trim().split(/[\s,]+/).map(Number);
    if (pts.length > 50) bigPolys++;
}
console.log('Complex polygons (>50pts) in AREA_VERDE:', bigPolys);
