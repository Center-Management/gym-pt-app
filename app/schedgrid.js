/* ===== 스케줄 시간표(엑셀형) 보기 ===== */
(function(){
const _vSchedule=vSchedule;
const SHORT={planned:'',done:'완료',noshow:'노쇼',canceled:'취소'};
function gridView(){
 const mon=addDays(weekMon(TODAY),ui.week*7);
 const days=[...Array(7)].map((_,i)=>iso(addDays(mon,i)));
 const mids=new Set(scopeMembers().map(m=>m.id));
 const ss=S.sessions.filter(s=>mids.has(s.memberId)&&days.includes(s.date)&&(ui.gridCancel||s.status!=='canceled')).sort(bySched);
 const admin=ui.role==='admin',staff=ui.role!=='member';
 let h0=9,h1=22;ss.forEach(s=>{const h=+s.time.slice(0,2);h0=Math.min(h0,h);h1=Math.max(h1,h)});
 const hours=[];for(let h=h0;h<=h1;h++)hours.push(h);
 const head=`<div class="tg-c tg-corner"></div>`+days.map(d=>{const dt=parse(d),n=ss.filter(s=>s.date===d&&s.status!=='canceled').length;return `<div class="tg-c tg-day ${d===TODAY_ISO?'today':''} ${dt.getDay()===0?'sun':dt.getDay()===6?'sat':''}"><b>${DAYS[dt.getDay()]}</b><span class="num">${dt.getMonth()+1}/${dt.getDate()}</span>${n?`<i class="num">${n}</i>`:''}</div>`}).join('');
 const rows=hours.map(h=>{const hh=String(h).padStart(2,'0');
  return `<div class="tg-c tg-time num">${hh}:00</div>`+days.map(d=>{const list=ss.filter(s=>s.date===d&&+s.time.slice(0,2)===h);
   const past=d<TODAY_ISO;
   const chips=list.map(s=>{const m=MB(s.memberId);return `<button class="tg-s ${s.status}" data-act="openSession" data-id="${s.id}" title="${s.time} ${esc(m.name)}${admin?' · '+T(s.trainerId).name:''}">${s.time.slice(3)!=='00'?`<span class="num">:${s.time.slice(3)}</span>`:''}<b>${esc(m.name)}</b>${admin?`<em>${esc(T(s.trainerId).name.slice(0,1))}</em>`:''}${s.status==='planned'&&staff&&(s.log.length||s.memo)?'<small class="tg-pre" title="일지 미리 작성됨">✎</small>':''}${SHORT[s.status]?`<small>${SHORT[s.status]}</small>`:''}</button>`}).join('');
   const add=staff&&!past?`<button class="tg-add" data-act="gridAdd" data-d="${d}" data-t="${hh}:00" aria-label="${d} ${hh}시 수업 잡기">+</button>`:'';
   return `<div class="tg-c tg-cell ${d===TODAY_ISO?'today':''} ${list.length?'has':''}">${chips}${list.length?'':add}</div>`}).join('')}).join('');
 const z=tgZoom();
 return `<div class="tg-zoom"><span class="muted">${z===1?'한 주 전체':z===2?'보통':'크게'}</span><button class="btn icon sm" data-act="tgZoom" data-d="-1" ${z===1?'disabled':''} aria-label="축소">−</button><button class="btn icon sm" data-act="tgZoom" data-d="1" ${z===3?'disabled':''} aria-label="확대">+</button></div><div class="tg-wrap tz${z}"><div class="tg">${head}${rows}</div></div>
 <div class="tg-legend"><span><i class="tg-lg planned"></i>예정</span><span><i class="tg-lg done"></i>완료</span><span><i class="tg-lg noshow"></i>노쇼</span><label><input type="checkbox" data-act="gridCancel" ${ui.gridCancel?'checked':''}> 취소된 수업도 보기</label>${staff?'<span class="muted">빈 칸의 + 를 누르면 그 시간에 바로 수업을 잡아요</span>':''}</div>`;
}
vSchedule=function(){
 const html=_vSchedule();
 const mode=ui.schedMode||'grid';
 const seg=`<div class="seg tg-mode"><button class="${mode==='grid'?'on':''}" data-act="schedMode" data-v="grid">시간표</button><button class="${mode==='list'?'on':''}" data-act="schedMode" data-v="list">요일별</button></div>`;
 const i=html.indexOf('<div class="daystrip">');
 if(mode==='list')return html.slice(0,i)+seg+html.slice(i);
 return html.slice(0,i)+seg+gridView();
};
VIEWS.schedule=vSchedule;
function tgZoom(){if(!ui.tgZoom){let v=null;try{v=+localStorage.getItem('gym_tgzoom')}catch(e){}ui.tgZoom=v>=1&&v<=3?v:1}return ui.tgZoom}
function setZoom(z){z=Math.max(1,Math.min(3,z));if(z===tgZoom())return;ui.tgZoom=z;try{localStorage.setItem('gym_tgzoom',z)}catch(e){}render()}
ACT.tgZoom=el=>setZoom(tgZoom()+(+el.dataset.d));
/* 두 손가락 오므리기/벌리기 */
let pd=0;
document.addEventListener('touchstart',e=>{if(e.touches.length===2&&e.target.closest('.tg-wrap')){pd=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY)}},{passive:true});
document.addEventListener('touchmove',e=>{if(!pd||e.touches.length!==2)return;const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
 if(d/pd>1.35){pd=0;setZoom(tgZoom()+1)}else if(d/pd<0.7){pd=0;setZoom(tgZoom()-1)}},{passive:true});
document.addEventListener('touchend',()=>{pd=0},{passive:true});
ACT.schedMode=el=>{ui.schedMode=el.dataset.v;render()};
ACT.gridCancel=()=>{ui.gridCancel=!ui.gridCancel;render()};
ACT.gridAdd=el=>{openModal('newSession',{memberId:'',date:el.dataset.d,time:el.dataset.t,repeat:'1'})};
})();
