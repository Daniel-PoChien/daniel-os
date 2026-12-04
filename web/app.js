import {appSymbol} from './icons.mjs';
import {setupDesktopPins} from './desktop-pins.mjs?v=icon-grid-1';
import {createWorkspace} from './workspace.mjs?v=rm-hints-1';
const $ = (s, root = document) => root.querySelector(s);
const apps = [
  {id:'welcome',name:'Welcome',icon:'✳',color:'#c5e783'},
  {id:'luxury',name:'Luxury Studio',icon:'⌂',color:'#dabe8e'},
  {id:'hardware',name:'Inside the PC',icon:'▦',color:'#86c9c2'},
  {id:'pixel',name:'Pixel Prompt Lab',icon:'✳',color:'#d8f782'},
  {id:'ml',name:'Test Me · Machine Learning',icon:'∴',color:'#e3f79b'},
  {id:'files',name:'Files',icon:'▱',color:'#a9c6d4'},
  {id:'notes',name:'Notes',icon:'≡',color:'#efdc9b'},
  {id:'terminal',name:'Terminal',icon:'›_',color:'#293c3b',ink:'#daeccb'},
  {id:'focus',name:'Focus',icon:'◷',color:'#dbb6a0'},
  {id:'settings',name:'Settings',icon:'⚙',color:'#c8ccbf'},
  {id:'about',name:'About',icon:'d.',color:'#e8eddf'}
];
let topZ = 10, theme = 'midnight';
const themes = {midnight:'#121e2c',forest:'#1b302c',ink:'#282633'};
try {theme=localStorage.getItem('daniel-os-theme') || 'midnight';} catch {}
if (!themes[theme]) theme='midnight';
document.documentElement.style.setProperty('--wall', themes[theme]);
const windows = new Map();
const workspace=createWorkspace({openApp,toast});
let storageFailed=false;
function persist(key,value){try{localStorage.setItem(key,value);storageFailed=false;return true;}catch{storageFailed=true;toast('Storage is unavailable. Export your note to keep it.');return false;}}
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toast.timeout);toast.timeout=setTimeout(()=>$('#toast').classList.remove('visible'),3500);}
function icon(app,active=false){return `<span class="app-icon" style="--tile:${app.color};--ink:${app.ink || '#334138'}">${appSymbol(app.id,active)}</span>`;}
$('#dock').innerHTML=apps.map(app=>`<button data-open="${app.id}" aria-label="Open ${app.name}" title="${app.name}">${icon(app)}<span class="dock-label">${app.name}</span></button>`).join('');
window.addEventListener('desktop-pins-rendered',updateDock);
setupDesktopPins({apps,icon,toast});
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
function animateWindow(win, frames, duration=180) {
 win.getAnimations().forEach(animation=>animation.cancel());
 if(reducedMotion.matches) return Promise.resolve();
 return win.animate(frames,{duration,easing:'cubic-bezier(.2,.8,.2,1)'}).finished.catch(()=>{});
}
function raise(win,id){
 windows.forEach(other=>other.classList.toggle('active',other===win));
 win.style.zIndex=++topZ;$('#active-app').textContent=apps.find(a=>a.id===id).name;updateDock();
}
function focusApp(win){requestAnimationFrame(()=>{if(!win.isConnected||win.classList.contains('hidden'))return;($('textarea, #command',win)||win).focus({preventScroll:true});});}
function frontmost(){
 const visible=[...windows.entries()].filter(([,win])=>!win.classList.contains('hidden')&&!win.dataset.leaving);
 visible.sort((a,b)=>Number(b[1].style.zIndex)-Number(a[1].style.zIndex));
 if(visible.length){raise(visible[0][1],visible[0][0]);focusApp(visible[0][1]);}else {$('#active-app').textContent='Workspace';if(tiled)setTiled(false);}
}
function toggleMaximize(win){
 if(tiled)setTiled(false);
 const before=win.getBoundingClientRect();win.classList.toggle('maximized');
 const after=win.getBoundingClientRect();
 animateWindow(win,[{transform:`translate(${before.x-after.x}px,${before.y-after.y}px) scale(${before.width/after.width},${before.height/after.height})`},{transform:'none'}],240);
}
function clampWindow(win){
 if(win.classList.contains('maximized'))return;
 win.style.left=`${Math.max(10,Math.min(win.offsetLeft,innerWidth-win.offsetWidth-10))}px`;
 win.style.top=`${Math.max(10,Math.min(win.offsetTop,$('#desktop').clientHeight-Math.min(win.offsetHeight,280)-100))}px`;
}
window.addEventListener('resize',()=>windows.forEach(clampWindow));
function updateDock(){
 apps.forEach(app=>{const win=windows.get(app.id),active=!!win&&win.classList.contains('active')&&!win.classList.contains('hidden')&&!win.dataset.leaving;
 document.querySelectorAll(`#dock [data-open="${app.id}"], .pin-launch[data-open="${app.id}"]`).forEach(button=>{button.classList.toggle('running',!!win);button.classList.toggle('app-active',active);button.setAttribute('aria-label',`Open ${app.name}${active?' — active':win?' — open':''}`);button.setAttribute('aria-current',active?'true':'false');const tile=button.querySelector('.app-icon');if(tile)tile.outerHTML=icon(app,active);});
 });
}
let tiled=false;
function setTiled(value){
 value=value&&[...windows.values()].some(win=>!win.classList.contains('hidden'));
 tiled=value;const host=$('#windows');
 if(value){windows.forEach(win=>{if(!win.dataset.floating)win.dataset.floating=JSON.stringify({left:win.style.left,top:win.style.top,width:win.style.width,height:win.style.height});win.classList.remove('maximized');});}
 else windows.forEach(win=>{if(win.dataset.floating){Object.assign(win.style,JSON.parse(win.dataset.floating));delete win.dataset.floating;}clampWindow(win);});
 host.classList.toggle('tiled',value);host.scrollTop=0;$('#tidy').textContent=value?'Float windows':'Arrange windows';$('#tidy').setAttribute('aria-pressed',String(value));
}

