/* 日常韓語片語 500
   給初學者的韓語日常片語 App（純 JavaScript，可離線）。
   段落：1 版本與工具 2 學習紀錄 3 發音、語音辨識與評分 4 今日 5 學習卡片（看韓文想中文、看中文說韓文）
         6 片語清單 7 測驗 8 字母（字母表、拼字、字母小測驗、音變、說話的禮貌程度） 9 聽力自動播放 10 進度與設定 11 啟動與更新 */
'use strict';
/* ---------- 1 版本與工具 ---------- */
const APP_VERSION='1.1.0';
const WHATSNEW='🎭 日常對話 20 段：先聽整段，再選一個角色，用 🎤 說出你的台詞';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pad=n=>String(n).padStart(2,'0');
const dstr=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>dstr(new Date());
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return dstr(d)};
function toast(m,ms){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),ms||2200)}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* 資料：PH 每筆 [id, 情境, 級別, 韓文, 羅馬拼音, 中文, 例句, 例句拼音, 例句中文, 語氣, 小提醒] */
const P=window.PH.map(r=>({id:r[0],c:r[1],lv:r[2],p:r[3],r:r[4],zh:r[5],ex:r[6],exr:r[7],exz:r[8],t:r[9],n:r[10]}));
const BYID=Object.fromEntries(P.map(x=>[x.id,x]));
/* 日常對話：{id, c 情境, lv 級別, t 標題, r 角色名字, k 角色的韓文名字, l 台詞 [[0＝A／1＝B, 韓文, 拼音, 中文]], ph 用到的片語} */
const DLG=window.DIALOGS||[],DBYID=Object.fromEntries(DLG.map(d=>[d.id,d]));
const LV=window.LEVELS,CAT=Object.fromEntries(window.CATS.map(c=>[c.id,c])),TONE=window.TONES;
const lvTag=n=>`<span class="lv lv${n}">${LV[n-1].zh}</span>`;
/* 語氣標籤：正式（-ㅂ니다）、禮貌（-요）、半語、通用 */
const toneTag=t=>`<span class="tone t${t}" title="${esc(TONE[t].d)}">${TONE[t].zh}</span>`;
const ko=(s,cls)=>`<span lang="ko"${cls?` class="${cls}"`:''}>${esc(s)}</span>`;
/* 羅馬拼音：設定可以關掉（熟了以後只看韓文字） */
const romLine=(r,cls)=>store.set.rom?`<span class="rom${cls?' '+cls:''}">${esc(r)}</span>`:'';
/* 共用的全螢幕畫面（學習卡片、測驗、聽力播放、字母小測驗）：開新的之前先停掉朗讀和錄音 */
function openOverlay(){stopAll();$('#study').hidden=false;document.body.style.overflow='hidden';$('#study').scrollTop=0}
function closeOverlay(){stopAll();$('#study').hidden=true;document.body.style.overflow='';render()}
/* ---------- 2 學習紀錄（只存在這支手機的瀏覽器） ----------
   和英文版（phrases500v1）放在同一個網站底下，所以用不同的名稱，互不影響 */
const KEY='kophrases500v1';
const IV=[0,1,2,4,7,15,30,60,120];  /* 級數 0–8 的複習間隔（天） */
const KNOWN_STAGE=5;                /* 級數 5 以上＝已會 */
let store=load();
function blank(){return{v:1,s:{},fav:[],days:{},quiz:[],hq:[],dlg:{},lastVer:'',lastBackup:'',set:{lv:1,newN:10,rate:0.9,fs:17,theme:'auto',speakReview:true,rom:true,dlgDiff:'ko',dlgAuto:true,lsZh:true,lsEx:true,lsRep:1,lsGap:false}}}
function load(){try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&o.v===1){const b=blank();o.set=Object.assign(b.set,o.set||{});return Object.assign(b,o)}}catch(e){}return blank()}
function save(){try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){toast('⚠️ 無法儲存學習紀錄')}}
const rec=id=>store.s[id];
function status(id){const r=rec(id);if(!r)return'new';return r.st>=KNOWN_STAGE?'known':'learn'}
const isDue=id=>{const r=rec(id);return!!r&&r.due<=today()};
function grade(id,ok){
  const r=store.s[id]||(store.s[id]={st:0,due:today(),n:0,ok:0,ng:0,f:today()});  /* f＝第一次學的日期 */
  r.n++;if(ok){r.ok++;r.st=Math.min(8,r.st+1)}else{r.ng++;r.st=0}
  r.due=addDays(today(),IV[r.st]);
  store.days[today()]=(store.days[today()]||0)+1;save();
}
function markKnown(id,on){if(on){store.s[id]=Object.assign(rec(id)||{n:0,ok:0,ng:0,f:today()},{st:KNOWN_STAGE+1,due:addDays(today(),IV[KNOWN_STAGE+1])})}else delete store.s[id];save()}
function toggleFav(id){const i=store.fav.indexOf(id);i<0?store.fav.push(id):store.fav.splice(i,1);save()}
const daysSince=d=>Math.round((new Date(today()+'T12:00:00')-new Date(d+'T12:00:00'))/864e5);
/* 常忘的片語：答錯過的，先排答錯次數多的、再排級數低的 */
function weakList(n){return P.filter(x=>{const r=rec(x.id);return r&&r.ng>0}).sort((a,b)=>(rec(b.id).ng-rec(a.id).ng)||(rec(a.id).st-rec(b.id).st)).slice(0,n)}
function addPractice(n){store.days[today()]=(store.days[today()]||0)+n;save()}
function streak(){let n=0,d=today();if(!store.days[d])d=addDays(d,-1);while(store.days[d]){n++;d=addDays(d,-1)}return n}
/* ---------- 3 發音、語音辨識與評分 ---------- */
let voice=null,voice2=null,zhVoice=null,voicesLoaded=false;
function pickVoice(){
  const v=speechSynthesis.getVoices(),k=v.filter(x=>/^ko([-_]|$)/i.test(x.lang));
  if(v.length)voicesLoaded=true;
  voice=k.find(x=>/natural|google|yuna|sunhi|heami|online/i.test(x.name))||k[0]||null;
  /* 對話的第二個角色：手機有第二個韓文聲音就用它（男聲優先） */
  voice2=k.find(x=>x!==voice&&/injoon|hyunsu|minsu|male|남/i.test(x.name))||k.find(x=>x!==voice)||null;
  zhVoice=v.find(x=>/^zh[-_]TW/i.test(x.lang))||v.find(x=>/^(zh[-_]HK|yue)/i.test(x.lang))||v.find(x=>/^(zh|cmn)/i.test(x.lang))||null;
}
if('speechSynthesis' in window){pickVoice();speechSynthesis.onvoiceschanged=()=>{pickVoice();if(cur==='today'||cur==='stats')render()}}
/* 手機沒有韓文語音時，朗讀會用別的語言念（念不出韓文）：提醒去下載 */
const noKoVoice=()=>('speechSynthesis' in window)&&voicesLoaded&&!voice;
const KO_VOICE_HELP='這支手機沒有韓文語音，朗讀會念不出韓文。iPhone：設定 › 輔助使用 › 朗讀內容 › 聲音 › 韓文，下載一個聲音；Android：設定裡搜尋「文字轉語音」，在 Google 語音服務下載韓文。下載後重新開啟 App。';
function speak(text,slow){
  if(!('speechSynthesis' in window)){toast('這個瀏覽器不支援朗讀');return}
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(String(text).replace(/…/g,''));
  u.lang='ko-KR';if(voice)u.voice=voice;u.rate=slow?0.6:store.set.rate;try{speechSynthesis.speak(u)}catch(e){}
}
/* 念完才繼續（聽力播放、字母頁用）；有些瀏覽器不會通知念完，所以也用時間上限 */
function speakP(text,o={}){return new Promise(res=>{
  if(!('speechSynthesis' in window)){res();return}
  const zh=o.lang==='zh',txt=String(text).replace(/…/g,'');
  const u=new SpeechSynthesisUtterance(txt);u.lang=zh?'zh-TW':'ko-KR';
  const vv=zh?zhVoice:(o.voice||voice);if(vv)u.voice=vv;if(o.pitch)u.pitch=o.pitch;
  u.rate=o.rate||(zh?1:store.set.rate);
  let done=false;const fin=()=>{if(!done){done=true;clearTimeout(t);res()}};
  const t=setTimeout(fin,1500+txt.length*(zh?280:230)/u.rate);
  u.onend=fin;u.onerror=fin;
  try{speechSynthesis.speak(u)}catch(e){fin()}
})}
function stopSpeak(){try{speechSynthesis.cancel()}catch(e){}}
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let recNow=null;
/* 錄一次音（韓文），回傳辨識出的幾種可能（最多 3 種） */
function recognize(){return new Promise((res,rej)=>{
  if(!SR){rej('unsupported');return}
  stopSpeak();stopRec();
  const r=new SR();r.lang='ko-KR';r.interimResults=false;r.maxAlternatives=3;recNow=r;
  let got=false;
  r.onresult=e=>{got=true;res([...e.results[0]].map(a=>a.transcript))};
  r.onerror=e=>{if(!got){got=true;rej(e.error||'error')}};
  r.onend=()=>{if(recNow===r)recNow=null;if(!got){got=true;rej('no-speech')}};
  try{r.start()}catch(e){got=true;rej('busy')}
})}
function stopRec(){const r=recNow;recNow=null;try{r&&r.abort()}catch(e){}}
/* iPhone／iPad：朗讀在靜音模式下沒有聲音（瀏覽器的限制，只能提醒）；語音辨識要打開「聽寫」 */
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const IOS_MUTE='🔇 iPhone 開著靜音模式時聽不到朗讀：請關掉靜音（側邊開關或控制中心的鈴聲按鈕），再調大音量。';
const recErr=e=>e==='not-allowed'?(IOS?'請允許這個網站使用麥克風：Safari 網址列的 aA 按鈕 › 網站設定 › 麥克風 › 允許。':'請允許這個網站使用麥克風（網址列左邊的圖示 › 網站設定 › 麥克風 › 允許）。')
  :e==='service-not-allowed'?(IOS?'iPhone 的語音辨識要先打開「聽寫」：設定 › 一般 › 鍵盤 › 啟用聽寫（或打開 Siri），再試一次。':'這個瀏覽器不能用語音辨識，請改用 Chrome 或 Safari。')
  :e==='unsupported'?'這個瀏覽器不支援語音辨識（可用 Chrome 或 Safari）。'
  :e==='network'?'語音辨識需要網路，請確認網路連線。'
  :e==='audio-capture'?'找不到麥克風，請確認沒有其他 App 正在用麥克風。'
  :e==='language-not-supported'?'這支手機的語音辨識不支援韓文：iPhone 請在 設定 › 一般 › 鍵盤 加入「韓文」鍵盤後再試。'
  :'沒有聽清楚，請再按一次 🎤';
