function newStudentToken(){
 const bytes=crypto.getRandomValues(new Uint8Array(16));
 bytes[6]=(bytes[6]&15)|64;
 bytes[8]=(bytes[8]&63)|128;
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const originals=[
 {id:45434,name:'가나가와 해변의 높은 파도 아래',artist:'가쓰시카 호쿠사이',date:'약 1830–32년',alt:'거대한 파도가 배 위로 솟고 뒤로 후지산이 작게 보인다.',mode:'질문을 따라 읽기',ctx:'후지산을 여러 장소에서 바라본 목판화 연작의 한 장입니다. 제목의 대상인 산이 화면에서 차지하는 크기를 앞쪽 파도와 견주어 보세요.',q:'파도 끝의 곡선과 배의 방향을 따라 눈을 움직여 보세요. 서로 만나는 방향인가요? 그 관계가 장면의 움직임에 어떤 영향을 주나요?',example:'예를 들어 “산이 작다”는 관찰입니다. “앞의 파도와 멀리 있는 산의 크기 차이가 파도를 더 가까이 느끼게 한다”는 관계와 효과를 설명한 문장입니다. 다른 부분에서 자신의 근거를 찾아도 좋습니다.'},
 {id:437984,name:'요람을 흔드는 여인',artist:'빈센트 반 고흐',date:'1889년',alt:'꽃무늬 배경 앞에 앉은 여인이 두 손으로 줄을 잡고 있다.',mode:'필요한 도움 고르기',ctx:'작품의 원제 La Berceuse는 요람을 흔드는 사람을 가리킵니다. 제목을 알고 나서 손과 줄이 어떻게 읽히는지 살펴보세요.',q:'배경의 반복되는 무늬와 인물 옷의 넓은 색면을 비교해 보세요. 어디에서 시선이 멈추나요?'},
 {id:435882,name:'사과와 앵초 화분이 있는 정물',artist:'폴 세잔',date:'약 1890년',alt:'탁자 위 사과들과 앵초 화분을 그린 정물화.',mode:'스스로 비평 구성하기',ctx:'사람과 사건이 등장하지 않는 정물화입니다. 제목은 사과와 화분을 함께 언급합니다. 화면에서 둘의 비중도 같다고 느껴지나요?'}
];
const firstFeeling='작품을 보고 처음 어떤 느낌이 들었나요? 떠오른 말을 자유롭게 써 보세요.';
const prompts=[firstFeeling,'그림에서 눈길이 간 한 곳을 짚어 보세요. 그곳에는 무엇이 보이나요?','작품 이야기를 읽고 그림을 다시 보세요. 아까보다 더 눈여겨보게 된 부분이 있나요?','아까 네가 짚은 부분을 다시 보세요. 그 부분 때문에 작품이 어떻게 느껴졌나요?','친구는 어디에서 어떤 근거를 찾았나요?','친구 글을 읽고 작품을 다시 보세요. 새로 눈에 들어온 부분이 있나요? 처음과 같다면 친구와 내가 살펴본 부분을 비교해 보세요.'];
const initialWorks=originals.map((a,i)=>({...a,image:'art/'+a.id+'.jpg',source:'https://www.metmuseum.org/art/collection/search/'+a.id,questions:prompts.join('\n'),helpers:[
 '2 | 크기 비교하기 | 앞쪽 파도와 멀리 있는 산의 크기를 비교해 보세요.\n2 | 선 따라가기 | '+originals[0].q,
 '2 | 색과 무늬 | '+originals[1].q+'\n2 | 시선의 방향 | 손에서 줄을 따라갈 때 눈은 어디로 향하나요?',
 '2 | 색 살펴보기 | 사과 하나를 골라 보세요. 밝은 쪽과 어두운 쪽은 각각 무슨 색으로 보이나요?\n2 | 모양 따라가기 | 잎이나 사과 하나를 골라 가장자리를 눈으로 따라가 보세요. 어떤 모양이 보이나요?\n2 | 놓인 자리 보기 | 물건 두 개를 골라 보세요. 서로 닿아 있나요, 떨어져 있나요?'
 ][i],example:a.example||''}));
let works=initialWorks.slice(),catalogRoom='';
async function catalog(room){
 if(room===catalogRoom)return;
 const rows=room?await api('catalog',{room}):[];
 works=initialWorks.map((a,i)=>({...a,...rows.find(r=>r.work===i+1)}));catalogRoom=room;
}
const question=()=>works[w].questions.split('\n')[step];
function helpers(a){
 return a.helpers.split('\n').map(l=>l.split('|').map(v=>v.trim())).filter(([n,t,q])=>(Number(n)===step+1||(step===1&&Number(n)===1))&&t&&q).map(([,t,q])=>'<details data-hint="'+esc(t)+'"><summary>'+esc(t)+'</summary><p>'+esc(q)+'</p></details>').join('');
}
const steps=['첫 대면','근거와 조형','맥락과 해석','첫 비평','우리 반이 본 곳','다시 보고 발견한 점'];
const status=t=>$('status').textContent=t;
const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
let inRoom=false; let session=get('gaze.room')||{room:'',token:''}, w=0, step=0, d={}, pinMode=false, timer, pending=Promise.resolve(),routeId=0,teacherKey='',teacherRoom='';
const cacheKey=()=>['gaze',session.room||'solo',w].join('.');
const saveLocal=()=>{try{localStorage.setItem(cacheKey(),JSON.stringify(d));return true}catch{status('이 기기에 저장할 수 없습니다. 입력한 글을 복사해 두세요.');return false}};
async function api(action,body){const r=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});let value;try{value=await r.json()}catch{throw Error('수업 서버에 연결하지 못했습니다.')}if(!r.ok)throw Error(value.error||'저장하지 못했습니다.');return value}
const params=()=>({...session,work:w+1});
const payload=()=>Object.fromEntries(['impression','evidence','analysis','interpretation','context','judgment','first','pin','openingPin','hints'].map(k=>[k,d[k]]));
function flush(){
 clearTimeout(timer);
 if(!session.room||d.locked||!inRoom)return pending;timer=0;
 const body={...params(),draft:payload()}, key=cacheKey();
 pending=pending.catch(()=>{}).then(()=>api('draft',body)).then(()=>{if(key===cacheKey())status('수업에 자동 저장됨')}).catch(e=>{if(key===cacheKey())status(e.message+' 이 기기에 남은 글은 다시 연결해 저장할 수 있습니다.');});
 return pending;
}
function wValid(){return /^#room-[123]$/.test(location.hash)}
function changed(){if(saveLocal())status(session.room?'저장 대기 중':'이 기기에 저장됨 · 개인 관람');clearTimeout(timer);if(!d.locked&&session.room)timer=setTimeout(()=>{timer=0;flush()},550)}
function field(k,title,rows=3){return '<label for="'+k+'">'+title+'</label><textarea id="'+k+'" rows="'+rows+'" maxlength="3500" '+(d.locked&&!['discovery'].includes(k)?'readonly':'')+'>'+esc(d[k])+'</textarea>'}
function modal(html){$('box').innerHTML=html;if(!$('dialog').open)$('dialog').showModal()}
$('close').onclick=()=>$('dialog').close();
function home(){
 $('enter').hidden=true;
 const a=works[0];
 $('app').innerHTML='<section class="hero"><div><small class="subject">중학교 미술 · 감상과 비평</small><h1>시선의<br>미술관</h1><div class="actions"><button id="classEntry" class="primary">'+(session.room?'수업 이어가기':'수업 코드로 입장')+'</button><button id="solo">자유 관람</button></div></div><figure><div class="entry-frame"><img class="exhibit" src="'+esc(a.image)+'" alt="'+esc(a.alt)+'"></div><figcaption>'+esc(a.name)+' · '+esc(a.artist)+'</figcaption></figure></section><h2>전시 안내</h2><section class="directory">'+works.map((art,i)=>{
   const label='<strong>'+esc(art.name)+'</strong><small>'+esc(art.artist)+'</small>';
   if(session.room)return '<a href="#room-'+(i+1)+'">'+label+'<span aria-hidden="true">→</span></a>';
   return '<div class="exhibition-note">'+label+'</div>';
 }).join('')+'</section>';
 $('classEntry').onclick=()=>session.room?location.hash='room-1':$('enter').click();
 $('solo').onclick=async()=>{session={room:'',token:''};localStorage.removeItem('gaze.room');await catalog('');location.hash='room-1'};
}
function theory(){
 modal('<h2>같은 사진을 보고도 왜 다르게 느낄까?</h2><figure class="study-photo"><img src="art/intro-chair.jpg" alt="초록 잔디 한가운데 놓인 낡은 나무 의자 한 개"><figcaption>사진 · Pexels</figcaption></figure><p>어디에 먼저 눈길이 갔나요? 손으로 그곳을 짚어 보세요.</p><details><summary>두 학생의 말 읽기</summary><blockquote>“등받이 나무가 햇빛을 받아서 따뜻해 보여. 잠깐 앉아 쉬고 싶어.”</blockquote><blockquote>“넓은 잔디밭에 의자가 하나만 남아 있어서 조금 쓸쓸해 보여.”</blockquote><p>두 사람은 각각 어디를 봤나요?</p></details><details><summary>앤더슨의 비평 방법</summary><ol><li>반응 · 처음 느낌 말하기</li><li>지각적 분석 · 눈길이 간 색이나 모양 살피기</li><li>개인적 해석 · 그 부분에서 떠오른 생각 말하기</li><li>맥락 탐구 · 작품 이야기를 읽고 다시 보기</li><li>종합 · 내 생각과 이유를 한 글로 쓰기</li></ol></details><button id="continue">전시 작품 보기</button>');
 $('continue').onclick=()=>$('dialog').close();
}
function concepts(a){
 const terms={
 45434:[['우키요에','일본 에도 시대 사람들의 생활이나 이름난 장소의 풍경 등을 담은 그림이에요.'],['목판화','나무판에 그림을 새기고 도드라진 곳에 색을 묻혀 종이에 찍어요. 여러 색으로 찍을 때는 색마다 판을 맞추어 찍어요.']],
 437984:[['초상화','한 사람의 모습이나 성격을 담은 그림이에요.'],['색면','한 가지 색이 넓게 펼쳐진 부분이에요.']],
 435882:[['정물화','과일이나 꽃병처럼 움직이지 않는 대상을 그린 그림이에요.'],['구도','그림 속 대상의 크기와 자리를 정해 화면을 구성하는 방식이에요.']]};
 if(a.image!=='art/'+a.id+'.jpg')return '';
 return '<section class="terms"><h3>개념 알기</h3><dl>'+terms[a.id].map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl></section>';
}
function noteCard(title, note, commentary){
 const art=works[w],pin=note.pin;
 const marker=pin && [pin.x,pin.y].every(n=>Number.isFinite(n)&&n>=0&&n<=100)
   ? '<i class="note-point" style="left:'+pin.x+'%;top:'+pin.y+'%"></i>' : '';
 const picture='<div class="note-picture"><img src="'+esc(art.image)+'" alt="'+esc(art.name)+(marker?' · 관찰 위치 표시':'')+'">'+marker+'</div>';
 return '<section class="note-card">'+picture+'<div><h3>'+esc(title)+'</h3>'+
   (note.evidence?'<p>'+esc(note.evidence)+'</p>':'')+
   (commentary?'<p class="note-comment">'+esc(commentary)+'</p>':'')+'</div></section>';
}
async function compareNotes(){
 const target=$('peerNotes');
 if(!target || !session.room || !d.refs?.length)return;
 const ids=new Set(d.refs);
 try{
   const peers=await api('wall',params());
   if(target!==$('peerNotes'))return;
   const selected=peers.filter(peer=>ids.has(peer.id));
   target.innerHTML=selected.map(peer=>noteCard('친구가 본 곳',peer,peer.first)).join('');
   if(selected.length<ids.size)target.insertAdjacentHTML('beforeend','<p>현재 공개된 친구 글만 볼 수 있어요.</p>');
 }catch(err){target.textContent=err.message}
}
function panel(){
 const a=works[w], q=esc(question()),help=helpers(a);
 if(step===0)return field('impression',firstFeeling)+(d.locked?'':'<button id="pin">눈길이 간 곳 짚기 · 선택</button>');
 const opening=a.questions.split('\n')[0];
 const extra=opening&&opening!==firstFeeling&&opening!=='처음 눈길이 머문 곳은 어디였나요? 어떤 느낌이 들었나요?'?'<details><summary>작품을 더 살펴보기</summary><p>'+esc(opening)+'</p></details>':'';
 if(step===1){
   const original=d.openingPin===undefined?d.pin:d.openingPin;
   const title=d.openingPin===undefined&&original?'내 첫 느낌과 저장된 표시':'첫 대면에서 남긴 기록';
   const recall=noteCard(title,{pin:original},d.impression);
   const optional=help+extra+(a.questions.split('\n')[1]!==prompts[1]?'<p>'+q+'</p>':'')+(a.example?'<p>'+esc(a.example)+'</p>':'');
   return recall+field('evidence','그림에서 무엇을 보고 그렇게 느꼈나요? 눈에 들어온 모습을 적어 보세요.')+
     (optional?'<details><summary>막히면 작품별 질문 보기</summary>'+optional+'</details>':'')+
     (d.analysis?'<p>이전에 쓴 분석 · '+esc(d.analysis)+'</p>':'')+
     field('interpretation','방금 적은 모습이 내 느낌과 어떻게 이어지나요? 한 문장으로 써 보세요.');
 }
 if(step===2)return concepts(a)+'<p class="recall">맥락을 읽기 전 내 해석 · '+esc(d.interpretation||'기록 없음')+'</p><details data-hint="맥락 자료"><summary>작품의 맥락 읽기</summary><p>'+esc(a.ctx)+'</p><a target="_blank" rel="noopener" href="'+esc(a.source)+'">작품 출처 ↗</a></details>'+field('context',q)+help;
 if(step===3)return noteCard('내가 짚은 곳과 메모',d,d.interpretation)+'<details><summary>다른 메모 보기</summary><p class="preserve">'+esc([d.impression,d.evidence,d.analysis,d.interpretation,d.context,d.judgment].filter(Boolean).join('\n'))+'</p></details>'+field('first',q+'<small class="writing-tip">위 메모를 골라, 친구에게 그림을 소개하듯 이어 써 보세요.</small>',6)+help+(d.locked?'<p>첫 비평을 보존했습니다.</p>':'<button class="primary" id="submit">첫 비평 확정하기</button>');
 if(step===4)return '<p>'+q+'</p>'+help+'<details><summary>내 첫 비평과 나란히 읽기</summary><p class="preserve">'+esc(d.first)+'</p></details><div id="wall" class="wall"></div>'+(session.room?'<button id="refresh">새 감상 확인</button>':'<p>자유 관람 중입니다. 수업 코드로 연결하면 친구들의 감상을 읽을 수 있습니다.</p>');
 return noteCard('내가 본 곳',d,d.first)+'<div id="peerNotes"></div>'+(d.feedback?'<blockquote>'+esc(d.feedback)+'</blockquote>':'')+field('discovery',q,4)+help+'<p id="refs"></p><button id="clearRefs">참고 선택 해제</button><button class="primary" id="finish">발견 기록 저장</button>';
}
function groupPins(rows){
 const groups=[],unmarked=[];
 for(const row of rows){
   if(!row.pin){unmarked.push(row);continue}
   const group=groups.find(g=>Math.hypot(g.x-row.pin.x,g.y-row.pin.y)<=7);
   if(group)group.rows.push(row);else groups.push({...row.pin,rows:[row]});
 }
 return {groups,unmarked};
}
async function loadWall(){
 const target=$('wall'),canvas=$('canvas');if(!session.room||!target)return;
 try{
 const rows=await api('wall',params());if(target!==$('wall'))return;
 document.querySelectorAll('.unmarked').forEach(el=>el.remove());
 canvas.querySelectorAll('.spot,.peer-pin').forEach(el=>el.remove());
 const {groups,unmarked}=groupPins(rows);if(matchMedia('(max-width:720px)').matches)canvas.after(target);
 function show(list){
   canvas.querySelectorAll('.peer-pin').forEach(el=>el.remove());
   target.classList.add('reading');target.scrollTop=0;target.innerHTML=list.map(r=>'<article>'+(r.pin?noteCard('친구가 짚은 곳',{pin:r.pin},''):'')+'<strong>관찰한 부분</strong><p>'+esc(r.evidence)+'</p><strong>친구의 비평</strong><p>'+esc(r.first)+'</p><label><input type="checkbox" data-ref="'+r.id+'" '+((d.refs||[]).includes(r.id)?'checked':'')+'> 이 글 참고하기</label></article>').join('');
   for(const r of list){if(!r.pin)continue;const mark=document.createElement('i');mark.className='peer-pin';mark.style.left=r.pin.x+'%';mark.style.top=r.pin.y+'%';canvas.append(mark)}
   target.querySelectorAll('[data-ref]').forEach(input=>input.onchange=()=>{
      const refs=new Set(d.refs||[]);if(input.checked)refs.add(Number(input.dataset.ref));else refs.delete(Number(input.dataset.ref));d.refs=[...refs];d.done=false;saveLocal();
   });
 }
 groups.forEach((group,i)=>{
   const btn=document.createElement('button');btn.className='spot';btn.textContent=group.rows.length+'명';btn.style.left='clamp(1.4rem,'+group.x+'%,calc(100% - 1.4rem))';btn.style.top='clamp(1rem,'+group.y+'%,calc(100% - 1rem))';btn.setAttribute('aria-label',(i+1)+'번째 위치, 친구 '+group.rows.length+'명의 감상');btn.onclick=()=>{show(group.rows);canvas.querySelectorAll('.spot').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))};canvas.append(btn);
 });
 target.textContent=groups.length?'작품 위의 인원 표시를 눌러 그곳을 본 친구들의 글을 읽어 보세요.':rows.length?'친구들이 위치 표시 없이 남긴 글이에요.':'아직 이 작품에 제출된 친구 글이 없어요. 잠시 뒤 다시 확인해 보세요.';
 if(unmarked.length){const button=document.createElement('button');button.textContent='위치 표시 없는 글 '+unmarked.length+'개';button.onclick=()=>show(unmarked);$('refresh').before(button);button.className='unmarked'}
 }catch(e){target.textContent=e.message}
}
function render(){
 $('enter').hidden=false;
 $('enter').textContent=session.room?'수업 변경':'수업 코드로 입장';
 const a=works[w]; $('app').innerHTML='<p><a href="#home">전시 목록</a> / '+esc(a.mode)+'</p><h2>'+esc(a.name)+'</h2><div class="room"><div class="art"><div class="canvas" id="canvas"><img class="exhibit" src="'+esc(a.image)+'" alt="'+esc(a.alt)+'">'+(d.pin&&step!==4?'<span class="pin" style="left:'+Number(d.pin.x)+'%;top:'+Number(d.pin.y)+'%"></span>':'')+'</div><p class="caption">'+esc(a.artist)+' · '+esc(a.date)+'</p><div class="actions"><button id="zoom" aria-label="작품 확대">확대</button>'+(step===1&&!d.locked?'<button id="pin">'+(d.pin?'위치 다시 고르기':'작품에서 위치 고르기')+'</button>':'')+'</div></div><div><details class="progress" open><summary>감상 순서 · ' + (step+1) + '/6</summary><div class="steps">'+steps.map((s,i)=>'<button data-step="'+i+'" '+(i===step?'aria-current="step"':'')+' '+(i>3&&!d.locked?'disabled':'')+'>'+s+'</button>').join('')+'</div></details><h2>'+steps[step]+'</h2>'+panel()+'<div class="actions"><button id="method">비평 길잡이</button>'+(step<3||step===4||step===3&&d.locked?'<button id="next">다음 단계 →</button>':'')+(step===5&&d.done?'<a class="btn" href="'+(w<2?'#room-'+(w+2):'#home')+'">'+(w<2?'다음 전시실':'전시 목록')+' →</a>':'')+'</div></div></div>';
 $('method').onclick=theory; document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>advance(Number(b.dataset.step)));if($('next'))$('next').onclick=()=>advance(step+1);
 $('zoom').onclick=()=>modal('<img class="exhibit" src="'+esc(a.image)+'" alt="'+esc(a.alt)+'">');
 if($('pin'))$('pin').onclick=()=>{pinMode=true;$('canvas').scrollIntoView({block:'center'})};
 $('canvas').onclick=e=>{if(step>1||d.locked)return;const rect=$('canvas').getBoundingClientRect();if(step===1&&d.openingPin===undefined)d.openingPin=d.pin||null;d.pin={x:100*(e.clientX-rect.left)/rect.width,y:100*(e.clientY-rect.top)/rect.height};if(step===0)d.openingPin={...d.pin};pinMode=false;changed();render()};
 document.querySelectorAll('textarea').forEach(t=>t.oninput=()=>{d[t.id]=t.value;if(t.id==='discovery')d.done=false;changed()});
 document.querySelectorAll('[data-hint]').forEach(h=>h.ontoggle=()=>{if(h.open&&!d.locked){d.hints=[...new Set([...(d.hints||[]),h.dataset.hint])];changed()}});
 if($('refresh'))$('refresh').onclick=loadWall;if(step===4)loadWall();
 if($('submit'))$('submit').onclick=async e=>{if(!d.evidence?.trim()||!d.first?.trim()){status('근거와 조형 단계의 관찰 근거와 첫 비평을 모두 입력하세요.');return}const b=e.currentTarget;b.disabled=true;try{await flush();if(session.room)await api('first',{...params(),draft:payload()});d.locked=true;saveLocal();advance(4)}catch(err){status(err.message)}finally{b.disabled=false}};
 if($('refs')){
 compareNotes();const update=()=>{$('refs').textContent='참고한 친구 글 '+(d.refs||[]).length+'개';$('clearRefs').hidden=!d.refs?.length};update();
 $('clearRefs').onclick=()=>{d.refs=[];d.done=false;$('peerNotes').replaceChildren();saveLocal();update()};
 }
 if($('finish'))$('finish').onclick=async()=>{try{
 if(!d.discovery?.trim())throw Error('다시 본 뒤의 생각을 한 줄 남겨 주세요.');
 if(session.room)await api('discovery',{...params(),text:d.discovery,refs:d.refs||[]});
 d.done=true;saveLocal();render();status('내 비평과 별도로 발견 기록을 저장했습니다.');
 }catch(e){status(e.message)}};

}
function advance(n){
 if((n===2||n===3)&&!d.interpretation?.trim()&&!d.locked){step=1;render();$('interpretation').focus();status('맥락 자료를 읽기 전에 지금의 해석을 짧게 남겨 주세요.');return}
 if(w===0&&step===0&&n===1&&!d.impression?.trim()){status('나의 첫 느낌을 한마디 남겨 보세요.');$('impression').focus();return}const guide=w===0&&step===0&&n===1&&!d.guideSeen;
 step=n;pinMode=false;d.step=n;if(guide)d.guideSeen=true;saveLocal();render();}
