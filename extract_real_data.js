/**
 * extract_real_data.js
 * Extrae toda la geometría del plano de AutoCAD exportado como SVG:
 * - Capa _LOTE_ (contiene las polilíneas de los lotes).
 * - Capa VERTICES (contiene las etiquetas de Lote L=XX y Área A=YY).
 * - Capa Texto (contiene los nombres de las Manzanas A, B, C, D, E).
 * 
 * Calcula la escala de metros real utilizando el área del plano de AutoCAD.
 */
const fs = require('fs');
const content = fs.readFileSync('plano-proyecto-propuesta.svg', 'utf8');

function getGroupContent(id) {
    const pos = content.indexOf(`id="${id}"`);
    if (pos === -1) return null;
    const gStart = content.lastIndexOf('<g', pos);
    let depth = 0, p = gStart, end = -1;
    while (p < content.length) {
        const o = content.indexOf('<g', p + 1);
        const c = content.indexOf('</g>', p + 1);
        if (c === -1) break;
        if (o !== -1 && o < c) { depth++; p = o; }
        else { if (depth === 0) { end = c + 4; break; } depth--; p = c; }
    }
    return end !== -1 ? content.substring(gStart, end) : null;
}

function dist(a, b) {
    return Math.sqrt(Math.pow(a.cx - b.cx, 2) + Math.pow(a.cy - b.cy, 2));
}

function polygonArea(points) {
    const n = points.length;
    let area = 0;
    for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        area += points[i][0] * points[j][1];
        area -= points[j][0] * points[i][1];
    }
    return Math.abs(area / 2);
}

// 1. Extraer caminos de los lotes
const loteContent = getGroupContent('_LOTE_');
const pathReg = /<path([^>]*?)\/>/gi;
const lotShapes = [];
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
    const svgArea = polygonArea(points);
    
    lotShapes.push({ id, points, rawPoints: points.map(p => p.join(',')).join(' '), cx, cy, svgArea });
}

// 2. Extraer textos de VERTICES (Lotes y Áreas)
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

// 3. Extraer textos de Manzanas (Capa Texto)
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

// 4. Emparejar por proximidad para armar los lotes interactivos
const lotMap = {};
const seenCoords = new Set();

lotShapes.forEach(lot => {
    // Buscar número de lote (L= XX)
    let minD = Infinity;
    let bestNum = null;
    texts.forEach(t => {
        if (!t.val.startsWith('L=')) return;
        const d = dist({ cx: lot.cx, cy: lot.cy }, { cx: t.tx, cy: t.ty });
        if (d < minD) { minD = d; bestNum = t; }
    });
    
    // Descartar si el texto está a más de 80px (no corresponde a este lote)
    if (minD > 80) return;
    
    // Evitar duplicar geometrías superpuestas en el mismo centro
    const coordKey = `${Math.round(lot.cx)},${Math.round(lot.cy)}`;
    if (seenCoords.has(coordKey)) return;
    seenCoords.add(coordKey);
    
    const numVal = bestNum ? parseInt(bestNum.val.replace('L=', '').trim()) : 0;
    
    // Buscar área oficial (A = XX.XX m2)
    let minDA = Infinity;
    let bestArea = null;
    texts.forEach(t => {
        if (!t.val.startsWith('A =')) return;
        const d = dist({ cx: lot.cx, cy: lot.cy }, { cx: t.tx, cy: t.ty });
        if (d < minDA) { minDA = d; bestArea = t; }
    });
    
    const areaStr = bestArea ? bestArea.val.replace('A =', '').trim() : '';
    const areaM2 = parseFloat(areaStr) || 0;
    
    // Buscar manzana oficial
    let minDMZ = Infinity;
    let bestMZ = 'A';
    mzLabels.forEach(mz => {
        const d = dist({ cx: lot.cx, cy: lot.cy }, { cx: mz.tx, cy: mz.ty });
        if (d < minDMZ) { minDMZ = d; bestMZ = mz.val; }
    });
    
    // Calcular lados para el frente y fondo real
    const points = lot.points;
    let frente = 6.0;
    let fondo = 15.0;
    
    if (points.length >= 4) {
        // Calcular los 4 lados principales del cuadrilátero
        const s1 = Math.sqrt(Math.pow(points[1][0] - points[0][0], 2) + Math.pow(points[1][1] - points[0][1], 2));
        const s2 = Math.sqrt(Math.pow(points[2][0] - points[1][0], 2) + Math.pow(points[2][1] - points[1][1], 2));
        const s3 = Math.sqrt(Math.pow(points[3][0] - points[2][0], 2) + Math.pow(points[3][1] - points[2][1], 2));
        const s4 = Math.sqrt(Math.pow(points[0][0] - points[3][0], 2) + Math.pow(points[0][1] - points[3][1], 2));
        
        // La escala para convertir coordenadas SVG a metros en este lote
        const scaleFactor = Math.sqrt(areaM2 / lot.svgArea);
        
        // Frente y fondo
        const l1 = s1 * scaleFactor;
        const l2 = s2 * scaleFactor;
        const l3 = s3 * scaleFactor;
        const l4 = s4 * scaleFactor;
        
        frente = parseFloat(Math.min(l1, l3).toFixed(1));
        fondo = parseFloat(Math.max(l2, l4).toFixed(1));
    }
    
    const lotId = `lot-${lot.id}`;
    lotMap[lotId] = {
        id: lotId,
        shapeIdx: lot.id,
        num: numVal,
        manzana: bestMZ,
        label: `Mz. ${bestMZ} — Lote ${String(numVal).padStart(2,'0')}`,
        areaM2: areaM2,
        areaStr: `${areaM2} m²`,
        frente: frente,
        fondo: fondo,
        frenteStr: `${frente} m`,
        fondoStr: `${fondo} m`,
        cx: Math.round(lot.cx),
        cy: Math.round(lot.cy),
        type: 'polygon',
        points: lot.points,
        rawPoints: lot.rawPoints,
        transform: ''
    };
});

// Guardar lots_real.json
fs.writeFileSync('lots_real.json', JSON.stringify(lotMap, null, 2));

// Extraer calles (PISTAS) y veredas (VEREDAS) del SVG original
const callesGeom = getGroupContent('CALLES') || '';
const veredasGeom = getGroupContent('VEREDAS') || '';

// Guardar layers_geom.json con mzData, pistas y veredas
const layers = {
    mzData: mzLabels.map(mz => ({ name: mz.val, cx: Math.round(mz.tx), cy: Math.round(mz.ty) })),
    pistas: callesGeom,
    veredas: veredasGeom
};
fs.writeFileSync('layers_geom.json', JSON.stringify(layers, null, 2));

console.log(`Extracción completada. ${Object.keys(lotMap).length} lotes guardados en lots_real.json.`);
