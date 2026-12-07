// Vérifie chaque banque de questions : au moins 150 questions, 4 choix distincts, questions uniques.
const fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'..','..','public','jeux-3d','commun');
let ok=true;
for(const f of fs.readdirSync(dir).filter(x=>/^kwelafe-quiz-.*\.js$/.test(x))){
  let rows=null,themes=null;
  global.KwFX_QUIZ={banque:(n,t,r)=>{themes=t;rows=r}};
  eval(fs.readFileSync(path.join(dir,f),'utf8'));
  const qs=new Set();let bad=[];
  rows.forEach((r,i)=>{if(r.length!==7||!themes[r[0]]||new Set(r.slice(2,6)).size!==4||qs.has(r[1])||/[—–]/.test(r.join(' ')))bad.push(i);qs.add(r[1])});
  const good=rows.length>=150&&!bad.length;ok=ok&&good;
  console.log((good?'OK  ':'KO  ')+f+' : '+rows.length+' questions'+(bad.length?' erreurs '+bad:''));
}
process.exit(ok?0:1);
