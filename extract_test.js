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

// 1. Extraer caminos de lotes
const loteContent = getGroupContent('_LOTE_');
const pathReg = /<path([^>]*?)\/>/gi;
const lots = [];
let m;
while ((m = pathReg.exec(loteContent)) !== null) {
    const d = (m[1].match(/\bd="([^"]+)"/) || [])[1] || '';
    const id = (m[1].match(/\bid="([^"]+)"/) || [])[1] || '';
    const coordMatches = d.match(/[-+]?[0-9]*\.?[0-9]+/g);
    if (!coordMatches) continue;
    const points = [];
    for (let i = 0; i + 1 < coordMatches.length; i += 2) {
        points.push([parseFloat(coordMatches[i]), parseFloat(coordMatches[i+1])]);
    }
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    lots.push({ id, rawPoints: points.map(p => p.join(',')).join(' '), points, cx, cy });
}

// 2. Extraer textos de VERTICES
const verticesContent = getGroupContent('VERTICES');
const gReg = /<g\s+id="[^"]+"[^>]*transform="matrix\(([^)]+)\)"[\s\S]*?<text[^>]*>([\s\S]*?)<\/text>[\s\S]*?<\/g>/gi;
const texts = [];
let tm;
while ((tm = gReg.exec(verticesContent)) !== null) {
    const matrix = tm[1].split(',').map(parseFloat);
    const tx = matrix[4];
    const ty = matrix[5];
    const rawVal = tm[2].replace(/<[^>]+>/g, '').trim();
    texts.push({ tx, ty, val: rawVal });
}

// 3. Extraer manzanas
const textoContent = getGroupContent('Texto');
const mzLabels = [];
let tzm;
while ((tzm = gReg.exec(textoContent)) !== null) {
    const matrix = tzm[1].split(',').map(parseFloat);
    const tx = matrix[4];
    const ty = matrix[5];
    const rawVal = tzm[2].replace(/<[^>]+>/g, '').trim();
    mzLabels.push({ tx, ty, val: rawVal });
}

// 4. Emparejar por proximidad
const lotMap = [];
lots.forEach(lot => {
    let minD = Infinity;
    let bestNum = null;
    texts.forEach(t => {
        if (!t.val.startsWith('L=')) return;
        const d = Math.sqrt(Math.pow(lot.cx - t.tx, 2) + Math.pow(lot.cy - t.ty, 2));
        if (d < minD) { minD = d; bestNum = t; }
    });
    
    let numVal = bestNum ? bestNum.val.replace('L=', '').trim() : '';
    
    let minDA = Infinity;
    let bestArea = null;
    texts.forEach(t => {
        if (!t.val.startsWith('A =')) return;
        const d = Math.sqrt(Math.pow(lot.cx - t.tx, 2) + Math.pow(lot.cy - t.ty, 2));
        if (d < minDA) { minDA = d; bestArea = t; }
    });
    
    let areaVal = bestArea ? bestArea.val.replace('A =', '').trim() : '';
    
    // Find closest manzana
    let minDMZ = Infinity;
    let bestMZ = '';
    mzLabels.forEach(mz => {
        const d = Math.sqrt(Math.pow(lot.cx - mz.tx, 2) + Math.pow(lot.cy - mz.ty, 2));
        if (d < minDMZ) { minDMZ = d; bestMZ = mz.val; }
    });
    
    lotMap.push({
        lotId: lot.id,
        cx: Math.round(lot.cx),
        cy: Math.round(lot.cy),
        num: parseInt(numVal) || numVal,
        area: areaVal,
        manzana: bestMZ,
        distToLabel: Math.round(minD)
    });
});

// De-duplicate by coordinates (cx, cy)
const uniqueLots = [];
const seenCoords = new Set();
lotMap.forEach(l => {
    // Keep it if it has a label within 50px
    if (l.distToLabel > 50) return;
    
    const coordKey = `${l.cx},${l.cy}`;
    if (!seenCoords.has(coordKey)) {
        seenCoords.add(coordKey);
        uniqueLots.push(l);
    }
});

console.log("Clean unique lots count:", uniqueLots.length);
console.log("By manzana:");
const counts = {};
uniqueLots.forEach(l => {
    counts[l.manzana] = (counts[l.manzana] || 0) + 1;
});
console.log(counts);
