const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

http.createServer((req, res) => {
    let baseURL = req.url.split('?')[0];

    // Support clean URL routes for sections (e.g. /certificate, /certificates, /certifications)
    const routeAliases = {
        '/certificate': '/#certificate',
        '/certificates': '/#certificate',
        '/certification': '/#certificate',
        '/certifications': '/#certificate',
        '/home': '/#home',
        '/about': '/#about',
        '/project': '/#project',
        '/projects': '/#project',
        '/events': '/#events',
        '/achievement': '/#achievements',
        '/achievements': '/#achievements',
        '/contact': '/#contact'
    };

    const lowerBase = baseURL.toLowerCase().replace(/\/$/, '');
    if (routeAliases[lowerBase]) {
        res.writeHead(302, { 'Location': routeAliases[lowerBase] });
        res.end();
        return;
    }

    let decodedPath = baseURL;
    try {
        decodedPath = decodeURIComponent(baseURL);
    } catch (e) {
        decodedPath = decodeURI(baseURL);
    }
    let filePath = '.' + decodedPath;
    if (filePath == './') {
        filePath = './index.html';
    }

    const extname = String(path.extname(filePath)).toLowerCase();
    const mimeTypes = {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.json': 'application/json',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.gif': 'image/gif',
        '.svg': 'image/svg+xml',
        '.webp': 'image/webp',
        '.ico': 'image/x-icon',
        '.txt': 'text/plain; charset=utf-8',
        '.xml': 'application/xml; charset=utf-8',
        '.wav': 'audio/wav',
        '.mp4': 'video/mp4',
        '.woff': 'application/font-woff',
        '.ttf': 'application/font-ttf',
        '.eot': 'application/vnd.ms-fontobject',
        '.otf': 'application/font-otf',
        '.wasm': 'application/wasm',
        '.pdf': 'application/pdf'
    };

    const contentType = mimeTypes[extname] || 'application/octet-stream';

    fs.readFile(filePath, (error, content) => {
        if (error) {
            if(error.code == 'ENOENT') {
                res.writeHead(404, { 'Content-Type': 'text/html' });
                res.end('<h1>404 Not Found</h1>', 'utf-8');
            } else {
                res.writeHead(500);
                res.end('Sorry, check with the site admin for error: '+error.code+' ..\n');
            }
        } else {
            let headers = { 'Content-Type': contentType };
            if (extname === '.pdf') {
                headers['Content-Disposition'] = 'inline';
            }
            if (['.html', '.js', '.css'].includes(extname)) {
                headers['Cache-Control'] = 'no-cache';
            } else {
                headers['Cache-Control'] = 'public, max-age=86400';
            }
            res.writeHead(200, headers);
            res.end(content, 'utf-8');
        }
    });

}).listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}/`);
});
