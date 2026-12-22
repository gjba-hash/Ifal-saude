// Servidor sem dependências: só precisa do Node.js (nada de npm install).
// Rodar: node server.js  ->  http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const VIEWS = path.join(__dirname, 'views');
// Procura os arquivos em views/ (HTML e logo) e em public/ (css). Funciona com qualquer das duas estruturas.
const PASTAS = [VIEWS, PUBLIC, __dirname];
function achar(rel) {
  for (const base of PASTAS) {
    const f = path.normalize(path.join(base, rel));
    // só serve arquivos de views/ ou public/ (nunca server.js, package.json etc.)
    if (!f.startsWith(base) || !(f.startsWith(VIEWS + path.sep) || f.startsWith(PUBLIC + path.sep))) continue;
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  }
  return null;
}
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon'
};

// Usuário vem do cookie "usuario" (número da matrícula digitado no login). Sem matrícula => "Usuário".
function getUsuario(req) {
  const m = (req.headers.cookie || '').match(/(?:^|;\s*)usuario=(\d{1,20})/);
  if (!m) return { nome: 'Usuário', email: 'Sem conta', inicial: 'U' };
  return { nome: m[1], email: 'Matrícula', inicial: m[1].slice(-2) };
}
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function personalizar(html, u) {
  return html
    .replace('<h1>Olá, Usuário</h1>', `<h1>Olá, ${esc(u.nome)}</h1>`)
    .replace('<span class="avatar">U</span>', `<span class="avatar">${esc(u.inicial)}</span>`)
    .replace('<strong>Usuário</strong><small>Sem conta</small>', `<strong>${esc(u.nome)}</strong><small>${esc(u.email)}</small>`);
}

function enviarArquivo(req, res, arquivo, extra = {}) {
  if (!arquivo) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Página não encontrada'); }
  fs.readFile(arquivo, (err, dados) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Página não encontrada'); }
    const ext = path.extname(arquivo).toLowerCase();
    if (ext === '.html') dados = personalizar(dados.toString('utf8'), getUsuario(req));
    res.writeHead(200, { 'Content-Type': TIPOS[ext] || 'application/octet-stream', ...extra });
    res.end(dados);
  });
}
const redirecionar = (res, para, cookie) => {
  const h = { Location: para };
  if (cookie) h['Set-Cookie'] = cookie;
  res.writeHead(302, h); res.end();
};

http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);

  // Login por GET (o formulário envia para home.html?matricula=...): guarda a matrícula e limpa a URL
  if (req.method === 'GET' && (url === '/home.html' || url === '/') && req.url.includes('?')) {
    const q = new URLSearchParams(req.url.split('?')[1]);
    if (q.has('matricula')) {
      const mat = (q.get('matricula') || '').replace(/\s/g, '');
      return redirecionar(res, '/', /^\d{1,20}$/.test(mat)
        ? `usuario=${mat}; Path=/; HttpOnly; SameSite=Lax`
        : 'usuario=; Path=/; Max-Age=0');
    }
  }

  if (url === '/logout') return redirecionar(res, '/login', 'usuario=; Path=/; Max-Age=0');
  if (url === '/') return enviarArquivo(req, res, achar('home.html'));
  if (url === '/login' || url === '/login.html') return enviarArquivo(req, res, achar('login.html'), { 'Set-Cookie': 'usuario=; Path=/; Max-Age=0' });

  // arquivos estáticos (aceita /cronogramas além de /cronogramas.html)
  const rel = path.extname(url) ? url : url + '.html';
  enviarArquivo(req, res, achar(rel));
}).listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
