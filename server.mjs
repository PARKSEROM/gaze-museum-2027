import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url)), data=resolve(process.env.DATA_DIR||root+'/data');
mkdirSync(data,{recursive:true});
const secretPath=resolve(data,'teacher-key');
if(!process.env.TEACHER_KEY&&!existsSync(secretPath))writeFileSync(secretPath,randomBytes(24).toString('hex'),{mode:0o600,flag:'wx'});
const secret=process.env.TEACHER_KEY||readFileSync(secretPath,'utf8').trim();
const db=new DatabaseSync(resolve(data,'museum.sqlite'));
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS notes(id INTEGER PRIMARY KEY,room TEXT NOT NULL,student TEXT NOT NULL,work INTEGER NOT NULL,draft TEXT NOT NULL DEFAULT '{}',first TEXT,final TEXT,reason TEXT,feedback TEXT DEFAULT '',hidden INTEGER DEFAULT 0,UNIQUE(room,student,work));`);
db.exec('CREATE TABLE IF NOT EXISTS exhibitions(room TEXT, work INTEGER, settings TEXT NOT NULL, PRIMARY KEY(room,work))');
db.exec("CREATE TABLE IF NOT EXISTS discoveries(note_id INTEGER PRIMARY KEY, observation TEXT NOT NULL, sources TEXT NOT NULL)");
function peerRecord(r){
 const draft=JSON.parse(r.draft),p=draft.pin;
 const shared=draft.shareQuestion===true&&draft.curious?{curious:draft.curious,finding:draft.finding,citation:draft.citation}:{};
 return {...shared,id:r.id,first:r.first,evidence:draft.evidence||'',pin:p&&[p.x,p.y].every(n=>Number.isFinite(n)&&n>=0&&n<=100)?p:null};
}
const hash=s=>createHash('sha256').update(String(s)).digest();
function fail(status,message){throw Object.assign(new Error(message),{status})}
function api(path,b){
 const room=String(b.room||'').toUpperCase(), teacher=path.startsWith('teacher/');
 if(teacher&&!timingSafeEqual(hash(b.key),hash(secret)))fail(403,'교사 열쇠를 확인하세요.');
 if(path==='teacher/create'){const code=randomBytes(5).toString('hex').toUpperCase();db.prepare('INSERT INTO rooms VALUES(?)').run(code);return {room:code}}
 if(!db.prepare('SELECT code FROM rooms WHERE code=?').get(room))fail(404,'수업 코드를 확인하세요.');
 if(path==='catalog')return db.prepare('SELECT work,settings FROM exhibitions WHERE room=?').all(room).map(r=>({work:r.work,...JSON.parse(r.settings)}));
 if(path==='teacher/edit'){
   const work=Number(b.work), entry=b.entry;
   if(![1,2,3].includes(work)||!entry||typeof entry!=='object')fail(400,'작품 설정을 확인하세요.');
   const clean={};
   for(const k of ['name','artist','date','alt','image','source','ctx','example','questions','helpers']){
     if(typeof entry[k]!=='string'||entry[k].length>6000)fail(400,'항목의 길이를 확인하세요.');
     clean[k]=entry[k].trim();
   }
   if(!clean.name||!clean.artist||!clean.alt||!clean.ctx||clean.questions.split('\n').length!==6||clean.questions.split('\n').some(q=>!q.trim()))fail(400,'작품 정보와 단계별 질문 여섯 개를 작성하세요.');
   for(const [key,val] of [['image',clean.image],['source',clean.source]]){
     if(key==='image'&&/^art\/(45434|437984|435882|79802|267530)\.jpg$/.test(val))continue;
     let url;try{url=new URL(val)}catch{fail(400,'이미지와 출처에는 HTTPS 주소를 입력하세요.')}
     if(url.protocol!=='https:')fail(400,'HTTPS 주소를 입력하세요.');
   }
   const prev=db.prepare('SELECT settings FROM exhibitions WHERE room=? AND work=?').get(room,work);
   const used=db.prepare("SELECT 1 FROM notes WHERE room=? AND work=? AND (first IS NOT NULL OR draft NOT IN ('{}','null')) LIMIT 1").get(room,work);
   if(used&&JSON.stringify(clean)!==prev?.settings)fail(409,'이 작품의 활동 기록이 있습니다. 새 수업에서 변경하면 기존 글을 보존할 수 있습니다.');
   db.prepare('INSERT INTO exhibitions VALUES(?,?,?) ON CONFLICT(room,work) DO UPDATE SET settings=excluded.settings').run(room,work,JSON.stringify(clean));return {};
 }
 if(path==='teacher/list')return db.prepare('SELECT observation AS discovery,sources,id,substr(student,1,8) AS alias,work,draft,first,final,reason,feedback,hidden FROM notes LEFT JOIN discoveries ON note_id=id WHERE room=? ORDER BY student,work').all(room);
 if(path==='teacher/respond'){const update=db.prepare('UPDATE notes SET feedback=?, hidden=? WHERE id=? AND room=?').run(String(b.feedback||'').slice(0,1500),Number(!!b.hidden),Number(b.id),room);if(!update.changes)fail(404,'기록을 찾을 수 없습니다.');return {}}
 if(!/^[a-f0-9-]{36}$/.test(b.token||''))fail(400,'학습자 연결 정보를 확인하세요.');
 const student=hash(b.token).toString('hex'),work=Number(b.work);
 if(![1,2,3].includes(work))fail(400,'전시실을 확인하세요.');
 const args=[room,student,work];
 if(path==='open')db.prepare('INSERT OR IGNORE INTO notes(room,student,work) VALUES(?,?,?)').run(...args);
 const row=db.prepare('SELECT * FROM notes WHERE room=? AND student=? AND work=?').get(...args);
 if(!row)fail(404,'먼저 전시실에 연결하세요.');
 if(path==='open')return {...db.prepare('SELECT observation AS discovery,sources FROM discoveries WHERE note_id=?').get(row.id),draft:JSON.parse(row.draft),first:row.first,final:row.final,reason:row.reason,feedback:row.feedback};
 if(path==='wall'){if(!row.first)fail(403,'첫 비평을 먼저 제출하세요.');return db.prepare('SELECT id,first,draft FROM notes WHERE room=? AND student<>? AND work=? AND first IS NOT NULL AND hidden=0 ORDER BY id').all(...args).map(peerRecord)}
 if(path==='discovery'){
   if(!row.first)fail(403,'내 비평을 먼저 완성하세요.');
   if(typeof b.text!=='string'||!b.text.trim()||b.text.length>3500||!Array.isArray(b.refs)||b.refs.length>100)fail(400,'기록을 확인하세요.');
   const find=db.prepare('SELECT id,first,draft FROM notes WHERE id=? AND room=? AND work=? AND student<>? AND first IS NOT NULL AND hidden=0');
   const sources=[...new Set(b.refs)].map(id=>{
     const peer=Number.isSafeInteger(id)&&find.get(id,room,work,student);
     if(!peer)fail(409,'친구 글의 공개 상태가 바뀌었습니다. 참고 선택을 해제하고 다시 저장하세요.');
     return peerRecord(peer);
   });
   db.prepare('INSERT INTO discoveries VALUES(?,?,?) ON CONFLICT(note_id) DO UPDATE SET observation=excluded.observation,sources=excluded.sources').run(row.id,b.text.trim(),JSON.stringify(sources));return {};
 }

 if(path==='draft'||path==='first'){
 if(row.first)fail(409,'제출한 첫 비평은 보존됩니다.');
 const d=b.draft;if(!d||typeof d!=='object'||JSON.stringify(d).length>25000)fail(400,'기록을 확인하세요.');
 if(path==='first'&&(!String(d.first||'').trim()||!String(d.evidence||'').trim()))fail(400,'관찰 근거와 첫 비평을 작성하세요.');
 db.prepare('UPDATE notes SET draft=?,first=? WHERE id=?').run(JSON.stringify(d),path==='first'?d.first:null,row.id); return {};
 }
 if(path==='final'&&row.first&&String(b.final||'').trim()&&String(b.reason||'').trim()){db.prepare('UPDATE notes SET final=?,reason=? WHERE id=?').run(String(b.final).slice(0,5000),String(b.reason).slice(0,5000),row.id);return {}}
 fail(400,'입력 내용을 확인하세요.');
}
const assets=new Set(['index.html','main.css','app.js','art/intro-chair.jpg','art/paper.png','art/museum-lettering.jpg','fonts/reading.woff2','fonts/LICENSE.txt',...['79802','267530','45434','437984','435882'].map(i=>'art/'+i+'.jpg')]);
http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname.startsWith('/api/')){
 if(req.method!=='POST')fail(405,'POST 요청이 필요합니다.');
 if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)fail(403,'접근할 수 없습니다.');
 const chunks=[];let size=0;for await(const c of req){size+=c.length;if(size>64000)fail(413,'입력이 너무 깁니다.');chunks.push(c)}
 const result=api(url.pathname.slice(5),JSON.parse(Buffer.concat(chunks).toString()||'{}'));
 res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}).end(JSON.stringify(result));return;
 }
 const p=url.pathname.slice(1)||'index.html';if(!assets.has(p))fail(404,'페이지가 없습니다.');
 res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'})[extname(p)]);res.end(readFileSync(resolve(root,'public',p)));
}catch(e){res.writeHead(e.status||500,{'Content-Type':'application/json; charset=utf-8'}).end(JSON.stringify({error:e.status?e.message:'처리하지 못했습니다. 다시 시도하세요.'}))}
}).listen(Number(process.env.PORT||4287),process.env.HOST||'127.0.0.1',()=>console.log('시선의 미술관 · port '+(process.env.PORT||4287)));

