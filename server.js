const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = process.env.PORT || 8080;
const PUBLIC_DIR = __dirname;
const STATUS_FILE = path.join(PUBLIC_DIR, 'publish_status.json');

// Initialize publish status if not exists
if (!fs.existsSync(STATUS_FILE)) {
    fs.writeFileSync(STATUS_FILE, JSON.stringify({ published: false }));
}

const server = http.createServer((req, res) => {
    const parsed = url.parse(req.url, true);
    const pathname = parsed.pathname;

    // API: Cambiar estado de publicación
    if (pathname === '/api/publish') {
        const active = parsed.query.active === '1';
        try {
            fs.writeFileSync(STATUS_FILE, JSON.stringify({ published: active }));
            res.writeHead(200, { 
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            });
            res.end(JSON.stringify({ success: true, published: active }));
        } catch (e) {
            res.writeHead(500);
            res.end(JSON.stringify({ error: e.message }));
        }
        return;
    }

    // API: Obtener estado actual
    if (pathname === '/api/status') {
        try {
            const data = fs.readFileSync(STATUS_FILE, 'utf8');
            res.writeHead(200, { 
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            });
            res.end(data);
        } catch (e) {
            res.writeHead(500);
            res.end(JSON.stringify({ error: e.message }));
        }
        return;
    }

    // API: Actualizar estado de un lote
    if (pathname === '/api/update-status') {
        const id = parsed.query.id;
        const status = parsed.query.status;
        if (!id || !status) {
            res.writeHead(400);
            res.end(JSON.stringify({ error: "Missing id or status" }));
            return;
        }
        try {
            const lotsPath = path.join(PUBLIC_DIR, 'lots_real.json');
            const data = JSON.parse(fs.readFileSync(lotsPath, 'utf8'));
            if (data[id]) {
                data[id].estado = status;
                fs.writeFileSync(lotsPath, JSON.stringify(data, null, 4));
                
                // Regenerar index.html ejecutando build.js
                const { exec } = require('child_process');
                exec('node build.js', { cwd: PUBLIC_DIR }, (err, stdout, stderr) => {
                    if (err) {
                        console.error("Error running build.js:", err);
                    } else {
                        console.log("index.html successfully regenerated after status change!");
                    }
                });
                
                res.writeHead(200, { 
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                });
                res.end(JSON.stringify({ success: true, id, status }));
            } else {
                res.writeHead(404);
                res.end(JSON.stringify({ error: "Lot not found" }));
            }
        } catch (e) {
            res.writeHead(500);
            res.end(JSON.stringify({ error: e.message }));
        }
        return;
    }

    // API: Actualizar detalles de un lote (área, frente, fondo)
    if (pathname === '/api/update-details') {
        const id = parsed.query.id;
        const area = parsed.query.area;
        const frente = parsed.query.frente;
        const fondo = parsed.query.fondo;
        
        if (!id || !area || !frente || !fondo) {
            res.writeHead(400);
            res.end(JSON.stringify({ error: "Missing required query parameters" }));
            return;
        }
        
        try {
            const lotsPath = path.join(PUBLIC_DIR, 'lots_real.json');
            const data = JSON.parse(fs.readFileSync(lotsPath, 'utf8'));
            
            if (data[id]) {
                data[id].areaStr = area;
                data[id].areaM2 = parseFloat(area) || data[id].areaM2;
                data[id].frenteStr = frente;
                data[id].frente = parseFloat(frente) || data[id].frente;
                data[id].fondoStr = fondo;
                data[id].fondo = parseFloat(fondo) || data[id].fondo;
                
                // Recalcular precio
                const ppm = { A: 520, B: 490, C: 460, D: 440, E: 480 }[data[id].manzana] || 470;
                data[id].precio = Math.round(data[id].areaM2 * ppm);
                data[id].priceFmt = '$' + data[id].precio.toLocaleString('en-US');
                
                fs.writeFileSync(lotsPath, JSON.stringify(data, null, 4));
                
                // Regenerar index.html
                const { exec } = require('child_process');
                exec('node build.js', { cwd: PUBLIC_DIR }, (err, stdout, stderr) => {
                    if (err) {
                        console.error("Error running build.js:", err);
                    } else {
                        console.log("index.html successfully regenerated after details change!");
                    }
                });
                
                res.writeHead(200, { 
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                });
                res.end(JSON.stringify({ success: true, id, area, frente, fondo }));
            } else {
                res.writeHead(404);
                res.end(JSON.stringify({ error: "Lot not found" }));
            }
        } catch (e) {
            res.writeHead(500);
            res.end(JSON.stringify({ error: e.message }));
        }
        return;
    }

    // Servir archivos estáticos
    let fp = path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname);
    
    // Si intentan acceder al modo público (?view=public), verificar si está despublicado
    if (pathname === '/' || pathname === '/index.html') {
        if (parsed.query.view === 'public') {
            try {
                const status = JSON.parse(fs.readFileSync(STATUS_FILE, 'utf8'));
                if (!status.published) {
                    // Servir una página premium indicando que el mapa no está publicado
                    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
                    res.end(getUnpublishedPage());
                    return;
                }
            } catch (e) {
                console.error("Error reading status:", e);
            }
        }
    }

    const ext = path.extname(fp);
    const mime = {
        '.html': 'text/html',
        '.svg': 'image/svg+xml',
        '.js': 'application/javascript',
        '.css': 'text/css',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.json': 'application/json'
    };

    try {
        const data = fs.readFileSync(fp);
        res.writeHead(200, { 'Content-Type': mime[ext] || 'text/plain' });
        res.end(data);
    } catch (e) {
        res.writeHead(404);
        res.end('Not found');
    }
});

server.listen(PORT, () => {
    console.log(`Server running at http://127.0.0.1:${PORT}`);
});

function getUnpublishedPage() {
    return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Mapa no disponible — Portal del Valle</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap" rel="stylesheet">
    <style>
        body {
            margin: 0; padding: 0; height: 100vh; display: flex; align-items: center; justify-content: center;
            background: #0f172a; color: #f8fafc; font-family: 'Inter', sans-serif; text-align: center;
        }
        .container {
            max-width: 480px; padding: 40px; background: #1e293b; border-radius: 16px;
            border: 1px solid rgba(255,255,255,0.08); box-shadow: 0 20px 50px rgba(0,0,0,0.3);
        }
        .icon {
            font-size: 48px; margin-bottom: 20px; animation: pulse 2s infinite;
        }
        h1 { font-size: 22px; font-weight: 800; margin: 0 0 10px 0; color: #f8fafc; }
        p { font-size: 14px; color: #94a3b8; line-height: 1.6; margin: 0 0 25px 0; }
        .logo { font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #3b82f6; font-weight: 600; }
        @keyframes pulse {
            0% { transform: scale(1); opacity: 0.9; }
            50% { transform: scale(1.08); opacity: 0.7; }
            100% { transform: scale(1); opacity: 0.9; }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="icon">🔒</div>
        <div class="logo">Portal del Valle</div>
        <h1 style="margin-top:10px;">Mapa no publicado</h1>
        <p>Este mapa interactivo no se encuentra disponible públicamente en este momento. Por favor, ponte en contacto con el administrador del proyecto si consideras que esto es un error.</p>
    </div>
</body>
</html>`;
}
