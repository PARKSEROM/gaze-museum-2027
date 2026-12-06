/* Capture real local screens with synthetic student records. Run from repo root:
   node video/final-capture.cjs <before project directory> <output directory>
   Requires playwright and Chrome. */
const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');
const {once}=require('node:events');
const out=path.resolve(process.argv[3]||'video/frames');
fs.mkdirSync(out,{recursive:true});
const first='푸른 하늘의 둥근 선이 계속 이어져서 밤이 움직이는 듯하다.';
const other='하늘 아래 마을의 지붕은 반듯해서 조용한 느낌이 든다.';
const discovery='처음에는 하늘만 보았다. 마을의 곧은 선을 보니 하늘의 움직임이 더 크게 느껴진다.';
async function record(browser,root,tag,port){
 const origin='http://127.0.0.1:'+port;
 const server=spawn(process.execPath,['server.mjs'],{cwd:root,env:{...process.env,PORT:String(port),DATA_DIR:fs.mkdtempSync(path.join(os.tmpdir(),'gaze-film-')),TEACHER_KEY:'demo-only'},stdio:['ignore','pipe','pipe']});
 try{
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Server exited')})]);
 async function api(endpoint,body){const r=await fetch(origin+'/api/'+endpoint,{method:'POST',body:JSON.stringify(body)});if(!r.ok)throw Error(endpoint+' '+r.status);return r.json()}
 const {room}=await api('teacher/create',{key:'demo-only'});
 const a={room,work:2,token:'11111111-1111-4111-8111-111111111111'},b={...a,token:'22222222-2222-4222-8222-222222222222'};
 const page=await browser.newPage({viewport:{width:1280,height:820},reducedMotion:'reduce'});
 async function shot(name,locator){await page.evaluate(()=>document.fonts.ready);await (locator||page).screenshot({path:path.join(out,tag+'-'+name+'.png'),animations:'disabled',timeout:12000})}
 await page.goto(origin,{waitUntil:'domcontentloaded'});await page.locator('.hero').waitFor();
 if(tag==='after')await shot('home',page.locator('.hero'));
 await page.goto(origin+'/#room-2');await page.locator('#impression').fill('하늘이 움직이는 느낌이다.');
 await page.locator('#canvas img').evaluate(img=>img.decode());
 await page.locator('#canvas').click({position:{x:110,y:80}});
 await shot('pin',page.locator('.room'));
 if(tag==='after'){
 await page.setViewportSize({width:390,height:844});await page.locator('#canvas').tap({position:{x:85,y:55}}).catch(()=>page.locator('#canvas').click({position:{x:85,y:55}}));
 await shot('mobile',page.locator('.room .art'));await page.setViewportSize({width:1280,height:820});}
 for(const [u,txt,pin] of [[a,first,{x:50,y:27}],[b,other,{x:57,y:80}]]){
 await api('open',u);await api('first',{...u,draft:{first:txt,evidence:txt,pin,impression:u===a?'움직이는 밤':'조용한 마을'}});}
 const peer=(await api('wall',a))[0];
 await page.evaluate(({room,token})=>{localStorage.setItem('gaze.room',JSON.stringify({room,token}));localStorage.setItem('gaze.'+room+'.1',JSON.stringify({step:4,locked:true}))},a);
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('.spot').first().click();
 await page.locator('[data-ref]').first().check();
 if(tag==='after')await shot('friend',page.locator('.room'));
 await page.locator('#next').click();await page.locator('#discovery').fill(discovery);await page.locator('#finish').click();
 await page.waitForFunction(()=>document.querySelector('#status')?.textContent.includes('저장했습니다'));
 if(tag==='after')await shot('discovery',page.locator('#discovery').locator('..'));
 await page.locator('#teacher').click();await page.locator('#key').fill('demo-only');await page.locator('#code').fill(room);await page.locator('#list').click();
 const card=page.locator('#records article').filter({hasText:discovery}).first();await card.waitFor();await shot('teacher',card);
 const download=page.waitForEvent('download');await page.locator('#csv').click();await (await download).saveAs(path.join(out,tag+'.csv'));
 if(tag==='after'){const rows=await api('teacher/list',{room,key:'demo-only'});if(!rows.some(x=>x.first===first&&x.discovery===discovery&&JSON.parse(x.sources)[0]?.id===peer.id))throw Error('Linked records missing');}
 await page.context().close();
 }finally{server.kill()}
}
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});try{await record(browser,path.resolve(process.argv[2]),'before',39412);await record(browser,process.cwd(),'after',39413)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
