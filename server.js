const express = require('express');
const app = express();
const path = require('path');
const pool=require('./database')
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }))
const port = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.render('index');
});

app.get('/login', (req, res) => {
    res.render('index');
});
app.get('/register',(req,res)=>{
    res.render('registro')
})
app.post('/registro',async (req,res)=>{
    const {matricula,senha} = req.body
    const query=`
    INSERT INTO usuario(matricula,senha)
    VALUES ($1,$2)
    `
    const result = await pool.query(query,[matricula,senha])
    if(result.rowCount>0){
        res.send(`
            <script>
            alert("registro feito com sucesso!")
            window.location.href='/'
            </script>
            `)
    }
    else{
       res.send(`
            <script>
            alert("Não foi possível realizar registro")
            window.location.href='/register'
            </script>
            `)  
    }

})


app.get('/indexSD', (req, res) => {
    res.render('indexSD');
});

app.get('/home.html', (req, res) => {
    res.render('home');
});

app.get('/avisos.html', (req, res) => {
    res.render('avisos');
});

app.get('/cronogramas.html', (req, res) => {
    res.render('cronogramas');
});

app.get('/setor-medico.html', (req, res) => {
    res.render('setor-medico');
});

app.get('/setor-nutricao.html', (req, res) => {
    res.render('setor-nutricao');
});

app.get('/setor-psicologia.html', (req, res) => {
    res.render('setor-psicologia');
});

app.get('/setor-odontologia.html', (req, res) => {
    res.render('setor-odontologia');
});

app.listen(port, () => {
    console.log(`http://localhost:${port}`);
});