/* 韓文的字（音節）：가–힣 */
const H0=0xAC00,isH=c=>c>='가'&&c<='힣';
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',JUNG='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ',JONG=['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
const dec=c=>{const s=c.charCodeAt(0)-H0;return[Math.floor(s/588),Math.floor(s%588/28),s%28]};
const comp=(a,b,c)=>String.fromCharCode(H0+(a*21+b)*28+c);
/* 評分用：ㅐ／ㅔ、ㅒ／ㅖ、ㅙ／ㅞ／ㅚ 現在唸起來幾乎一樣（돼요＝되요、뭐예요＝뭐에요），當成同一個字 */
function foldSyl(c){let[a,b,d]=dec(c);if(b===1)b=5;else if(b===3)b=7;else if(b===10||b===11)b=15;if(b===7&&a===11)b=5;return comp(a,b,d)}
/* 數字：辨識結果常寫成阿拉伯數字（3시、5분、10000원），換成韓文唸法再比（漢字數字、固有數字兩種都試） */
const SINO=['','일','이','삼','사','오','육','칠','팔','구'];
function sino(n){if(!n)return'영';let s='';const m=Math.floor(n/10000);if(m)s+=(m>1?sino(m):'')+'만';n%=10000;[[1000,'천'],[100,'백'],[10,'십']].forEach(([v,w])=>{const d=Math.floor(n/v);if(d)s+=(d>1?SINO[d]:'')+w;n%=v});return s+SINO[n]}
const NAT=['','한','두','세','네','다섯','여섯','일곱','여덟','아홉'],NTEN=['','열','스물','서른','마흔','쉰','예순','일흔','여든','아흔'];
function native(n){if(n<1||n>99)return null;if(n===20)return'스무';return NTEN[Math.floor(n/10)]+NAT[n%10]}
/* 外來語的不同寫法：辨識結果換成 App 裡的標準寫法再比（口語常說 화이팅，標準寫法 파이팅） */
const ALIAS=[[/화이팅/g,'파이팅']];
function numVariants(s){
  s=ALIAS.reduce((t,[a,b])=>t.replace(a,b),String(s)).replace(/(\d),(?=\d{3})/g,'$1').replace(/\+/g,' 플러스 ');
  if(!/\d/.test(s))return[s];
  return[s.replace(/\d+/g,d=>sino(+d)),s.replace(/\d+/g,d=>native(+d)||sino(+d))];
}
const sylls=s=>[...String(s)].filter(isH).map(foldSyl);
/* 人名辨識常寫成別的字（민지 → 민주），不算分 */
const NAMESKIP=['김민수','이민수','민지','준호','지은','민수','타이베이'];
/* 照順序比對（最長共同子序列），回傳原句裡被聽到的字的位置 */
function lcsHit(a,b){
  const n=a.length,m=b.length,dp=Array.from({length:n+1},()=>new Uint16Array(m+1));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)dp[i][j]=a[i]===b[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
  const hit=new Set();let i=0,j=0;
  while(i<n&&j<m){if(a[i]===b[j]){hit.add(i);i++;j++}else if(dp[i+1][j]>=dp[i][j+1])i++;else j++}
  return hit;
}
/* 分數＝原句的字（音節）有幾成被聽到；空格、標點不算。html：綠色＝聽到、紅色＝沒聽到、灰色＝人名不算分 */
function scoreSpeech(target,alts,skip){
  const t=String(target),ch=[...t],skipAt=new Set();
  [...NAMESKIP,...(skip||[])].forEach(nm=>{let i=t.indexOf(nm);while(i>=0){for(let k=0;k<nm.length;k++)skipAt.add(i+k);i=t.indexOf(nm,i+nm.length)}});
  const pos=[],tg=[];ch.forEach((c,i)=>{if(isH(c)&&!skipAt.has(i)){pos.push(i);tg.push(foldSyl(c))}});
  let best=new Set(),bestN=-1;
  (alts||[]).forEach(a=>numVariants(a).forEach(v=>{const h=lcsHit(tg,sylls(v));if(h.size>bestN){bestN=h.size;best=h}}));
  const hitAt=new Set([...best].map(k=>pos[k]));
  const score=tg.length?Math.round(Math.max(0,bestN)/tg.length*100):100;
  let html='',cls=null,buf='';
  const flush=()=>{if(buf)html+=cls?`<span class="${cls}">${esc(buf)}</span>`:esc(buf);buf=''};
  ch.forEach((c,i)=>{const k=!isH(c)?null:skipAt.has(i)?'skip':hitAt.has(i)?'hit':'miss';if(k!==cls){flush();cls=k}buf+=c});flush();
  return{score,html:`<span lang="ko">${html}</span>`,heard:(alts||[])[0]||''};
}
const scoreLine=r=>`${r.score>=80?'👍':'💪'} ${r.score} 分：${r.html}<br><small class="muted">聽到：<span lang="ko">${esc(r.heard)}</span></small>`;
/* 🎤 跟著說（看著句子念） */
function listen(target,box,cb){
  if(!SR){box.textContent=recErr('unsupported');return}
  box.innerHTML='🎤 請說：'+ko(target);
  recognize().then(alts=>{const r=scoreSpeech(target,alts);box.innerHTML=scoreLine(r);cb&&cb(r)}).catch(e=>{box.textContent=recErr(e)});
}
/* 💡 提示：第一次＝每個詞的第一個字＋其他字的子音（감사합니다 → 감ㅅㅎㄴㄷ）；第二次＝羅馬拼音 */
const choHint=t=>String(t).split(' ').map(w=>{let first=true;return[...w].map(c=>{if(!isH(c))return c;if(first){first=false;return c}return CHO[dec(c)[0]]}).join('')}).join(' ');
/* ---------- 4 今日 ---------- */
function newQueue(lv){
  /* 未學的片語：先選定的級別，各情境輪流 */
  const pick=l=>{const by={};P.filter(x=>x.lv===l&&!rec(x.id)).forEach(x=>(by[x.c]=by[x.c]||[]).push(x));const lists=Object.values(by),out=[];let i=0;while(lists.some(a=>i<a.length)){lists.forEach(a=>{if(i<a.length)out.push(a[i])});i++}return out};
  let out=pick(lv);for(let l=lv+1;out.length<store.set.newN&&l<=5;l++)out=out.concat(pick(l));
  return out;
}
const dueList=()=>P.filter(x=>isDue(x.id)).sort((a,b)=>rec(a.id).due.localeCompare(rec(b.id).due)||a.lv-b.lv);
function lvStats(l){const a=P.filter(x=>!l||x.lv===l);return{all:a.length,learn:a.filter(x=>rec(x.id)).length,known:a.filter(x=>status(x.id)==='known').length}}
function renderToday(){
  const lv=store.set.lv,due=dueList(),nq=newQueue(lv).slice(0,store.set.newN),done=store.days[today()]||0;
  const tot=lvStats(0);
  /* 目標數量依字庫計算（入門＋基礎、＋實用、＋進階、＋熟練的累計數） */
  const cum=l=>P.filter(x=>x.lv<=l).length;
  const goal=[[cum(2),'入門＋基礎','能打招呼、點餐、問路，應付旅行的基本對話'],[cum(3),'＋實用','旅行和日常大部分情境都能開口'],[cum(4),'＋進階','說得自然又有禮貌，能簡單聊天'],[cum(5),'＋熟練','聽得懂韓劇裡常見的口語說法']];
  const next=goal.find(g=>tot.learn<g[0])||goal[3];
  const lvCard=`<div class="card"><h2>我的級別</h2><div class="chips" id="lvPick">${LV.map(l=>`<button class="chip ${l.n===lv?'on':''}" data-lv="${l.n}">${l.n}. ${l.zh}</button>`).join('')}</div>
   <p class="muted">${lvTag(lv)} ${LV[lv-1].d}（${lvStats(lv).all} 個）</p></div>`;
  /* 第一次用：先介紹字母、選級別；之後：今天的學習放最上面 */
  const intro=tot.learn?'':`<div class="card first"><h2>👋 第一次學韓文？</h2><p class="muted">韓文字是用子音和母音拼起來的，像注音一樣：ㅎ＋ㅏ＋ㄴ＝<span lang="ko">한</span>。先到「🔤 字母」頁花 10 分鐘認識字母，再開始學片語。每個片語都有羅馬拼音和朗讀，還看不懂韓文字也能先開口。</p><button class="btn" id="goHangul">🔤 先認識字母</button></div>`;
  $('#pg-today').innerHTML=`${intro}${tot.learn?'':lvCard}
  ${noKoVoice()?`<div class="card warnbox"><h2>🔇 沒有韓文語音</h2><p class="muted">${KO_VOICE_HELP}</p></div>`:''}
  <div class="card"><h2>今天的學習</h2>
   <div class="kpis"><div><b>${due.length}</b><span>待複習</span></div><div><b>${nq.length}</b><span>新片語</span></div><div><b>${done}</b><span>今天已練</span></div></div>
   <p></p><button class="btn pri big" id="goStudy" ${due.length+nq.length?'':'disabled'}>▶ 開始今天的學習</button>
   ${due.length+nq.length?'':'<p class="muted">🎉 今天的份都完成了！可以做口說練習，或去「🎯 測驗」再練練。</p>'}
   ${store.set.speakReview?'<p class="muted">複習的片語會先給你看中文，請用 🎤 說出韓文。</p>':''}
   <div class="grid2"><button class="btn big" id="goSpeak" ${tot.learn?'':'disabled'}>🎤 口說練習</button><button class="btn big" id="goListen">🎧 聽力播放</button></div>
   ${tot.learn?'':'<p class="muted">學過片語之後，就能做「看中文說韓文」的口說練習。</p>'}
  </div>
  <div class="card"><h2>你的片語進度：${tot.learn} / ${P.length}</h2>
   <div class="bar"><i style="width:${tot.learn/P.length*100}%"></i></div>
   <p class="muted">下一個目標：學完 ${next[0]} 個（${next[1]}）→ ${next[2]}。</p>
   ${LV.map(l=>{const s=lvStats(l.n);return`<div class="lvrow">${lvTag(l.n)}<div class="bar"><i style="width:${s.learn/s.all*100}%"></i></div><span class="muted">${s.learn}/${s.all}</span></div>`}).join('')}
  </div>
  ${dlgCard()}
  ${tot.learn?lvCard:''}
  ${tot.learn>=30&&(!store.lastBackup||daysSince(store.lastBackup)>=14)?`<div class="card warnbox"><h2>💾 記得備份</h2><p class="muted">學習紀錄只存在這支手機的瀏覽器。上次匯出備份：${store.lastBackup?daysSince(store.lastBackup)+' 天前':'還沒匯出過'}。換手機或清除瀏覽器資料前，一定要先匯出。</p><button class="btn" id="goBackup">去備份 ▶</button></div>`:''}
  <div class="card"><h2>🔥 連續學習 ${streak()} 天</h2><p class="muted">每天 ${store.set.newN} 個新片語，約 ${Math.ceil(P.length/store.set.newN)} 天學完 ${P.length} 個；複習會依記憶情況自動排程（最長 120 天）。</p></div>`;
  $$('#lvPick .chip').forEach(b=>b.onclick=()=>{store.set.lv=+b.dataset.lv;save();renderToday()});
  $('#goStudy').onclick=()=>startStudy([...due.map(x=>x.id),...nq.map(x=>x.id)],nq.map(x=>x.id));
  $('#goSpeak').onclick=()=>startStudy(speakIds(20),[],{speak:true});
  $('#goListen').onclick=()=>startListen(todayListenIds(),'今天的片語');
  const gh=$('#goHangul');if(gh)gh.onclick=()=>go('hangul');
  const gd=$('#goDlg');if(gd)gd.onclick=()=>openDlg(gd.dataset.id);
  const gb=$('#goBackup');if(gb)gb.onclick=()=>{go('stats');const c=$('#bkCard');if(c)c.scrollIntoView({block:'start'})};
}
/* 口說練習：先練到期的，再練最不熟的（級數低、答錯多） */
function speakIds(n){
  const learned=P.filter(x=>rec(x.id)),due=learned.filter(x=>isDue(x.id));
  const rest=learned.filter(x=>!isDue(x.id)).sort((a,b)=>(rec(a.id).st-rec(b.id).st)||(rec(b.id).ng-rec(a.id).ng));
  return [...due,...rest].slice(0,n).map(x=>x.id);
}
/* 聽力播放：今天要複習和要學的；都做完了就播學過的（隨機 30 個）；還沒學過就播目前級別的前 20 個 */
function todayListenIds(){
  const ids=[...dueList().map(x=>x.id),...newQueue(store.set.lv).slice(0,store.set.newN).map(x=>x.id)];
  if(ids.length)return ids;
  const learned=P.filter(x=>rec(x.id));
  return learned.length?shuffle(learned).slice(0,30).map(x=>x.id):newQueue(store.set.lv).slice(0,20).map(x=>x.id);
}
/* ---------- 5 學習卡片 ----------
   新片語：先看韓文想中文。複習：設定「看中文說韓文」時先看中文，用 🎤 說出韓文（口說練習一律這樣）。 */
