/**
 * make_background.js
 * Genera background.svg ultra-liviano (< 15KB) con geometría precisa
 * basada en las coordenadas reales de los lotes extraídos.
 * 
 * Coordenadas reales del mapa (del lots_real.json):
 * - Mz D:  cx 285-489,  cy 977-3369
 * - Mz C:  cx 959-1624, cy 972-2489
 * - Mz B:  cx 2057-2571, cy 965-2021
 * - Mz A:  cx 3160-3851, cy 975-2729
 * - Mz E:  cx 932-2768, cy 2866-3172
 * - Gap D-C: 489 -> 959  (calle ~470px ancho)
 * - Gap C-B: 1624 -> 2057 (calle ~433px ancho)
 * - Gap B-A: 2571 -> 3160 (calle ~589px: aqui va el parque)
 * - Calle horizontal superior: cy ~880 (encima de todos los lotes)
 * - Calle horizontal inferior (Mz E): cy ~2580-2866
 * - Viewbox: 0 0 5676.9 3593.2
 */
const fs = require('fs');
const layers = JSON.parse(fs.readFileSync('layers_geom.json', 'utf8'));

// Usamos SOLO PISTAS (7KB) y los rects de DETALLE_PISTAS
const pistasClean = (layers.pistas || '')
    .replace(/\s+style="[^"]*"/g, '')
    .replace(/\s+class="[^"]*"/g, '');

// Solo rects de DETALLE_PISTAS (pasos de cebra = rects simples)
const zebraRects = ((layers.detallePistas || '').match(/<rect[^>]*\/>/g) || []).join('\n');

const bgSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 5676.9 3593.2">
<style>
  #PISTAS * { fill:#475569 !important }
  #DET rect  { fill:#fff !important; opacity:.9 }
</style>

<!-- ===== FONDO BASE ===== -->
<!-- Plano base gris muy claro (veredas/área general) -->
<rect width="5676.9" height="3593.2" fill="#dde3ec"/>

<!-- Zona exterior derecha (fuera del plano) -->
<polygon points="3950,0 5676.9,0 5676.9,3593.2 4200,3593.2" fill="#c8d0dc"/>

<!-- ===== CALLES PRINCIPALES (rectangulos simples) ===== -->
<!-- Se calculan como los espacios ENTRE manzanas -->

<!-- Franja superior horizontal (encima de todos los lotes, cy ~880) -->
<rect x="100" y="0" width="3900" height="900" fill="#dde3ec"/>
<rect x="100" y="780" width="3900" height="200" fill="#475569"/>

<!-- Calle vertical entre Mz D y Mz C (gap 489 -> 959) -->
<rect x="530" y="780" width="390" height="1900" fill="#475569"/>

<!-- Calle vertical entre Mz C y Mz B (gap 1624 -> 2057) -->
<rect x="1670" y="780" width="340" height="1900" fill="#475569"/>

<!-- Calle vertical entre Mz B y Mz A = ZONA PARQUE (gap 2571 -> 3160) -->
<!-- Esta calle es más ancha - el parque va en el medio -->
<rect x="2615" y="780" width="500" height="1300" fill="#475569"/>
<rect x="2615" y="2220" width="500" height="550" fill="#475569"/>

<!-- Calle exterior izquierda (antes de Mz D) -->
<rect x="100" y="780" width="160" height="2800" fill="#475569"/>

<!-- Calle exterior derecha (despues de Mz A) -->
<rect x="3890" y="780" width="200" height="2000" fill="#475569"/>

<!-- Calle horizontal inferior (entre lotes principales y Mz E) -->
<!-- E empieza en cy~2866, calle superior de E esta ~2580-2866 -->
<rect x="100" y="2580" width="3900" height="310" fill="#475569"/>

<!-- Calle horizontal debajo de Mz E (base del plano) -->
<rect x="100" y="3230" width="3900" height="200" fill="#475569"/>

<!-- Calle lateral izquierda baja (acceso Mz D extendido) -->
<rect x="100" y="2580" width="160" height="700" fill="#475569"/>

<!-- ===== PISTAS SVG ORIGINALES (7KB - para detalles de esquinas) ===== -->
${pistasClean}

<!-- ===== PASOS DE CEBRA (rects del DETALLE_PISTAS) ===== -->
<g id="DET">
${zebraRects}
</g>

<!-- ===== PARQUE CENTRAL (entre Mz B y Mz A, cy ~1300-2000) ===== -->
<rect x="2625" y="1320" width="480" height="890" rx="12" fill="#bbf7d0" stroke="#86efac" stroke-width="5"/>
<!-- Árboles -->
<circle cx="2700" cy="1430" r="55" fill="#4ade80" opacity=".9"/>
<circle cx="2830" cy="1400" r="45" fill="#22c55e" opacity=".85"/>
<circle cx="2990" cy="1440" r="50" fill="#4ade80" opacity=".9"/>
<circle cx="2690" cy="1620" r="48" fill="#16a34a" opacity=".8"/>
<circle cx="2870" cy="1680" r="60" fill="#4ade80" opacity=".85"/>
<circle cx="3020" cy="1620" r="42" fill="#22c55e" opacity=".8"/>
<circle cx="2710" cy="1870" r="45" fill="#4ade80" opacity=".85"/>
<circle cx="2960" cy="1850" r="50" fill="#16a34a" opacity=".8"/>
<text x="2865" y="2090" font-family="Arial,sans-serif" font-size="52" font-weight="700"
      fill="#15803d" text-anchor="middle" opacity=".8">PARQUE</text>

<!-- ===== COLEGIO (a la derecha de Mz A, cx ~4050-4550, cy ~850-1800) ===== -->
<rect x="4060" y="840" width="500" height="900" rx="10" fill="#dbeafe" stroke="#93c5fd" stroke-width="5"/>
<rect x="4080" y="860" width="460" height="60" rx="4" fill="#93c5fd" opacity=".5"/>
<text x="4310" y="1220" font-family="Arial,sans-serif" font-size="52" font-weight="700"
      fill="#1d4ed8" text-anchor="middle">COLEGIO</text>
<text x="4310" y="1290" font-family="Arial,sans-serif" font-size="36"
      fill="#3b82f6" text-anchor="middle">EDUCACION</text>

<!-- ===== LAGUNA (esquina inferior derecha, cx ~3600-3900 cy ~2900-3200) ===== -->
<ellipse cx="3700" cy="3050" rx="190" ry="130" fill="#bae6fd" stroke="#7dd3fc" stroke-width="5"/>
<!-- Reflejo agua -->
<ellipse cx="3680" cy="3020" rx="80" ry="45" fill="#fff" opacity=".25"/>
<circle cx="3630" cy="3060" r="20" fill="#fff" opacity=".2"/>

</svg>`;

fs.writeFileSync('background.svg', bgSvg);
const size = Buffer.byteLength(bgSvg, 'utf8');
console.log('background.svg generado:', size, 'bytes =', (size/1024).toFixed(1), 'KB');
