const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const works=[
 {id:45434,name:'가나가와 앞바다의 큰 파도',artist:'가쓰시카 호쿠사이',date:'약 1830–32년',alt:'거대한 파도가 배 위로 솟고 뒤로 후지산이 작게 보인다.',mode:'질문을 따라 읽기',ctx:'후지산을 여러 장소에서 바라본 목판화 연작의 한 장입니다. 제목의 대상인 산이 화면에서 차지하는 크기를 앞쪽 파도와 견주어 보세요.',q:'파도 끝의 곡선과 배의 방향을 따라 눈을 움직여 보세요. 서로 만나는 방향인가요? 그 관계가 장면의 움직임에 어떤 영향을 주나요?',example:'예를 들어 “산이 작다”는 관찰입니다. “앞의 파도와 멀리 있는 산의 크기 차이가 파도를 더 가까이 느끼게 한다”는 관계와 효과를 설명한 문장입니다. 다른 부분에서 자신의 근거를 찾아도 좋습니다.'},
 {id:437984,name:'요람을 흔드는 여인',artist:'빈센트 반 고흐',date:'1889년',alt:'꽃무늬 배경 앞에 앉은 여인이 두 손으로 줄을 잡고 있다.',mode:'필요한 도움 고르기',ctx:'작품의 원제 La Berceuse는 요람을 흔드는 사람을 가리킵니다. 제목을 알고 나서 손과 줄이 어떻게 읽히는지 살펴보세요.',q:'배경의 반복되는 무늬와 인물 옷의 넓은 색면을 비교해 보세요. 어디에서 시선이 멈추나요?'},
 {id:435882,name:'사과와 앵초 화분이 있는 정물',artist:'폴 세잔',date:'약 1890년',alt:'탁자 위 사과들과 앵초 화분을 그린 정물화.',mode:'스스로 비평 구성하기',ctx:'사람과 사건이 등장하지 않는 정물화입니다. 제목은 사과와 화분을 함께 언급합니다. 화면에서 둘의 비중도 같다고 느껴지나요?'}
];
const steps=['첫 대면','근거와 조형','맥락과 판단','첫 비평','다른 시선','다시 쓰기'];
const status=t=>$('status').textContent=t;
const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
let inRoom=false; let session=get('gaze.room')||{room:'',token:''}, w=0, step=0, d={}, pinMode=false, timer, pending=Promise.resolve(),routeId=0,teacherKey='',teacherRoom='';
const cacheKey=()=>['gaze',session.room||'solo',w].join('.');
const saveLocal=()=>{try{localStorage.setItem(cacheKey(),JSON.stringify(d));return true}catch{status('이 기기에 저장할 수 없습니다. 입력한 글을 복사해 두세요.');return false}};
async function api(action,body){const r=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});let value;try{value=await r.json()}catch{throw Error('수업 서버에 연결하지 못했습니다.')}if(!r.ok)throw Error(value.error||'저장하지 못했습니다.');return value}
const params=()=>({...session,work:w+1});
const payload=()=>Object.fromEntries(['impression','evidence','analysis','context','judgment','first','pin','hints'].map(k=>[k,d[k]]));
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
function home(){const a=works[0];$('app').innerHTML='<section class="hero"><div><h1>시선의<br>미술관</h1><p>같은 화면에서도 눈길이 머무는 곳은 다릅니다. 세 작품을 지나며 나의 시선이 한 편의 비평이 되는 과정을 경험하세요.</p><a class="btn primary" href="#room-1">첫 전시실 들어가기</a></div><img src="art/'+a.id+'.jpg" alt="'+a.alt+'"></section><h2>세 개의 전시실</h2><section class="cards">'+works.map((a,i)=>'<a class="card" href="#room-'+(i+1)+'"><img src="art/'+a.id+'.jpg" alt="'+a.alt+'"><div><small>'+a.mode+'</small><h3>'+a.name+'</h3><p>'+a.artist+'</p></div></a>').join('')+'</section><footer>작품 이미지 · The Metropolitan Museum of Art, Open Access</footer>'}
function panel(){
 const a=works[w];
 if(step===0)return '<p>처음 눈에 들어온 것을 천천히 바라보세요.</p>'+field('impression','지금 떠오르는 느낌이나 기억은 무엇인가요?');
 if(step===1){
 let guide=w===0?'<p class="hint">'+a.q+'</p><details><summary>관찰에서 분석으로 · 예시</summary>'+a.example+'</details>':w===1?['색과 무늬','시선의 방향'].map((s,i)=>'<details data-hint="'+s+'"><summary>'+s+' 도움말</summary>'+(i?'손에서 시작해 줄을 따라가 보세요. 시선이 화면 안에 머무나요, 밖으로 향하나요?':a.q)+'</details>').join(''):'<p>분석하고 싶은 부분과 관점을 직접 정하세요.</p>';
 return guide+field('evidence','내가 선택한 부분에서 실제로 보이는 것은?')+field('analysis',w===2?'그 부분을 어떻게 분석했나요?':'두 조형 요소의 관계와 그 효과는?');
 }
 if(step===2)return '<details data-hint="맥락 자료"><summary>작품의 맥락 읽기</summary><p>'+a.ctx+'</p><a target="_blank" rel="noopener" href="https://www.metmuseum.org/art/collection/search/'+a.id+'">소장처 작품 기록 ↗</a></details>'+field('context','화면의 어느 부분과 맥락을 연결했나요?')+field('judgment','어떤 표현이 효과적이라고 판단하나요? 기준과 이유를 써 보세요.');
 if(step===3)return '<details><summary>내 관찰과 분석 다시 보기</summary><p class="preserve">'+esc([d.impression,d.evidence,d.analysis,d.context,d.judgment].filter(Boolean).join('\n'))+'</p></details>'+field('first','관찰과 판단을 연결해 첫 비평을 써 보세요.',6)+(d.locked?'<p>첫 비평을 보존했습니다.</p>':'<button class="primary" id="submit">첫 비평 확정하기</button>');
 if(step===4)return '<details><summary>내 첫 비평과 나란히 읽기</summary><p class="preserve">'+esc(d.first)+'</p></details><p>같은 작품에서 다른 사람이 고른 근거를 읽어 보세요.</p><div id="wall" class="wall"></div>'+(session.room?'<button id="refresh">새 감상 확인</button>':'<p>개인 관람 중입니다. 학급 감상은 수업 코드로 연결하면 볼 수 있습니다.</p>');
 return '<details open><summary>내 첫 비평</summary><p class="preserve">'+esc(d.first)+'</p></details>'+(d.feedback?'<blockquote>교사의 질문 · '+esc(d.feedback)+'</blockquote>':'')+field('final','유지하거나 다듬은 나의 비평',5)+field('reason','어떤 근거나 다른 시선을 고려했나요? 내 해석을 유지한 이유도 좋습니다.')+'<button class="primary" id="finish">최종 비평 저장</button>';
}
async function loadWall(){if(!session.room||!$('wall'))return;const target=$('wall');try{const rows=await api('wall',params());target.innerHTML=rows.length?rows.map((r,i)=>'<article><strong>시선 '+(i+1)+'</strong><p>'+esc(r.evidence)+'</p>'+esc(r.first)+'</article>').join(''):'<article><strong>이 작품의 첫 관람객이에요.</strong><p>기다리는 동안 내 근거를 다시 읽어 보세요. 친구의 제출이 끝나면 아래 버튼으로 새 감상을 확인할 수 있어요.</p></article>'}catch(e){target.textContent=e.message}}
function render(){
 const a=works[w]; $('app').innerHTML='<p><a href="#home">전시 목록</a> / '+a.mode+'</p><h2>'+a.name+'</h2><div class="room"><div class="art"><div class="canvas" id="canvas"><img src="art/'+a.id+'.jpg" alt="'+a.alt+'">'+(d.pin?'<span class="pin" style="left:'+Number(d.pin.x)+'%;top:'+Number(d.pin.y)+'%"></span>':'')+'</div><p class="caption">'+a.artist+' · '+a.date+' · The Met</p><div class="actions"><button id="zoom">작품 확대</button>'+(step===1&&!d.locked?'<button id="pin">'+(pinMode?'표시할 위치를 누르세요':'근거 위치 표시')+'</button>':'')+'</div></div><div><div class="steps">'+steps.map((s,i)=>'<button data-step="'+i+'" '+(i===step?'aria-current="step"':'')+' '+(i>3&&!d.locked?'disabled':'')+'>'+s+'</button>').join('')+'</div><h2>'+steps[step]+'</h2>'+panel()+'<div class="actions">'+(step<3||step===4||step===3&&d.locked?'<button id="next">다음 단계 →</button>':'')+(step===5&&d.done?'<a class="btn" href="'+(w<2?'#room-'+(w+2):'#home')+'">'+(w<2?'다음 전시실':'전시 목록')+' →</a>':'')+'</div></div></div>';
 document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>advance(Number(b.dataset.step)));if($('next'))$('next').onclick=()=>advance(step+1);
 $('zoom').onclick=()=>modal('<img src="art/'+a.id+'.jpg" alt="'+a.alt+'">');
 if($('pin'))$('pin').onclick=()=>{pinMode=!pinMode;render()};
 $('canvas').onclick=e=>{if(!pinMode)return;const rect=$('canvas').getBoundingClientRect();d.pin={x:100*(e.clientX-rect.left)/rect.width,y:100*(e.clientY-rect.top)/rect.height};pinMode=false;changed();render()};
 document.querySelectorAll('textarea').forEach(t=>t.oninput=()=>{d[t.id]=t.value;if(t.id==='final'||t.id==='reason')d.done=false;changed()});
 document.querySelectorAll('[data-hint]').forEach(h=>h.ontoggle=()=>{if(h.open&&!d.locked){d.hints=[...new Set([...(d.hints||[]),h.dataset.hint])];changed()}});
 if($('refresh'))$('refresh').onclick=loadWall;if(step===4)loadWall();
 if($('submit'))$('submit').onclick=async e=>{if(!d.evidence?.trim()||!d.first?.trim()){status('근거와 조형 단계의 관찰 근거와 첫 비평을 모두 입력하세요.');return}const b=e.currentTarget;b.disabled=true;try{await flush();if(session.room)await api('first',{...params(),draft:payload()});d.locked=true;saveLocal();advance(4)}catch(err){status(err.message)}finally{b.disabled=false}};
 if($('finish'))$('finish').onclick=async()=>{try{if(!d.final?.trim()||!d.reason?.trim())throw Error('최종 글과 이유를 함께 작성하세요.');if(session.room)await api('final',{...params(),final:d.final,reason:d.reason});d.done=true;saveLocal();render();status('최종 비평을 저장했습니다.')}catch(e){status(e.message)}};
}
function advance(n){step=n;pinMode=false;d.step=n;saveLocal();render()}
async function route(){
 const id=++routeId;if(timer){clearTimeout(timer);if(inRoom)flush();timer=0}inRoom=false;const m=location.hash.match(/^#room-([123])$/);if(!m){home();return}
 inRoom=true;w=Number(m[1])-1;pinMode=false;d=get(cacheKey())||{};step=Math.min(d.step||0,d.locked?5:3);
 if(session.room){try{const state=await api('open',params());if(id!==routeId)return;d={...state.draft,...d,feedback:state.feedback};if(state.first){Object.assign(d,state.draft,{first:state.first,locked:true});d.final??=state.final;d.reason??=state.reason;d.done??=!!state.final}else{d.locked=false;step=Math.min(step,3)}}catch(e){if(id!==routeId)return;status(e.message)}}
 render();
}
$('enter').onclick=()=>{modal('<h2>수업 연결</h2><p>교사가 안내한 수업 코드를 입력하세요. 개인 관람과 수업 기록은 따로 보관합니다.</p><form id="roomForm"><label for="code">수업 코드</label><input id="code" required><button>연결</button></form><p id="notice"></p>');$('roomForm').onsubmit=async e=>{e.preventDefault();try{await flush();const room=$('code').value.trim().toUpperCase(),token=get('gaze.token.'+room)||crypto.randomUUID();await api('open',{room,token,work:w+1});session={room,token};localStorage.setItem('gaze.token.'+room,JSON.stringify(token));localStorage.setItem('gaze.room',JSON.stringify(session));$('dialog').close();if(!wValid())location.hash='room-1';else await route();status('수업에 연결했습니다.')}catch(err){$('notice').textContent=err.message}}};
function teacher(){
 modal('<h2>교사 공간</h2><label for="key">교사 열쇠</label><input id="key" type="password"><label for="code">수업 코드</label><input id="code"><div class="actions"><button id="newRoom">수업 만들기</button><button id="list">기록 열람</button></div><p id="notice"></p><div id="records"></div>');$('key').value=teacherKey;$('code').value=teacherRoom;
 const auth=()=>({key:teacherKey=$('key').value,room:teacherRoom=$('code').value.trim().toUpperCase()});
 $('newRoom').onclick=async()=>{try{const r=await api('teacher/create',auth());$('code').value=teacherRoom=r.room;$('notice').textContent='학생에게 수업 코드 '+r.room+'를 알려주세요.'}catch(e){$('notice').textContent=e.message}};
 $('list').onclick=async()=>{try{const rows=await api('teacher/list',auth());$('records').innerHTML='<button id="csv">수업 전체 CSV</button>'+(rows.length?'':'<p>아직 활동 기록이 없습니다.</p>')+rows.map(r=>'<article><strong>'+esc(r.alias)+' · '+works[r.work-1].name+'</strong><p>첫 글 · '+esc(r.first||'작성 중')+'</p><p>최종 글 · '+esc(r.final||'작성 중')+'</p><p>이유 · '+esc(r.reason)+'</p><label>교사 질문<textarea id="q'+r.id+'">'+esc(r.feedback)+'</textarea></label><label><input style="width:auto" type="checkbox" id="hide'+r.id+'" '+(r.hidden?'checked':'')+'> 감상 벽에서 숨기기</label><button data-send="'+r.id+'">반영</button></article>').join('');
 document.querySelectorAll('[data-send]').forEach(b=>b.onclick=async()=>{try{const id=b.dataset.send;await api('teacher/respond',{...auth(),id,feedback:$('q'+id).value,hidden:$('hide'+id).checked});$('notice').textContent='반영했습니다.'}catch(e){$('notice').textContent=e.message}});
 $('csv').onclick=()=>{const lines=[['참여코드','작품','첫 느낌','관찰','조형 관계와 효과','맥락','판단','열람한 도움','첫 비평','최종 비평','수정·유지 이유','교사 질문'],...rows.map(r=>{const v=JSON.parse(r.draft);return [r.alias,works[r.work-1].name,v.impression,v.evidence,v.analysis,v.context,v.judgment,(v.hints||[]).join(' / '),r.first,r.final,r.reason,r.feedback]})];const cell=v=>{let s=String(v??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.map(l=>l.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='전시실-'+teacherRoom+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)};
 }catch(e){$('notice').textContent=e.message}};
}
$('teacher').onclick=teacher;window.addEventListener('hashchange',route);route();


