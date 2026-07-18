const fs = require('fs');
const content = fs.readFileSync('plano-proyecto-propuesta.svg', 'utf8');

// ── Helper: find a group by id and return its full content ───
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

// ── 1. Inspect the m2 layer (lot area labels) ────────────────
console.log('═══════════════════════════════════════');
console.log('m2 LAYER — first 3000 chars');
console.log('═══════════════════════════════════════');
const m2Content = getGroupContent('m2');
if (m2Content) {
    console.log(m2Content.substring(0, 3000));
}

// ── 2. Count sub-groups in m2 ────────────────────────────────
if (m2Content) {
    // Each lot's m2 label is a <g> group containing paths
    // Count direct <g> children that likely represent one label each
    const topGs = m2Content.match(/<g>/g) || [];
    console.log('\nTop-level <g> groups in m2:', topGs.length);
    
    // Try to find text/number patterns — m2 uses path-based glyphs
    // Look for groups that contain multiple paths (each digit is a path)
    const allPaths = (m2Content.match(/<path/g) || []).length;
    console.log('Total paths in m2:', allPaths);
}

// ── 3. Inspect NUMEROS layer ─────────────────────────────────
console.log('\n═══════════════════════════════════════');
console.log('NUMEROS LAYER — first 2000 chars');
console.log('═══════════════════════════════════════');
const numContent = getGroupContent('NUMEROS');
if (numContent) {
    console.log(numContent.substring(0, 2000));
    const ellipses = (numContent.match(/<ellipse/g) || []).length;
    const paths    = (numContent.match(/<path/g) || []).length;
    console.log(`\nEllipses: ${ellipses} | Paths: ${paths}`);
}

// ── 4. Inspect MZ layer ──────────────────────────────────────
console.log('\n═══════════════════════════════════════');
console.log('MZ LAYER — first 2000 chars');
console.log('═══════════════════════════════════════');
const mzContent = getGroupContent('MZ');
if (mzContent) {
    console.log(mzContent.substring(0, 2000));
    // MZ has circle badges for each manzana
    const circles = (mzContent.match(/<circle/g) || []).length;
    console.log('\nCircles in MZ:', circles);
    // Get circle positions
    const circleReg = /<circle[^>]*cx="([^"]+)"[^>]*cy="([^"]+)"[^>]*r="([^"]+)"/gi;
    let cm;
    while ((cm = circleReg.exec(mzContent)) !== null) {
        console.log(`  Circle: cx=${parseFloat(cm[1]).toFixed(0)}, cy=${parseFloat(cm[2]).toFixed(0)}, r=${parseFloat(cm[3]).toFixed(0)}`);
    }
}

// ── 5. Get LOTES shapes with coordinates ─────────────────────
console.log('\n═══════════════════════════════════════');
console.log('LOTES — extract all shapes with coords');
console.log('═══════════════════════════════════════');
const lotesContent = getGroupContent('LOTES');
if (lotesContent) {
    const shapes = [];
    const polyReg = /<polygon([^>]*?)\/>/gi;
    const rectReg = /<rect([^>]*?)\/>/gi;
    let m;
    while ((m = polyReg.exec(lotesContent)) !== null) {
        const pts = (m[1].match(/points="([^"]+)"/) || [])[1] || '';
        const nums = pts.trim().split(/\s+/).map(Number);
        const xs = [], ys = [];
        for (let i = 0; i < nums.length - 1; i += 2) { xs.push(nums[i]); ys.push(nums[i+1]); }
        const w = Math.max(...xs) - Math.min(...xs);
        const h = Math.max(...ys) - Math.min(...ys);
        shapes.push({ type:'polygon', cx:(Math.min(...xs)+Math.max(...xs))/2, cy:(Math.min(...ys)+Math.max(...ys))/2, w, h, pts });
    }
    while ((m = rectReg.exec(lotesContent)) !== null) {
        const x  = parseFloat((m[1].match(/\sx="([^"]+)"/) || [,0])[1]);
        const y  = parseFloat((m[1].match(/\sy="([^"]+)"/) || [,0])[1]);
        const w  = parseFloat((m[1].match(/width="([^"]+)"/) || [,0])[1]);
        const h  = parseFloat((m[1].match(/height="([^"]+)"/) || [,0])[1]);
        shapes.push({ type:'rect', cx:x+w/2, cy:y+h/2, w, h });
    }
    console.log(`Total shapes: ${shapes.length}`);
    // The SVG viewBox is 5676.9 x 3593.2
    // Actual lot dimensions are in SVG units — we need the scale factor
    // Original file physical size (from width/height attrs): 2508.6 x 364.6 (points?)
    // Let's just output the raw polygon areas
    shapes.slice(0, 10).forEach((s, i) => {
        console.log(`  Shape ${i+1}: type=${s.type}, cx=${s.cx.toFixed(0)}, cy=${s.cy.toFixed(0)}, w=${s.w.toFixed(0)}, h=${s.h.toFixed(0)}`);
    });
    
    // Save to JSON for later
    fs.writeFileSync('lots_coords.json', JSON.stringify(shapes.map((s,i) => ({
        idx: i+1, type:s.type,
        cx:Math.round(s.cx), cy:Math.round(s.cy),
        w:Math.round(s.w), h:Math.round(s.h)
    })), null, 2));
    console.log('\nSaved lots_coords.json');
}

// ── 6. Check ICONOS layer for extra info ─────────────────────
console.log('\n═══════════════════════════════════════');
console.log('ICONOS LAYER — first 1000 chars');
console.log('═══════════════════════════════════════');
const iconContent = getGroupContent('ICONOS');
if (iconContent) console.log(iconContent.substring(0, 1000));

// ── 7. Check if there's any <text> element anywhere ──────────
const textCount = (content.match(/<text/gi) || []).length;
console.log('\nTotal <text> elements in whole SVG:', textCount);

// ── 8. Check DETALLE_PISTAS ──────────────────────────────────
console.log('\n═══════════════════════════════════════');
console.log('DETALLE_PISTAS — first 500 chars');
console.log('═══════════════════════════════════════');
const dpContent = getGroupContent('DETALLE_PISTAS');
if (dpContent) console.log(dpContent.substring(0, 500));
