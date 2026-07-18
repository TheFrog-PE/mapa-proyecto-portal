/**
 * build.js
 * Construye el index.html plano 2D inyectando la información de los lotes interactivos
 * Y además incluye el Colegio, Parque, Pistas y Laguna del SVG original de fondo.
 */
const fs = require('fs');
const realData = JSON.parse(fs.readFileSync('lots_real.json', 'utf8'));
// NOTE: We intentionally do NOT load the heavy layers_geom.json anymore.
// Background geometry is drawn with simple primitives below to avoid browser hit-test lag.
const layersMeta = JSON.parse(fs.readFileSync('layers_geom.json', 'utf8')); // only used for mzData

const TOTAL = Object.keys(realData).length;

// Simular disponibilidad
const soldPct = 0.38;
const reservedPct = 0.08;
const shuffled = Object.keys(realData).sort(() => Math.random() - 0.5);
const soldIds = new Set(shuffled.slice(0, Math.floor(TOTAL * soldPct)));
const resIds = new Set(shuffled.slice(Math.floor(TOTAL * soldPct), Math.floor(TOTAL * (soldPct + reservedPct))));

const finalData = {};
let cD = 0, cV = 0, cR = 0;

Object.entries(realData).forEach(([id, data]) => {
    let estado = 'disponible';
    if (soldIds.has(id)) {
        estado = 'vendido';
        cV++;
    } else if (resIds.has(id)) {
        estado = 'reservado';
        cR++;
    } else {
        cD++;
    }

    const ppm = { A: 520, B: 490, C: 460, D: 440, E: 480 }[data.manzana] || 470;
    const noise = 0.95 + Math.random() * 0.1;
    const precio = Math.round(data.areaM2 * ppm * noise);

    finalData[id] = {
        ...data,
        estado,
        precio,
        priceFmt: `$${precio.toLocaleString('en-US')}`
    };
});

// Renderizar los lotes interactivos en formato SVG
let svgElements = '';
Object.entries(finalData).forEach(([id, lot]) => {
    let shape = '';
    if (lot.type === 'rect') {
        const transAttr = lot.transform ? ` transform="${lot.transform}"` : '';
        shape = `<rect x="${lot.rx}" y="${lot.ry}" width="${lot.rw}" height="${lot.rh}" class="lot ${lot.estado}" data-lot-id="${id}"${transAttr} />`;
    } else {
        shape = `<polygon points="${lot.rawPoints}" class="lot ${lot.estado}" data-lot-id="${id}" />`;
    }
    
    // El número del lote en el centro (cx, cy)
    const textLabel = `<text x="${lot.cx}" y="${lot.cy + 3}" class="lot-number-label">${lot.num}</text>`;
    
    svgElements += `  <g id="g-${id}">\n    ${shape}\n    ${textLabel}\n  </g>\n`;
});

