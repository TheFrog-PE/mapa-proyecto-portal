const fs = require('fs');

let svg = fs.readFileSync('plano-proyecto-propuesta.svg', 'utf8');

// Design styles to inject into the AutoCAD SVG to make the text/tables/sheet elements look highly professional
const styles = `
  <style id="custom-premium-styles">
    /* Override all text elements to use the Inter / System sans-serif font */
    text {
      font-family: 'Inter', 'Segoe UI', Helvetica, Arial, sans-serif !important;
    }
    
    /* Title Block Style Improvements */
    g[id^="TEXT"] text, g[id^="MTEXT"] text {
      font-smooth: always;
      -webkit-font-smoothing: antialiased;
    }
    
    /* Notes (G-Textos1) - Make them clean, charcoal color, and highly readable */
    #G-Textos1 text {
      fill: #334155 !important;
      font-weight: 500 !important;
    }
    
    /* Coordinate table and Signature Card (DATOS_TECNICOS) - clean lines, professional slate typography */
    #DATOS_TECNICOS text {
      fill: #1e293b !important;
      font-weight: 500 !important;
    }
    #DATOS_TECNICOS path, #DATOS_TECNICOS polygon, #DATOS_TECNICOS rect {
      stroke: #cbd5e1 !important;
      stroke-width: 0.5px !important;
    }
    
    /* Section Profiles (TEXT7 / SECCIONES VIALES) - make it stand out with a premium blue */
    #TEXT7 text {
      fill: #2563eb !important;
      font-weight: 700 !important;
      letter-spacing: 0.05em !important;
    }
    
    /* Main Drawing Title (PLANO DE LOTIZACION) */
    /* Let's locate and style it cleanly */
    #Texto text {
      font-weight: 700 !important;
    }
  </style>
`;

// Insert styles right after the opening <svg> tag
const svgTagIndex = svg.indexOf('<svg');
const svgTagEndIndex = svg.indexOf('>', svgTagIndex);

if (svgTagEndIndex !== -1) {
    svg = svg.substring(0, svgTagEndIndex + 1) + styles + svg.substring(svgTagEndIndex + 1);
    fs.writeFileSync('plano-proyecto-propuesta.svg', svg);
    console.log("Premium styles successfully injected into plano-proyecto-propuesta.svg!");
} else {
    console.log("Could not find <svg> opening tag!");
}
