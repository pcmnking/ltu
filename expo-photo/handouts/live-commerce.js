{
const $=id=>document.getElementById(id);
const mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};

/* ---------- 直播排練台 ---------- */
// w：正式開播後各段的時間比例；「預」在開播前完成，所以是 0
const S=[
{c:'預',n:'預告直播',w:0,d:'定期、定時、定量，先公布主題',s:(p,q)=>`今晚八點，我要實際開箱${p}。有遇過「${q}」的人，記得準時進來！`,m:[]},
{c:'等',n:'等待平台推播',w:2,d:'等 1～3 分鐘，確認畫面與聲音',s:()=>'大家好，我們先等一下剛進來的朋友。聽得到聲音嗎？畫面清楚的話，幫我留言打個 1。',m:[['小安','1'],['阿哲','聲音 OK'],['Mia','畫面很清楚']]},
{c:'交',n:'交流暖場',w:3,d:'歡迎觀眾、稱呼名字、問候近況',s:p=>`歡迎小安、歡迎阿哲！大家今天過得怎麼樣？我們今天要介紹的是${p}。`,m:[['小安','剛下課，晚安！'],['Kevin','第一次來'],['Mia','今天好熱']]},
{c:'討',n:'討論話題',w:4,d:'從觀眾生活有關的話題切入',s:(p,q)=>`你們有沒有遇過「${q}」的情況？先在留言區跟我們分享一下，稍後我會實際示範給大家看。`,m:[['阿哲','有！超常遇到'],['Mia','我都放棄了'],['Kevin','有解法嗎？'],['小安','等你示範']]},
{c:'聚',n:'聚焦主題',w:2,d:'收斂話題，說明接下來要展示什麼',s:(p,q)=>`看來很多人都有一樣的困擾。所以今天就用${p}，現場測試給大家看。`,m:[['Kevin','期待'],['小安','是新品嗎？']]},
{c:'主',n:'主題商品',w:8,d:'特色、優勢、好處，搭配實際示範',s:p=>`我們現在拆開${p}。先看外盒和配件，再實際操作一次。它的特色是＿＿，比其他方案好在＿＿，對你的好處是＿＿。`,m:[['Mia','可以拿近一點嗎？'],['阿哲','背面長什麼樣子？'],['Kevin','會不會很重？'],['小安','有其他顏色嗎？'],['Mia','再示範一次！']]},
{c:'單',n:'邀請下單',w:3,d:'提出今天的方案，邀請採取行動',s:p=>`今天直播的方案是＿＿。需要${p}的朋友，現在就可以下單。`,m:[['Kevin','多少錢？'],['Mia','想要一個'],['阿哲','兩個有優惠嗎？']]},
{c:'問',n:'Q&A 問答',w:4,d:'釐清規格、使用限制與購買顧慮',s:()=>'我來回答大家的問題。不適合的使用情況我也會直接說，買之前先確認清楚。',m:[['阿哲','怎麼清洗？'],['小安','有保固嗎？'],['Mia','收到不喜歡可以退嗎？'],['Kevin','適合送禮嗎？']]},
{c:'買',n:'如何購買',w:2,d:'說明下單、付款、取貨或配送',s:()=>'下單方式是＿＿，付款可以用＿＿，大約＿＿天到貨。有問題隨時留言。',m:[['Mia','可以超商取貨嗎？'],['小安','已下單！']]},
{c:'感',n:'感謝支持',w:2,d:'感謝參與，提醒下一場時間',s:p=>`謝謝大家今天的參與，也謝謝對${p}的支持。下一場直播是＿＿，我們到時候見！`,m:[['Kevin','謝謝，學到很多'],['阿哲','下次見'],['小安','辛苦了！']]}];
const W=S.reduce((a,x)=>a+x.w,0);
let t=0,run=false,started=false,last=0,timer=0;
const total=()=>$('inL').value*60;
const start=i=>S.slice(0,i).reduce((a,x)=>a+x.w,0)/W*total();
const len=i=>S[i].w/W*total();
const idx=()=>{if(!started)return 0;for(let i=S.length-1;i>0;i--)if(t>=start(i)-1e-6)return i;return 1};
$('bar').innerHTML=S.map((x,i)=>`<button type="button" style="--w:${x.w||1.4}" aria-label="跳到${x.n}">${x.c}</button>`).join('');
const cells=[...$('bar').children];
function draw(){
 const T=total(),i=idx(),x=S[i],end=started&&t>=T,p=$('inP').value.trim()||'＿＿',q=$('inQ').value.trim()||'＿＿';
 $('nC').textContent=x.c;$('nN').textContent=end?'直播結束':x.n;$('nD').textContent=end?'記下觀眾數、留言數、成交數，再寫一項下次要改善的地方':x.d;
 $('nS').textContent=end?'做得好！到下方的直播計畫表，把這次的成效和改善點記下來。':x.s(p,q);
 $('nL').textContent=!started?'開播前':end?'0:00':mmss(start(i)+len(i)-t);
 $('nX').textContent=end?'':i<S.length-1?`接下來：${S[i+1].n}`:'最後一段，記得預告下一場';
 $('clock').textContent=mmss(Math.floor(t))+' / '+mmss(T);
 $('live').textContent=end?'已結束':run?'直播中':started?'暫停':'準備中';$('live').className=run?'on':'';
 $('go').textContent=end?'再播一次':run?'暫停':started?'繼續':'開始直播';
 cells.forEach((b,k)=>{b.style.setProperty('--f',!started?'0%':k===0?'100%':Math.max(0,Math.min(1,(t-start(k))/len(k)))*100+'%');k===i?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current')});
 const shown=[];if(started)S.forEach((y,k)=>{if(k>i)return;y.m.forEach((m,j)=>{if(k<i||t>=start(k)+len(k)*(j+.4)/(y.m.length+.4))shown.push(m)})});
 const key=shown.length+':'+i;
 if($('cm').dataset.k!==key){$('cm').dataset.k=key;$('cm').replaceChildren(...shown.slice(-4).map(m=>{const li=document.createElement('li'),b=document.createElement('strong');b.textContent=m[0];li.append(b,m[1]);return li}))}
}
function tick(){const n=performance.now();t=Math.min(total(),t+(n-last)/1000*$('inS').value);last=n;if(t>=total())stop();draw()}
function stop(){run=false;clearInterval(timer)}
function play(){if(t>=total())t=0;started=run=true;last=performance.now();clearInterval(timer);timer=setInterval(tick,200)}
function jump(i){if(i<=0){stop();started=false;t=0}else{started=true;t=start(i);last=performance.now()}draw()}
$('go').onclick=()=>{if(run){tick();stop()}else play();draw()};
$('nx').onclick=()=>{const i=idx();if(i<S.length-1)jump(i+1);else{t=total();stop();draw()}};
$('pv').onclick=()=>jump(idx()-1);
$('rs').onclick=()=>jump(0);
cells.forEach((b,i)=>b.onclick=()=>jump(i));
let L=+$('inL').value;
$('inL').onchange=()=>{t=t/(L*60)*total();L=+$('inL').value;draw()};
$('inP').oninput=$('inQ').oninput=draw;
draw();

/* ---------- 5 分鐘對談計時 ---------- */
let tk=300,tr=0,tl=0;
const td=()=>{$('talkT').textContent=mmss(tk);$('talkB').textContent=tr?'暫停':tk<=0?'再練一次':tk<300?'繼續':'開始計時';$('talkM').textContent=tk<=0?'時間到！請同學給回饋':tk<=150?'交換角色，換另一位主訪':tr||tk<300?'第一輪對談，2 分 30 秒時交換角色':'按開始，2 分 30 秒時提醒交換角色'};
const te=()=>{clearInterval(tr);tr=0};
$('talkB').onclick=()=>{if(tr)te();else{if(tk<=0)tk=300;tl=performance.now();tr=setInterval(()=>{const n=performance.now();tk-=(n-tl)/1000;tl=n;if(tk<=0){tk=0;te()}td()},250)}td()};
$('talkR').onclick=()=>{te();tk=300;td()};

/* ---------- 順序練習 ---------- */
let at=0,miss=0;
function deal(){at=miss=0;$('qm').textContent='依照流程順序，點選下面十個字。';const o=S.map((_,i)=>i);for(let i=9;i>0;i--){const j=Math.floor(Math.random()*(i+1));[o[i],o[j]]=[o[j],o[i]]}
 $('qb').replaceChildren(...o.map(i=>{const b=document.createElement('button');b.type='button';b.textContent=S[i].c;b.onclick=()=>{
  for(const e of $('qb').children)e.classList.remove('no');
  if(i===at){b.disabled=true;at++;$('qm').textContent=at<10?`第 ${at} 步正確：${S[i].n}`:miss?`完成！中間點錯 ${miss} 次，再洗牌試一次。`:'全部答對，可以上場了！'}
  else{miss++;b.classList.add('no');$('qm').textContent=`還不到「${S[i].n}」。想想第 ${at+1} 步是什麼？`}};return b}))}
$('qr').onclick=deal;deal();

/* ---------- 曝光與成交試算 ---------- */
const nf=n=>Math.round(n).toLocaleString('zh-TW');
function calc(){const v=+$('cV').value,d=+$('cD').value,h=+$('cH').value,r=+$('cR').value,a=+$('cA').value,y=v*d*48,s=Math.round(y*r/100);
 [['cV',v+' 人次'],['cD',d+' 天'],['cH',h+' 小時'],['cR',r+'%'],['cA',nf(a)]].forEach(([i,x])=>document.querySelector(`label[for=${i}] output`).textContent=x);
 $('r1').textContent=nf(v*d);$('r2').textContent=nf(v*d*4);$('r3').textContent=nf(y);$('r4').textContent=nf(s);
 $('r5').textContent=`試算營業額約 ${nf(s*a)} 元。一年直播 ${nf(h*d*48)} 小時`+(s?`，平均每 ${(h*d*48/s).toFixed(1)} 小時成交一次。`:'。')}
$('cf').oninput=calc;$('cf').onsubmit=e=>e.preventDefault();calc();

/* ---------- 直播計畫表 ---------- */
const K='ltu-live-plan',F=['p1','p2','p3','p4','k1','k2','k3','k4','n1','n2','n3','p5'];
const val=i=>$(i).type==='checkbox'?$(i).checked:$(i).value;
const rate=()=>{const v=+$('n1').value,s=+$('n3').value;return v>0&&$('n3').value!==''?(s/v*100).toFixed(1)+'%':'－'};
try{const o=JSON.parse(localStorage.getItem(K)||'{}');F.forEach(i=>{if(i in o)$(i).type==='checkbox'?$(i).checked=o[i]:$(i).value=o[i]})}catch{}
$('pr').textContent=rate();
$('plan').onsubmit=e=>e.preventDefault();
$('plan').oninput=()=>{$('pr').textContent=rate();$('pm').textContent='';try{localStorage.setItem(K,JSON.stringify(Object.fromEntries(F.map(i=>[i,val(i)]))))}catch{}};
$('cp').onclick=async()=>{const k=(i,s)=>($(i).checked?'☑ ':'☐ ')+s;
 const x=['我的下一場直播計畫','直播主題：'+val('p1'),'日期與時段：'+val('p2'),'目標觀眾：'+val('p3'),'商品與內容：'+val('p4'),k('k1','已完成預告及設備測試'),k('k2','有開場、交流與主題展示'),k('k3','有問答與明確購買指引'),k('k4','已記錄成效及下次改善點'),`觀眾數／留言數／成交數：${val('n1')}／${val('n2')}／${val('n3')}（成交率 ${rate()}）`,'下一次我想改善：'+val('p5')].join('\n');
 try{await navigator.clipboard.writeText(x);$('pm').textContent='已複製，可以貼到作業裡'}catch{$('pm').textContent='瀏覽器不允許複製，請改用列印'}};
$('pt').onclick=()=>{document.body.classList.add('pp');print()};
addEventListener('afterprint',()=>document.body.classList.remove('pp'));
$('cl').onclick=()=>{if(!confirm('要清空整張計畫表嗎？'))return;$('plan').reset();$('pr').textContent='－';try{localStorage.removeItem(K)}catch{}$('pm').textContent='已清空'};
}
