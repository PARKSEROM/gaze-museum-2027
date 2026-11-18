// Run from the repository root on Windows. CHROME_PATH may override the browser location.
import {spawn} from 'node:child_process';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const port=Number(process.env.CDP_PORT||19867);
const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-background-timer-throttling','--disable-renderer-backgrounding','--allow-file-access-from-files','--remote-debugging-port='+port,'--user-data-dir='+mkdtempSync(join(tmpdir(),'museum-browser-')),'about:blank'],{stdio:'ignore'});
const wait=t=>new Promise(r=>setTimeout(r,t));
try{
 let tabs;for(let i=0;i<70&&!tabs;i++){try{tabs=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()}catch{await wait(150)}}
 const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
 let next=0;const inflight=new Map();ws.onmessage=e=>{const msg=JSON.parse(e.data);if(inflight.has(msg.id)){inflight.get(msg.id)(msg);inflight.delete(msg.id)}};
 const send=(method,params={})=>new Promise(r=>{inflight.set(++next,r);ws.send(JSON.stringify({id:next,method,params}))});
 const js=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)throw Error(r.result.exceptionDetails.text);return r.result.result.value};
 const base=process.env.MUSEUM_URL||'http://127.0.0.1:4289/';
 for(const [name,width,height,hash] of [['desktop',1280,840,''],['mobile',390,844,'#room-2']]){
 await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<500});
 await send('Page.navigate',{url:base+hash});await wait(600);
 if(!await js("document.title==='시선의 미술관' && document.querySelectorAll('main img').length>0 && [...document.querySelectorAll('main img')].every(i=>i.complete&&i.naturalWidth>0) && document.documentElement.scrollWidth<=innerWidth"))throw Error(name+' 화면 확인 실패');
 const shot=await send('Page.captureScreenshot');writeFileSync('video/'+name+'.png',Buffer.from(shot.result.data,'base64'));
 }
 await send('Page.navigate',{url:pathToFileURL(resolve('video/make-video.html')).href});await wait(400);
 await js("HTMLAnchorElement.prototype.click=async function(){const b=await(await fetch(this.href)).blob();const r=new FileReader;r.onload=()=>window.movie=r.result;r.readAsDataURL(b)};document.getElementById('start').click();true");
 let movie;for(let i=0;i<65&&!movie;i++){await wait(1000);movie=await js('window.movie||false')}
 if(!movie)throw Error('트레일러 생성 실패');writeFileSync('video/trailer.webm',Buffer.from(movie.split(',')[1],'base64'));console.log('desktop/mobile PASS · trailer rendered');ws.close();
}finally{chrome.kill()}

