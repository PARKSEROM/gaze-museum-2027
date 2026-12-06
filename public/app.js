function newStudentToken(){
 const bytes=crypto.getRandomValues(new Uint8Array(16));
 bytes[6]=(bytes[6]&15)|64;
 bytes[8]=(bytes[8]&63)|128;
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const firstFeeling="처음 어떤 느낌이 들었나요?";
const prompts=[firstFeeling,"어디를 보고 그렇게 느꼈나요?","작가 이야기를 읽고 다시 보세요. 지금은 작품이 어떻게 보이나요?","친구에게 작품을 소개하듯, 무엇을 보고 어떤 느낌이 들었는지 써 보세요.","작품 위 표시를 눌러 보세요. 친구는 그곳을 어떻게 보았나요?","친구의 글을 읽고 작품을 다시 보세요. 이번에는 무엇이 눈에 들어왔나요?"];
const initialWorks=[
  {
    "id": 28067,
    "name": "기타 치는 노인",
    "artist": "파블로 피카소",
    "date": "1903–1904년",
    "image": "https://upload.wikimedia.org/wikipedia/en/b/bc/Old_guitarist_chicago.jpg",
    "alt": "앉아서 기타를 안고 연주하는 인물.",
    "source": "https://www.artic.edu/artworks/28067/the-old-guitarist",
    "mode": "첫 느낌 말하기",
    "ctx": "젊은 피카소는 바르셀로나에서 생활하며 가난하거나 사회에서 소외된 사람들을 그렸어요. 이 시기에 푸른 계열의 색을 자주 써서 훗날 사람들은 이때를 ‘청색 시대’라고 불렀어요.\n이 작품에서 피카소는 인물과 기타를 서로 다른 색으로 그렸어요. 같은 그림을 보고도 연주하는 사람의 모습에서 서로 다른 느낌을 받을 수 있어요.",
    "helpers": "2 | 자세 살펴보기 | 인물이 어떻게 앉아 있나요?\n2 | 색 살펴보기 | 가장 먼저 보인 색은 어디에 있나요?"
  },
  {
    "id": 79802,
    "name": "별이 빛나는 밤",
    "artist": "빈센트 반 고흐",
    "date": "1889년",
    "image": "art/79802.jpg",
    "alt": "마을과 나무 위로 별이 떠 있는 밤하늘.",
    "source": "https://www.moma.org/collection/works/79802",
    "mode": "느낌의 이유 찾기",
    "ctx": "반 고흐는 프랑스 생레미에 머물 때 창밖의 풍경을 여러 번 관찰했어요. 이 그림에는 그가 본 풍경과 상상해서 더한 마을이 함께 있어요.\n화가는 눈앞의 풍경을 그리면서도 무엇을 넣고 어떻게 표현할지 선택해요. 그림 속에서 내가 가 보고 싶은 곳은 어디인가요?",
    "helpers": "2 | 선 따라 보기 | 마음에 드는 선 하나를 눈으로 따라가 보세요. 어떻게 움직이나요?"
  },
  {
    "id": 267530,
    "name": "여인 중에 복되신 이여",
    "artist": "거트루드 케제비어",
    "date": "1899년",
    "image": "art/267530.jpg",
    "alt": "문간에 나란히 서 있는 어머니와 딸을 담은 사진.",
    "source": "https://www.metmuseum.org/art/collection/search/267530",
    "mode": "사진 속 장면 읽기",
    "ctx": "케제비어는 사진으로 사람들의 관계를 표현한 사진가예요. 이 사진의 모델은 실제 모녀인 애그니스와 페기예요. 두 사람은 문간에 서 있고, 뒤쪽 벽에는 또 다른 그림이 걸려 있어요.\n이 사진은 당시 사진 잡지에도 실렸어요. 사진가가 인물을 어디에 세우고 어디까지 담느냐에 따라, 사진을 보는 사람이 그 관계를 다르게 느낄 수 있어요.",
    "helpers": "2 | 거리 살펴보기 | 두 사람이 선 자리와 몸의 방향을 보세요. 어떤 사이처럼 보이나요?"
  }
].map(a=>({...a,questions:prompts.join('\n'),example:''}));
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
const steps=['첫 느낌','왜 그렇게 느꼈을까?','작가 이야기','내 비평 쓰기','친구의 시선','두 번째 느낌'];
const status=t=>$('status').textContent=t;
const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
let inRoom=false; let session=get('gaze.room')||{room:'',token:''}, w=0, step=0, d={}, timer, pending=Promise.resolve(),routeId=0,teacherKey='',teacherRoom='';
const cacheKey=()=>['gaze',session.room||'solo-gallery2',w].join('.');
const saveLocal=()=>{try{localStorage.setItem(cacheKey(),JSON.stringify(d));return true}catch{status('이 기기에 저장할 수 없습니다. 입력한 글을 복사해 두세요.');return false}};
async function api(action,body){const r=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});let value;try{value=await r.json()}catch{throw Error('수업 서버에 연결하지 못했습니다.')}if(!r.ok)throw Error(value.error||'저장하지 못했습니다.');return value}
const params=()=>({...session,work:w+1});
const payload=()=>Object.fromEntries(['impression','evidence','analysis','interpretation','context','judgment','first','pin','openingPin','hints','curious','finding','citation','shareQuestion'].map(k=>[k,d[k]]));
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
 $('app').innerHTML='<section class="hero"><div><small class="subject">중학교 미술 · 감상과 비평</small><h1 class="museum-wordmark"><img src="art/museum-lettering.jpg" alt="시선의 미술관"></h1><p class="museum-aim">내 눈으로 보고, 다른 시선으로 다시 봅니다.</p><div class="actions"><button id="classEntry" class="primary">'+(session.room?'수업 이어가기':'수업 코드로 입장')+'</button><button id="solo">자유 관람</button></div></div><figure><div class="entry-frame"><img class="exhibit" src="'+esc(a.image)+'" alt="'+esc(a.alt)+'"></div><figcaption>'+esc(a.name)+' · '+esc(a.artist)+'</figcaption></figure></section><h2>전시 안내</h2><section class="directory">'+works.map((art,i)=>{
   const label='<strong>'+esc(art.name)+'</strong><small>'+esc(art.artist)+'</small>';
   if(session.room)return '<a href="#room-'+(i+1)+'">'+label+'<span aria-hidden="true">→</span></a>';
   return '<div class="exhibition-note">'+label+'</div>';
 }).join('')+'</section>';
 $('classEntry').onclick=()=>session.room?location.hash='room-1':$('enter').click();
 $('solo').onclick=async()=>{session={room:'',token:''};localStorage.removeItem('gaze.room');await catalog('');location.hash='room-1'};
}
function theory(){
 modal('<h2>같은 사진을 보고도 왜 다르게 느낄까?</h2><figure class="study-photo"><img src="art/intro-chair.jpg" alt="초록 잔디 한가운데 놓인 낡은 나무 의자 한 개"><figcaption>사진 · Pexels</figcaption></figure><p>어디에 먼저 눈길이 갔나요? 손으로 그곳을 짚어 보세요.</p><details><summary>두 학생의 말 읽기</summary><blockquote>“등받이 나무가 햇빛을 받아서 따뜻해 보여. 잠깐 앉아 쉬고 싶어.”</blockquote><blockquote>“넓은 잔디밭에 의자가 하나만 남아 있어서 조금 쓸쓸해 보여.”</blockquote><p>같은 의자 사진인데 왜 느낌이 달랐을까요? 두 친구가 눈여겨본 곳을 사진에서 찾아보세요.</p><details class="chair-comparison"><summary>두 친구가 본 곳 비교하기</summary><div class="chair-pair"><section><button type="button" data-chair="near">등받이 가까이 보기</button><h3>햇빛이 닿은 등받이</h3><p>첫 번째 친구는 나무에 비친 빛을 보고 따뜻함을 느꼈어요. 그래서 잠깐 앉아 쉬고 싶었대요.</p></section><section><button type="button" data-chair="wide">사진 전체 보기</button><h3>넓은 잔디밭에 놓인 의자 하나</h3><p>두 번째 친구는 의자 주위의 빈 공간을 보고 쓸쓸함을 느꼈어요.</p></section></div><p>둘 다 같은 의자를 봤지만, 마음에 남은 모습은 달랐어요.</p></details></details><details class="anderson"><summary>앤더슨의 비평 방법</summary><ol><li><strong>첫 느낌 말하기</strong> <small>〈반응〉 단계</small><p>작품을 처음 봤을 때 든 느낌을 떠올려요.</p><details><summary>짧은 예 보기</summary><p>“왠지 조용하다.”</p></details></li><li><strong>자세히 보기</strong> <small>〈지각적 분석〉 단계</small><p>눈길이 간 색이나 모양을 살펴봐요.</p><details><summary>짧은 예 보기</summary><p>“의자보다 빈 잔디밭이 훨씬 넓다.”</p></details></li><li><strong>내 생각 말하기</strong> <small>〈개인적 해석〉 단계</small><p>그 부분을 보며 어떤 생각이 들었는지 말해요.</p><details><summary>짧은 예 보기</summary><p>“누군가 오기를 기다리는 자리 같다.”</p></details></li><li><strong>작품 이야기 알아보기</strong> <small>〈맥락 탐구〉 단계</small><p>작가와 작품에 관한 이야기를 읽고 다시 봐요.</p><details><summary>짧은 예 보기</summary><p>“사진가는 왜 의자를 이 자리에 두었을까?”</p></details></li><li><strong>내 비평 쓰기</strong> <small>〈종합〉 단계</small><p>작품에서 본 모습과 내 생각을 이어서 써요.</p><details><summary>짧은 예 보기</summary><p>“처음엔 쓸쓸해 보였는데, 지금은 편히 쉴 자리처럼도 보인다.”</p><small>처음 생각을 그대로 써도 좋아요.</small></details></li></ol></details><button id="continue">감상으로 돌아가기</button>');
 const frame=$('box').querySelector('.study-photo');
 const picture=frame.querySelector('img');
 const viewport=document.createElement('div');
 viewport.className='chair-viewport';
 picture.before(viewport);viewport.append(picture);
 $('box').querySelectorAll('[data-chair]').forEach(button=>button.onclick=()=>{
   viewport.classList.toggle('near',button.dataset.chair==='near');
   $('box').querySelectorAll('[data-chair]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
   frame.scrollIntoView({block:'nearest'});
 });
 $('continue').onclick=()=>$('dialog').close();
}
function concepts(a){
 const terms={
 28067:[['청색 시대','피카소가 푸른 계열의 색을 자주 사용하던 시기예요.']],79802:[['붓질','붓이 지나간 자국이에요. 방향이나 굵기가 달라지면 화면의 느낌도 달라져요.']],267530:[['연출사진','찍는 사람이 인물의 자세나 자리를 정해 장면을 만든 사진이에요.']],45434:[['우키요에','일본 에도 시대 사람들의 생활이나 이름난 장소의 풍경 등을 담은 그림이에요.'],['목판화','나무판에 그림을 새기고 도드라진 곳에 색을 묻혀 종이에 찍어요. 여러 색으로 찍을 때는 색마다 판을 맞추어 찍어요.']],
 437984:[['초상화','한 사람의 모습이나 성격을 담은 그림이에요.'],['색면','한 가지 색이 넓게 펼쳐진 부분이에요.']],
 435882:[['정물화','과일이나 꽃병처럼 움직이지 않는 대상을 그린 그림이에요.'],['구도','그림 속 대상의 크기와 자리를 정해 화면을 구성하는 방식이에요.']]};
 if(!terms[a.id] || (a.image!=='art/'+a.id+'.jpg' && a.image!==initialWorks.find(x=>x.id===a.id)?.image))return '';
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
const feelingHint='작품을 보고 처음 어떤 느낌이 들었나요? 그 느낌을 짧은 문장으로 적으면 다음 단계로 갈 수 있어요.';
function panel(){
 const a=works[w], q=esc(question()),help=helpers(a);
 if(step===0)return field('impression',q)+'<p id="feelingHint" class="feeling-hint" hidden>'+feelingHint+'</p>';
 const opening=a.questions.split('\n')[0];
 const extra=opening&&opening!==firstFeeling&&opening!=='처음 눈길이 머문 곳은 어디였나요? 어떤 느낌이 들었나요?'?'<details><summary>작품을 더 살펴보기</summary><p>'+esc(opening)+'</p></details>':'';
 if(step===1){
   const original=d.openingPin===undefined?d.pin:d.openingPin;
   const title=d.openingPin===undefined&&original?'내 첫 느낌과 저장된 표시':'첫 느낌에서 남긴 기록';
   const recall=noteCard(title,{pin:original},d.impression);
   const optional=help+extra+(a.questions.split('\n')[1]!==prompts[1]?'<p>'+q+'</p>':'')+(a.example?'<p>'+esc(a.example)+'</p>':'');
   return recall+field('evidence',q)+(optional?'<details><summary>도움이 필요해요</summary>'+optional+'</details>':'')+(d.interpretation?'<p>이전에 쓴 생각 · '+esc(d.interpretation)+'</p>':'');
 }
 if(step===2)return noteCard('아까 내가 본 모습과 느낌',d,d.impression)+concepts(a)+'<section class="artist-story"><h3>작가 이해하기</h3><strong>'+esc(a.artist)+'</strong>'+a.ctx.split('\n').map(t=>'<p>'+esc(t)+'</p>').join('')+'<a target="_blank" rel="noopener" href="'+esc(a.source)+'">소장처 작품 해설 ↗</a></section><button id="lookAgain">작품 다시 보기</button>'+field('context',q)+help+'<details><summary>더 궁금한 게 있어요 · 선택</summary>'+field('curious','무엇이 궁금한가요?',2)+field('finding','찾아본 게 있다면 적어 주세요.',2)+field('citation','어디에서 찾았나요?',1)+'<label><input type="checkbox" id="shareQuestion" '+(d.shareQuestion?'checked ':'')+(d.locked?'disabled':'')+'> 질문과 찾아본 내용을 친구에게 공개하기</label></details>';
 if(step===3)return '<label for="first">'+q+'</label>'+noteCard('내가 짚은 곳과 메모',d,d.interpretation)+'<details><summary>다른 메모 보기</summary><p class="preserve">'+esc([d.impression,d.evidence,d.analysis,d.interpretation,d.context,d.judgment].filter(Boolean).join('\n'))+'</p></details>'+field('first',q,6).replace(/^<label[^>]*>[\s\S]*?<\/label>/,'')+help+(d.locked?'<p>첫 비평을 보존했습니다.</p>':'<button class="primary" id="submit">첫 비평 확정하기</button>');
 if(step===4)return '<h3>우리 반이 본 곳</h3><p>'+q+'</p>'+help+'<details><summary>내 첫 비평과 나란히 읽기</summary><p class="preserve">'+esc(d.first)+'</p></details><div id="wall" class="wall"></div><section id="classQuestions"></section>'+(session.room?'<button id="refresh">새 감상 확인</button>':'<p>자유 관람 중입니다. 수업 코드로 연결하면 친구들의 감상을 읽을 수 있습니다.</p>');
 return noteCard('내가 본 곳',d,d.first)+'<div id="peerNotes"></div>'+(d.feedback?'<blockquote>'+esc(d.feedback)+'</blockquote>':'')+field('discovery',q+'<small class="writing-tip">처음과 느낌이 같아도 괜찮아요. 어디를 보고 그렇게 느꼈는지 써 보세요.</small>',4)+help+'<p id="refs"></p><button id="clearRefs">참고 선택 해제</button><button class="primary" id="finish">두 번째 느낌 저장</button>';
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
 const questions=rows.filter(r=>r.curious);
 $('classQuestions').innerHTML='<h3>친구들이 궁금해한 것</h3>'+(questions.length?questions.map(r=>'<details><summary>'+esc(r.curious)+'</summary><p>'+esc(r.finding||'아직 찾아보는 중이에요.')+'</p>'+(r.citation?'<small>친구가 본 자료 · '+esc(r.citation)+'</small>':'')+'</details>').join(''):'<p>아직 공유한 질문이 없어요.</p>');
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
const stageTheory=["앤더슨의 〈반응〉 단계","앤더슨의 〈지각적 분석〉과 〈개인적 해석〉 단계","앤더슨의 〈맥락 탐구〉 단계","앤더슨의 〈종합〉 단계","수업 확장 활동 · 친구의 관점 살펴보기","수업 확장 활동 · 내 생각 다시 보기"];
function progressNav(){
 const buttons=steps.map((name,i)=>'<button type="button" data-step="'+i+'" '+(i===step?'aria-current="step" ':'')+(i>3&&!d.locked?'disabled':'')+'><span class="step-dot">'+(i+1)+'</span>'+name+'</button>');
 return '<nav class="gallery-progress" aria-label="감상 순서">'+buttons.join('')+'</nav>';
}
function render(){
 $('enter').hidden=false;
 $('enter').textContent=session.room?'수업 변경':'수업 코드로 입장';
 const a=works[w]; $('app').innerHTML=progressNav()+'<p><a href="#home">전시 목록</a> / '+esc(a.mode)+'</p><h2>'+esc(a.name)+'</h2><div class="room"><div class="art"><div class="canvas" id="canvas"><img class="exhibit" src="'+esc(a.image)+'" alt="'+esc(a.alt)+'">'+(d.pin&&step!==4?'<span class="pin" style="left:'+Number(d.pin.x)+'%;top:'+Number(d.pin.y)+'%"></span>':'')+'</div>'+(step<2&&!d.locked?'<p class="pin-instruction">눈길이 간 곳을 그림에서 톡 눌러 보세요. 다시 누르면 표시가 옮겨져요.</p>':'')+'<p class="caption">'+esc(a.artist)+' · '+esc(a.date)+'</p><div class="actions"><button id="zoom" aria-label="작품 확대">확대</button>'+'</div></div><div><h2>'+steps[step]+'</h2><p class="stage-theory">'+stageTheory[step]+'</p>'+panel()+'<div class="actions"><button id="method">감상 예시 보기</button>'+(step<3||step===4||step===3&&d.locked?'<button id="next">다음 단계 →</button>':'')+(step===5&&d.done?'<a class="btn" href="'+(w<2?'#room-'+(w+2):'#home')+'">'+(w<2?'다음 전시실':'전시 목록')+' →</a>':'')+'</div></div></div>';
 const nav=document.querySelector('.gallery-progress');
 const current=nav.querySelector('[aria-current]');
 nav.scrollLeft=current.offsetLeft-nav.offsetLeft-(nav.clientWidth-current.offsetWidth)/2;
 if(step===3){
   const room=document.querySelector('.room');
   room.classList.add('critique-room');
   const editor=document.createElement('section');
   editor.className='critique-editor';
   const column=room.lastElementChild;
   column.prepend(editor);
   while(editor.nextElementSibling && !editor.querySelector('#first'))editor.append(editor.nextElementSibling);
 }
 if(step===0){
   const hint=document.createElement('p');
   hint.id='buttonHint';hint.className='feeling-hint';hint.textContent=feelingHint;hint.hidden=true;
   $('method').parentElement.before(hint);
   $('impression').addEventListener('input',()=>{
     if(!$('impression').value.trim())return;
     $('feelingHint').hidden=hint.hidden=true;
     $('impression').removeAttribute('aria-invalid');
     $('impression').removeAttribute('aria-describedby');
   });
 }
 $('method').onclick=theory; document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>advance(Number(b.dataset.step)));if($('next'))$('next').onclick=()=>advance(step+1);
 $('zoom').onclick=()=>modal('<img class="exhibit" src="'+esc(a.image)+'" alt="'+esc(a.alt)+'">');
 if($('lookAgain'))$('lookAgain').onclick=$('zoom').onclick;
 $('canvas').onclick=e=>{if(step>1||d.locked)return;const rect=$('canvas').getBoundingClientRect();if(step===1&&d.openingPin===undefined)d.openingPin=d.pin||null;d.pin={x:100*(e.clientX-rect.left)/rect.width,y:100*(e.clientY-rect.top)/rect.height};if(step===0)d.openingPin={...d.pin};changed();render()};
 document.querySelectorAll('textarea').forEach(t=>t.oninput=()=>{d[t.id]=t.value;if(t.id==='discovery')d.done=false;changed()});
 document.querySelectorAll('[data-hint]').forEach(h=>h.ontoggle=()=>{if(h.open&&!d.locked){d.hints=[...new Set([...(d.hints||[]),h.dataset.hint])];changed()}});
 if($('shareQuestion'))$('shareQuestion').onchange=e=>{d.shareQuestion=e.target.checked;changed()};
 if($('refresh'))$('refresh').onclick=loadWall;if(step===4)loadWall();
 if($('submit'))$('submit').onclick=async e=>{if(!d.evidence?.trim()||!d.first?.trim()){status('앞 단계에서 본 모습을 적고 내 비평을 써 주세요.');return}const b=e.currentTarget;b.disabled=true;try{await flush();if(session.room)await api('first',{...params(),draft:payload()});d.locked=true;saveLocal();advance(4)}catch(err){status(err.message)}finally{b.disabled=false}};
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
 if(step===0 && n>0 && !d.locked && !d.impression?.trim()){
   $('feelingHint').hidden=false;
   $('buttonHint').hidden=false;
   $('impression').setAttribute('aria-describedby','feelingHint');
   $('impression').setAttribute('aria-invalid','true');
   $('impression').focus();
   return;
 }
 if((n===2||n===3)&&!d.evidence?.trim()&&!d.locked){step=1;render();$('evidence').focus();status('작품에서 본 모습을 먼저 적어 주세요.');return}
 const guide=w===0&&step===0&&n===1&&!d.guideSeen;
 step=n;d.step=n;if(guide)d.guideSeen=true;saveLocal();render();}
async function route(){
 const id=++routeId;if(timer){clearTimeout(timer);if(inRoom)flush();timer=0}inRoom=false;try{await catalog(session.room)}catch(e){status(e.message);return}if(id!==routeId)return;const m=location.hash.match(/^#room-([123])$/);if(!m){home();return}
 inRoom=true;w=Number(m[1])-1;d=get(cacheKey())||{};step=Math.min(d.step||0,d.locked?5:3);
 if(session.room){try{const state=await api('open',params());if(id!==routeId)return;d={...state.draft,...d,feedback:state.feedback};if(state.first){Object.assign(d,state.draft,{first:state.first,locked:true});d.final??=state.final;d.reason??=state.reason;d.discovery??=state.discovery;d.refs??=JSON.parse(state.sources||'[]').map(peer=>peer.id);d.done=!!d.discovery&&!!(d.done??state.discovery)}else{d.locked=false;step=Math.min(step,3)}}catch(e){if(id!==routeId)return;status(e.message)}}
 const introKey='gaze.intro.'+(session.room||'solo');const draw=()=>render();if(document.startViewTransition&&document.querySelector('.hero')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){document.startViewTransition(draw)}else draw();
}
$('enter').onclick=()=>{modal('<h2>수업 연결</h2><p>교사가 안내한 수업 코드를 입력하세요. 개인 관람과 수업 기록은 따로 보관합니다.</p><form id="roomForm"><label for="code">수업 코드</label><input id="code" required><button>연결</button></form><p id="notice"></p>');$('roomForm').onsubmit=async e=>{e.preventDefault();try{await flush();const room=$('code').value.trim().toUpperCase(),token=get('gaze.token.'+room)||newStudentToken();await api('open',{room,token,work:w+1});session={room,token};localStorage.setItem('gaze.token.'+room,JSON.stringify(token));localStorage.setItem('gaze.room',JSON.stringify(session));$('dialog').close();if(location.hash!=='#home')location.hash='home';else await route();status('수업에 연결했습니다.')}catch(err){$('notice').textContent=err.message}}};
function peerTexts(row){
 return JSON.parse(row.sources||'[]').map(peer=>peer.first).join(' / ');
}
function positionText(pin){
 return pin ? '가로 '+Math.round(pin.x)+'%, 세로 '+Math.round(pin.y)+'%' : '';
}
function classExport(rows, artworks){
 const legacy=rows.some(row=>row.final||row.reason);
 const header=['참여코드','작품','첫 비평','참고한 친구의 감상','두 번째 느낌','첫 느낌','관찰','내 질문','찾아본 내용','출처','맥락 전 해석','맥락','판단','열람한 도움','교사 질문','내 표시 위치','참고한 친구의 표시 위치'];
 if(legacy)header.push('이전 활동 수정본','이전 활동 수정 이유');
 const oldAnalysis=rows.some(row=>JSON.parse(row.draft).analysis);
 if(oldAnalysis)header.push('이전 분석');
 return [header,...rows.map(row=>{
   const v=JSON.parse(row.draft);
   const locations=JSON.parse(row.sources||'[]').map((p,i)=>'감상 '+(i+1)+' · '+(positionText(p.pin)||'위치 없음')).join(' / ');
   const values=[row.alias,artworks[row.work-1].name,row.first,peerTexts(row),row.discovery,v.impression,v.evidence,v.curious,v.finding,v.citation,v.interpretation,v.context,v.judgment,(v.hints||[]).join(' / '),row.feedback,positionText(v.pin),locations];
   if(legacy)values.push(row.final,row.reason);
   if(oldAnalysis)values.push(v.analysis);
   return values;
 })];
}
function teacher(){
 modal('<h2>교사 공간</h2><label for="key">교사 열쇠</label><input id="key" type="password"><label for="code">수업 코드</label><input id="code"><div class="actions"><button id="newRoom">수업 만들기</button><button id="edit">작품·질문 편집</button><button id="list">기록 열람</button></div><p id="notice"></p><div id="records"></div>');$('key').value=teacherKey;$('code').value=teacherRoom;
 const auth=()=>({key:teacherKey=$('key').value,room:teacherRoom=$('code').value.trim().toUpperCase()});
 $('edit').onclick=()=>editExhibition(auth());
 $('newRoom').onclick=async()=>{try{const r=await api('teacher/create',auth());$('code').value=teacherRoom=r.room;$('notice').textContent='학생에게 수업 코드 '+r.room+'를 알려주세요.'}catch(e){$('notice').textContent=e.message}};
 $('list').onclick=async()=>{try{const credentials=auth();const overrides=await api('catalog',credentials);const teacherWorks=initialWorks.map((a,i)=>({...a,...overrides.find(r=>r.work===i+1)}));const rows=await api('teacher/list',credentials);$('records').innerHTML='<button id="csv">수업 전체 CSV</button>'+(rows.length?'':'<p>아직 활동 기록이 없습니다.</p>')+rows.map(r=>'<article><strong>'+esc(r.alias)+' · '+esc(teacherWorks[r.work-1].name)+'</strong><p>첫 비평 · '+esc(r.first||'작성 중')+'</p><p>참고한 친구의 감상 · '+esc(peerTexts(r)||'선택한 글 없음')+'</p><p>두 번째 느낌 · '+esc(r.discovery||'작성 중')+'</p><details><summary>활동 세부 기록</summary><p>열람한 질문 · '+esc((JSON.parse(r.draft).hints||[]).join(' / '))+'</p><p>맥락 전 해석 · '+esc(JSON.parse(r.draft).interpretation)+'</p></details>'+(r.final?'<p>이전 활동 수정본 · '+esc(r.final)+'</p>':'')+(r.reason?'<p>이전 활동 수정 이유 · '+esc(r.reason)+'</p>':'')+'<label>교사 질문<textarea id="q'+r.id+'">'+esc(r.feedback)+'</textarea></label><label><input style="width:auto" type="checkbox" id="hide'+r.id+'" '+(r.hidden?'checked':'')+'> 친구의 시선에서 숨기기</label><button data-send="'+r.id+'">반영</button></article>').join('');
 document.querySelectorAll('[data-send]').forEach(b=>b.onclick=async()=>{try{const id=b.dataset.send;await api('teacher/respond',{...auth(),id,feedback:$('q'+id).value,hidden:$('hide'+id).checked});$('notice').textContent='반영했습니다.'}catch(e){$('notice').textContent=e.message}});
 $('csv').onclick=()=>{const lines=classExport(rows,teacherWorks);const cell=v=>{let s=String(v??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.map(l=>l.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='전시실-'+teacherRoom+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)};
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