// viewBox original 0 0 2384 1684
const cleanSvg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 2384 1684" width="100%" height="100%">
  <style>
    /* Estilos base del mapa arquitectónico limpio */
    .bg-rect { fill: #f8fafc; } /* Fondo gris-blanco muy limpio de plano */
    
    /* Pistas calcadas encima (CALLES) - Solo líneas de contorno para no tapar flechas y cebras */
    #CALLES path, #CALLES polygon, #CALLES rect, #CALLES line {
      fill: none !important;
      stroke: #64748b !important;
      stroke-width: 0.75px !important;
      opacity: 0.8;
    }
    
    /* Veredas calcadas encima (VEREDAS) - Solo líneas de contorno */
    #VEREDAS path, #VEREDAS polygon, #VEREDAS rect, #VEREDAS line {
      fill: none !important;
      stroke: #94a3b8 !important;
      stroke-width: 0.5px !important;
      opacity: 0.8;
    }
    
    /* Parque Principal y Laguna */
    #PARQUE path, #PARQUE ellipse, #PARQUE circle, #PARQUE polygon {
      fill: #dcfce7 !important; /* Verde pasto moderno */
      stroke: #86efac !important;
      stroke-width: 3px !important;
    }
    
    /* Colegio / Educación */
    #COLEGIO rect, #COLEGIO path, #COLEGIO polygon, #EDUCACION rect, #EDUCACION path, #EDUCACION polygon {
      fill: #dbeafe !important; /* Azul educación moderno */
      stroke: #93c5fd !important;
      stroke-width: 3px !important;
    }

    /* Lotes Interactivos */
    .lot {
      cursor: pointer;
      transition: fill 0.2s, stroke 0.2s, opacity 0.2s;
      stroke: #1e293b;
      stroke-width: 1.5px;
    }
    .lot.disponible {
      fill: #2ecc71;
    }
    .lot.reservado {
      fill: #f39c12;
    }
    .lot.vendido {
      fill: #e74c3c;
    }
    .lot.dimmed {
      opacity: 0.15;
    }
    .lot.selected {
      stroke: #ffffff !important;
      stroke-width: 3.5px !important;
      filter: drop-shadow(0 0 15px rgba(255,255,255,0.7));
    }
    .lot:hover {
      fill-opacity: 0.9;
      stroke: #ffffff;
      stroke-width: 2.5px;
    }
    .lot-number-label {
      font-family: 'Inter', sans-serif;
      font-weight: 800;
      font-size: 9px;
      fill: #ffffff;
      text-anchor: middle;
      pointer-events: none;
      user-select: none;
      text-shadow: 1px 1px 3px rgba(0,0,0,0.8);
    }
    
    /* Globos de Manzana (Stickers/Notificaciones) */
    .mz-badge-circle {
      fill: #3b82f6;
      stroke: #ffffff;
      stroke-width: 2.5px;
      filter: drop-shadow(0 4px 10px rgba(0,0,0,0.25));
    }
    .mz-badge-text {
      font-family: 'Inter', sans-serif;
      font-weight: 900;
      font-size: 24px;
      fill: #ffffff;
      text-anchor: middle;
      user-select: none;
      pointer-events: none;
    }
    
    /* BLOQUEO TOTAL DE EVENTOS: Desactivar puntero para TODOS los elementos del SVG (pistas, parques, etc.) */
    svg * {
      pointer-events: none !important;
    }
    
    /* HABILITAR SOLO LOTES: Reactivar puntero estrictamente para los polígonos interactivos */
    svg g#CAPA_LOTES .lot {
      pointer-events: visiblePainted !important;
    }
    
    /* Permitir que el SVG root reciba eventos generales (como scroll) */
    svg {
      pointer-events: auto !important;
    }
  </style>
  
  <!-- Fondo del plano -->
  <rect width="2384" height="1684" class="bg-rect" />

  <!--
    FONDO: Se carga como <image> para que el navegador lo renderice como textura bitmap.
    Esto preserva el aspecto visual original (pistas, parques, colegio, etc.) 
    SIN ningún coste de hit-testing - cero lag al mover el mouse.
  -->
  <image href="plano-proyecto-propuesta.svg?v=3" x="0" y="0" width="2384" height="1684"
         preserveAspectRatio="xMidYMid meet"
         style="pointer-events:none" />

  <!-- Capa de Pistas (CALLES) calcada encima de la imagen -->
  ${layersMeta.pistas}

  <!-- Capa de Veredas (VEREDAS) calcada encima de la imagen -->
  ${layersMeta.veredas}

  <!-- Capa de Lotes Interactivos - ÚNICOS con eventos activos -->
  <g id="CAPA_LOTES">
    ${svgElements}
  </g>

  <!-- Globos de Manzana (MZ) encima de todo - estáticos -->
  <g id="CAPA_MZ_BADGES" style="pointer-events:none">
    ${(layersMeta.mzData || []).map(mz => `
      <g id="badge-mz-${mz.name}">
        <circle cx="${mz.cx}" cy="${mz.cy}" r="30" class="mz-badge-circle" />
        <text x="${mz.cx}" y="${mz.cy + 8}" class="mz-badge-text">${mz.name}</text>
      </g>
    `).join('\n')}
  </g>
