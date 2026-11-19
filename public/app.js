const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const originals=[
 {id:45434,name:'가나가와 해변의 높은 파도 아래',artist:'가쓰시카 호쿠사이',date:'약 1830–32년',alt:'거대한 파도가 배 위로 솟고 뒤로 후지산이 작게 보인다.',mode:'질문을 따라 읽기',ctx:'후지산을 여러 장소에서 바라본 목판화 연작의 한 장입니다. 제목의 대상인 산이 화면에서 차지하는 크기를 앞쪽 파도와 견주어 보세요.',q:'파도 끝의 곡선과 배의 방향을 따라 눈을 움직여 보세요. 서로 만나는 방향인가요? 그 관계가 장면의 움직임에 어떤 영향을 주나요?',example:'예를 들어 “산이 작다”는 관찰입니다. “앞의 파도와 멀리 있는 산의 크기 차이가 파도를 더 가까이 느끼게 한다”는 관계와 효과를 설명한 문장입니다. 다른 부분에서 자신의 근거를 찾아도 좋습니다.'},
 {id:437984,name:'요람을 흔드는 여인',artist:'빈센트 반 고흐',date:'1889년',alt:'꽃무늬 배경 앞에 앉은 여인이 두 손으로 줄을 잡고 있다.',mode:'필요한 도움 고르기',ctx:'작품의 원제 La Berceuse는 요람을 흔드는 사람을 가리킵니다. 제목을 알고 나서 손과 줄이 어떻게 읽히는지 살펴보세요.',q:'배경의 반복되는 무늬와 인물 옷의 넓은 색면을 비교해 보세요. 어디에서 시선이 멈추나요?'},
 {id:435882,name:'사과와 앵초 화분이 있는 정물',artist:'폴 세잔',date:'약 1890년',alt:'탁자 위 사과들과 앵초 화분을 그린 정물화.',mode:'스스로 비평 구성하기',ctx:'사람과 사건이 등장하지 않는 정물화입니다. 제목은 사과와 화분을 함께 언급합니다. 화면에서 둘의 비중도 같다고 느껴지나요?'}
];
const prompts=['처음 눈길이 머문 곳은 어디였나요? 어떤 느낌이 들었나요?','어떤 부분이 그 느낌을 만들었나요? 보이는 단서와 그 효과를 함께 써 보세요.','맥락을 읽은 지금, 내 해석을 유지하거나 바꾸게 된 근거는 무엇인가요?','나는 이 작품을 어떻게 보나요? 가장 설득력 있는 근거와 표현에 대한 판단을 한 편의 비평으로 써 보세요.','친구는 어디에서 어떤 근거를 찾았나요?','다른 시선을 살펴본 뒤 내 비평을 어떻게 쓰고 싶나요?'];
const initialWorks=originals.map((a,i)=>({...a,image:'art/'+a.id+'.jpg',source:'https://www.metmuseum.org/art/collection/search/'+a.id,questions:prompts.join('\n'),helpers:[
 '2 | 크기 비교하기 | 앞쪽 파도와 멀리 있는 산의 크기를 비교해 보세요.\n2 | 선 따라가기 | '+originals[0].q,
 '2 | 색과 무늬 | '+originals[1].q+'\n2 | 시선의 방향 | 손에서 줄을 따라갈 때 눈은 어디로 향하나요?',
 '2 | 관점 고르기 | 화면에서 스스로 설명하고 싶은 관계 하나를 고르세요.'
 ][i],example:a.example||''}));
