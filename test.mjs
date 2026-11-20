import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';import {once} from 'node:events';import {tmpdir} from 'node:os';import {join} from 'node:path';import {mkdtempSync} from 'node:fs';
const port=String(20000+Math.floor(Math.random()*15000)),origin='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,DATA_DIR:mkdtempSync(join(tmpdir(),'gaze-test-')),TEACHER_KEY:'test-only',PORT:port}});
try{
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('시험 서버 시작 실패')})]);
 const post=async(p,v)=>{const r=await fetch(origin+'/api/'+p,{method:'POST',body:JSON.stringify(v)});return [r.status,await r.json()]};
 assert.equal((await fetch(origin)).status,200);
 for(const id of [45434,437984,435882])assert.equal((await fetch(origin+'/art/'+id+'.jpg')).status,200);
 const key='test-only',room=(await post('teacher/create',{key}))[1].room;
 const edited={name:'시선 실험',artist:'수업 작품',date:'2026',alt:'시험 작품',image:'art/45434.jpg',source:'https://www.metmuseum.org/art/collection/search/45434',ctx:'공간의 앞뒤를 살펴봅니다.',example:'',questions:Array(6).fill('어디에 눈이 머물렀나요?').join('\n'),helpers:'2 | 크기 | 어떤 관계인가요?'};
 assert.equal((await post('teacher/edit',{room,key:'wrong',work:1,entry:edited}))[0],403);
 assert.equal((await post('teacher/edit',{room,key,work:1,entry:edited}))[0],200);
 assert.equal((await post('catalog',{room}))[1][0].name,edited.name);
 const a={room,work:1,token:crypto.randomUUID()},b={...a,token:crypto.randomUUID()};
 for(const user of [a,b])assert.equal((await post('open',user))[0],200);
 assert.equal((await post('wall',a))[0],403);
 for(const u of [a,b]){
 const draft={first:'시각적 근거를 연결한 글',evidence:'파도와 산의 크기',analysis:'거리감',hints:['맥락 자료']};
 assert.equal((await post('draft',{...u,draft}))[0],200);assert.equal((await post('first',{...u,draft}))[0],200);
 }
 assert.equal((await post('wall',a))[1].length,1);
 assert.equal((await post('draft',{...a,draft:{first:'덮어쓰기'}}))[0],409);
 assert.equal((await post('final',{...a,final:'새 비평',reason:'관찰 근거 보완'}))[0],200);
 const rows=(await post('teacher/list',{room,key}))[1];assert.equal(rows.length,2);
 assert.equal(rows[0].first,'시각적 근거를 연결한 글' );
 assert.equal((await post('teacher/edit',{room,key,work:1,entry:{...edited,name:'다른 작품'}}))[0],409);
 const peer=(await post('wall',a))[1][0];
 const original=(await post('open',a))[1].first;
 assert.equal((await post('discovery',{...a,text:'배 안의 사람도 보였다.',refs:[peer.id]}))[0],200);
 const saved=(await post('open',a))[1];assert.equal(saved.first,original);assert.equal(saved.discovery,'배 안의 사람도 보였다.');assert.equal(JSON.parse(saved.sources)[0].id,peer.id);
 assert.equal((await post('discovery',{...a,text:'다른 작품',refs:[-1]}))[0],409);
 assert.equal((await post('teacher/respond',{room,key,id:peer.id,feedback:'관계를 설명해 보세요.',hidden:true}))[0],200);
 assert.equal((await post('wall',a))[1].length,0);assert.ok((await post('open',b))[1].feedback);
 assert.equal((await post('teacher/list',{room,key:'x'}))[0],403);
 console.log('PASS · 세 이미지, 학급 개설, 두 학생, 초안 보존, 동료 공개, 수정·교사 질문·숨김, 교사 전용 조회');
}finally{server.kill()}

