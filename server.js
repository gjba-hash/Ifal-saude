const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const VIEWS = path.join(__dirname, 'views');

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp'
};

function getUsuario(req) {
  const m = (req.headers.cookie || '').match(/(?:^|;\s*)usuario=([^;]*)/);
  let email = '';

  try {
    email = m ? decodeURIComponent(m[1]) : '';
  } catch (e) {}

  if (!email.includes('@')) {
    return { nome: 'Usuário', email: 'Sem conta', inicial: 'U' };
  }

  return {
    nome: email.split('@')[0],
    email,
    inicial: email.slice(0, 2).toUpperCase()
  };
}

const esc = s => s.replace(/[&<>"]/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;'
}[c]));

function personalizar(html, u) {
  return html
    .replace('<h1>Olá, Usuário</h1>', `<h1>Olá, ${esc(u.nome)}</h1>`)
    .replace('<span class="avatar">U</span>', `<span class="avatar">${esc(u.inicial)}</span>`)
    .replace('<strong>Usuário</strong><small>Sem conta</small>',
      `<strong>${esc(u.nome)}</strong><small>${esc(u.email)}</small>`);
}

function enviarArquivo(req, res, arquivo) {
  fs.readFile(arquivo, (err, dados) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Página não encontrada');
    }

    const ext = path.extname(arquivo).toLowerCase();

    if (ext === '.html') {
      dados = personalizar(dados.toString('utf8'), getUsuario(req));
    }

    res.writeHead(200, {
      'Content-Type': TIPOS[ext] || 'application/octet-stream'
    });

    res.end(dados);
  });
}

const redirecionar = (res, para, cookie) => {
  const headers = { Location: para };

  if (cookie) headers['Set-Cookie'] = cookie;

  res.writeHead(302, headers);
  res.end();
};

function dentroDaPasta(arquivo, pasta) {
  return arquivo.startsWith(pasta + path.sep);
}

http.createServer((req, res) => {
  let url;

  try {
    url = decodeURIComponent(req.url.split('?')[0]);
  } catch (e) {
    res.writeHead(400);
    return res.end('URL inválida');
  }

  // Login
  if (req.method === 'POST' && url === '/login') {
    let corpo = '';

    req.on('data', c => {
      corpo += c;

      if (corpo.length > 1e5) {
        req.destroy();
      }
    });

    req.on('end', () => {
      const email = (new URLSearchParams(corpo).get('email') || '').trim();

      redirecionar(
        res,
        '/',
        email.includes('@')
          ? `usuario=${encodeURIComponent(email)}; Path=/; HttpOnly; SameSite=Lax`
          : 'usuario=; Path=/; Max-Age=0'
      );
    });

    return;
  }

  // Logout
  if (url === '/logout') {
    return redirecionar(res, '/login', 'usuario=; Path=/; Max-Age=0');
  }

  // Página inicial
  if (url === '/') {
    return enviarArquivo(req, res, path.join(VIEWS, 'home.html'));
  }

  // Login
  if (url === '/login') {
    return enviarArquivo(req, res, path.join(VIEWS, 'login.html'));
  }

  // Arquivos e outras páginas
  let nome = url.replace(/^\/+/, '');

  if (!nome) nome = 'home.html';

  if (!path.extname(nome)) {
    nome += '.html';
  }

  let arquivo;

  if (path.extname(nome).toLowerCase() === '.html') {
    arquivo = path.resolve(VIEWS, nome);

    if (!dentroDaPasta(arquivo, VIEWS)) {
      res.writeHead(403);
      return res.end('Acesso negado');
    }
  } else {
    arquivo = path.resolve(PUBLIC, nome);

    if (!dentroDaPasta(arquivo, PUBLIC)) {
      res.writeHead(403);
      return res.end('Acesso negado');
    }

    // Algumas imagens podem estar dentro de views
    if (!fs.existsSync(arquivo)) {
      arquivo = path.resolve(VIEWS, nome);

      if (!dentroDaPasta(arquivo, VIEWS)) {
        res.writeHead(403);
        return res.end('Acesso negado');
      }
    }
  }

  enviarArquivo(req, res, arquivo);

}).listen(PORT, '0.0.0.0', () => {
  console.log(`IFAL Saúde rodando em http://localhost:${PORT}`);
});