let works=initialWorks.slice(),catalogRoom='';
async function catalog(room){
 if(room===catalogRoom)return;
 const rows=room?await api('catalog',{room}):[];
 works=initialWorks.map((a,i)=>({...a,...rows.find(r=>r.work===i+1)}));catalogRoom=room;
}
const question=()=>works[w].questions.split('\n')[step];
function helpers(a){
 return a.helpers.split('\n').map(l=>l.split('|').map(v=>v.trim())).filter(([n,t,q])=>Number(n)===step+1&&t&&q).map(([,t,q])=>'<details data-hint="'+esc(t)+'"><summary>'+esc(t)+'</summary><p>'+esc(q)+'</p></details>').join('');
}
const steps=['첫 대면','근거와 조형','맥락과 해석','첫 비평','다른 시선','다시 쓰기'];
const status=t=>$('status').textContent=t;
const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
let inRoom=false; let session=get('gaze.room')||{room:'',token:''}, w=0, step=0, d={}, pinMode=false, timer, pending=Promise.resolve(),routeId=0,teacherKey='',teacherRoom='';
const cacheKey=()=>['gaze',session.room||'solo',w].join('.');
const saveLocal=()=>{try{localStorage.setItem(cacheKey(),JSON.stringify(d));return true}catch{status('이 기기에 저장할 수 없습니다. 입력한 글을 복사해 두세요.');return false}};
async function api(action,body){const r=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});let value;try{value=await r.json()}catch{throw Error('수업 서버에 연결하지 못했습니다.')}if(!r.ok)throw Error(value.error||'저장하지 못했습니다.');return value}
const params=()=>({...session,work:w+1});
const payload=()=>Object.fromEntries(['impression','evidence','analysis','interpretation','context','judgment','first','pin','hints'].map(k=>[k,d[k]]));
function flush(){
 clearTimeout(timer);
 if(!session.room||d.locked||!inRoom)return pending;timer=0;
 const body={...params(),draft:payload()}, key=cacheKey();
 pending=pending.catch(()=>{}).then(()=>api('draft',body)).then(()=>{if(key===cacheKey())status('수업에 자동 저장됨')}).catch(e=>{if(key===cacheKey())status(e.message+' 이 기기에 남은 글은 다시 연결해 저장할 수 있습니다.');});
 return pending;
}
function wValid(){return /^#room-[123]$/.test(location.hash)}
function changed(){if(saveLocal())status(session.room?'저장 대기 중':'이 기기에 저장됨 · 개인 관람');clearTimeout(timer);if(!d.locked&&session.room)timer=setTimeout(()=>{timer=0;flush()},550)}
function field(k,title,rows=3){return '<label for="'+k+'">'+title+'</label><textarea id="'+k+'" rows="'+rows+'" maxlength="3500" '+(d.locked&&!['final','reason'].includes(k)?'readonly':'')+'>'+esc(d[k])+'</textarea>'}
function modal(html){$('box').innerHTML=html;if(!$('dialog').open)$('dialog').showModal()}
$('close').onclick=()=>$('dialog').close();
function home(){
 $('enter').hidden=true;
 const a=works[0];
 $('app').innerHTML='<section class="hero"><div><small class="subject">중학교 미술 · 감상과 비평</small><h1>시선의<br>미술관</h1><p>한 작품 앞에 머물며, 내 시선이 닿은 이유를 찾아보세요.</p><div class="actions"><button id="classEntry" class="primary">'+(session.room?'수업 이어가기':'수업 코드로 입장')+'</button><button id="solo">자유 관람</button></div></div><figure><img class="exhibit" src="'+esc(a.image)+'" alt="'+esc(a.alt)+'"><figcaption>'+esc(a.name)+' · '+esc(a.artist)+'</figcaption></figure></section><h2>전시 안내</h2><section class="directory">'+works.map((art,i)=>{
   const label='<small>'+esc(art.mode)+'</small><strong>'+esc(art.name)+'</strong>';
   if(session.room)return '<a href="#room-'+(i+1)+'">'+label+'<span aria-hidden="true">→</span></a>';
   return '<div class="exhibition-note">'+label+'</div>';
 }).join('')+'</section>';
 $('classEntry').onclick=()=>session.room?location.hash='room-1':$('enter').click();
 $('solo').onclick=async()=>{session={room:'',token:''};localStorage.removeItem('gaze.room');await catalog('');location.hash='room-1'};
}
function theory(){modal('<h2>내 첫 느낌은 어떻게 비평이 될까?</h2><p>앤더슨의 미술비평 모형</p><blockquote>나의 첫 느낌 · '+esc(d.impression||'아직 기록하지 않았어요.')+'</blockquote><ol><li><b>반응</b> · 처음 무엇을 느꼈나요?</li><li><b>지각적 분석</b> · 어느 부분의 색·선·크기가 그렇게 보이게 했나요?</li><li><b>개인적 해석</b> · 이 단서들은 나에게 어떤 의미인가요?</li><li><b>맥락 탐구</b> · 작품의 배경을 알면 어떤 부분이 다시 보이나요?</li><li><b>종합</b> · 내 해석과 판단을 어떤 근거로 설명할 수 있나요?</li></ol><p>이후 친구의 글을 읽고 내 글을 다시 쓰는 활동으로 이어집니다.</p><a href="https://doi.org/10.1080/00393541.1988.11650699" target="_blank" rel="noopener">Tom Anderson, 1988 · 원문</a><p><button id="continue">작품으로 돌아가기</button></p>');$('continue').onclick=()=>$('dialog').close()}
function panel(){
 const a=works[w], q=esc(question()),help=helpers(a);
 if(step===0)return field('impression',q)+help;
 if(step===1)return (d.impression?'<p class="recall">내 첫 느낌 · '+esc(d.impression)+'</p>':'')+field('evidence',q)+help+(a.example?'<details data-hint="관찰에서 분석으로"><summary>관찰에서 분석으로 · 예시</summary><p>'+esc(a.example)+'</p></details>':'')+(d.analysis?'<p>이전에 쓴 분석 · '+esc(d.analysis)+'</p>':'')+field('interpretation','지금까지의 단서를 연결하면, 나에게 이 작품은 어떤 의미인가요?');
 if(step===2)return '<p class="recall">맥락을 읽기 전 내 해석 · '+esc(d.interpretation||'기록 없음')+'</p><details data-hint="맥락 자료"><summary>작품의 맥락 읽기</summary><p>'+esc(a.ctx)+'</p><a target="_blank" rel="noopener" href="'+esc(a.source)+'">작품 출처 ↗</a></details>'+field('context',q)+help;
 if(step===3)return '<details><summary>내 감상 메모 펼치기</summary><p class="preserve">'+esc([d.impression,d.evidence,d.analysis,d.interpretation,d.context,d.judgment].filter(Boolean).join('\n'))+'</p></details>'+field('first',q,6)+help+(d.locked?'<p>첫 비평을 보존했습니다.</p>':'<button class="primary" id="submit">첫 비평 확정하기</button>');
 if(step===4)return '<p>'+q+'</p>'+help+'<details><summary>내 첫 비평과 나란히 읽기</summary><p class="preserve">'+esc(d.first)+'</p></details><div id="wall" class="wall"></div>'+(session.room?'<button id="refresh">새 감상 확인</button>':'<p>자유 관람 중입니다. 수업 코드로 연결하면 친구들의 감상을 읽을 수 있습니다.</p>');
 return '<details><summary>내 첫 비평</summary><p class="preserve">'+esc(d.first)+'</p></details>'+(d.feedback?'<blockquote>교사의 질문 · '+esc(d.feedback)+'</blockquote>':'')+field('final',q,5)+help+field('reason','어떤 근거로 내 해석을 유지하거나 수정했나요?')+'<button class="primary" id="finish">최종 비평 저장</button>';
}
async function loadWall(){if(!session.room||!$('wall'))return;const target=$('wall');try{const rows=await api('wall',params());target.innerHTML=rows.length?rows.map((r,i)=>'<article><strong>시선 '+(i+1)+'</strong><p>'+esc(r.evidence)+'</p>'+esc(r.first)+'</article>').join(''):'<article><strong>이 작품의 첫 관람객이에요.</strong><p>기다리는 동안 내 근거를 다시 읽어 보세요. 친구의 제출이 끝나면 아래 버튼으로 새 감상을 확인할 수 있어요.</p></article>'}catch(e){target.textContent=e.message}}
function render(){
 $('enter').hidden=false;
 $('enter').textContent=session.room?'수업 변경':'수업 코드로 입장';
 const a=works[w]; $('app').innerHTML='<p><a href="#home">전시 목록</a> / '+esc(a.mode)+'</p><h2>'+esc(a.name)+'</h2><div class="room"><div class="art"><div class="canvas" id="canvas"><img class="exhibit" src="'+esc(a.image)+'" alt="'+esc(a.alt)+'">'+(d.pin?'<span class="pin" style="left:'+Number(d.pin.x)+'%;top:'+Number(d.pin.y)+'%"></span>':'')+'</div><p class="caption">'+esc(a.artist)+' · '+esc(a.date)+'</p><div class="actions"><button id="zoom" aria-label="작품 확대">확대</button>'+(step===1&&!d.locked?'<button id="pin">'+(pinMode?'표시할 위치를 누르세요':'근거 위치 표시')+'</button>':'')+'</div></div><div><details class="progress"><summary>감상 순서 · ' + (step+1) + '/6</summary><div class="steps">'+steps.map((s,i)=>'<button data-step="'+i+'" '+(i===step?'aria-current="step"':'')+' '+(i>3&&!d.locked?'disabled':'')+'>'+s+'</button>').join('')+'</div></details><h2>'+steps[step]+'</h2>'+panel()+'<div class="actions"><button id="method">비평 길잡이</button>'+(step<3||step===4||step===3&&d.locked?'<button id="next">다음 단계 →</button>':'')+(step===5&&d.done?'<a class="btn" href="'+(w<2?'#room-'+(w+2):'#home')+'">'+(w<2?'다음 전시실':'전시 목록')+' →</a>':'')+'</div></div></div>';
 $('method').onclick=theory; document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>advance(Number(b.dataset.step)));if($('next'))$('next').onclick=()=>advance(step+1);
 $('zoom').onclick=()=>modal('<img class="exhibit" src="'+esc(a.image)+'" alt="'+esc(a.alt)+'">');
 if($('pin'))$('pin').onclick=()=>{pinMode=!pinMode;render()};
 $('canvas').onclick=e=>{if(!pinMode)return;const rect=$('canvas').getBoundingClientRect();d.pin={x:100*(e.clientX-rect.left)/rect.width,y:100*(e.clientY-rect.top)/rect.height};pinMode=false;changed();render()};
 document.querySelectorAll('textarea').forEach(t=>t.oninput=()=>{d[t.id]=t.value;if(t.id==='final'||t.id==='reason')d.done=false;changed()});
 document.querySelectorAll('[data-hint]').forEach(h=>h.ontoggle=()=>{if(h.open&&!d.locked){d.hints=[...new Set([...(d.hints||[]),h.dataset.hint])];changed()}});
 if($('refresh'))$('refresh').onclick=loadWall;if(step===4)loadWall();
 if($('submit'))$('submit').onclick=async e=>{if(!d.evidence?.trim()||!d.first?.trim()){status('근거와 조형 단계의 관찰 근거와 첫 비평을 모두 입력하세요.');return}const b=e.currentTarget;b.disabled=true;try{await flush();if(session.room)await api('first',{...params(),draft:payload()});d.locked=true;saveLocal();advance(4)}catch(err){status(err.message)}finally{b.disabled=false}};
 if($('finish'))$('finish').onclick=async()=>{try{if(!d.final?.trim()||!d.reason?.trim())throw Error('최종 글과 이유를 함께 작성하세요.');if(session.room)await api('final',{...params(),final:d.final,reason:d.reason});d.done=true;saveLocal();render();status('최종 비평을 저장했습니다.')}catch(e){status(e.message)}};
}
function advance(n){
 if((n===2||n===3)&&!d.interpretation?.trim()&&!d.locked){step=1;render();$('interpretation').focus();status('맥락 자료를 읽기 전에 지금의 해석을 짧게 남겨 주세요.');return}
 if(w===0&&step===0&&n===1&&!d.impression?.trim()){status('나의 첫 느낌을 한마디 남겨 보세요.');$('impression').focus();return}const guide=w===0&&step===0&&n===1&&!d.guideSeen;
 step=n;pinMode=false;d.step=n;if(guide)d.guideSeen=true;saveLocal();render();if(guide)theory()}
