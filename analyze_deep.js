const fs = require('fs');
const content = fs.readFileSync('plano-proyecto-propuesta.svg', 'utf8');

// Analyze LOTES layer
const lotesStart = content.indexOf('id="LOTES"');
let gStart = content.lastIndexOf('<g', lotesStart);
let depth = 0, pos = gStart, lotesEnd = -1;
while (pos < content.length) {
    const o = content.indexOf('<g', pos + 1);
    const c = content.indexOf('</g>', pos + 1);
    if (c === -1) break;
    if (o !== -1 && o < c) { depth++; pos = o; }
    else { if (depth === 0) { lotesEnd = c + 4; break; } depth--; pos = c; }
}
const lotesContent = content.substring(gStart, lotesEnd);

const polyCount = (lotesContent.match(/<polygon/gi) || []).length;
const rectCount  = (lotesContent.match(/<rect/gi) || []).length;
const pathCount  = (lotesContent.match(/<path/gi) || []).length;
console.log('=== LOTES LAYER ===');
console.log('Polygons:', polyCount, '| Rects:', rectCount, '| Paths:', pathCount);

// Sample first polygon and rect
const firstPoly = lotesContent.match(/<polygon[^>]*>/i);
const firstRect = lotesContent.match(/<rect[^>]*>/i);
if (firstPoly) console.log('\nSample polygon:', firstPoly[0].substring(0, 300));
if (firstRect) console.log('\nSample rect:',    firstRect[0].substring(0, 300));

// Get all fills used in LOTES
const fills = [...lotesContent.matchAll(/fill="([^"]+)"/gi)].map(m=>m[1]);
const unique = [...new Set(fills)];
console.log('\nFill colors in LOTES:', unique);

// Analyze NUMEROS layer
console.log('\n=== NUMEROS LAYER (first 500 chars) ===');
const numStart = content.indexOf('id="NUMEROS"');
if (numStart !== -1) {
    const ns = content.lastIndexOf('<g', numStart);
    console.log(content.substring(ns, ns + 500));
}

// Analyze m2 layer (lot area labels)
console.log('\n=== m2 LAYER (first 300 chars) ===');
const m2Start = content.indexOf('id="m2"');
if (m2Start !== -1) {
    const ms = content.lastIndexOf('<g', m2Start);
    console.log(content.substring(ms, ms + 300));
}

// MZ layer
console.log('\n=== MZ LAYER (first 300 chars) ===');
const mzStart = content.indexOf('id="MZ"');
if (mzStart !== -1) {
    const ms = content.lastIndexOf('<g', mzStart);
    console.log(content.substring(ms, ms + 400));
}

// AREA_VERDE
console.log('\n=== AREA_VERDE elements count ===');
const avStart = content.indexOf('id="AREA_VERDE"');
if (avStart !== -1) {
    const avGS = content.lastIndexOf('<g', avStart);
    let d2=0, p2=avGS, avEnd=-1;
    while(p2<content.length){const o=content.indexOf('<g',p2+1),c=content.indexOf('</g>',p2+1);if(c===-1)break;if(o!==-1&&o<c){d2++;p2=o;}else{if(d2===0){avEnd=c+4;break;}d2--;p2=c;}}
    if(avEnd!==-1){
        const avContent = content.substring(avGS, avEnd);
        const elems = (avContent.match(/<(?:polygon|rect|path|ellipse|circle)[^>]*\/>/gi)||[]).length;
        console.log('Elements in AREA_VERDE:', elems);
        const avFills = [...avContent.matchAll(/fill="([^"]+)"/gi)].map(m=>m[1]);
        console.log('Unique fills:', [...new Set(avFills)].slice(0,10));
    }
}