let S=null;
function startStudy(ids,newIds,opt={}){
  if(!ids.length)return toast('沒有可以練習的片語');
  openOverlay();
  S={q:ids.slice(),nw:new Set(newIds||[]),again:{},done:0,ok:0,total:ids.length,flip:false,speak:opt.speak||null,res:null,hint:0};
  drawCard();
}
function endStudy(){S=null;closeOverlay()}
const speakMode=id=>!!S&&!S.nw.has(id)&&(S.speak===true||(S.speak===null&&store.set.speakReview));
const noteLine=x=>x.n?`<div class="note">💡 ${esc(x.n)}</div>`:'';
function drawCard(){
  const el=$('#study');
  if(!S.q.length){
    /* 做完了：建議下一步（常忘的片語、口說練習、聽力播放） */
    const learned=P.some(x=>rec(x.id)),wasSpeak=S.speak===true,weak=weakList(20);
    el.innerHTML=`<div class="in"><div class="card center"><h2>🎉 完成！</h2><p>這次練了 ${S.done} 張卡片，記住 ${S.ok} 個。</p>
     <p class="muted">接下來可以：</p>
     <div class="nexts">${weak.length>=3?`<button class="btn big" id="nxWeak">🔁 練常忘的片語（${weak.length}）</button>`:''}${!wasSpeak&&learned?'<button class="btn big" id="nxSpeak">🎤 口說練習</button>':''}<button class="btn big" id="nxListen">🎧 聽力播放</button></div>
     <p></p><button class="btn pri big" id="stEnd">回到今日</button></div></div>`;
    $('#stEnd').onclick=endStudy;
    const on=(id,f)=>{const b=$('#'+id);if(b)b.onclick=f};
    on('nxSpeak',()=>startStudy(speakIds(20),[],{speak:true}));on('nxWeak',()=>startStudy(weak.map(x=>x.id),[],{speak:true}));on('nxListen',()=>startListen(todayListenIds(),'今天的片語'));
    return}
  const x=BYID[S.q[0]],isNew=S.nw.has(x.id),sp=speakMode(x.id);
  const head=`<div>${lvTag(x.lv)} ${toneTag(x.t)} <span class="muted">${CAT[x.c].icon} ${CAT[x.c].zh}${isNew?'・🆕 新片語':sp?'・🎤 看中文說韓文':'・🔁 複習'}</span></div>`;
  let front;
  if(sp&&!S.flip){
    front=`${head}<div class="zh big">${esc(x.zh)}</div><div class="muted">例：${esc(x.exz)}</div>
     <div class="hintline" lang="ko">${S.hint===1?esc(choHint(x.p)):S.hint>=2?esc(choHint(x.p))+'<br><span class="rom">'+esc(x.r)+'</span>':'&nbsp;'}</div>
     <div class="row center">${SR?'<button class="btn pri" data-a="sayko">🎤 說出韓文</button>':''}<button class="btn sm" data-a="hint">💡 ${S.hint?'再提示':'提示'}</button></div>
     <div class="say" id="say">${SR?(S.tryMsg||''):'這個瀏覽器不支援語音辨識：先在心裡說出韓文，再按「看答案」。'}</div>
     <button class="btn sm quiet" data-a="quiet">🤫 現在不方便說話（這次改看韓文）</button>`;
  }else{
    front=`${head}<div class="ko big" lang="ko">${esc(x.p)}</div>${romLine(x.r)}
    <div><button class="ib" data-a="say" aria-label="發音">🔊</button><button class="ib" data-a="slow" aria-label="慢速">🐢</button></div>
    ${S.flip?`<div class="zh">${esc(x.zh)}</div>${noteLine(x)}
     ${S.res?`<div class="say">🎤 你說的：${scoreLine(S.res)}</div>`:''}
     <div class="ex" style="text-align:left">${ko(x.ex)} <button class="ib" data-a="ex" aria-label="念例句">💬</button><button class="ib" data-a="exs" aria-label="慢速例句">🐢</button>${romLine(x.exr,'sm')}<small>${esc(x.exz)}</small></div>
     <div><button class="btn sm" data-a="mic">🎤 跟著說</button><div class="say" id="say"></div></div>`
     :`<div class="tap">先想想中文意思，再按「看答案」</div>`}`;
  }
  const sug=S.res?(S.res.score>=80?'ok':'no'):'';
  el.innerHTML=`<div class="in">
   <div class="qhead"><button class="btn sm" id="stX">✕ 結束</button><span class="muted">剩 ${S.q.length} 張</span></div>
   <div class="fc" id="fc">${front}</div>
   ${S.flip?`<div class="grid2"><button class="btn big ${sug==='no'?'warn':''}" id="stNo">✗ 還不熟</button><button class="btn big ${sug==='no'?'':'pri'}" id="stOk">✓ 記住了</button></div>
     ${S.res?`<p class="muted center">${S.res.score>=80?'說得很好，建議按「✓ 記住了」。':'還不太熟，建議按「✗ 還不熟」，等一下會再出現。'}</p>`:''}`
     :`<div style="margin-top:12px"><button class="btn ${sp?'':'pri'} big" id="stFlip">看答案</button></div>`}
  </div>`;
  $('#stX').onclick=endStudy;
  $$('#fc [data-a]').forEach(b=>b.onclick=()=>{const a=b.dataset.a;
    if(a==='say')speak(x.p);else if(a==='slow')speak(x.p,1);else if(a==='ex')speak(x.ex);else if(a==='exs')speak(x.ex,1);
    else if(a==='mic')listen(x.ex,$('#say'));
    else if(a==='hint'){S.hint=Math.min(2,S.hint+1);drawCard()}
    else if(a==='quiet'){stopRec();S.speak=false;S.hint=0;S.tryMsg='';S.res=null;drawCard();toast('這次先看韓文想中文；下次複習還是會看中文說韓文')}
    else if(a==='sayko'){const box=$('#say');box.textContent='🎤 請用韓文說出來…';
      recognize().then(alts=>{if(!S||S.q[0]!==x.id)return;const r=scoreSpeech(x.p,alts);S.res=r;
        /* 80 分以上翻到答案；沒說對先不給答案：顯示聽到什麼、自動給提示，讓你再試一次 */
        if(r.score>=80){S.flip=true;S.tryMsg='';drawCard();speak(x.p)}
        else{S.hint=Math.max(S.hint,1);S.tryMsg=`💪 ${r.score} 分　聽到：<span lang="ko">${esc(r.heard||'（沒聽到）')}</span><br><small class="muted">看提示再說一次，或按「看答案」。</small>`;drawCard()}}).catch(e=>{box.textContent=recErr(e)})}});
  if(!S.flip){$('#stFlip').onclick=()=>{S.flip=true;drawCard();speak(x.p)};if(isNew)speak(x.p)}
  else{$('#stOk').onclick=()=>answer(true);$('#stNo').onclick=()=>answer(false)}
}
function answer(ok){
  stopRec();
  const id=S.q.shift();S.flip=false;S.res=null;S.hint=0;S.tryMsg='';S.done++;
  if(ok){S.ok++;grade(id,true)}
  else{grade(id,false);S.again[id]=(S.again[id]||0)+1;if(S.again[id]<=2)S.q.splice(Math.min(S.q.length,3),0,id)}
  drawCard();
}
/* ---------- 6 片語清單 ---------- */
const F={lv:0,c:'',st:'',t:'',q:'',shown:40};
/* 搜尋：韓文、羅馬拼音（不分空格）、中文、例句都找得到 */
const sq=s=>String(s).toLowerCase().replace(/[\s.,!?~'"-]/g,'');
function filtered(){
  const q=sq(F.q.trim());
  return P.filter(x=>(!F.lv||x.lv===F.lv)&&(!F.c||x.c===F.c)&&(!F.t||x.t===F.t)&&
   (!F.st||(F.st==='fav'?store.fav.includes(x.id):F.st==='due'?isDue(x.id):status(x.id)===F.st))&&
   (!q||sq(x.p).includes(q)||sq(x.r).includes(q)||sq(x.zh).includes(q)||sq(x.ex).includes(q)||sq(x.exz).includes(q)));
}
function renderList(){
  const pg=$('#pg-list');
  if(!pg.dataset.init){
    pg.dataset.init=1;
    pg.innerHTML=`<div class="card">
     <input type="search" id="fq" placeholder="搜尋韓文、拼音或中文…" aria-label="搜尋">
     <div class="chips" id="flv"><button class="chip on" data-lv="0">全部</button>${LV.map(l=>`<button class="chip" data-lv="${l.n}">${l.zh}</button>`).join('')}</div>
     <div class="row"><select id="fc_" aria-label="情境"><option value="">全部情境</option>${window.CATS.map(c=>`<option value="${c.id}">${c.icon} ${c.zh}</option>`).join('')}</select>
     <select id="fst" aria-label="狀態"><option value="">全部狀態</option><option value="new">未學</option><option value="learn">學習中</option><option value="known">已會</option><option value="due">待複習</option><option value="fav">⭐ 收藏</option></select>
     <select id="ftn" aria-label="語氣"><option value="">全部語氣</option>${Object.entries(TONE).map(([k,v])=>`<option value="${k}">${v.zh}</option>`).join('')}</select></div>
     <div class="row" style="margin-top:8px"><label><input type="checkbox" id="from" ${store.set.rom?'checked':''}> 顯示拼音</label><span class="muted" id="fcount"></span><button class="btn sm" id="flisten" style="margin-left:auto">🎧 播放這些</button><button class="btn sm" id="fstudy">▶ 練習這些</button></div></div>
     <div id="phRows"></div>`;
    $('#fq').oninput=e=>{F.q=e.target.value;F.shown=40;drawRows()};
    $$('#flv .chip').forEach(b=>b.onclick=()=>{F.lv=+b.dataset.lv;F.shown=40;$$('#flv .chip').forEach(c=>c.classList.toggle('on',c===b));drawRows()});
    $('#fc_').onchange=e=>{F.c=e.target.value;F.shown=40;drawRows()};
    $('#fst').onchange=e=>{F.st=e.target.value;F.shown=40;drawRows()};
    $('#ftn').onchange=e=>{F.t=e.target.value;F.shown=40;drawRows()};
    $('#from').onchange=e=>{store.set.rom=e.target.checked;save();drawRows()};
    $('#flisten').onclick=()=>{const a=filtered();if(!a.length)return toast('這個範圍沒有片語');startListen(a.slice(0,100).map(x=>x.id),'片語清單')};
    $('#fstudy').onclick=()=>{const a=filtered();if(!a.length)return toast('這個範圍沒有片語');const ids=shuffle(a).slice(0,20).map(x=>x.id);startStudy(ids,ids.filter(i=>!rec(i)))};
    $('#phRows').onclick=e=>{const b=e.target.closest('button[data-a]');if(!b||!b.closest('.ph'))return;const id=+b.closest('.ph').dataset.id,x=BYID[id],a=b.dataset.a;
      if(a==='say')speak(x.p);else if(a==='ex')speak(x.ex);else if(a==='slow')speak(x.ex,1);
      else if(a==='fav'){toggleFav(id);drawRows()}
      else if(a==='known'){markKnown(id,status(id)!=='known');drawRows();toast(status(id)==='known'?'✓ 標成已會':'已改回未學')}};
  }
  $('#from').checked=store.set.rom;
  drawRows();
}
function drawRows(){
  const a=filtered();$('#fcount').textContent=`共 ${a.length} 個`;
  const stTxt={new:'',learn:'學習中',known:'✓ 已會'};
  $('#phRows').innerHTML=a.length?a.slice(0,F.shown).map(x=>{const s=status(x.id);return`<div class="ph s-${s}" data-id="${x.id}">
   <div class="hd">${lvTag(x.lv)}<strong lang="ko">${esc(x.p)}</strong>${toneTag(x.t)}<span class="acts"><button data-a="say" aria-label="發音">🔊</button><button data-a="fav" aria-label="收藏">${store.fav.includes(x.id)?'⭐':'☆'}</button><button data-a="known" aria-label="標記已會">${s==='known'?'✅':'○'}</button></span></div>
   ${romLine(x.r)}
   <div class="zh">${esc(x.zh)} <small class="muted">${CAT[x.c].icon} ${CAT[x.c].zh}${stTxt[s]?'・'+stTxt[s]:''}${isDue(x.id)?'・待複習':''}</small></div>
   ${noteLine(x)}
   <div class="ex">${ko(x.ex)} <button class="ib" data-a="ex" aria-label="念例句">💬</button><button class="ib" data-a="slow" aria-label="慢速例句">🐢</button>${romLine(x.exr,'sm')}<small>${esc(x.exz)}</small></div></div>`}).join('')+(a.length>F.shown?`<button class="btn big" data-a="more">顯示更多（還有 ${a.length-F.shown} 個）</button>`:'')
   :`<p class="empty">找不到符合的片語。</p>`;
  const m=$('#phRows > button[data-a="more"]');if(m)m.onclick=e=>{e.stopPropagation();F.shown+=40;drawRows()};
}
/* ---------- 7 測驗 ---------- */
const QT={ko:'看韓文選中文',zh:'看中文選韓文',cloze:'例句填空',listen:'聽發音選片語'};
const core=p=>String(p).replace(/[.!?~]+$/,'');
/* 例句填空：例句裡找到片語（去掉句尾標點）就挖空；找不到改出「看中文選韓文」 */
function clozeOf(x){
  const c=core(x.p),i=x.ex.indexOf(c);
  if(i<0||c.length/x.ex.length>0.8)return null;
  return x.ex.slice(0,i)+'＿＿＿＿'+x.ex.slice(i+c.length);
}
let Q=null;const QSET={lvs:[1],type:'mix',n:10};
function renderQuiz(){
  if(!QSET.init){QSET.lvs=[store.set.lv];QSET.init=1}
  const hist=store.quiz.slice(-5).reverse();
  $('#pg-quiz').innerHTML=`<div class="card"><h2>🎯 片語測驗</h2>
   <p class="muted">選級別（可複選）</p><div class="chips" id="qlv">${LV.map(l=>`<button class="chip ${QSET.lvs.includes(l.n)?'on':''}" data-lv="${l.n}">${l.zh}</button>`).join('')}</div>
   <p class="muted">題型</p><div class="chips" id="qtp">${[['mix','🔀 混合'],...Object.entries(QT)].map(([k,v])=>`<button class="chip ${QSET.type===k?'on':''}" data-t="${k}">${v}</button>`).join('')}</div>
   <p class="muted">題數</p><div class="chips" id="qn">${[10,20,30].map(n=>`<button class="chip ${QSET.n===n?'on':''}" data-n="${n}">${n} 題</button>`).join('')}</div>
   <p></p><button class="btn pri big" id="qGo">開始測驗</button>
   <p class="muted">答錯的片語會排進今天的複習。想練字母可以到「🔤 字母」頁做字母小測驗。</p></div>
   ${hist.length?`<div class="card"><h2>最近的成績</h2>${hist.map(h=>`<div class="row"><span>${h.d}</span><span class="muted">${h.lv.map(n=>LV[n-1].zh).join('、')}</span><b style="margin-left:auto">${h.ok}/${h.n}</b></div>`).join('')}</div>`:''}`;
  $$('#qlv .chip').forEach(b=>b.onclick=()=>{const n=+b.dataset.lv,i=QSET.lvs.indexOf(n);if(i<0)QSET.lvs.push(n);else if(QSET.lvs.length>1)QSET.lvs.splice(i,1);renderQuiz()});
  $$('#qtp .chip').forEach(b=>b.onclick=()=>{QSET.type=b.dataset.t;renderQuiz()});
  $$('#qn .chip').forEach(b=>b.onclick=()=>{QSET.n=+b.dataset.n;renderQuiz()});
  $('#qGo').onclick=startQuiz;
}
function startQuiz(){
  const pool=P.filter(x=>QSET.lvs.includes(x.lv));
  /* 先出學過的，再補未學的 */
  const learned=shuffle(pool.filter(x=>rec(x.id))),fresh=shuffle(pool.filter(x=>!rec(x.id)));
  const types=Object.keys(QT);
  openOverlay();
  Q={lvs:QSET.lvs.slice().sort(),items:learned.concat(fresh).slice(0,QSET.n).map((x,i)=>{let t=QSET.type==='mix'?types[i%types.length]:QSET.type;const cz=t==='cloze'?clozeOf(x):null;if(t==='cloze'&&!cz)t='zh';return{x,t,cz}}),i:0,ok:0,wrong:[]};
  Q.items=shuffle(Q.items);drawQ();
}
/* 選項：同級別；韓文（去掉標點）、中文意思（「；」分開的每個意思）都不能和別的選項一樣；先挑同情境的 */
const pkey=p=>String(p).replace(/[\s.,!?~]/g,'');
const zseg=z=>String(z).replace(/（[^）]*）/g,'').replace(/[。！？!?…]/g,'').split(/[；／]/).map(s=>s.trim()).filter(Boolean);
const clash=(a,b)=>pkey(a.p)===pkey(b.p)||a.zh===b.zh||zseg(a.zh).some(s=>zseg(b.zh).includes(s));
function opts(x){
  const same=P.filter(y=>y.id!==x.id&&y.lv===x.lv&&!clash(x,y)),pick=[];
  const add=(y,max)=>{if(pick.length<max&&!pick.some(z=>clash(z,y)))pick.push(y)};
  shuffle(same.filter(y=>y.c===x.c)).forEach(y=>add(y,2));
  shuffle(same).forEach(y=>add(y,3));
  return shuffle([x,...pick]);
}
function drawQ(){
  const el=$('#study');
  if(Q.i>=Q.items.length){
    store.quiz.push({d:today(),lv:Q.lvs,n:Q.items.length,ok:Q.ok});store.quiz=store.quiz.slice(-50);save();
    el.innerHTML=`<div class="in"><div class="card" style="text-align:center"><h2>測驗結果：${Q.ok} / ${Q.items.length}</h2>
     ${Q.wrong.length?`<p class="muted">答錯的片語已排進今天的複習：</p>${Q.wrong.map(x=>`<p>${lvTag(x.lv)} <b lang="ko">${esc(x.p)}</b> ${esc(x.zh)}</p>`).join('')}`:'<p>💯 全部答對！</p>'}
     <button class="btn pri big" id="qEnd">完成</button></div></div>`;
    $('#qEnd').onclick=()=>{Q=null;closeOverlay()};return}
  const it=Q.items[Q.i],x=it.x,o=opts(x);
  let ask='',lab=y=>`${ko(y.p)}${romLine(y.r,'sm')}`;
  if(it.t==='ko'){ask=`<div class="qtext" lang="ko">${esc(x.p)} <button class="ib" id="qSay">🔊</button></div>${romLine(x.r)}`;lab=y=>esc(y.zh)}
  else if(it.t==='zh'){ask=`<div class="qtext">${esc(x.zh)}</div>`}
  else if(it.t==='cloze'){ask=`<div class="qtext" lang="ko" style="font-size:1.1rem">${esc(it.cz)}</div><p class="muted">${esc(x.exz)}</p>`}
  else{ask=`<div class="qtext"><button class="btn" id="qSay">🔊 再聽一次</button></div>`}
  el.innerHTML=`<div class="in"><div class="qhead"><button class="btn sm" id="qX">✕ 結束</button><span class="muted">第 ${Q.i+1} / ${Q.items.length} 題・${QT[it.t]}</span></div>
   <div class="card">${lvTag(x.lv)}${ask}</div><div id="qOpts">${o.map(y=>`<button class="opt" data-id="${y.id}">${lab(y)}</button>`).join('')}</div><div id="qNext"></div></div>`;
  $('#qX').onclick=()=>{Q=null;closeOverlay()};
  const sb=$('#qSay');if(sb)sb.onclick=()=>speak(x.p);
  if(it.t==='listen'||it.t==='ko')speak(x.p);
  $$('#qOpts .opt').forEach(b=>b.onclick=()=>{
    if(Q.done)return;Q.done=1;const ok=+b.dataset.id===x.id;
    b.classList.add(ok?'ok':'no');$$('#qOpts .opt').forEach(c=>{if(+c.dataset.id===x.id)c.classList.add('ok')});
    if(ok)Q.ok++;else Q.wrong.push(x);
    if(rec(x.id)||!ok)grade(x.id,ok);
    $('#qNext').innerHTML=`<div class="ex"><div>${ko(x.p)}：${esc(x.zh)}</div>${romLine(x.r,'sm')}<div>${ko(x.ex)}</div><small>${esc(x.exz)}</small></div><p></p><button class="btn pri big" id="qN">下一題</button>`;
    $('#qN').onclick=()=>{Q.i++;Q.done=0;drawQ()};
    if(it.t!=='listen')speak(x.p);
  });
}
/* ---------- 8 字母（給初學者） ----------
   字母表（點一下念出來）、🧩 拼字練習、🎯 字母小測驗（看字母選拼音、聽音選字）、常見的音變、說話的禮貌程度 */
const HG=window.HANGUL.map(h=>({g:h[0],j:h[1],r:h[2],nm:h[3],say:h[4],tip:h[5],ex:h[6],exr:h[7],exz:h[8]}));
const HGROUP=[['v','基本母音 10 個','先學這 10 個，加上子音就能拼出很多字'],['cv','複合母音 11 個','由基本母音組合而成'],['c','基本子音 14 個','字首的 ㄱ ㄷ ㅂ ㅈ 比注音的 ㄍ ㄉ ㄅ ㄗ 輕一點'],['dc','雙子音 5 個（緊音）','喉嚨用力、不送氣'],['b','收尾音（받침）7 個音','寫在字下面的子音，只會唸成這 7 個音']];
let HSEL=null,HB={c:18,v:0,f:4},htok=0;
/* 拼字練習：初聲 19 個、中聲 21 個、終聲（沒有＋常見的 8 個） */
const BFIN=[['',0],['ㄱ',1],['ㄴ',4],['ㄷ',7],['ㄹ',8],['ㅁ',16],['ㅂ',17],['ㅅ',19],['ㅇ',21]];
const RC={'ㄱ':'g','ㄲ':'kk','ㄴ':'n','ㄷ':'d','ㄸ':'tt','ㄹ':'r','ㅁ':'m','ㅂ':'b','ㅃ':'pp','ㅅ':'s','ㅆ':'ss','ㅇ':'','ㅈ':'j','ㅉ':'jj','ㅊ':'ch','ㅋ':'k','ㅌ':'t','ㅍ':'p','ㅎ':'h'};
const RV=['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i'];
const RF={1:'k',4:'n',7:'t',8:'l',16:'m',17:'p',19:'t',21:'ng'};
const sylRom=(c,v,f)=>RC[CHO[c]]+RV[v]+(RF[f]||'');
async function sayLetter(h){const t=++htok;stopSpeak();await speakP(h.say);if(t!==htok)return;await sleep(250);if(t!==htok)return;if(h.ex!==h.say)await speakP(h.ex)}
function renderHangul(){
  const tile=h=>`<button class="hg${HSEL===h?' on':''}" data-i="${HG.indexOf(h)}"><b lang="ko">${esc(h.j)}</b><small>${esc(h.r)}</small></button>`;
  const sel=HSEL?`<div class="hgsel"><div class="row"><b class="hgbig" lang="ko">${esc(HSEL.j)}</b><div><div>${HSEL.g==='b'?'收尾音':'拼音'} <b>${esc(HSEL.r)}</b>${HSEL.nm&&HSEL.g!=='b'?`・名稱 ${ko(HSEL.nm)}`:''}${HSEL.g==='b'?`・唸成這個音的字母：${ko(HSEL.nm)}`:''}</div><div class="muted">${esc(HSEL.tip)}</div></div></div>
    <div class="row" style="margin-top:6px">例：${ko(HSEL.ex,'hgex')} <span class="rom inl">${esc(HSEL.exr)}</span> ${esc(HSEL.exz)} <button class="ib" id="hgSay" aria-label="再念一次">🔊</button></div></div>`:'<p class="muted">點一下字母，聽它怎麼唸、看例字。</p>';
  const recent=store.hq.slice(-3).reverse();
  $('#pg-hangul').innerHTML=`<div class="card"><h2>🔤 韓文字母（한글）</h2>
   <p>韓文字＝子音＋母音（＋收尾音），像注音一樣拼成一個方塊字：</p>
   <p class="hgeq" lang="ko">ㅎ＋ㅏ＋ㄴ＝한　ㄱ＋ㅡ＋ㄹ＝글 → <b>한글</b> <button class="ib" id="hgHangul" aria-label="念한글">🔊</button></p>
   <p class="muted">母音寫在子音右邊（ㅏ ㅓ ㅣ…）或下面（ㅗ ㅜ ㅡ…）；沒有子音的字用 ㅇ 佔位置（아、오）。</p></div>
  <div class="card" id="hgCard">${sel}${HGROUP.map(([g,t,d])=>`<h3>${t}</h3><p class="muted small">${d}</p><div class="hgrid">${HG.filter(h=>h.g===g).map(tile).join('')}</div>`).join('')}</div>
  <div class="card"><h2>🧩 拼字練習</h2><p class="muted">選子音、母音和收尾音，看看會拼出什麼字。</p>
   <div class="row"><select id="hbC" aria-label="子音">${[...CHO].map((c,i)=>`<option value="${i}" ${HB.c===i?'selected':''}>${c}</option>`).join('')}</select>＋<select id="hbV" aria-label="母音">${[...JUNG].map((c,i)=>`<option value="${i}" ${HB.v===i?'selected':''}>${c}</option>`).join('')}</select>＋<select id="hbF" aria-label="收尾音">${BFIN.map(([c,i])=>`<option value="${i}" ${HB.f===i?'selected':''}>${c||'（沒有）'}</option>`).join('')}</select></div>
   <div class="row hbout"><b class="hgbig" id="hbOut" lang="ko">${comp(HB.c,HB.v,HB.f)}</b><span class="rom inl" id="hbRom">${sylRom(HB.c,HB.v,HB.f)}</span><button class="ib" id="hbSay" aria-label="念出來">🔊</button></div></div>
  <div class="card"><h2>🎯 字母小測驗</h2><p class="muted">10 題：看字母選拼音、聽發音選字（分辨 가／카／까 這種很像的音）。</p><button class="btn pri" id="hqGo">開始字母小測驗</button>
   ${recent.length?`<p class="muted small">最近：${recent.map(h=>`${h.d.slice(5)} ${h.ok}/${h.n}`).join('・')}</p>`:''}</div>
  <div class="card"><h2>🔁 常見的音變</h2><p class="muted">韓文有些字寫的和唸的不一樣。App 的羅馬拼音是照「唸法」寫的（只有硬音化不標）。</p>
   ${(()=>{let last='';return window.SOUNDS.map((s,i)=>{const h=s[0]!==last?`<h3>${esc(s[0])}</h3>${s[1]?`<p class="muted small">${esc(s[1])}</p>`:''}`:'';last=s[0];return`${h}<div class="snd"><span lang="ko">${esc(s[2])}</span> → <span lang="ko">[${esc(s[3])}]</span> <span class="rom inl">${esc(s[4])}</span><button class="ib" data-snd="${i}" aria-label="念出來">🔊</button></div>`}).join('')})()}</div>
  <div class="card"><h2>🙇 說話的禮貌程度</h2><p class="muted">韓文的句尾會表示禮貌程度。片語卡上的標籤：</p>
   ${Object.entries(TONE).map(([k,v])=>`<div class="tn">${toneTag(k)} <span class="muted">${esc(v.d)}</span></div>`).join('')}
   <p class="muted">例：謝謝＝${ko('감사합니다')}（正式）、${ko('고마워요')}（禮貌）、${ko('고마워')}（半語）。初學先學「禮貌」的 -요，對誰說都不失禮。</p></div>`;
  $$('#pg-hangul .hg').forEach(b=>b.onclick=()=>{HSEL=HG[+b.dataset.i];renderHangul();sayLetter(HSEL);const c=$('#hgCard');if(c&&c.scrollIntoView)c.scrollIntoView({block:'start'})});
  const hs=$('#hgSay');if(hs)hs.onclick=()=>sayLetter(HSEL);
  $('#hgHangul').onclick=()=>speak('한글');
  const upd=()=>{HB={c:+$('#hbC').value,v:+$('#hbV').value,f:+$('#hbF').value};$('#hbOut').textContent=comp(HB.c,HB.v,HB.f);$('#hbRom').textContent=sylRom(HB.c,HB.v,HB.f)};
  ['#hbC','#hbV','#hbF'].forEach(s=>$(s).onchange=()=>{upd();speak($('#hbOut').textContent,1)});
  $('#hbSay').onclick=()=>speak($('#hbOut').textContent,1);
  $$('#pg-hangul [data-snd]').forEach(b=>b.onclick=()=>speak(window.SOUNDS[+b.dataset.snd][2]));
  $('#hqGo').onclick=startHQ;
}
/* 字母小測驗：see＝看字母選拼音；hear＝聽一個字選字（同一組很像的音：平音／送氣音／緊音、ㅓ／ㅗ、ㅜ／ㅡ…） */
const HFAM=[['ㄱ','ㅋ','ㄲ'],['ㄷ','ㅌ','ㄸ'],['ㅂ','ㅍ','ㅃ'],['ㅈ','ㅊ','ㅉ'],['ㅅ','ㅆ','ㅎ'],['ㄴ','ㅁ','ㄹ']];
const VFAM=[['ㅓ','ㅗ','ㅜ','ㅡ'],['ㅏ','ㅓ','ㅗ','ㅜ'],['ㅕ','ㅛ','ㅠ','ㅑ'],['ㅣ','ㅡ','ㅜ','ㅟ']];
let HQ=null;
function hqItems(){
  const letters=HG.filter(h=>h.g!=='b'),out=[];
  shuffle(letters).slice(0,5).forEach(h=>{const wrong=shuffle(letters.filter(y=>y.r!==h.r&&y.g===h.g)).slice(0,3);out.push({t:'see',a:h.r,ask:h.j,opts:shuffle([h.r,...wrong.map(y=>y.r)])})});
  for(let k=0;k<5;k++){
    if(k%2===0){const fam=HFAM[Math.floor(Math.random()*HFAM.length)],v=JUNG.indexOf(shuffle(['ㅏ','ㅓ','ㅗ','ㅜ','ㅣ'])[0]),ss=fam.map(c=>comp(CHO.indexOf(c),v,0)),a=shuffle(ss)[0];out.push({t:'hear',a,ask:a,opts:shuffle(ss)})}
    else{const fam=VFAM[Math.floor(Math.random()*VFAM.length)],c=CHO.indexOf(shuffle(['ㄱ','ㄴ','ㅁ','ㅅ','ㅇ'])[0]),ss=fam.map(v=>comp(c,JUNG.indexOf(v),0)),a=shuffle(ss)[0];out.push({t:'hear',a,ask:a,opts:shuffle(ss)})}
  }
  return shuffle(out);
}
function startHQ(){openOverlay();HQ={items:hqItems(),i:0,ok:0,done:0};drawHQ()}
function drawHQ(){
  const el=$('#study');
  if(HQ.i>=HQ.items.length){
    store.hq.push({d:today(),n:HQ.items.length,ok:HQ.ok});store.hq=store.hq.slice(-20);addPractice(1);
    el.innerHTML=`<div class="in"><div class="card center"><h2>字母小測驗：${HQ.ok} / ${HQ.items.length}</h2><p>${HQ.ok>=8?'👍 字母認得不錯，可以開始學片語了！':'💪 多點幾次字母表、聽一聽，再考一次。'}</p><div class="row center"><button class="btn" id="hqAgain">🔁 再考一次</button><button class="btn pri" id="hqEnd">完成</button></div></div></div>`;
    $('#hqAgain').onclick=startHQ;$('#hqEnd').onclick=()=>{HQ=null;closeOverlay()};return}
  const it=HQ.items[HQ.i];
  el.innerHTML=`<div class="in"><div class="qhead"><button class="btn sm" id="hqX">✕ 結束</button><span class="muted">第 ${HQ.i+1} / ${HQ.items.length} 題・${it.t==='see'?'看字母選拼音':'聽發音選字'}</span></div>
   <div class="card center">${it.t==='see'?`<div class="hgbig" lang="ko">${esc(it.ask)}</div><p class="muted">這個字母的拼音是？</p>`:`<button class="btn" id="hqSay">🔊 再聽一次</button><p class="muted">聽到的是哪一個字？</p>`}</div>
   <div id="hqOpts" class="hqo">${it.opts.map(o=>`<button class="opt center" data-o="${esc(o)}"${it.t==='hear'?' lang="ko"':''}>${esc(o)}</button>`).join('')}</div><div id="hqNext"></div></div>`;
  $('#hqX').onclick=()=>{HQ=null;closeOverlay()};
  if(it.t==='hear'){speak(it.ask,1);$('#hqSay').onclick=()=>speak(it.ask,1)}
  $$('#hqOpts .opt').forEach(b=>b.onclick=()=>{
    if(HQ.done)return;HQ.done=1;const ok=b.dataset.o===it.a;if(ok)HQ.ok++;
    b.classList.add(ok?'ok':'no');$$('#hqOpts .opt').forEach(c=>{if(c.dataset.o===it.a)c.classList.add('ok')});
    if(it.t==='see'){const h=HG.find(y=>y.j===it.ask);if(h)speak(h.say,1)}
    $('#hqNext').innerHTML='<p></p><button class="btn pri big" id="hqN">下一題</button>';
    $('#hqN').onclick=()=>{HQ.i++;HQ.done=0;drawHQ()};
  });
}
/* ---------- 8b 🎭 日常對話 ----------
   🎧 聽整段：兩個角色輪流念（手機有兩個韓文聲音就各用一個；只有一個時，B 的音調高一點）。
   🎭 角色練習：選一個角色，對方的台詞 App 念，輪到你時按 🎤 說出來（看韓文念／看提示說／只看中文說）。
   角色的名字（d.k）不算分。store.dlg[對話編號]={best 最佳平均分數, last 最後練習日, n 次數} */
let D=null;
const DIFF={ko:'看韓文念',hint:'看提示說',zh:'只看中文說'};
const lineVoice=who=>who===0?{voice}:{voice:voice2||voice,pitch:voice2?1:1.25};
const dlgOk=d=>(store.dlg[d.id]||{}).best>=80;
/* 推薦的對話：還沒練好（平均 80 分以上）的，先挑目前級別以內、級別低的 */
function nextDlg(){return DLG.filter(d=>!dlgOk(d)).sort((a,b)=>((a.lv>store.set.lv)-(b.lv>store.set.lv))||a.lv-b.lv)[0]||null}
function dlgCard(){
  if(!DLG.length)return'';
  const done=DLG.filter(dlgOk).length,d=nextDlg();
  return`<div class="card"><h2>🎭 對話練習</h2><p class="muted">已經練好 ${done} / ${DLG.length} 段（平均 80 分以上）。</p>${d?`<button class="dl" id="goDlg" data-id="${d.id}">${lvTag(d.lv)} ${CAT[d.c].icon} <b>${esc(d.t)}</b><span class="dlst">去練習 ▶</span></button>`:'<p>🎉 全部的對話都練到 80 分以上了！</p>'}</div>`;
}
function renderDlg(){
  const best=id=>(store.dlg[id]||{}).best,done=DLG.filter(dlgOk).length;
  $('#pg-dlg').innerHTML=`<div class="card"><h2>🎭 日常對話</h2><p class="muted">${DLG.length} 段短對話，用的都是 App 裡的片語。先「🎧 聽整段」，再選一個角色練習：對方的台詞 App 會念，輪到你時按 🎤 說出來。平均 80 分以上算練好（已練好 ${done} / ${DLG.length}）。</p></div>`+
   window.CATS.map(c=>{const ds=DLG.filter(d=>d.c===c.id);return ds.length?`<div class="card"><h2>${c.icon} ${c.zh}</h2>${ds.map(d=>{const b=best(d.id);return`<button class="dl" data-id="${d.id}">${lvTag(d.lv)} <b>${esc(d.t)}</b><span class="dlst">${b==null?'未練習':(b>=80?'✅ ':'')+'最佳 '+b+' 分'}</span></button>`}).join('')}</div>`:''}).join('');
  $$('#pg-dlg .dl').forEach(b=>b.onclick=()=>openDlg(b.dataset.id));
}
function openDlg(id){const d=DBYID[id];if(!d)return;openOverlay();D={d,mode:'view',me:0,i:-1,sc:[],tok:0,zh:true,res:null};drawDlg()}
function drawDlg(){
  const d=D.d,el=$('#study'),role=D.mode==='role',diff=store.set.dlgDiff in DIFF?store.set.dlgDiff:'ko';
  const lines=d.l.map(([who,kt,rt,zt],i)=>{
    const mine=role&&who===D.me,cur=i===D.i,pending=role&&i>=D.i,hidden=role&&who!==D.me&&i>D.i;  /* 對方還沒說的台詞先不顯示 */
    const btn=!role||!pending?` <button class="ib" data-a="line" data-i="${i}" aria-label="念這句">🔊</button>`:'';
    let txt=ko(kt)+btn+romLine(rt,'sm');
    if(hidden)txt='…';
    else if(mine&&pending)txt=diff==='ko'?ko(kt)+romLine(rt,'sm'):diff==='hint'?ko(choHint(kt)):'<span class="muted">（用韓文說出來）</span>';
    const sc=role&&D.sc[i]!=null?`<span class="badge ${D.sc[i]>=80?'good':''}">${D.sc[i]} 分</span>`:'';
    const showZh=!hidden&&(D.zh||(mine&&pending&&diff==='zh'));
    return`<div class="bub ${who?'br':'bl'} ${cur?'cur':''}" data-i="${i}"><small class="who">${esc(d.r[who])}${mine?'（你）':''}</small> ${sc}<div class="kt">${txt}</div>${showZh?`<div class="zh">${esc(zt)}</div>`:''}</div>`}).join('');
  let panel='';
  if(role&&D.i>=0&&D.i<d.l.length&&d.l[D.i][0]===D.me){
    const [,pk,pr,pz]=d.l[D.i];
    const prompt=diff==='ko'?ko(pk)+romLine(pr,'sm'):diff==='hint'?ko(choHint(pk)):esc(pz);
    panel=`<div class="turn"><b>輪到你（${esc(d.r[D.me])}）</b> <span class="muted">${DIFF[diff]}</span>
      <div class="prompt">${D.res?'':prompt}</div>
      <div class="say" id="dSay">${D.res?scoreLine(D.res):''}</div>
      <div class="row center">${SR?`<button class="btn pri" id="dMic">🎤 ${D.res?'再說一次':'說出來'}</button>`:''}<button class="btn" id="dNext">${D.res||!SR?'下一句 ▶':'跳過'}</button></div>
      ${SR?'':'<p class="muted">這個瀏覽器不支援語音辨識：自己念出來，再按「下一句」。</p>'}</div>`;
  }
  const end=D.mode==='done'?(()=>{const v=D.sc.filter(x=>x!=null),avg=v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):null,nd=avg!=null&&avg>=80?nextDlg():null;
    return`<div class="card center" id="dEnd"><h2>${avg==null?'練完了！':`🎉 完成！平均 ${avg} 分`}</h2><p class="muted">${avg==null?'':avg>=80?'說得很好！可以換角色再練一次。':'再練一次，或先「🎧 聽整段」跟著念。'}</p>${nd&&nd.id!==d.id?`<p><button class="btn pri big" id="dNextDlg" data-id="${nd.id}">▶ 下一段：${esc(nd.t)}</button></p>`:''}<div class="row center"><button class="btn ${avg!=null&&avg>=80?'':'pri'}" id="dAgain">🔁 再練一次</button><button class="btn" id="dSwap">🔄 換角色</button><button class="btn" id="dBack">回列表</button></div></div>`})():'';
  el.innerHTML=`<div class="in">
   <div class="qhead"><button class="btn sm" id="dX">✕ 返回</button><span class="muted">${lvTag(d.lv)} ${CAT[d.c].icon} ${esc(CAT[d.c].zh)}</span></div>
   <div class="card"><h2>🎭 ${esc(d.t)}</h2>
    <div class="row">${D.mode==='listen'||role?`<button class="btn" id="dStop">⏹ 停止</button>`:`<button class="btn" id="dListen">🎧 聽整段</button><button class="btn pri" id="dRole0">🎭 我演 ${esc(d.r[0])}</button><button class="btn pri" id="dRole1">🎭 我演 ${esc(d.r[1])}</button>`}</div>
    <div class="row" style="margin-top:8px"><label>輪到我時 <select id="dDiff">${Object.entries(DIFF).map(([k,v])=>`<option value="${k}" ${diff===k?'selected':''}>${v}</option>`).join('')}</select></label><label><input type="checkbox" id="dZh" ${D.zh?'checked':''}> 顯示中文</label><label><input type="checkbox" id="dAuto" ${store.set.dlgAuto?'checked':''}> 說對自動下一句</label></div></div>
   ${end}
   ${IOS&&D.mode==='view'?`<p class="muted small">${IOS_MUTE}</p>`:''}
   <div class="lines">${lines}</div>
   ${panel}
   ${d.ph.length?`<div class="card"><h2>本段用到的片語</h2><div class="chips">${d.ph.map(id=>`<button class="chip" data-ph="${id}" lang="ko">${esc(BYID[id].p)}</button>`).join('')}</div><p class="muted small">點一下念出來。</p></div>`:''}
  </div>`;
  $('#dX').onclick=()=>{D=null;closeOverlay()};
  const on=(id,f)=>{const b=$('#'+id);if(b)b.onclick=f};
  on('dListen',playDlg);on('dRole0',()=>startRole(0));on('dRole1',()=>startRole(1));
  on('dStop',()=>{D.tok++;stopSpeak();stopRec();D.mode='view';D.i=-1;D.res=null;drawDlg()});
  on('dMic',dlgMic);on('dNext',dlgNext);
  on('dAgain',()=>startRole(D.me));on('dNextDlg',()=>openDlg($('#dNextDlg').dataset.id));on('dSwap',()=>startRole(1-D.me));on('dBack',()=>{D=null;closeOverlay();go('dlg')});
  $('#dDiff').onchange=e=>{store.set.dlgDiff=e.target.value;save();drawDlg()};
  $('#dZh').onchange=e=>{D.zh=e.target.checked;drawDlg()};
  $('#dAuto').onchange=e=>{store.set.dlgAuto=e.target.checked;save()};
  $$('#study [data-a="line"]').forEach(b=>b.onclick=()=>{const [who,kt]=d.l[+b.dataset.i];stopSpeak();speakP(kt,lineVoice(who))});
  $$('#study [data-ph]').forEach(b=>b.onclick=()=>{const x=BYID[+b.dataset.ph];speak(x.p);toast(`${x.p}：${x.zh}`,3000)});
  const c=$('#study .bub.cur');if(c&&c.scrollIntoView)c.scrollIntoView({block:'center',behavior:'smooth'});
}
async function playDlg(){
  const tok=++D.tok;D.mode='listen';
  for(let i=0;i<D.d.l.length;i++){if(!D||tok!==D.tok)return;D.i=i;drawDlg();const [who,kt]=D.d.l[i];await speakP(kt,lineVoice(who));await sleep(350)}
  if(D&&tok===D.tok){D.mode='view';D.i=-1;drawDlg();addPractice(1)}
}
function startRole(me){D.tok++;stopSpeak();stopRec();Object.assign(D,{mode:'role',me,i:0,sc:[],res:null});roleStep()}
/* 對方的台詞自動念，念完換下一句；輪到你時停下來等 🎤 */
async function roleStep(){
  const tok=D.tok;
  while(D&&tok===D.tok&&D.i<D.d.l.length&&D.d.l[D.i][0]!==D.me){drawDlg();const [who,kt]=D.d.l[D.i];await speakP(kt,lineVoice(who));if(!D||tok!==D.tok)return;await sleep(300);D.i++}
  if(!D||tok!==D.tok)return;
  if(D.i>=D.d.l.length)return finishRole();
  D.res=null;drawDlg();
}
function dlgMic(){
  const kt=D.d.l[D.i][1],i=D.i,tok=D.tok,box=$('#dSay');box.textContent='🎤 請說…';
  recognize().then(alts=>{if(!D||tok!==D.tok||D.i!==i)return;D.res=scoreSpeech(kt,alts,D.d.k.filter(Boolean));D.sc[i]=D.res.score;drawDlg();
    /* 80 分以上：1.2 秒後自動換下一句（像真的對話一樣接下去） */
    if(D.res.score>=80&&store.set.dlgAuto)setTimeout(()=>{if(D&&tok===D.tok&&D.i===i&&D.res)dlgNext()},1200)}).catch(e=>{if(D&&D.i===i&&$('#dSay'))$('#dSay').textContent=recErr(e)});
}
function dlgNext(){stopRec();D.res=null;D.i++;roleStep()}
function finishRole(){
  const v=D.sc.filter(x=>x!=null),id=D.d.id;D.mode='done';D.i=-1;
  if(v.length){const avg=Math.round(v.reduce((a,b)=>a+b,0)/v.length),r=store.dlg[id]||{best:0,n:0};store.dlg[id]={best:Math.max(r.best||0,avg),last:today(),n:(r.n||0)+1}}
  addPractice(Math.max(1,v.length));drawDlg();
}
/* ---------- 9 聽力自動播放 ----------
   每個片語：韓文 → 中文（手機有中文語音時）→ 例句，可以設定念 1 或 2 次。播放時讓螢幕保持開著（支援的手機會自動做）。 */
let L=null,wakeLock=null;
async function lockScreen(on){try{if(on&&!wakeLock&&'wakeLock' in navigator){wakeLock=await navigator.wakeLock.request('screen');wakeLock.addEventListener('release',()=>{wakeLock=null})}else if(!on&&wakeLock){const w=wakeLock;wakeLock=null;await w.release()}}catch(e){wakeLock=null}}
function stopAll(){stopSpeak();stopRec();htok++;if(L)L.tok++;lockScreen(false)}
function startListen(ids,title){
  if(!ids.length)return toast('沒有可以播放的片語');
  openOverlay();L={ids:ids.slice(),i:0,tok:0,paused:false,done:false,title};drawListen();playListen();
}
const zhSay=x=>x.zh.replace(/（[^）]*）/g,'').split('；')[0];
function drawListen(){
  const el=$('#study');
  if(L.done){el.innerHTML=`<div class="in"><div class="card center"><h2>🎧 播完了</h2><p>聽了 ${L.ids.length} 個片語。</p><div class="row center"><button class="btn pri" id="lsAgain">🔁 再聽一次</button><button class="btn" id="lsEnd">結束</button></div></div></div>`;
    $('#lsAgain').onclick=()=>{Object.assign(L,{i:0,done:false,paused:false});drawListen();playListen()};$('#lsEnd').onclick=()=>{L=null;closeOverlay()};return}
  const x=BYID[L.ids[L.i]];
  el.innerHTML=`<div class="in">
   <div class="qhead"><button class="btn sm" id="lsX">⏹ 結束</button><span class="muted">🎧 ${esc(L.title)}・${L.i+1} / ${L.ids.length}</span></div>
   <div class="fc"><div>${lvTag(x.lv)} ${toneTag(x.t)} <span class="muted">${CAT[x.c].icon} ${CAT[x.c].zh}</span></div><div class="ko big" lang="ko">${esc(x.p)}</div>${romLine(x.r)}<div class="zh">${esc(x.zh)}</div><div class="ex" style="text-align:left">${ko(x.ex)}${romLine(x.exr,'sm')}<small>${esc(x.exz)}</small></div></div>
   <div class="grid3"><button class="btn big" id="lsPrev" aria-label="上一個">⏮</button><button class="btn pri big" id="lsPause">${L.paused?'▶ 繼續':'⏸ 暫停'}</button><button class="btn big" id="lsNext" aria-label="下一個">⏭</button></div>
   <div class="card"><div class="row"><label><input type="checkbox" id="lsZh" ${store.set.lsZh?'checked':''} ${zhVoice?'':'disabled'}> 念中文</label><label><input type="checkbox" id="lsEx" ${store.set.lsEx?'checked':''}> 念例句</label><label><input type="checkbox" id="lsGap" ${store.set.lsGap?'checked':''}> 🗣 留時間跟著說</label><label>每個念 <select id="lsRep">${[1,2].map(n=>`<option value="${n}" ${store.set.lsRep===n?'selected':''}>${n} 次</option>`).join('')}</select></label></div>
   <p class="muted">播放時請讓螢幕保持開著${zhVoice?'':'；這支手機沒有中文語音，只念韓文'}。</p>${noKoVoice()?`<p class="muted">${KO_VOICE_HELP}</p>`:''}${IOS?`<p class="muted">${IOS_MUTE}</p>`:''}</div></div>`;
  $('#lsX').onclick=()=>{L=null;closeOverlay()};
  const jump=n=>{L.tok++;stopSpeak();L.i=Math.max(0,Math.min(L.ids.length-1,L.i+n));drawListen();if(!L.paused)playListen()};
  $('#lsPrev').onclick=()=>jump(-1);$('#lsNext').onclick=()=>jump(1);
  $('#lsPause').onclick=()=>{if(L.paused){L.paused=false;drawListen();playListen()}else{L.paused=true;L.tok++;stopSpeak();lockScreen(false);drawListen()}};
  $('#lsZh').onchange=e=>{store.set.lsZh=e.target.checked;save()};
  $('#lsEx').onchange=e=>{store.set.lsEx=e.target.checked;save()};
  $('#lsRep').onchange=e=>{store.set.lsRep=+e.target.value;save()};
  $('#lsGap').onchange=e=>{store.set.lsGap=e.target.checked;save()};
}
/* 跟讀模式：每念完一句韓文，停一段時間讓你跟著說（字越多停越久） */
const gapFor=t=>store.set.lsGap?900+[...String(t)].filter(isH).length*320:0;
async function playListen(){
  const tok=++L.tok;lockScreen(true);
  while(L&&tok===L.tok&&L.i<L.ids.length){
    const x=BYID[L.ids[L.i]];drawListen();
    for(let k=0;k<store.set.lsRep;k++){
      await speakP(x.p);if(!L||tok!==L.tok)return;await sleep(700+gapFor(x.p));
      if(store.set.lsZh&&zhVoice){await speakP(zhSay(x),{lang:'zh'});if(!L||tok!==L.tok)return;await sleep(500)}
      if(store.set.lsEx){await speakP(x.ex);if(!L||tok!==L.tok)return;await sleep(500+gapFor(x.ex))}
    }
    await sleep(800);if(!L||tok!==L.tok)return;
    if(L.i<L.ids.length-1)L.i++;else{L.done=true;lockScreen(false);addPractice(1);drawListen();return}
  }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&L&&!L.paused&&!L.done)lockScreen(true)});