async function route(){
 const id=++routeId;if(timer){clearTimeout(timer);if(inRoom)flush();timer=0}inRoom=false;try{await catalog(session.room)}catch(e){status(e.message);return}if(id!==routeId)return;const m=location.hash.match(/^#room-([123])$/);if(!m){home();return}
 inRoom=true;w=Number(m[1])-1;pinMode=false;d=get(cacheKey())||{};step=Math.min(d.step||0,d.locked?5:3);
 if(session.room){try{const state=await api('open',params());if(id!==routeId)return;d={...state.draft,...d,feedback:state.feedback};if(state.first){Object.assign(d,state.draft,{first:state.first,locked:true});d.final??=state.final;d.reason??=state.reason;d.done??=!!state.final}else{d.locked=false;step=Math.min(step,3)}}catch(e){if(id!==routeId)return;status(e.message)}}
 if(document.startViewTransition&&document.querySelector('.hero')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){document.startViewTransition(render)}else render();
}
$('enter').onclick=()=>{modal('<h2>수업 연결</h2><p>교사가 안내한 수업 코드를 입력하세요. 개인 관람과 수업 기록은 따로 보관합니다.</p><form id="roomForm"><label for="code">수업 코드</label><input id="code" required><button>연결</button></form><p id="notice"></p>');$('roomForm').onsubmit=async e=>{e.preventDefault();try{await flush();const room=$('code').value.trim().toUpperCase(),token=get('gaze.token.'+room)||crypto.randomUUID();await api('open',{room,token,work:w+1});session={room,token};localStorage.setItem('gaze.token.'+room,JSON.stringify(token));localStorage.setItem('gaze.room',JSON.stringify(session));$('dialog').close();if(location.hash!=='#home')location.hash='home';else await route();status('수업에 연결했습니다.')}catch(err){$('notice').textContent=err.message}}};
function teacher(){
 modal('<h2>교사 공간</h2><label for="key">교사 열쇠</label><input id="key" type="password"><label for="code">수업 코드</label><input id="code"><div class="actions"><button id="newRoom">수업 만들기</button><button id="edit">작품·질문 편집</button><button id="list">기록 열람</button></div><p id="notice"></p><div id="records"></div>');$('key').value=teacherKey;$('code').value=teacherRoom;
 const auth=()=>({key:teacherKey=$('key').value,room:teacherRoom=$('code').value.trim().toUpperCase()});
 $('edit').onclick=()=>editExhibition(auth());
 $('newRoom').onclick=async()=>{try{const r=await api('teacher/create',auth());$('code').value=teacherRoom=r.room;$('notice').textContent='학생에게 수업 코드 '+r.room+'를 알려주세요.'}catch(e){$('notice').textContent=e.message}};
 $('list').onclick=async()=>{try{const credentials=auth();const overrides=await api('catalog',credentials);const teacherWorks=initialWorks.map((a,i)=>({...a,...overrides.find(r=>r.work===i+1)}));const rows=await api('teacher/list',credentials);$('records').innerHTML='<button id="csv">수업 전체 CSV</button>'+(rows.length?'':'<p>아직 활동 기록이 없습니다.</p>')+rows.map(r=>'<article><strong>'+esc(r.alias)+' · '+esc(teacherWorks[r.work-1].name)+'</strong><p>열람한 질문 · '+esc((JSON.parse(r.draft).hints||[]).join(' / '))+'</p><p>맥락 전 해석 · '+esc(JSON.parse(r.draft).interpretation)+'</p><p>첫 글 · '+esc(r.first||'작성 중')+'</p><p>최종 글 · '+esc(r.final||'작성 중')+'</p><p>이유 · '+esc(r.reason)+'</p><label>교사 질문<textarea id="q'+r.id+'">'+esc(r.feedback)+'</textarea></label><label><input style="width:auto" type="checkbox" id="hide'+r.id+'" '+(r.hidden?'checked':'')+'> 감상 벽에서 숨기기</label><button data-send="'+r.id+'">반영</button></article>').join('');
 document.querySelectorAll('[data-send]').forEach(b=>b.onclick=async()=>{try{const id=b.dataset.send;await api('teacher/respond',{...auth(),id,feedback:$('q'+id).value,hidden:$('hide'+id).checked});$('notice').textContent='반영했습니다.'}catch(e){$('notice').textContent=e.message}});
 $('csv').onclick=()=>{const lines=[['참여코드','작품','첫 느낌','관찰','이전 분석','맥락 전 해석','맥락','판단','열람한 도움','첫 비평','최종 비평','수정·유지 이유','교사 질문'],...rows.map(r=>{const v=JSON.parse(r.draft);return [r.alias,teacherWorks[r.work-1].name,v.impression,v.evidence,v.analysis,v.interpretation,v.context,v.judgment,(v.hints||[]).join(' / '),r.first,r.final,r.reason,r.feedback]})];const cell=v=>{let s=String(v??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.map(l=>l.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='전시실-'+teacherRoom+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)};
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