</svg>`;

const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>Portal del Valle — Plano de Lotes 2D</title>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>
<style>
:root{
  --bg:#0f172a; --sf:#1e293b; --sf2:#334155; --sf3:#475569;
  --bd:rgba(255,255,255,.07); --tx:#f8fafc; --mt:#94a3b8;
  --ac:#3b82f6; --gr:#2ecc71; --rd:#e74c3c; --yw:#f39c12;
  --gr2:rgba(46,204,113,.12); --rd2:rgba(231,76,60,.12); --yw2:rgba(243,156,18,.12);
  --H:60px; --SB:320px;
}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;overflow:hidden;font-family:'Inter',sans-serif;background:var(--bg);color:var(--tx);font-size:14px}

/* TOPBAR */
.bar{position:fixed;top:0;left:0;right:0;height:var(--H);
  background:rgba(15,23,42,.95);backdrop-filter:blur(15px);
  border-bottom:1px solid var(--bd);
  display:flex;align-items:center;gap:14px;padding:0 20px;z-index:200}
.brand{display:flex;align-items:center;gap:10px;margin-right:auto}
.dot{width:10px;height:10px;border-radius:50%;background:var(--ac);animation:ring 2s infinite}
@keyframes ring{0%{box-shadow:0 0 0 0 rgba(59,130,246,.6)}70%{box-shadow:0 0 0 8px rgba(59,130,246,0)}100%{box-shadow:0 0 0 0 rgba(59,130,246,0)}}
.bn{font-weight:800;font-size:16px;letter-spacing:-.3px}
.bs{font-size:11px;color:var(--mt);padding:2.5px 10px;background:var(--sf2);border-radius:20px;border:1px solid var(--bd)}
.fgrp{display:flex;gap:6px}
.fb{padding:6px 16px;border-radius:20px;border:1px solid var(--bd);background:var(--sf2);
  color:var(--mt);font-size:12px;font-family:inherit;cursor:pointer;transition:all .2s;font-weight:500}
.fb:hover{color:var(--tx);border-color:rgba(255,255,255,.2)}
.fb.on{color:#fff;font-weight:700}
.fb[data-f="all"].on  {background:#475569;border-color:#64748b}
.fb[data-f="disponible"].on{background:var(--gr);border-color:var(--gr);color:#fff}
.fb[data-f="reservado"].on {background:var(--yw);border-color:var(--yw);color:#fff}
.fb[data-f="vendido"].on   {background:var(--rd);border-color:var(--rd);color:#fff}

/* LAYOUT */
.lay{display:flex;height:100vh;padding-top:var(--H)}

/* SIDEBAR */
.sb{width:var(--SB);flex-shrink:0;background:var(--sf);border-right:1px solid var(--bd);
  padding:20px;display:flex;flex-direction:column;gap:12px;overflow-y:auto}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.stat-wide{grid-column:1/-1}
.sc{padding:12px;border-radius:8px;background:var(--sf2);border:1px solid var(--bd)}
.sc.gc{border-color:rgba(46,204,113,.25)}.sc.rc{border-color:rgba(231,76,60,.25)}.sc.yc{border-color:rgba(243,156,18,.25)}
.sn{font-size:20px;font-weight:800;line-height:1;margin-bottom:2px}
.sc.gc .sn{color:var(--gr)}.sc.rc .sn{color:var(--rd)}.sc.yc .sn{color:var(--yw)}
.sl{font-size:10px;color:var(--mt);text-transform:uppercase;letter-spacing:.5px}
.sep{height:1px;background:var(--bd);margin:4px 0}
.det{flex:1;display:flex;flex-direction:column;gap:10px}
.empty{display:flex;flex-direction:column;align-items:center;justify-content:center;
  gap:10px;min-height:180px;color:var(--mt);text-align:center;font-size:12px;line-height:1.6}
.empty svg{opacity:.25}

/* Info Cards */
.d-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.d-title{font-size:16px;font-weight:800}
.d-badge{padding:3px 10px;border-radius:20px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.5px}
.d-badge.g{background:var(--gr2);color:var(--gr);border:1px solid rgba(46,204,113,.3)}
.d-badge.r{background:var(--rd2);color:var(--rd);border:1px solid rgba(231,76,60,.3)}
.d-badge.y{background:var(--yw2);color:var(--yw);border:1px solid rgba(243,156,18,.3)}
.d-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.df{background:var(--sf2);border:1px solid var(--bd);border-radius:8px;padding:10px 12px}
.df-full{grid-column:1/-1}
.dl{font-size:9px;color:var(--mt);text-transform:uppercase;letter-spacing:.5px;margin-bottom:3px}
.dv{font-size:14px;font-weight:700}
.dv.ac{color:var(--ac)}.dv.lg{color:var(--gr)}
.cta{width:100%;padding:11px;border-radius:8px;border:none;background:var(--ac);
  color:#fff;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer;transition:opacity .2s}
.cta:hover{opacity:.9}
.cta:disabled{background:var(--sf2);color:var(--mt);cursor:not-allowed;border:1px solid var(--bd)}

/* MAP CONTAINER */
.map{flex:1;overflow:auto;background:#0b0f19;position:relative}
#mw{padding:40px;display:flex;align-items:flex-start;justify-content:center;min-height:100%}
#mw svg{display:block;width:100%;max-width:1300px;height:auto;
  border-radius:12px;box-shadow:0 20px 50px rgba(0,0,0,.5);border:1px solid var(--bd)}

/* TOOLTIP WINDOW */
#tt{position:fixed;pointer-events:none;top:0;left:0;
  background:rgba(15,23,42,.98);backdrop-filter:blur(15px);
  border:1px solid rgba(255,255,255,.15);border-radius:10px;
  padding:14px 16px;min-width:210px;
  box-shadow:0 10px 30px rgba(0,0,0,.6);
  opacity:0;transform:translate3d(0, 6px, 0) scale(.97);
  transition:opacity .15s, transform .15s, border-color .2s;z-index:1000}
#tt.show{opacity:1}
#tt.pinned {
  pointer-events: auto !important;
  border-color: var(--ac);
  box-shadow: 0 10px 40px rgba(59,130,246,.3);
}
.tt-head{display:flex;justify-content:space-between;align-items:center;
  margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid var(--bd)}
.tt-title{font-weight:800;font-size:13px}
.tt-badge{font-size:9px;font-weight:700;padding:2px 8px;border-radius:20px;text-transform:uppercase}
.tt-badge.g{background:var(--gr2);color:var(--gr);border:1px solid rgba(46,204,113,.3)}
.tt-badge.r{background:var(--rd2);color:var(--rd);border:1px solid rgba(231,76,60,.3)}
.tt-badge.y{background:var(--yw2);color:var(--yw);border:1px solid rgba(243,156,18,.3)}
.tt-row{display:flex;justify-content:space-between;font-size:11px;padding:3px 0}
.tt-lbl{color:var(--mt)}.tt-val{font-weight:700}.tt-val.ac{color:var(--ac)}

.tt-status-grp {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed var(--bd);
}
.tt-status-lbl {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  cursor: pointer;
  color: var(--mt);
  user-select: none;
}
.tt-status-lbl:hover {
  color: var(--tx);
}
.tt-status-lbl input {
  cursor: pointer;
}
.tt-status-lbl[data-status="disponible"] input { accent-color: var(--gr); }
.tt-status-lbl[data-status="reservado"] input { accent-color: var(--yw); }
.tt-status-lbl[data-status="vendido"] input { accent-color: var(--rd); }
/* ORIENTATION WARNING FOR MOBILE PORTRAIT */
#rotate-warning {
  display: none;
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: #0f172a;
  z-index: 99999;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #tx;
  text-align: center;
  padding: 30px;
  font-family: inherit;
}
#rotate-warning h2 { font-size: 20px; margin: 15px 0 8px 0; font-weight: 800; color: #fff; }
#rotate-warning p { font-size: 13px; color: var(--mt); max-width: 280px; line-height: 1.5; }
.phone-icon {
  width: 50px; height: 50px;
  animation: rotate-phone 2s infinite ease-in-out;
  color: var(--ac);
}
@keyframes rotate-phone {
  0% { transform: rotate(0deg); }
  50% { transform: rotate(90deg); }
  100% { transform: rotate(0deg); }
}

/* Mostrar advertencia en celulares orientados verticalmente */
@media (orientation: portrait) and (max-width: 950px) {
  #rotate-warning { display: flex; }
}

/* Optimizar interfaz para pantallas horizontales angostas (celulares en landscape) */
@media (max-height: 520px) {
  :root {
    --H: 44px;
    --SB: 230px;
  }
  .bar { gap: 8px; padding: 0 10px; }
  .brand { gap: 6px; }
  .bn { font-size: 13px; }
  .bs { font-size: 9px; padding: 1px 6px; }
  .fb { padding: 4px 10px; font-size: 10px; }
  #btn-publish { margin-left: 6px !important; }
  .sb { padding: 10px; gap: 8px; }
  .sc { padding: 6px; }
  .sn { font-size: 14px; }
  .sl { font-size: 8px; }
  .det { gap: 6px; }
  .d-head { margin-bottom: 2px; }
  .d-title { font-size: 13px; }
  .d-badge { padding: 1px 6px; font-size: 8px; }
  .d-grid { gap: 4px; }
  .df { padding: 6px 8px; }
  .dl { font-size: 8px; }
  .dv { font-size: 11px; }
  .dv.ac { font-size: 12px !important; }
  .cta { padding: 7px; font-size: 10px; margin-top: 4px !important; }
  #mw { padding: 15px; }
  
  /* Ajustar tooltip para pantallas bajas */
  #tt { padding: 10px 12px; min-width: 170px; }
  .tt-title { font-size: 11px; }
  .tt-badge { font-size: 8px; padding: 1px 6px; }
  .tt-row { padding: 2px 0; font-size: 10px; }
  .tt-status-grp { gap: 4px; margin-top: 4px; padding-top: 4px; }
  .tt-status-lbl { font-size: 10px; gap: 6px; }
}

@media print {
  body, html { background: #fff !important; color: #000 !important; height: auto !important; overflow: visible !important; }
  .bar, .sb, #tt, .cta { display: none !important; }
  .lay { padding-top: 0 !important; height: auto !important; display: block !important; }
  .map { background: #fff !important; padding: 0 !important; overflow: visible !important; }
  #mw { padding: 0 !important; }
  #mw svg { max-width: 100% !important; box-shadow: none !important; border: none !important; }
}
</style>
</head>
<body>

<div id="rotate-warning">
  <svg class="phone-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <rect x="5" y="2" width="14" height="20" rx="2" ry="2"/>
    <path d="M12 18h.01"/>
  </svg>
  <h2>Por favor, gira tu celular</h2>
  <p>Para ver el mapa completo e interactuar con los lotes, necesitas usar tu pantalla en modo horizontal (Landscape).</p>
</div>

<header class="bar">
  <div class="brand">
    <span class="dot"></span>
    <span class="bn">Portal del Valle</span>
    <span class="bs">Plano Arquitectónico 2D</span>
  </div>
  <div class="fgrp">
    <button class="fb on" data-f="all">Todos</button>
    <button class="fb" data-f="disponible">Disponibles</button>
    <button class="fb" data-f="reservado">Reservados</button>
    <button class="fb" data-f="vendido">Vendidos</button>
    <button class="fb" id="btn-publish" onclick="publishMap()" style="background:#2563eb;color:#fff;border-color:#3b82f6;margin-left:15px;font-weight:700;display:inline-flex;align-items:center;gap:6px;">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
      Publicar mapa
    </button>
  </div>
</header>

<div class="lay">
  <aside class="sb">
    <div class="stats">
      <div class="sc stat-wide"><div class="sn" id="stat-total">${TOTAL}</div><div class="sl">Lotes Totales</div></div>
      <div class="sc gc"><div class="sn" id="stat-disp">${cD}</div><div class="sl">Disponibles</div></div>
      <div class="sc yc"><div class="sn" id="stat-res">${cR}</div><div class="sl">Reservados</div></div>
      <div class="sc rc stat-wide"><div class="sn" id="stat-vend">${cV}</div><div class="sl">Vendidos</div></div>
    </div>
    <div class="sep"></div>
    <div class="det" id="det">
      <div class="empty">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
          <polyline points="9 22 9 12 15 12 15 22"/>
        </svg>
        <p>Pasa el mouse sobre un lote<br/>para ver sus dimensiones e información</p>
      </div>
    </div>
    <div class="sep" id="publish-sep" style="display:none; margin-top:auto;"></div>
    <div class="publish-link-card" id="publish-link-card" style="display:none; padding:10px 0 0 0;">
      <div class="dl" style="font-size:9px; color:var(--mt); text-transform:uppercase; letter-spacing:0.8px; font-weight:600; margin-bottom:4px;">Enlace de Visualización</div>
      <div style="display:flex; gap:6px; margin-top:5px;">
        <input type="text" id="public-url-input" readonly style="flex:1; background:var(--sf2); border:1px solid var(--bd); border-radius:4px; padding:6px; color:var(--tx); font-size:11px; outline:none;" onclick="this.select()" />
        <button id="btn-copy-link" onclick="copyPublicUrl()" style="background:var(--ac); border:none; border-radius:4px; padding:0 10px; color:#fff; cursor:pointer; font-size:11px; font-weight:700; transition:all .2s; font-family:inherit;">Copiar</button>
      </div>
    </div>
  </aside>

  <main class="map">
    <div id="mw">
      ${cleanSvg}
    </div>
  </main>
</div>

<!-- VENTANA FLOTANTE DE INFORMACIÓN -->
<div id="tt">
  <div class="tt-head">
    <span class="tt-title" id="tt-title">—</span>
    <span class="tt-badge" id="tt-badge">—</span>
  </div>
  <div class="tt-row"><span class="tt-lbl">Área total</span><span class="tt-val" id="tt-area-container">—</span></div>
  <div class="tt-row"><span class="tt-lbl">Manzana</span><span class="tt-val" id="tt-mz">—</span></div>
  <div class="tt-row"><span class="tt-lbl">Dimensiones</span><span class="tt-val" id="tt-dims-container">—</span></div>
  <div class="tt-row" style="margin-top:4px;padding-top:4px;border-top:1px dashed var(--bd)">
    <span class="tt-lbl">Precio Est.</span><span class="tt-val ac" id="tt-precio">—</span>
  </div>
  <div class="tt-status-grp">
    <label class="tt-status-lbl" data-status="disponible">
      <input type="checkbox" id="chk-disp" onchange="changeLotStatus(this, 'disponible')"> Disponible
    </label>
    <label class="tt-status-lbl" data-status="reservado">
      <input type="checkbox" id="chk-res" onchange="changeLotStatus(this, 'reservado')"> Reservado
    </label>
    <label class="tt-status-lbl" data-status="vendido">
      <input type="checkbox" id="chk-vend" onchange="changeLotStatus(this, 'vendido')"> Vendido
    </label>
  </div>
</div>

<script>
const DATA = ${JSON.stringify(finalData)};
const tt = document.getElementById('tt');

// Detectar modo de vista (Administrador o Público)
const urlParams = new URLSearchParams(window.location.search);
const isPublic = urlParams.get('view') === 'public';

if (isPublic) {
  // Ocultar controles de administración en el frontend
  const btnPub = document.getElementById('btn-publish');
  if (btnPub) btnPub.style.display = 'none';
  const statusGrp = document.querySelector('.tt-status-grp');
  if (statusGrp) statusGrp.style.display = 'none';
  const bsLabel = document.querySelector('.bs');
  if (bsLabel) bsLabel.textContent = 'Vista Pública';
}

let isPublishedState = false;

// Consultar estado inicial del servidor
fetch('/api/status')
  .then(r => r.json())
  .then(status => {
    updatePublishUI(status.published);
  })
  .catch(err => console.warn('Could not load publish status: ', err));

let sel = null;
let pinnedId = null;

document.querySelectorAll('.lot').forEach(el => {
  const d = DATA[el.getAttribute('data-lot-id')];
  if(!d) return;

  el.addEventListener('mouseenter', e => {
    if (pinnedId) return; // Si hay uno fijado, ignorar hovers de otros
    updateTTContent(d);
    tt.classList.add('show');
    moveTT(e);
  });

  el.addEventListener('mousemove', e => {
    if (pinnedId) return;
    moveTT(e);
  });

  el.addEventListener('mouseleave', () => {
    if (pinnedId) return;
    tt.classList.remove('show');
  });

  el.addEventListener('click', e => {
    e.stopPropagation();
    
    if (pinnedId === el.getAttribute('data-lot-id')) {
      // Si se hace clic en el mismo ya seleccionado, desfijar
      unpinTT();
      return;
    }
    
    if(sel) sel.classList.remove('selected');
    sel = el;
    el.classList.add('selected');
    
    // Fijar el tooltip en su posición al hacer clic
    pinnedId = el.getAttribute('data-lot-id');
    updateTTContent(d);
    
    // Mostrar tooltip fijado y habilitar pointer events
    tt.classList.add('show');
    tt.classList.add('pinned');
    
    // Posicionar el tooltip un poco a la derecha del clic
    const rect = el.getBoundingClientRect();
    const W = window.innerWidth, H = window.innerHeight;
    const tw = tt.offsetWidth || 210, th = tt.offsetHeight || 215;
    let x = e.clientX + 15, y = e.clientY - 40;
    if(x + tw > W - 15) x = e.clientX - tw - 15;
    if(y + th > H - 15) y = H - th - 15;
    if(y < 15) y = 15;
    tt.style.transform = \`translate3d(\${x}px, \${y}px, 0px) scale(1)\`;

    showDetail(d);
  });
});

document.addEventListener('click', e => {
  // Desfijar si se hace clic fuera del mapa o del tooltip
  if (pinnedId && !tt.contains(e.target) && !e.target.classList.contains('lot')) {
    unpinTT();
  }
});

function unpinTT() {
  if(sel) sel.classList.remove('selected');
  sel = null;
  pinnedId = null;
  tt.classList.remove('pinned');
  tt.classList.remove('show');
}

function updateTTContent(d) {
  document.getElementById('tt-title').textContent = d.label;
  const tb = document.getElementById('tt-badge');
  const map = {disponible:{cls:'g',lbl:'Disponible'},vendido:{cls:'r',lbl:'Vendido'},reservado:{cls:'y',lbl:'Reservado'}};
  const s = map[d.estado] || {cls:'',lbl:d.estado};
  tb.textContent = s.lbl;
  tb.className = 'tt-badge ' + s.cls;
  
  document.getElementById('tt-mz').textContent = 'Mz. ' + d.manzana;
  document.getElementById('tt-precio').textContent = d.estado === 'vendido' ? '—' : d.priceFmt;

  if (isPublic) {
    document.getElementById('tt-area-container').textContent = d.areaStr;
    document.getElementById('tt-dims-container').textContent = d.frenteStr + ' x ' + d.fondoStr;
  } else {
    document.getElementById('tt-area-container').innerHTML = \`
      <input type="text" id="edit-area" value="\${d.areaStr}" style="width:75px; background:rgba(255,255,255,0.07); border:1px solid var(--bd); color:#fff; border-radius:4px; padding:2px 4px; font-size:11px; text-align:right;" oninput="saveLotDetails('\&nbsp;\${d.id}')" />
    \`.replace('&nbsp;', '');
    document.getElementById('tt-dims-container').innerHTML = \`
      <input type="text" id="edit-frente" value="\${d.frenteStr}" style="width:40px; background:rgba(255,255,255,0.07); border:1px solid var(--bd); color:#fff; border-radius:4px; padding:2px 4px; font-size:11px; text-align:right;" oninput="saveLotDetails('\&nbsp;\${d.id}')" /> x 
      <input type="text" id="edit-fondo" value="\${d.fondoStr}" style="width:40px; background:rgba(255,255,255,0.07); border:1px solid var(--bd); color:#fff; border-radius:4px; padding:2px 4px; font-size:11px; text-align:right;" oninput="saveLotDetails('\&nbsp;\${d.id}')" />
    \`.replace(/&nbsp;/g, '');
  }

  // Actualizar Checkboxes del Tooltip
  document.getElementById('chk-disp').checked = d.estado === 'disponible';
  document.getElementById('chk-res').checked = d.estado === 'reservado';
  document.getElementById('chk-vend').checked = d.estado === 'vendido';
  
  // Deshabilitar inputs si no está fijado para evitar clicks accidentales durante hover
  const inputs = tt.querySelectorAll('input[type="checkbox"]');
  inputs.forEach(input => input.disabled = !pinnedId);
}

let saveTimeout = null;
function saveLotDetails(id) {
  if (isPublic) return;
  
  const areaVal = document.getElementById('edit-area').value;
  const frenteVal = document.getElementById('edit-frente').value;
  const fondoVal = document.getElementById('edit-fondo').value;
  
  const d = DATA[id];
  if (d) {
    d.areaStr = areaVal;
    d.areaM2 = parseFloat(areaVal) || d.areaM2;
    d.frenteStr = frenteVal;
    d.frente = parseFloat(frenteVal) || d.frente;
    d.fondoStr = fondoVal;
    d.fondo = parseFloat(fondoVal) || d.fondo;
    
    // Recalcular precio
    const ppm = { A: 520, B: 490, C: 460, D: 440, E: 480 }[d.manzana] || 470;
    d.precio = Math.round(d.areaM2 * ppm);
    d.priceFmt = '$' + d.precio.toLocaleString('en-US');
    document.getElementById('tt-precio').textContent = d.estado === 'vendido' ? '—' : d.priceFmt;
    showDetail(d);
  }
  
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    fetch('/api/update-details?id=' + id + '&area=' + encodeURIComponent(areaVal) + '&frente=' + encodeURIComponent(frenteVal) + '&fondo=' + encodeURIComponent(fondoVal))
      .then(r => r.json())
      .then(res => {
        if (!res.success) {
          console.warn("Could not save:", res.error);
        }
      })
      .catch(err => console.error("Save details error:", err));
  }, 600);
}

function changeLotStatus(chk, targetStatus) {
  if (isPublic) return; // Bloquear modificación en vista pública
  if (!pinnedId) return;
  
  // Como actúan como radios, si se desmarca, forzar a mantener el estado activo
  if (!chk.checked) {
    chk.checked = true;
    return;
  }
  
  const d = DATA[pinnedId];
  if (!d) return;
  
  const oldStatus = d.estado;
  
  // Desmarcar los otros checkboxes
  if (targetStatus !== 'disponible') document.getElementById('chk-disp').checked = false;
  if (targetStatus !== 'reservado') document.getElementById('chk-res').checked = false;
  if (targetStatus !== 'vendido') document.getElementById('chk-vend').checked = false;

  // Actualizar en el servidor
  fetch('/api/update-status?id=' + pinnedId + '&status=' + targetStatus)
    .then(r => r.json())
    .then(res => {
      if (res.success) {
        // Actualizar el estado del lote en los datos y DOM
        const el = document.querySelector(\`.lot[data-lot-id="\${pinnedId}"]\`);
        if (el) {
          el.classList.remove('disponible', 'reservado', 'vendido');
          el.classList.add(targetStatus);
        }
        
        d.estado = targetStatus;
        
        // Actualizar badge del tooltip
        const map = {disponible:{cls:'g',lbl:'Disponible'},vendido:{cls:'r',lbl:'Vendido'},reservado:{cls:'y',lbl:'Reservado'}};
        const s = map[targetStatus];
        const tb = document.getElementById('tt-badge');
        tb.textContent = s.lbl;
        tb.className = 'tt-badge ' + s.cls;
        
        document.getElementById('tt-precio').textContent = targetStatus === 'vendido' ? '—' : d.priceFmt;

        // Actualizar panel lateral
        showDetail(d);
        
        // Actualizar estadísticas del panel izquierdo
        updateStats();
      } else {
        alert('No se pudo guardar el cambio en el servidor.');
        // Revertir checkboxes
        document.getElementById('chk-disp').checked = oldStatus === 'disponible';
        document.getElementById('chk-res').checked = oldStatus === 'reservado';
        document.getElementById('chk-vend').checked = oldStatus === 'vendido';
      }
    })
    .catch(err => {
      alert('Error de red al intentar actualizar el estado.');
      // Revertir checkboxes
      document.getElementById('chk-disp').checked = oldStatus === 'disponible';
      document.getElementById('chk-res').checked = oldStatus === 'reservado';
      document.getElementById('chk-vend').checked = oldStatus === 'vendido';
    });
}

function updateStats() {
  let cD = 0, cR = 0, cV = 0;
  Object.values(DATA).forEach(lot => {
    if (lot.estado === 'disponible') cD++;
    else if (lot.estado === 'reservado') cR++;
    else if (lot.estado === 'vendido') cV++;
  });
  
  document.getElementById('stat-disp').textContent = cD;
  document.getElementById('stat-res').textContent = cR;
  document.getElementById('stat-vend').textContent = cV;
}

function moveTT(e){
  const W = window.innerWidth, H = window.innerHeight;
  const tw = tt.offsetWidth || 210, th = tt.offsetHeight || 135;
  let x = e.clientX + 14, y = e.clientY + 14;
  if(x + tw > W - 10) x = e.clientX - tw - 14;
  if(y + th > H - 10) y = e.clientY - th - 14;
  
  // Optimización de renderizado usando translate3d (aceleración por GPU)
  tt.style.transform = \`translate3d(\${x}px, \${y}px, 0px) scale(\${tt.classList.contains('show') ? 1 : 0.97})\`;
}

function showDetail(d){
  const det = document.getElementById('det');
  if(!d) return;
  const map = {disponible:{cls:'g',lbl:'● Disponible'},vendido:{cls:'r',lbl:'● Vendido'},reservado:{cls:'y',lbl:'● Reservado'}};
  const s = map[d.estado] || {cls:'',lbl:d.estado};
  const ok = d.estado === 'disponible';
  
  det.innerHTML = \`
    <div class="d-head">
      <div class="d-title">\${d.label}</div>
      <span class="d-badge \${s.cls}">\${s.lbl}</span>
    </div>
    <div class="d-grid">
      <div class="df">
        <div class="dl">Área Total</div>
        <div class="dv lg">\${d.areaStr}</div>
      </div>
      <div class="df">
        <div class="dl">Manzana</div>
        <div class="dv">Mz. \${d.manzana}</div>
      </div>
      <div class="df">
        <div class="dl">Frente</div>
        <div class="dv">\${d.frenteStr}</div>
      </div>
      <div class="df">
        <div class="dl">Fondo</div>
        <div class="dv">\${d.fondoStr}</div>
      </div>
      <div class="df df-full">
        <div class="dl">Precio estimado</div>
        <div class="dv ac" style="font-size:16px">\${ok ? d.priceFmt : '—'}</div>
      </div>
    </div>
    <button class="cta" \${ok ? '' : 'disabled'} onclick="alert('Solicitud para: ' + d.label)">
      \${ok ? 'Solicitar información' : 'No disponible'}
    </button>
    <button class="cta" style="background:#475569; border:1px solid var(--bd); margin-top:8px;" onclick="window.print()">
      Descargar mapa (PDF)
    </button>
  \`;
}

document.querySelectorAll('.fb').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.fb').forEach(b => b.classList.remove('on'));
    btn.classList.add('on');
    const f = btn.dataset.f;
    document.querySelectorAll('.lot').forEach(el => {
      const d = DATA[el.getAttribute('data-lot-id')];
      if(!d) return;
      el.classList.toggle('dimmed', f !== 'all' && d.estado !== f);
    });
  });
});

function publishMap() {
  const nextState = !isPublishedState;
  
  fetch('/api/publish?active=' + (nextState ? '1' : '0'))
    .then(r => r.json())
    .then(res => {
      if (res.success) {
        updatePublishUI(res.published);
        
        if (res.published) {
          // Copiar enlace automáticamente al publicar
          const publicUrl = window.location.origin + window.location.pathname + '?view=public';
          navigator.clipboard.writeText(publicUrl).then(() => {
            const btnCopy = document.getElementById('btn-copy-link');
            if (btnCopy) {
              btnCopy.textContent = '¡Copiado!';
              btnCopy.style.background = 'var(--gr)';
              setTimeout(() => {
                btnCopy.textContent = 'Copiar';
                btnCopy.style.background = 'var(--ac)';
              }, 2000);
            }
          });
        }
      }
    })
    .catch(err => alert('Error de conexión con el servidor.'));
}

function updatePublishUI(published) {
  isPublishedState = published;
  const btn = document.getElementById('btn-publish');
  const card = document.getElementById('publish-link-card');
  const sep = document.getElementById('publish-sep');
  
  if (btn) {
    if (published) {
      btn.innerHTML = \`
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/></svg>
        Despublicar mapa
      \`;
      btn.style.background = 'var(--rd)';
      btn.style.borderColor = 'var(--rd)';
    } else {
      btn.innerHTML = \`
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
        Publicar mapa
      \`;
      btn.style.background = '#2563eb';
      btn.style.borderColor = '#3b82f6';
    }
  }
  
  if (sep) sep.style.display = published ? 'block' : 'none';
  if (card) card.style.display = published ? 'block' : 'none';
  if (published) {
    document.getElementById('public-url-input').value = window.location.origin + window.location.pathname + '?view=public';
  }
}

function copyPublicUrl() {
  const input = document.getElementById('public-url-input');
  input.select();
  navigator.clipboard.writeText(input.value).then(() => {
    const btn = document.getElementById('btn-copy-link');
    if (btn) {
      btn.textContent = '¡Copiado!';
      btn.style.background = 'var(--gr)';
      setTimeout(() => {
        btn.textContent = 'Copiar';
        btn.style.background = 'var(--ac)';
      }, 2000);
    }
  });
}
</script>
</body>
</html>`;

fs.writeFileSync('index.html', html);
console.log('Regenerado index.html con pistas, colegio, laguna y alineación correcta.');
