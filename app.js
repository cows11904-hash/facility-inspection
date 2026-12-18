const $=id=>document.getElementById(id),app=$('app'),pop=$('pop'),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const date=()=>new Date().toLocaleDateString('sv-SE'),time=()=>new Date().toLocaleTimeString('ko-KR')
const sites=JSON.parse(localStorage.sites||'null')||['솔빛마을 동측','한들공원 입구','푸른길 북측','새봄광장 앞'].map((name,i)=>({name,id:'BUS-00'+(i+1),type:'버스승강장',items:['구조물 · 외관 파손','조명 · 점등 상태',i%2?'의자 · 고정 상태':'온열의자 · 작동 상태']}))
let db,logs=[]
const req=indexedDB.open('facility-demo',1)
req.onupgradeneeded=()=>req.result.createObjectStore('logs',{keyPath:'key'})
req.onerror=()=>app.textContent='브라우저 저장소를 사용할 수 없습니다.'
req.onsuccess=()=>{db=req.result;const r=db.transaction('logs').objectStore('logs').getAll();r.onsuccess=()=>{logs=r.result.sort((a,b)=>b.key.localeCompare(a.key));route()}}
function route(){if(location.hash==="#report-2026-12-17")return report(true);const i=sites.findIndex(s=>s.id===location.hash.slice(1));if(i>=0)check(i);else if(location.hash)app.textContent='이 기기에 등록되지 않은 시설입니다. 기본 예시 시설로 시험하세요.';else home()}
window.onhashchange=route
function clean(){if(location.hash)history.replaceState(null,'',location.href.split('#')[0]);window.scrollTo(0,0)}
function status(l){return !l?'미점검':l.answers.includes('불량')?'불량':'완료'}
function home(filter='전체'){
clean()
let rows=sites.map((s,i)=>({s,i,l:logs.find(x=>x.id===s.id&&x.day===date())}))
let done=rows.filter(x=>x.l).length
app.innerHTML=`<div class="line"><h1>오늘의 점검 현황</h1><span class="sub">${date()}</span></div><div class="cards">${['전체 시설','점검 완료','미점검','불량 시설'].map((t,i)=>'<article>'+t+'<b>'+[rows.length,done,rows.length-done,rows.filter(x=>status(x.l)==='불량').length][i]+'</b></article>').join('')}</div>
<section><div class="line"><b>오늘의 점검률</b><b>${Math.round(done/rows.length*100)}%</b></div><progress max="${rows.length}" value="${done}"></progress></section>
<section><div class="line"><h2>시설별 점검</h2><select aria-label="점검 상태" onchange="home(this.value)">${['전체','미점검','완료','불량'].map(x=>'<option '+(x===filter?'selected':'')+'>'+x+'</option>').join('')}</select></div><p class="sub">모든 시설을 일일 점검으로 가정합니다. 불량도 완료 건수에 포함됩니다.</p>
${rows.filter(x=>filter==='전체'||filter===status(x.l)).map(({s,i,l})=>`<div class="line item"><div><b>${esc(s.name)}</b><br><small>${esc(s.type)} · ${s.id} · ${s.items.length}개 항목</small></div><div class="line"><span class="tag ${!l?'wait':status(l)==='불량'?'bad':''}">${status(l)}</span><button onclick="qr(${i})">QR</button><button class="primary" onclick="location.hash='${s.id}'">점검하기</button></div></div>`).join('')||'해당 시설이 없습니다.'}</section>`
}
function add(){clean();app.innerHTML=`<form><h1>시설 등록</h1><section><label>관리 유형<input name="typeName" required value="버스승강장" maxlength="30"></label><label>시설명<input name="titleName" required maxlength="60"></label><label>설비 및 점검 항목 · 한 줄에 하나씩<textarea rows="6" name="items" required maxlength="1500">조명 · 점등 상태
의자 · 고정 상태</textarea></label><button class="primary">시설 저장</button></section></form>`;document.querySelector('form').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target),items=f.get('items').split('\n').map(x=>x.trim()).filter(Boolean),name=f.get('titleName').trim(),type=f.get('typeName').trim();if(!items.length||!name||!type)return alert('모든 항목을 입력하세요.');sites.push({name,type,items,id:'F-'+crypto.randomUUID()});localStorage.sites=JSON.stringify(sites);home()}}
function qr(i){
const s=sites[i],url=location.href.split('#')[0]+'#'+s.id
pop.innerHTML='<b>'+esc(s.name)+'</b><p><canvas></canvas></p><p class="sub">'+(location.protocol==='file:'?'PC 파일 주소는 휴대폰에서 열리지 않습니다.':i<4?'기본 예시 시설 · 테스트용':'추가 시설은 등록한 브라우저에서만 열립니다.')+'</p><button onclick="pop.close()">닫기</button>'
const q=new QR(0,0);q.addData(url);q.make();const c=pop.querySelector('canvas'),ctx=c.getContext('2d'),n=q.getModuleCount();c.width=c.height=(n+8)*8;ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='black';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))ctx.fillRect((x+4)*8,(y+4)*8,8,8);pop.showModal()}
function check(i){
const s=sites[i],start=time();window.scrollTo(0,0)
app.innerHTML=`<form><small>${s.id} · 시작 ${start}</small><h1>${esc(s.name)}</h1><label>가상 점검자 <select name="worker"><option>담당자 A</option><option>담당자 B</option></select></label>${s.items.map((x,j)=>`<section><b>${esc(x)}</b><div class="options">${['정상','불량','해당없음'].map(a=>`<label><input type="radio" name="a${j}" value="${a}" required>${a}</label>`).join('')}</div><input aria-label="사진 첨부" type="file" accept="image/*" name="p${j}" onchange="this.nextElementSibling.src=this.files.length?URL.createObjectURL(this.files[0]):''"><img alt=""></section>`).join('')}<textarea aria-label="메모" name="note" placeholder="특이사항" maxlength="500"></textarea><button class="primary">점검 완료</button></form>`
document.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);e.target.querySelector('button').disabled=true;try{let photos=[];for(let j=0;j<s.items.length;j++){let file=f.get('p'+j);if(!file.size){photos.push('');continue}const im=await createImageBitmap(file),c=document.createElement('canvas'),scale=Math.min(1,1100/Math.max(im.width,im.height));c.width=im.width*scale;c.height=im.height*scale;c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close();photos.push(c.toDataURL('image/jpeg',.78))}
await save([{...s,key:new Date().toISOString()+crypto.randomUUID(),day:date(),start,end:time(),worker:f.get('worker'),answers:s.items.map((_,j)=>f.get('a'+j)),note:f.get('note'),photos}]);report()}catch{alert('저장 실패. 사진 형식과 저장 공간을 확인하세요.');e.target.querySelector('button').disabled=false}}}
function save(arr){return new Promise((resolve,reject)=>{const tx=db.transaction('logs','readwrite');tx.oncomplete=()=>{logs=logs.concat(arr).sort((a,b)=>b.key.localeCompare(a.key));resolve()};tx.onabort=reject;for(const l of arr)tx.objectStore('logs').add(l)})}
const sampleDay='2026-12-17'
const sampleSites=sites.filter(s=>/^BUS-00[1-4]$/.test(s.id))
const sampleLogs=[
 ['BUS-003','담당자 B','14:08','14:15',['정상','정상','정상'],'온열의자 작동 확인.'],
 ['BUS-002','담당자 A','10:21','10:29',['정상','불량','정상'],'우측 조명 1개 미점등. 보수 요청 후 재점검 예정.'],
 ['BUS-001','담당자 A','09:10','09:16',['정상','정상','정상'],'외관 및 설비 상태 양호.']
].map(([id,worker,start,end,answers,note])=>({...sampleSites.find(s=>s.id===id),day:sampleDay,worker,start,end,answers,note,photos:[]}))
function report(sample=false){
 clean()
 if(sample)history.replaceState(null,'','#report-2026-12-17')
 const rows=sample?sampleLogs:logs
 const pending=sampleSites.filter(s=>!rows.some(l=>l.id===s.id))
 const bad=rows.filter(l=>status(l)==='불량').length
 app.innerHTML=`<div class="line"><h1>통합 보고서</h1><button onclick="print()">인쇄 / PDF</button></div>
 <div class="line" style="margin-bottom:16px"><button class="${sample?'primary':''}" onclick="report(true)">12월 17일 예시 보고서</button><button class="${sample?'':'primary'}" onclick="report()">이 기기의 기록 (${logs.length})</button></div>
 ${sample?`<section><div class="line"><h2>2026년 12월 17일 · 버스승강장</h2><span class="tag">가상 데이터</span></div>
 <div class="cards">${[['점검률','75%'],['대상','4곳'],['점검 완료','3곳'],['미점검','1곳']].map(([a,b])=>'<article>'+a+'<b>'+b+'</b></article>').join('')}</div>
 <progress max="4" value="3"></progress><p>정상 2곳 · 불량 1곳 · 미점검 1곳</p>
 <div class="item"><span class="tag bad">보수 필요</span> 한들공원 입구 · 우측 조명 미점등</div>
 <div class="item"><span class="tag wait">미점검</span> ${pending.map(s=>esc(s.name)).join(', ')}</div></section>`:
 `<div class="line"><button onclick="download()">자료 내보내기</button><label class="btn">자료 가져오기<input hidden type="file" accept=".json" onchange="restore(this.files[0])"></label></div><p>누적 점검 ${rows.length}건 · 불량 포함 ${bad}건</p>`}
 ${rows.map(l=>`<section><div class="line"><b>${esc(l.name)}</b><strong class="tag ${status(l)==='불량'?'bad':''}">${status(l)==='불량'?'불량':'정상'}</strong></div><p class="sub">${esc(l.day)} · ${esc(l.worker)} · ${esc(l.start)} ~ ${esc(l.end)}</p>${l.items.map((x,j)=>`<div class="line item">${esc(x)}<b style="color:${l.answers[j]==='불량'?'#b33c18':'inherit'}">${esc(l.answers[j])}</b></div>${l.photos[j]?'<img alt="점검 사진" src="'+esc(l.photos[j])+'">':''}`).join('')}${esc(l.note)}</section>`).join('')||'<section>아직 완료한 점검이 없습니다.</section>'}`
}
function download(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({sites,logs})],{type:'application/json'}));a.download='demo-'+date()+'.json';a.click()}
async function restore(file){if(!file)return;try{
const d=JSON.parse(await file.text()),valid=s=>/^F-[a-f0-9-]{36}$|^BUS-00[1-4]$/.test(s.id)&&typeof s.name==='string'&&typeof s.type==='string'&&Array.isArray(s.items)&&s.items.length&&s.items.every(x=>typeof x==='string')
if(!d.sites.every(valid)||!d.logs.every(l=>valid(l)&&typeof l.key==='string'&&Array.isArray(l.answers)&&Array.isArray(l.photos)&&l.photos.every(p=>p===''||/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(p))))throw Error()
const extra=d.sites.filter(s=>!sites.some(x=>x.id===s.id)),fresh=d.logs.filter(l=>!logs.some(x=>x.key===l.key));await save(fresh);sites.push(...extra);localStorage.sites=JSON.stringify(sites);report();alert('새 시설 '+extra.length+'개, 점검 '+fresh.length+'건을 가져왔습니다.')
}catch{alert('자료를 가져오지 못했습니다. 내보낸 파일을 확인하세요.')}}