/* ---------- 10 進度與設定 ---------- */
function renderStats(){
  const t=lvStats(0),days=[];for(let i=6;i>=0;i--){const d=addDays(today(),-i);days.push([d.slice(5),store.days[d]||0])}
  const mx=Math.max(1,...days.map(d=>d[1]));
  $('#pg-stats').innerHTML=`<div class="card"><h2>📊 學習進度</h2>
   <div class="kpis"><div><b>${t.learn}</b><span>學過</span></div><div><b>${t.known}</b><span>已會</span></div><div><b>${streak()}</b><span>連續天數</span></div></div></div>
   <div class="card"><h2>各級別（學過／已會）</h2>${LV.map(l=>{const s=lvStats(l.n);return`<div class="lvrow">${lvTag(l.n)}<div class="bar"><i style="width:${s.known/s.all*100}%"></i></div><span class="muted">${s.learn}／${s.known}／${s.all}</span></div>`}).join('')}
   <p class="muted">已會＝連續答對、複習間隔到 15 天以上。</p></div>
   <div class="card"><h2>各情境</h2>${window.CATS.map(c=>{const a=P.filter(x=>x.c===c.id),n=a.filter(x=>rec(x.id)).length;return`<div class="lvrow"><span>${c.icon} ${c.zh}</span><div class="bar"><i style="width:${n/a.length*100}%"></i></div><span class="muted">${n}/${a.length}</span></div>`}).join('')}</div>
   <div class="card"><h2>🎭 對話練習</h2>${(()=>{const ds=DLG.filter(d=>store.dlg[d.id]),good=ds.filter(d=>store.dlg[d.id].best>=80).length;return`<div class="kpis"><div><b>${ds.length}</b><span>練過</span></div><div><b>${good}</b><span>80 分以上</span></div><div><b>${DLG.length}</b><span>全部</span></div></div>`})()}</div>
   <div class="card"><h2>🔁 常忘的片語</h2>${(()=>{const w=weakList(10);return w.length?`<p class="muted">答錯過最多次的 ${w.length} 個，多練幾次就會記住。</p>${w.map(x=>`<div class="wk">${lvTag(x.lv)} <b lang="ko">${esc(x.p)}</b> <span class="muted">${esc(x.zh)}</span><span class="wkn">✗ ${rec(x.id).ng}</span></div>`).join('')}<div class="row" style="margin-top:8px"><button class="btn pri" id="wkSpeak">🎤 口說練這些</button><button class="btn" id="wkListen">🎧 聽這些</button></div>`:'<p class="muted">目前沒有常忘的片語 👍</p>'})()}</div>
   <div class="card"><h2>最近 7 天</h2><div style="display:flex;gap:6px;align-items:flex-end;height:90px">${days.map(d=>`<div style="flex:1;text-align:center"><div style="background:var(--pri);height:${d[1]/mx*64}px;border-radius:4px 4px 0 0"></div><small class="muted">${d[0]}<br>${d[1]}</small></div>`).join('')}</div></div>
   <div class="card"><h2>⚙️ 設定</h2>
    <div class="row"><span>韓文語音</span><button class="btn sm" id="sVoice">🔊 試聽</button><span class="muted small">${voice?esc(voice.name):voicesLoaded?'找不到韓文語音':''}</span></div>${noKoVoice()?`<p class="muted">${KO_VOICE_HELP}</p>`:'<p></p>'}
    <div class="row"><span>麥克風</span><button class="btn sm" id="sMic">🎤 測試：說 <span lang="ko">안녕하세요</span></button></div><div class="say" id="sMicRes"></div><p></p>
    <div class="row"><span>羅馬拼音</span><select id="sRom"><option value="1" ${store.set.rom?'selected':''}>顯示（初學建議）</option><option value="0" ${store.set.rom?'':'selected'}>隱藏（只看韓文字）</option></select></div><p></p>
    <div class="row"><span>複習方式</span><select id="sSpk"><option value="1" ${store.set.speakReview?'selected':''}>🎤 看中文說韓文（建議）</option><option value="0" ${store.set.speakReview?'':'selected'}>看韓文想中文</option></select></div><p></p>
    <div class="row"><span>每天新片語</span><select id="sNew">${[5,10,15,20].map(n=>`<option ${store.set.newN===n?'selected':''}>${n}</option>`).join('')}</select></div><p></p>
    <div class="row"><span>朗讀速度</span><select id="sRate">${[[0.75,'慢'],[0.9,'標準'],[1,'正常語速']].map(([v,t])=>`<option value="${v}" ${store.set.rate===v?'selected':''}>${t}</option>`).join('')}</select></div>${IOS?`<p class="muted">${IOS_MUTE}</p>`:'<p></p>'}
    <div class="row"><span>字體大小</span><select id="sFs">${[[15,'小'],[17,'中'],[19,'大'],[21,'特大']].map(([v,t])=>`<option value="${v}" ${store.set.fs===v?'selected':''}>${t}</option>`).join('')}</select></div><p></p>
    <div class="row"><span>外觀</span><select id="sTh">${[['auto','跟手機一樣'],['light','淺色'],['dark','深色']].map(([v,t])=>`<option value="${v}" ${store.set.theme===v?'selected':''}>${t}</option>`).join('')}</select></div></div>
   <div class="card" id="bkCard"><h2>💾 備份與還原</h2><p class="muted">學習紀錄只存在這支手機的瀏覽器，不會上傳。換手機前請先匯出備份。</p>
    <p id="bkLast">${store.lastBackup?`上次匯出：${store.lastBackup}（${daysSince(store.lastBackup)} 天前）`:'還沒匯出過備份。'}</p>
    <div class="row"><button class="btn" id="bExp">💾 匯出備份</button><label class="btn">📂 匯入備份<input type="file" id="bImp" accept=".json,application/json" hidden></label><button class="btn" id="bReset">🗑 清除紀錄</button></div></div>
   <div class="card"><h2>ℹ️ 關於</h2><p class="muted">日常韓語片語 500 V${APP_VERSION}<br>給初學者的 ${P.length} 個韓語日常片語，分 ${LV.map(l=>l.zh).join('、')}五級、${window.CATS.length} 種情境；每個片語都有羅馬拼音（照唸法寫）、中文、例句和語氣標籤。另有 ${DLG.length} 段日常對話（聽整段、角色練習）、字母入門、拼字練習和常見的音變。</p></div>`;
  const ws=$('#wkSpeak');if(ws)ws.onclick=()=>startStudy(weakList(10).map(x=>x.id),[],{speak:true});
  const wl=$('#wkListen');if(wl)wl.onclick=()=>startListen(weakList(10).map(x=>x.id),'常忘的片語');
  $('#sVoice').onclick=()=>speak('안녕하세요. 만나서 반가워요.');
  $('#sMic').onclick=()=>{const box=$('#sMicRes');if(!SR){box.textContent=recErr('unsupported');return}box.innerHTML='🎤 請說：'+ko('안녕하세요');
    recognize().then(alts=>{const r=scoreSpeech('안녕하세요',alts);box.innerHTML=r.score>=80?`✅ 可以用！聽到：${ko(r.heard)}`:`聽到：${ko(r.heard||'（沒聽到）')}。再按一次，靠近手機說清楚一點。`}).catch(e=>{box.textContent=recErr(e)})};
  $('#sRom').onchange=e=>{store.set.rom=e.target.value==='1';save()};
  $('#sSpk').onchange=e=>{store.set.speakReview=e.target.value==='1';save()};
  $('#sNew').onchange=e=>{store.set.newN=+e.target.value;save()};
  $('#sRate').onchange=e=>{store.set.rate=+e.target.value;save();speak('만나서 반가워요.')};
  $('#sFs').onchange=e=>{store.set.fs=+e.target.value;save();applySet()};
  $('#sTh').onchange=e=>{store.set.theme=e.target.value;save();applySet()};
  $('#bExp').onclick=()=>{const b=new Blob([JSON.stringify({app:'kophrases500',ver:APP_VERSION,at:new Date().toISOString(),data:store})],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`kophrases500_backup_${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);store.lastBackup=today();save();$('#bkLast').textContent=`上次匯出：${store.lastBackup}（0 天前）`;toast('已匯出備份；建議存到 OneDrive')};
  $('#bImp').onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{const o=JSON.parse(t);if(o.app!=='kophrases500'||!o.data||o.data.v!==1)throw 0;if(!confirm('用備份檔取代目前的學習紀錄？'))return;store=Object.assign(blank(),o.data);store.set=Object.assign(blank().set,o.data.set||{});save();applySet();render();toast('✓ 已還原備份')}).catch(()=>toast('⚠️ 這不是本 App 的備份檔'))};
  $('#bReset').onclick=()=>{if(confirm('確定清除全部學習紀錄？建議先匯出備份。')){store=blank();save();applySet();render();toast('已清除')}};
}
function applySet(){
  document.documentElement.style.setProperty('--fs',store.set.fs+'px');
  document.documentElement.classList.toggle('dark',store.set.theme==='dark');
  document.documentElement.classList.toggle('light',store.set.theme==='light');
}
/* ---------- 11 啟動與更新 ---------- */
let cur='today';
function render(){({today:renderToday,list:renderList,dlg:renderDlg,hangul:renderHangul,quiz:renderQuiz,stats:renderStats})[cur]()}
function go(pg){cur=pg;$$('.page').forEach(p=>p.classList.toggle('on',p.id==='pg-'+pg));$$('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.pg===pg));render();scrollTo(0,0)}
$$('.tabs button').forEach(b=>b.onclick=()=>go(b.dataset.pg));
$('#appVer').textContent='V'+APP_VERSION;
applySet();render();
/* 更新後第一次開啟：告訴使用者這版的新功能 */
if(store.lastVer!==APP_VERSION){if(store.lastVer||Object.keys(store.s).length)setTimeout(()=>toast(`✨ 已更新到 V${APP_VERSION}：${WHATSNEW}`,6000),600);store.lastVer=APP_VERSION;save()}
/* 有新版本時顯示「立即更新」（不用關掉 App 再開） */
function showUpdate(){
  if($('#upd'))return;const d=document.createElement('div');d.id='upd';d.setAttribute('role','alert');
  d.innerHTML='<span>🔄 有新版本</span><button class="btn sm pri" id="updGo">立即更新</button><button class="ib" id="updX" aria-label="稍後再說">✕</button>';
  document.body.appendChild(d);$('#updGo').onclick=()=>location.reload();$('#updX').onclick=()=>d.remove();
}
let swReg=null,swCheck=Date.now();
if('serviceWorker' in navigator&&location.protocol!=='file:'){
  const had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(r=>{swReg=r;r.onupdatefound=()=>{const w=r.installing;w&&w.addEventListener('statechange',()=>{if(w.state==='activated'&&had)showUpdate()})}}).catch(()=>{});
  /* 從背景回到 App 時，超過 30 分鐘就檢查一次有沒有新版本 */
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&swReg&&Date.now()-swCheck>30*60*1000){swCheck=Date.now();swReg.update().catch(()=>{})}});
}
