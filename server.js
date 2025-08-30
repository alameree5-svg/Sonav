
const express=require('express'),session=require('express-session'),bodyParser=require('body-parser'),bcrypt=require('bcrypt'),path=require('path'),PDFDocument=require('pdfkit'),sqlite3=require('sqlite3').verbose();
const app=express(),PORT=process.env.PORT||3000;
app.set('view engine','ejs');app.set('views',path.join(__dirname,'views'));app.use(express.static(path.join(__dirname,'public')));
app.use(bodyParser.urlencoded({extended:true}));app.use(session({secret:'sona-secret',resave:false,saveUninitialized:false}));

const db=new sqlite3.Database(path.join(__dirname,'data.db'));
db.serialize(()=>{
 db.run("CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT, password TEXT)");
 db.run("CREATE TABLE IF NOT EXISTS contracts (id INTEGER PRIMARY KEY, type TEXT, party TEXT, amount REAL)");
 db.run("CREATE TABLE IF NOT EXISTS payments (id INTEGER PRIMARY KEY, ref TEXT, amount REAL)");
});
db.get("SELECT * FROM users WHERE username='sona'",(err,row)=>{
 if(!row){bcrypt.hash('sona',10,(err,h)=>db.run("INSERT INTO users(username,password) VALUES(?,?)",['sona',h]));}
});

function requireAuth(req,res,next){if(!req.session.user)return res.redirect('/login');next();}

app.get('/login',(req,res)=>res.render('auth/login'));
app.post('/login',(req,res)=>{
 const {username,password}=req.body;
 db.get("SELECT * FROM users WHERE username=?",[username],(err,row)=>{
  if(!row)return res.redirect('/login');
  bcrypt.compare(password,row.password,(err,ok)=>{
   if(!ok)return res.redirect('/login');
   req.session.user={id:row.id,username:row.username};res.redirect('/');
  });
 });
});
app.get('/logout',(req,res)=>req.session.destroy(()=>res.redirect('/login')));

app.get('/',requireAuth,(req,res)=>{
 db.all("SELECT * FROM contracts",(e,c)=>{
  db.all("SELECT * FROM payments",(e2,p)=>{
   res.render('dashboard',{user:req.session.user,contracts:c,payments:p});
  });
 });
});

app.get('/contracts/temp/:id/pdf',requireAuth,(req,res)=>{
 res.setHeader('Content-Type','application/pdf');
 const doc=new PDFDocument();doc.pipe(res);
 doc.text('Temporary Contract ID '+req.params.id);
 doc.end();
});

app.listen(PORT,()=>console.log('Running on http://localhost:'+PORT));
