const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: false }));
// Demais telas (.html), CSS e logo ficam em /public
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

// Lê o cookie "usuario" (e-mail de quem entrou). Sem conta => "Usuário".
function getUsuario(req) {
  const m = (req.headers.cookie || '').match(/(?:^|;\s*)usuario=([^;]*)/);
  let email = '';
  try { email = m ? decodeURIComponent(m[1]) : ''; } catch (e) {}
  if (!email.includes('@')) return { nome: 'Usuário', email: '', inicial: 'U' };
  return { nome: email.split('@')[0], email, inicial: email.slice(0, 2).toUpperCase() };
}

// Index (Lar)
app.get('/', (req, res) => {
  res.render('index', getUsuario(req));
});

// Login
app.get('/login', (req, res) => res.render('login'));

app.post('/login', (req, res) => {
  const email = String((req.body && req.body.email) || '').trim();
  if (email.includes('@')) {
    res.setHeader('Set-Cookie', `usuario=${encodeURIComponent(email)}; Path=/; HttpOnly; SameSite=Lax`);
  } else {
    res.setHeader('Set-Cookie', 'usuario=; Path=/; Max-Age=0');
  }
  res.redirect('/');
});

app.get('/logout', (req, res) => {
  res.setHeader('Set-Cookie', 'usuario=; Path=/; Max-Age=0');
  res.redirect('/login');
});

app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