async function route(){
 const id=++routeId;if(timer){clearTimeout(timer);if(inRoom)flush();timer=0}inRoom=false;try{await catalog(session.room)}catch(e){status(e.message);return}if(id!==routeId)return;const m=location.hash.match(/^#room-([123])$/);if(!m){home();return}
 inRoom=true;w=Number(m[1])-1;pinMode=false;d=get(cacheKey())||{};step=Math.min(d.step||0,d.locked?5:3);
 if(session.room){try{const state=await api('open',params());if(id!==routeId)return;d={...state.draft,...d,feedback:state.feedback};if(state.first){Object.assign(d,state.draft,{first:state.first,locked:true});d.final??=state.final;d.reason??=state.reason;d.discovery??=state.discovery;d.refs??=JSON.parse(state.sources||'[]').map(peer=>peer.id);d.done=!!d.discovery&&!!(d.done??state.discovery)}else{d.locked=false;step=Math.min(step,3)}}catch(e){if(id!==routeId)return;status(e.message)}}
 const introKey='gaze.intro.'+(session.room||'solo');const draw=()=>{render();if(!get(introKey)){theory();localStorage.setItem(introKey,'true')}};if(document.startViewTransition&&document.querySelector('.hero')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){document.startViewTransition(draw)}else draw();
}
$('enter').onclick=()=>{modal('<h2>수업 연결</h2><p>교사가 안내한 수업 코드를 입력하세요. 개인 관람과 수업 기록은 따로 보관합니다.</p><form id="roomForm"><label for="code">수업 코드</label><input id="code" required><button>연결</button></form><p id="notice"></p>');$('roomForm').onsubmit=async e=>{e.preventDefault();try{await flush();const room=$('code').value.trim().toUpperCase(),token=get('gaze.token.'+room)||newStudentToken();await api('open',{room,token,work:w+1});session={room,token};localStorage.setItem('gaze.token.'+room,JSON.stringify(token));localStorage.setItem('gaze.room',JSON.stringify(session));$('dialog').close();if(location.hash!=='#home')location.hash='home';else await route();status('수업에 연결했습니다.')}catch(err){$('notice').textContent=err.message}}};
function teacher(){
 modal('<h2>교사 공간</h2><label for="key">교사 열쇠</label><input id="key" type="password"><label for="code">수업 코드</label><input id="code"><div class="actions"><button id="newRoom">수업 만들기</button><button id="edit">작품·질문 편집</button><button id="list">기록 열람</button></div><p id="notice"></p><div id="records"></div>');$('key').value=teacherKey;$('code').value=teacherRoom;
 const auth=()=>({key:teacherKey=$('key').value,room:teacherRoom=$('code').value.trim().toUpperCase()});
 $('edit').onclick=()=>editExhibition(auth());
 $('newRoom').onclick=async()=>{try{const r=await api('teacher/create',auth());$('code').value=teacherRoom=r.room;$('notice').textContent='학생에게 수업 코드 '+r.room+'를 알려주세요.'}catch(e){$('notice').textContent=e.message}};
 $('list').onclick=async()=>{try{const credentials=auth();const overrides=await api('catalog',credentials);const teacherWorks=initialWorks.map((a,i)=>({...a,...overrides.find(r=>r.work===i+1)}));const rows=await api('teacher/list',credentials);$('records').innerHTML='<button id="csv">수업 전체 CSV</button>'+(rows.length?'':'<p>아직 활동 기록이 없습니다.</p>')+rows.map(r=>'<article><strong>'+esc(r.alias)+' · '+esc(teacherWorks[r.work-1].name)+'</strong><p>열람한 질문 · '+esc((JSON.parse(r.draft).hints||[]).join(' / '))+'</p><p>맥락 전 해석 · '+esc(JSON.parse(r.draft).interpretation)+'</p><p>첫 글 · '+esc(r.first||'작성 중')+'</p><p>참고한 친구 글 · '+esc(JSON.parse(r.sources||'[]').map(p=>p.first).join(' / '))+'</p><p>다시 보고 발견한 점 · '+esc(r.discovery||'작성 중')+'</p>'+ (r.final?'<p>이전 활동의 수정본 · '+esc(r.final)+'</p>':'')+'<label>교사 질문<textarea id="q'+r.id+'">'+esc(r.feedback)+'</textarea></label><label><input style="width:auto" type="checkbox" id="hide'+r.id+'" '+(r.hidden?'checked':'')+'> 감상 벽에서 숨기기</label><button data-send="'+r.id+'">반영</button></article>').join('');
 document.querySelectorAll('[data-send]').forEach(b=>b.onclick=async()=>{try{const id=b.dataset.send;await api('teacher/respond',{...auth(),id,feedback:$('q'+id).value,hidden:$('hide'+id).checked});$('notice').textContent='반영했습니다.'}catch(e){$('notice').textContent=e.message}});
 $('csv').onclick=()=>{const lines=[['참여코드','작품','첫 느낌','관찰','이전 분석','맥락 전 해석','맥락','판단','열람한 도움','첫 비평','최종 비평','수정·유지 이유(이전 활동)','교사 질문','내 표시 위치','참고한 글·위치','다시 보고 발견한 점'],...rows.map(r=>{const v=JSON.parse(r.draft);return [r.alias,teacherWorks[r.work-1].name,v.impression,v.evidence,v.analysis,v.interpretation,v.context,v.judgment,(v.hints||[]).join(' / '),r.first,r.final,r.reason,r.feedback,JSON.stringify(v.pin||null),r.sources,r.discovery]})];const cell=v=>{let s=String(v??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.map(l=>l.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='전시실-'+teacherRoom+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)};
 }catch(e){$('notice').textContent=e.message}};
}
$('teacher').onclick=teacher;window.addEventListener('hashchange',route);route();


async function editExhibition(credentials){
 const records=$('records'),notice=$('notice');
 try{
   await api('teacher/list',credentials);
   const overrides=await api('catalog',credentials);
   const entries=initialWorks.map((entry,i)=>({...entry,...overrides.find(row=>row.work===i+1)}));
   records.innerHTML='<h3>전시실 편집</h3><label for="slot">작품 선택</label><select id="slot">'+entries.map((a,i)=>'<option value="'+i+'">'+(i+1)+' · '+esc(a.name)+'</option>').join('')+'</select><form id="artForm"></form>';
   const form=$('artForm');
   function draw(){
     const index=Number($('slot').value),entry=entries[index];
     const fields=[['name','작품명'],['artist','작가'],['date','제작 시기'],['image','작품 이미지 주소 (HTTPS)'],['alt','그림을 볼 수 없을 때 읽는 설명'],['source','작품 출처 주소 (HTTPS)'],['ctx','맥락 자료'],['example','조형 분석 예시 (선택)']];
     form.innerHTML=fields.map(([k,title])=>'<label for="edit-'+k+'">'+title+'</label><textarea id="edit-'+k+'" rows="'+(k==='ctx'?3:1)+'">'+esc(entry[k])+'</textarea>').join('')+'<h3>단계별 질문</h3><p>보조 질문은 한 줄에 하나씩 ‘버튼 이름 | 질문 내용’으로 작성하세요.</p>'+steps.map((step,i)=>{
       const question=entry.questions.split('\n')[i]||'';
       const helps=entry.helpers.split('\n').map(row=>row.split('|').map(x=>x.trim())).filter(parts=>Number(parts[0])===i+1).map(parts=>parts.slice(1).join(' | ')).join('\n');
       return '<details><summary>'+step+'</summary><label for="main'+i+'">중심 질문</label><textarea id="main'+i+'">'+esc(question)+'</textarea><label for="aux'+i+'">보조 질문</label><textarea id="aux'+i+'">'+esc(helps)+'</textarea></details>';
     }).join('')+'<button class="primary">이 전시실 저장</button><p id="editResult" role="status"></p>';
     form.onsubmit=async e=>{
       e.preventDefault();
       try{
         const values=Object.fromEntries(fields.map(([k])=>[k,$('edit-'+k).value.trim()]));
         values.questions=steps.map((_,i)=>$('main'+i).value.trim().replace(/\s+/g,' ')).join('\n');
         values.helpers=steps.flatMap((_,i)=>$('aux'+i).value.split('\n').map(x=>x.trim()).filter(Boolean).map(line=>{
           if(line.split('|').length!==2||line.split('|').some(part=>!part.trim()))throw Error('보조 질문의 버튼 이름과 질문을 | 기호로 구분하세요.');
           return (i+1)+' | '+line;
         })).join('\n');
         await api('teacher/edit',{...credentials,work:index+1,entry:values});
         Object.assign(entry,values);$('slot').options[index].textContent=(index+1)+' · '+entry.name;
         if(credentials.room===session.room){catalogRoom=null;await catalog(session.room);if(!wValid())home()}
         $('editResult').textContent='이 수업에 저장했습니다.';
       }catch(err){$('editResult').textContent=err.message}
     };
   }
   $('slot').onchange=draw;draw();notice.textContent='';
 }catch(e){notice.textContent=e.message}
}
