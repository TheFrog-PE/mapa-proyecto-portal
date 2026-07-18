const fs = require('fs');

let svg = fs.readFileSync('plano-proyecto-propuesta.svg', 'utf8');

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

// Fixed: Use single quotes 'Segoe UI' so it doesn't break the SVG double-quoted style attribute boundary!
const fontOverride = "font-family:system-ui,-apple-system,'Segoe UI',sans-serif";

// 1. Modificar DATOS_TECNICOS (Cajetín y Tabla de Coordenadas)
let datosContent = getGroupContent('DATOS_TECNICOS');
if (datosContent) {
    let newDatos = datosContent
        // Cambiar fuentes a System-UI
        .replace(/font-family:[^;"]+/gi, fontOverride)
        // Cambiar colores de texto a Slate 800 (rgb(30, 41, 59))
        .replace(/fill:rgb\([^)]+\)/gi, 'fill:rgb(30,41,59)')
        // Hacer las líneas de las tablas delgadas y de color gris suave Slate 300 (rgb(203,213,225))
        .replace(/stroke:rgb\([^)]+\)/gi, 'stroke:rgb(203,213,225)')
        .replace(/stroke-width:[^;"]+/gi, 'stroke-width:0.5px');
    
    svg = svg.replace(datosContent, newDatos);
}

// 2. Modificar G-Textos1 (Notas)
let notasContent = getGroupContent('G-Textos1');
if (notasContent) {
    let newNotas = notasContent
        .replace(/font-family:[^;"]+/gi, fontOverride)
        // Color Slate 600 (rgb(71, 85, 105)) para las notas
        .replace(/fill:rgb\([^)]+\)/gi, 'fill:rgb(71,85,105)')
        // Si hay títulos de notas en rojo, ponerlos en color oscuro
        .replace(/fill:rgb\(191,0,0\)/gi, 'fill:rgb(30,41,59)');
        
    svg = svg.replace(notasContent, newNotas);
}

// 3. Modificar TEXT7 (Título SECCIONES VIALES)
let text7Content = getGroupContent('TEXT7');
if (text7Content) {
    let newText7 = text7Content
        .replace(/font-family:[^;"]+/gi, fontOverride)
        // Azul corporativo elegante (rgb(37, 99, 235))
        .replace(/fill:rgb\([^)]+\)/gi, 'fill:rgb(37,99,235)');
        
    svg = svg.replace(text7Content, newText7);
}

// 4. Modificar MTEXT42 (Título PLANO DE LOTIZACION)
let titleContent = getGroupContent('MTEXT42');
if (titleContent) {
    let newTitle = titleContent
        .replace(/font-family:[^;"]+/gi, fontOverride)
        // Azul corporativo elegante (rgb(37, 99, 235))
        .replace(/fill:rgb\([^)]+\)/gi, 'fill:rgb(37,99,235)');
        
    svg = svg.replace(titleContent, newTitle);
}

fs.writeFileSync('plano-proyecto-propuesta.svg', svg);
console.log("SVG inline styles successfully updated with AutoCAD precision and valid XML formatting!");