function openApp(id){
 const app=apps.find(a=>a.id===id);if(!app)return false;
 if(windows.has(id)){const win=windows.get(id);delete win.dataset.leaving;win.style.pointerEvents='';const hidden=win.classList.contains('hidden');win.classList.remove('hidden');raise(win,id);animateWindow(win,hidden?[{opacity:0,transform:'translateY(35px) scale(.95)'},{opacity:1,transform:'none'}]:[{opacity:.9},{opacity:1}]);focusApp(win);return true;}
 const win=document.createElement('section');win.className='window';if(id==='welcome')win.classList.add('welcome-window');if(id==='luxury')win.classList.add('luxury-window');if(id==='hardware')win.classList.add('hardware-window');if(id==='pixel'||id==='ml')win.classList.add('prompt-window');win.setAttribute('aria-label',app.name);win.setAttribute('role','region');win.tabIndex=-1;
 const count=windows.size;win.style.left=`${Math.min(390+count*25,Math.max(10,innerWidth-630))}px`;win.style.top=`${Math.min(82+count*24,Math.max(10,innerHeight-530))}px`;
 if(id==='welcome'){win.style.left=`${Math.max(10,Math.round((innerWidth-Math.min(760,innerWidth-20))/2))}px`;win.style.top='10px';}
 if(id==='luxury'||id==='hardware'||id==='pixel'||id==='ml'){win.style.left='10px';win.style.top='10px';}
 win.innerHTML=`<header class="titlebar"><div class="controls"><button aria-label="Close ${app.name}" title="Close ${app.name}" data-control="close"></button><button aria-label="Minimize ${app.name}" title="Minimize ${app.name}" data-control="min"></button><button aria-label="Maximize or restore ${app.name}" title="Maximize or restore ${app.name}" data-control="max"></button></div><span class="window-title">${app.name}</span><span class="window-code">0${apps.indexOf(app)+1}</span></header><div class="window-body"></div>`;
 $('#windows').append(win);windows.set(id,win);raise(win,id);updateDock();
 win.addEventListener('pointerdown',()=>raise(win,id));
 win.addEventListener('click',async e=>{
 const action=e.target.closest('[data-control]')?.dataset.control;
 if(action==='max'){toggleMaximize(win);return;}
 if(!['close','min'].includes(action)||win.dataset.leaving)return;
 if(action==='close'&&!workspace.beforeClose(id))return;
 win.dataset.leaving=action;win.style.pointerEvents='none';
 await animateWindow(win,[{opacity:1,transform:'none'},{opacity:0,transform:action==='min'?'translateY(50px) scale(.93)':'scale(.97)'}]);
 if(win.dataset.leaving!==action)return;
 if(action==='close'){win.remove();windows.delete(id);}else win.classList.add('hidden');
 delete win.dataset.leaving;win.style.pointerEvents='';updateDock();frontmost();
 });
 const bar=$('.titlebar',win);let drag,frame=0,dx=0,dy=0;
 bar.addEventListener('dblclick',e=>{if(!e.target.closest('button'))toggleMaximize(win);});
 bar.addEventListener('pointerdown',e=>{
 if(e.button!==0||e.target.closest('button')||win.classList.contains('maximized'))return;
 if(tiled)setTiled(false);
 win.getAnimations().forEach(animation=>animation.cancel());
 drag={x:e.clientX,y:e.clientY,left:win.offsetLeft,top:win.offsetTop};dx=dy=0;
 bar.setPointerCapture(e.pointerId);win.classList.add('dragging');
 });
 bar.addEventListener('pointermove',e=>{
 if(!drag)return;
 dx=Math.max(0,Math.min(innerWidth-win.offsetWidth,drag.left+e.clientX-drag.x))-drag.left;
 dy=Math.max(0,Math.min($('#desktop').clientHeight-140,drag.top+e.clientY-drag.y))-drag.top;
 if(!frame)frame=requestAnimationFrame(()=>{win.style.transform=`translate3d(${dx}px,${dy}px,0)`;frame=0;});
 });
 function finishDrag(){if(!drag)return;cancelAnimationFrame(frame);frame=0;win.style.left=`${drag.left+dx}px`;win.style.top=`${drag.top+dy}px`;win.style.transform='';win.classList.remove('dragging');drag=null;}
 bar.addEventListener('pointerup',finishDrag);bar.addEventListener('pointercancel',finishDrag);bar.addEventListener('lostpointercapture',finishDrag);
 render(id,$('.window-body',win));animateWindow(win,[{opacity:0,transform:'translateY(14px) scale(.975)'},{opacity:1,transform:'none'}],220);focusApp(win);return true;
}
function exportNote(){workspace.exportNote();}
let duration=25,remaining=25*60,endTime=null,timerRunning=false;
function timerSeconds(){return timerRunning?Math.max(0,Math.ceil((endTime-Date.now())/1000)):remaining;}
function updateTimer(){const seconds=timerSeconds();if(timerRunning&&seconds===0){timerRunning=false;remaining=0;toast('Focus session complete. Time for a break.');}const el=$('#focus-time');if(el){el.textContent=`${Math.floor(seconds/60).toString().padStart(2,'0')}:${(seconds%60).toString().padStart(2,'0')}`;$('#timer-toggle').textContent=timerRunning?'Pause':seconds===0?'Start again':'Start focus';}}
function render(id,body){
 if(id==='luxury'){body.classList.add('luxury-body');body.innerHTML='<iframe src="luxury/?v=vesper-mobile-controls-5" title="Luxury building simulator" allow="fullscreen"></iframe>';}
 if(id==='hardware'){body.classList.add('hardware-body');body.innerHTML='<iframe src="inside-pc/?v=inside-pc-1" title="Inside the PC interactive hardware explorer" allow="fullscreen"></iframe>';}
 if(id==='pixel'){body.classList.add('prompt-body');body.innerHTML='<iframe src="prompt-lab/?v=pixel-prompt-2" title="Pixel Prompt Lab web design prompt collection" allow="fullscreen"></iframe>';}
 if(id==='ml'){
  body.classList.add('prompt-body');
  const exam=new URLSearchParams(location.search).get('quiz')==='midterm';
  body.innerHTML=`<iframe src="ml-quiz/${exam?'?mode=midterm&v=bilingual-1':'?v=bilingual-1'}" title="Test Me · Machine Learning"></iframe>`;
 }
 if(id==='welcome')body.innerHTML=`<div class="welcome"><div class="welcome-hero"><div><span class="eyebrow">YOUR LITTLE CREATIVE DESKTOP</span><h2>Make something<br><em>good today.</em></h2><p>Explore ideas, learn by playing, and keep your work close.</p></div><div class="welcome-art" aria-hidden="true"><span class="art-ring"></span><span class="art-tile art-tile-one">✦</span><span class="art-tile art-tile-two">⌘</span><span class="art-tile art-tile-three">↗</span></div></div><div class="welcome-section-head"><span class="eyebrow">START EXPLORING</span><span>Featured apps</span></div><div class="welcome-features"><button data-open="luxury"><span class="feature-art feature-luxury" aria-hidden="true"><i></i></span><span class="feature-copy"><small>DESIGN / 3D</small><strong>Luxury Studio</strong><span>Shape a space worth exploring.</span><b>Open studio ↗</b></span></button><button data-open="hardware"><span class="feature-art feature-hardware" aria-hidden="true"><i></i></span><span class="feature-copy"><small>LEARN / 3D</small><strong>Inside the PC</strong><span>See what makes a computer work.</span><b>Explore parts ↗</b></span></button><button data-open="pixel"><span class="feature-art feature-pixel" aria-hidden="true"><i>✳</i></span><span class="feature-copy"><small>CREATE / WEB</small><strong>Pixel Prompt Lab</strong><span>Turn a rough idea into a sharp brief.</span><b>Make a prompt ↗</b></span></button></div><div class="welcome-section-head welcome-tools-head"><span class="eyebrow">YOUR EVERYDAY TOOLS</span><span>Pick up where you left off</span></div><div class="welcome-tools"><button data-open="ml">∴ <span>Test Me · Machine Learning</span></button><button data-open="notes">≡ <span>Notes</span></button><button data-open="files">▱ <span>Files</span></button><button data-open="focus">◷ <span>Focus</span></button></div><div class="welcome-footer"><span>DRAG APPS FROM THE DOCK TO PIN THEM</span><span>⌘ K / Ctrl K to find any app</span></div></div>`;
 if(['notes','files','terminal'].includes(id)){workspace.render(id,body);return;}
 if(id==='focus'){
 body.innerHTML=`<div class="timer"><span class="eyebrow">ONE THING AT A TIME</span><div class="time" id="focus-time"></div><p>Give your next idea a little uninterrupted time.</p><p><label>Session <select id="duration"><option value="25">25 minutes</option><option value="50">50 minutes</option><option value="5">5 minute break</option></select></label></p><button class="primary" id="timer-toggle">Start focus</button><button class="secondary" id="timer-reset">Reset</button></div>`;
 $('#timer-toggle').onclick=()=>{if(timerRunning){remaining=timerSeconds();timerRunning=false;}else{if(remaining===0)remaining=Number($('#duration').value)*60;endTime=Date.now()+remaining*1000;timerRunning=true;}updateTimer();};
 $('#duration').value=String(duration);$('#timer-reset').onclick=()=>{duration=Number($('#duration').value);timerRunning=false;remaining=duration*60;updateTimer();};$('#duration').onchange=$('#timer-reset').onclick;updateTimer();
 }
 if(id==='settings'){
 body.innerHTML=`<div class="settings"><span class="eyebrow">MAKE IT FEEL LIKE YOU</span><h2>Your desktop</h2><p>Choose a backdrop for your day.</p><div class="swatches">${Object.entries(themes).map(([name,color])=>`<button data-theme="${name}" style="--color:${color}">${name[0].toUpperCase()+name.slice(1)}</button>`).join('')}</div><h2 style="margin-top:30px">A little more personal</h2><p>Files, notes, and wallpaper stay in this browser. Export a note or use download in Terminal to take a file to another device.</p><button class="secondary" id="backup">Export my note ↗</button></div>`;
 $('.swatches',body).onclick=e=>{const name=e.target.dataset.theme;if(name)setTheme(name);};$('#backup').onclick=exportNote;markTheme();
 }
 if(id==='about')body.innerHTML=`<div class="about"><span class="badge">PERSONAL WORKSPACE / VERSION 1.0</span><h2>Daniel OS.</h2><p>A small home for thoughts, tools, and whatever comes next. Open a few apps, move things around, and make it yours.</p><p>This is a browser desktop. Files, Notes, and Terminal share virtual folders saved in this browser. Use help in Terminal to explore file commands. Keep this tab open for focus reminders.</p><p>Desktop interaction inspired by <a href="https://termcavetw.vercel.app" target="_blank" rel="noopener noreferrer">termcave ↗</a>. Independently built for GitHub Pages.</p></div>`;
}
function markTheme(){document.querySelectorAll('[data-theme]').forEach(el=>{el.classList.toggle('selected',el.dataset.theme===theme);el.setAttribute('aria-pressed',el.dataset.theme===theme);});}
function setTheme(name){theme=name;document.documentElement.style.setProperty('--wall',themes[name]);persist('daniel-os-theme',name);markTheme();}
document.addEventListener('click',e=>{const target=e.target.closest('[data-open]');if(target)openApp(target.dataset.open);});
$('#home').onclick=()=>openApp('welcome');$('#wallpaper').onclick=()=>openApp('settings');
$('#tidy').onclick=()=>setTiled(!tiled);
let selectedResult=0;
function selectResult(index){const buttons=[...document.querySelectorAll('[data-launch]')];selectedResult=Math.max(0,Math.min(index,buttons.length-1));buttons.forEach((button,i)=>{button.classList.toggle('selected',i===selectedResult);});buttons[selectedResult]?.scrollIntoView({block:'nearest'});}
function searchResults(){const query=$('#app-search').value.toLowerCase();const results=apps.filter(a=>a.name.toLowerCase().includes(query));$('#search-results').innerHTML=results.length?results.map(a=>`<button data-launch="${a.id}">${icon(a)}<span>${a.name}</span></button>`).join(''):'<p style="padding:18px;color:#73816a">No apps found. Try another name.</p>';selectResult(0);}
function showLauncher(){if(!$('#launcher').open)$('#launcher').showModal();$('#app-search').value='';searchResults();$('#app-search').focus();}
$('#launcher').addEventListener('click',e=>{if(e.target===$('#launcher')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
$('#search-button').onclick=showLauncher;$('#close-search').onclick=()=>$('#launcher').close();$('#app-search').oninput=searchResults;
$('#app-search').onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();selectResult(selectedResult+(e.key==='ArrowDown'?1:-1));}if(e.key==='Enter'){const id=$('[data-launch].selected')?.dataset.launch;if(id){$('#launcher').close();openApp(id);}}};
$('#search-results').onclick=e=>{const id=e.target.closest('[data-launch]')?.dataset.launch;if(id){$('#launcher').close();openApp(id);}};
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();showLauncher();}});
function tick(){const now=new Date();$('#clock').textContent=now.toLocaleDateString(undefined,{month:'short',day:'numeric'})+'  '+now.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'});updateTimer();}
setInterval(tick,1000);tick();openApp('welcome');if(['luxury','hardware','pixel','ml'].includes(new URLSearchParams(location.search).get('app')))openApp(new URLSearchParams(location.search).get('app'));
const context=document.modelContext;
if(context?.registerTool){
 const lifecycle=new AbortController();
 const tool={name:'open_workspace_app',title:'Open workspace app',description:'Open or restore a Daniel OS app on the visible desktop.',inputSchema:{type:'object',properties:{app:{type:'string',enum:apps.map(a=>a.id)}},required:['app'],additionalProperties:false},annotations:{readOnlyHint:false,untrustedContentHint:false},execute(input){if(!input||typeof input!=='object'||Object.keys(input).some(k=>k!=='app')||!apps.some(a=>a.id===input.app))throw new Error('Choose a valid workspace app.');openApp(input.app);return {opened:input.app};}};
 try{Promise.resolve(context.registerTool(tool,{signal:lifecycle.signal})).catch(()=>{});}catch{}
 window.addEventListener('pagehide',()=>lifecycle.abort(),{once:true});
}
