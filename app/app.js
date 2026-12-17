
/* ================= 실서비스 연결 설정 ================= */
const CFG=window.GYM_CONFIG||{};
const LIVE=!!(CFG.supabaseUrl&&CFG.supabaseAnonKey&&window.supabase);
const IS_RECOVERY=/type=recovery/.test(location.hash);
const sb=LIVE?window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseAnonKey):null;

/* ================= utils ================= */
const DAYS=['일','월','화','수','목','금','토'];
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const TODAY=new Date();TODAY.setHours(0,0,0,0);
const TODAY_ISO=iso(TODAY);
const weekMon=d=>addDays(d,-((d.getDay()+6)%7));
const fmtYMD=s=>{const d=parse(s);return `${String(d.getFullYear()).slice(2)}.${pad(d.getMonth()+1)}.${pad(d.getDate())}`};
const fmtD=s=>`${fmtYMD(s)} (${DAYS[parse(s).getDay()]})`;
const fmtDT=(s,t)=>`${fmtD(s)} ${t}`;
const fmtMD=s=>{const d=parse(s);return `${d.getMonth()+1}.${d.getDate()}`};
const fmtStamp=a=>{const d=new Date(a);return `${pad(d.getMonth()+1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`};
const dday=s=>Math.round((parse(s)-TODAY)/864e5);
const ddayTxt=n=>n===0?'오늘':n>0?`D-${n}`:`D+${-n}`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=p=>p+Math.random().toString(36).slice(2,9);
const rnd=(x,st)=>Math.max(st,Math.round(x/st)*st);
const num=v=>{const n=parseFloat(v);return isFinite(n)?n:0};
const $=s=>document.querySelector(s);
const clone=o=>JSON.parse(JSON.stringify(o));

/* ================= static knowledge ================= */
const MUSCLES={
 chest:{short:'가슴',name:'대흉근',en:'Pectoralis major',side:'front',o:'쇄골 내측 1/2, 흉골, 1~6번 늑연골',i:'상완골 대결절릉',a:'어깨 수평 내전, 내회전, 굴곡 (밀기 동작의 주동근)',tip:'견갑을 모으고 가슴을 세워야 어깨 대신 가슴에 자극이 갑니다.'},
 shoulders:{short:'어깨',name:'삼각근',en:'Deltoid',side:'front',o:'쇄골 외측 1/3, 견봉, 견갑극',i:'상완골 삼각근 조면',a:'전면: 굴곡 / 측면: 외전 / 후면: 신전·수평 외전',tip:'측면 삼각근은 가벼운 무게로 반동 없이, 팔꿈치가 손보다 먼저 올라가게.'},
 biceps:{short:'이두',name:'상완이두근',en:'Biceps brachii',side:'front',o:'단두: 오훼돌기 / 장두: 관절상결절',i:'요골 조면, 이두근 건막',a:'팔꿈치 굴곡, 전완 회외',tip:'팔꿈치 위치가 고정돼야 이두에 장력이 유지됩니다.'},
 triceps:{short:'삼두',name:'상완삼두근',en:'Triceps brachii',side:'back',o:'장두: 관절하결절 / 외측·내측두: 상완골 후면',i:'척골 주두',a:'팔꿈치 신전, 장두는 어깨 신전',tip:'장두는 팔을 머리 위로 올린 자세(오버헤드)에서 더 늘어납니다.'},
 forearms:{short:'전완',name:'전완근군',en:'Forearm flexors / extensors',side:'front',o:'상완골 내측·외측 상과',i:'수근골, 중수골, 지골',a:'손목 굴곡·신전, 악력',tip:'악력이 먼저 지치면 등 운동 때 스트랩 사용을 고려하세요.'},
 abs:{short:'복부',name:'복직근 · 복사근',en:'Rectus abdominis / Obliques',side:'front',o:'치골 결합, 치골릉 (복직근)',i:'5~7번 늑연골, 검상돌기',a:'몸통 굴곡, 회전, 복압 유지로 척추 안정',tip:'갈비뼈를 골반 쪽으로 당기는 느낌이 코어 브레이싱의 시작입니다.'},
 back:{short:'등',name:'광배근',en:'Latissimus dorsi',side:'back',o:'T7~L5 극돌기, 흉요근막, 장골릉, 하위 늑골',i:'상완골 결절간구',a:'어깨 신전, 내전, 내회전 (당기기 동작의 주동근)',tip:'손이 아니라 팔꿈치로 당긴다고 생각하면 광배 개입이 커집니다.'},
 traps:{short:'승모',name:'승모근',en:'Trapezius',side:'back',o:'후두골, 항인대, C7~T12 극돌기',i:'쇄골 외측 1/3, 견봉, 견갑극',a:'상부: 견갑 거상 / 중부: 후인 / 하부: 하강',tip:'목이 짧아 보이는 원인은 상부 승모 과긴장인 경우가 많습니다.'},
 lowerback:{short:'허리',name:'척추기립근',en:'Erector spinae',side:'back',o:'천골, 장골릉, 요추 극돌기',i:'늑골, 흉추·경추 횡돌기',a:'척추 신전, 중립 자세 유지',tip:'데드리프트·스쿼트에서는 움직이는 근육이 아니라 버티는 근육입니다.'},
 glutes:{short:'둔근',name:'대둔근',en:'Gluteus maximus',side:'back',o:'장골 후면, 천골, 미골',i:'장경인대, 대퇴골 둔근 조면',a:'고관절 신전, 외회전',tip:'고관절 끝 범위에서 엉덩이를 쥐어짜야 둔근이 끝까지 일합니다.'},
 quads:{short:'대퇴사두',name:'대퇴사두근',en:'Quadriceps femoris',side:'front',o:'대퇴직근: 하전장골극 / 광근: 대퇴골',i:'슬개골 → 슬개인대 → 경골 조면',a:'무릎 신전, 대퇴직근은 고관절 굴곡',tip:'무릎이 발끝을 넘어가도 괜찮습니다. 방향이 발끝과 같으면 됩니다.'},
 hamstrings:{short:'햄스트링',name:'햄스트링',en:'Hamstrings',side:'back',o:'좌골 결절 (대퇴이두 단두는 대퇴골)',i:'경골 내측, 비골두',a:'무릎 굴곡, 고관절 신전',tip:'힙힌지 동작에서 엉덩이를 뒤로 뺄수록 더 늘어납니다.'},
 calves:{short:'종아리',name:'비복근 · 가자미근',en:'Gastrocnemius / Soleus',side:'back',o:'비복근: 대퇴골 내·외측과 / 가자미근: 경골·비골',i:'아킬레스건 → 종골',a:'발목 저측 굴곡',tip:'무릎을 편 상태는 비복근, 굽힌 상태는 가자미근이 주로 일합니다.'}
};
const EX=[
 {id:'bench',name:'바벨 벤치프레스',eq:'바벨',p:['chest'],s:['shoulders','triceps'],cues:['견갑을 모으고 아래로 내려 가슴을 세운다','바를 명치~유두 라인으로 천천히 내린다','발로 바닥을 밀며 눈 방향 사선으로 밀어 올린다'],bad:['엉덩이가 벤치에서 뜬다','팔꿈치를 90°로 벌려 어깨에 부담을 준다']},
 {id:'incdb',name:'인클라인 덤벨 프레스',eq:'덤벨',p:['chest'],s:['shoulders','triceps'],cues:['벤치 각도는 30~45°','덤벨을 쇄골 아래 바깥쪽으로 내려 가슴 상부를 늘린다','위에서 덤벨끼리 부딪히기 직전에 멈춘다'],bad:['각도를 너무 세워 어깨 운동이 된다','반동으로 덤벨을 튕긴다']},
 {id:'latpd',name:'랫풀다운',eq:'머신',p:['back'],s:['biceps','traps'],cues:['가슴을 들고 상체를 살짝 뒤로 기댄다','팔꿈치를 옆구리 주머니에 넣듯 끌어내린다','올라갈 때 광배가 늘어나는 걸 느끼며 천천히'],bad:['몸을 크게 젖혀 반동을 쓴다','바를 목 뒤로 당긴다']},
 {id:'row',name:'바벨 로우',eq:'바벨',p:['back'],s:['traps','biceps','lowerback'],cues:['힙힌지로 상체를 45° 숙이고 허리는 중립','바를 배꼽 방향으로 당긴다','견갑을 모았다가 천천히 편다'],bad:['허리가 둥글게 말린다','매 반복마다 상체가 들린다']},
 {id:'rdl',name:'루마니안 데드리프트',eq:'바벨',p:['hamstrings','glutes'],s:['lowerback'],cues:['무릎은 살짝 굽힌 각도로 고정','엉덩이를 뒤로 빼며 바가 허벅지를 타고 내려가게','햄스트링이 당기는 지점까지만 내린다'],bad:['허리를 숙여 바를 내린다','무릎을 굽혀 스쿼트처럼 된다']},
 {id:'squat',name:'바벨 백 스쿼트',eq:'바벨',p:['quads','glutes'],s:['lowerback','hamstrings'],cues:['발은 어깨너비, 발끝은 15~30° 바깥','무릎이 발끝 방향을 따라가게','고관절이 무릎 높이까지 내려간다'],bad:['무릎이 안쪽으로 모인다','뒤꿈치가 들린다']},
 {id:'legpress',name:'레그 프레스',eq:'머신',p:['quads'],s:['glutes'],cues:['허리와 엉덩이를 등받이에 붙인다','무릎이 90° 이상 접힐 때까지 내린다','올라와서 무릎을 완전히 잠그지 않는다'],bad:['내릴 때 엉덩이가 들린다','무릎을 끝까지 펴서 잠근다']},
 {id:'ohp',name:'오버헤드 프레스',eq:'바벨',p:['shoulders'],s:['triceps','traps'],cues:['둔근과 복부에 힘을 줘 몸통을 고정','바를 얼굴 가까이 수직으로 밀어 올린다','머리를 바 아래로 넣으며 마무리'],bad:['허리를 과하게 젖힌다','바가 몸 앞쪽으로 멀어진다']},
 {id:'lateral',name:'사이드 레터럴 레이즈',eq:'덤벨',p:['shoulders'],s:['traps'],cues:['팔꿈치를 살짝 굽혀 고정','손보다 팔꿈치가 먼저 올라간다','어깨 높이까지만 든다'],bad:['승모근으로 어깨를 으쓱한다','반동으로 덤벨을 던진다']},
 {id:'curl',name:'바벨 컬',eq:'바벨',p:['biceps'],s:['forearms'],cues:['팔꿈치를 옆구리에 고정','손목은 중립','내릴 때 3초 버틴다'],bad:['상체를 흔든다','팔꿈치가 앞으로 나온다']},
 {id:'pushdown',name:'케이블 푸시다운',eq:'케이블',p:['triceps'],s:[],cues:['팔꿈치를 몸통 옆에 고정','끝 지점에서 삼두를 1초 쥐어짠다','올라올 때 팔꿈치가 들리지 않게'],bad:['어깨와 체중으로 누른다','가동범위를 절반만 쓴다']},
 {id:'plank',name:'플랭크',eq:'맨몸',p:['abs'],s:['shoulders','glutes'],cues:['팔꿈치는 어깨 바로 아래','갈비뼈를 골반 쪽으로 당겨 허리 중립','엉덩이에 힘을 줘 머리부터 발끝까지 일직선'],bad:['허리가 아래로 처진다','엉덩이가 너무 높다']},
 {id:'hipthrust',name:'힙 쓰러스트',eq:'바벨',p:['glutes'],s:['hamstrings'],cues:['벤치에 견갑 하단을 걸친다','턱을 당기고 골반을 후방경사','정점에서 정강이가 수직이 되게'],bad:['허리를 젖혀서 올린다','발이 너무 멀어 햄스트링만 쓴다']},
 {id:'calf',name:'스탠딩 카프 레이즈',eq:'머신',p:['calves'],s:[],cues:['발 앞꿈치만 발판에 올린다','최대한 늘렸다가 끝까지 들어 올린다','정점에서 1초 정지'],bad:['무릎 반동을 쓴다','가동범위가 짧다']},
 {id:'glutebridge',name:'글루트 브릿지',eq:'맨몸',p:['glutes'],s:['hamstrings'],cues:['무릎 90°, 발은 골반 너비','골반을 말아 올리며 엉덩이를 쥐어짠다','정점에서 2초 정지'],bad:['허리를 젖혀 올린다','발뒤꿈치가 들린다']},
 {id:'hipabd',name:'힙 어브덕션 머신',eq:'머신',p:['glutes'],s:[],cues:['상체를 살짝 숙여 중둔근에 집중','바깥으로 밀고 1초 정지','천천히 버티며 모은다'],bad:['반동으로 튕긴다','허리를 등받이에서 뗀다']},
 {id:'kickback',name:'케이블 힙 킥백',eq:'케이블',p:['glutes'],s:['hamstrings'],cues:['상체를 고정하고 골반은 정면','다리를 뒤로 밀며 엉덩이 수축','허리가 꺾이기 전까지만'],bad:['허리를 젖혀 다리를 높이 든다','골반이 열린다']},
 {id:'bss',name:'불가리안 스플릿 스쿼트',eq:'덤벨',p:['quads','glutes'],s:['hamstrings'],cues:['뒷발을 벤치에 올리고 앞발은 충분히 멀리','앞발 뒤꿈치로 밀어 올라온다','상체를 살짝 숙이면 둔근 자극 증가'],bad:['앞무릎이 안으로 모인다','뒷다리로 밀어 올라온다']},
 {id:'lunge',name:'워킹 런지',eq:'덤벨',p:['quads','glutes'],s:['hamstrings'],cues:['보폭은 무릎 90°가 되게','뒷무릎이 바닥 가까이 내려간다','앞발로 밀며 다음 걸음'],bad:['상체가 앞으로 무너진다','보폭이 너무 좁다']},
 {id:'legext',name:'레그 익스텐션',eq:'머신',p:['quads'],s:[],cues:['무릎 축을 머신 축에 맞춘다','끝까지 펴고 1초 정지','내릴 때 3초'],bad:['엉덩이가 뜬다','반동으로 찬다']},
 {id:'legcurl',name:'라잉 레그 컬',eq:'머신',p:['hamstrings'],s:['calves'],cues:['골반을 패드에 붙인다','뒤꿈치를 엉덩이로 당긴다','천천히 편다'],bad:['엉덩이가 들린다','가동범위를 반만 쓴다']},
 {id:'pullup',name:'풀업',eq:'맨몸',p:['back'],s:['biceps','forearms'],cues:['어깨를 먼저 끌어내린다','가슴을 바 쪽으로 당긴다','완전히 매달린 자세까지 내려온다'],bad:['다리 반동을 쓴다','반만 내려온다']},
 {id:'cablerow',name:'시티드 케이블 로우',eq:'케이블',p:['back'],s:['traps','biceps'],cues:['가슴을 펴고 허리 중립','팔꿈치를 몸 뒤로 보낸다','견갑을 모았다가 앞으로 늘린다'],bad:['상체를 크게 흔든다','어깨가 말린다']},
 {id:'dbpress',name:'덤벨 숄더 프레스',eq:'덤벨',p:['shoulders'],s:['triceps'],cues:['등받이 80~90°','덤벨을 귀 옆까지 내린다','머리 위에서 모으며 밀기'],bad:['허리를 젖힌다','팔꿈치가 너무 앞으로 나온다']},
 {id:'pecdeck',name:'펙덱 플라이',eq:'머신',p:['chest'],s:['shoulders'],cues:['가슴을 들고 견갑 고정','팔꿈치로 큰 원을 그리며 모은다','늘어날 때 천천히'],bad:['어깨가 앞으로 말린다','손으로만 당긴다']},
 {id:'crunch',name:'크런치',eq:'맨몸',p:['abs'],s:[],cues:['허리를 바닥에 붙인다','갈비뼈를 골반 쪽으로 말아 올린다','목은 당기지 않는다'],bad:['손으로 목을 당긴다','반동으로 올라온다']},
 {id:'treadmill',name:'트레드밀 인클라인 걷기',eq:'유산소',p:['glutes','calves'],s:['hamstrings'],cues:['경사 10~15%, 속도 5~6','손잡이를 잡지 않는다','보폭은 평소처럼'],bad:['손잡이에 매달린다','상체를 숙인다']},
 {id:'stairs',name:'천국의 계단',eq:'유산소',p:['glutes','quads'],s:['calves'],cues:['발 전체로 계단을 밟는다','상체를 곧게 세운다','대화가 가능한 강도로'],bad:['손잡이에 체중을 싣는다','앞꿈치로만 밟는다']}
];
// 기본 운동은 관리자가 고치면 같은 id로 덮어쓰고, 지우면 hidden 표시. 센터 운동은 그대로 추가
const allEx=()=>{const cs=(typeof S!=='undefined'&&S&&S.customEx)||[];const ov=new Map(cs.map(c=>[c.id,c]));
 return EX.map(e=>ov.has(e.id)?{...e,...ov.get(e.id),custom:false,edited:true}:e).filter(e=>!e.hidden).concat(cs.filter(c=>!c.hidden&&!EX.some(e=>e.id===c.id)))};
const exById=id=>allEx().find(e=>e.id===id);
const exName=id=>exById(id)?.name||id;
const MKW={chest:'가슴 흉근 대흉근',shoulders:'어깨 삼각근',biceps:'이두 팔',triceps:'삼두 팔',forearms:'전완 팔뚝 악력',abs:'복부 복근 코어 뱃살',back:'등 광배',traps:'승모 목',lowerback:'허리 기립근',glutes:'둔근 엉덩이 힙',quads:'허벅지 앞 대퇴사두 하체',hamstrings:'허벅지 뒤 햄스트링 하체',calves:'종아리'};
const nrm=t=>String(t||'').replace(/\s+/g,'').toLowerCase();
function searchEx(q){const k=nrm(q),xs=allEx();if(!k)return xs;
 const byName=xs.filter(e=>nrm(e.name).includes(k));
 const byMus=xs.filter(e=>!byName.includes(e)&&[...e.p,...e.s].some(m=>nrm(MUSCLES[m].short+MUSCLES[m].name+MKW[m]).includes(k)));
 const byEq=xs.filter(e=>!byName.includes(e)&&!byMus.includes(e)&&nrm(e.eq).includes(k));
 return [...byName,...byMus,...byEq]}
function sugHtml(q){const xs=searchEx(q),t=String(q||'').trim();
 const free=ui.role!=='member'&&t&&!exByName(t)?`<button type="button" class="sugi free" role="option" data-act="pickEx" data-name="${esc(t)}"><b>+ '${esc(t)}' 이름 그대로 추가</b><span>목록에 없는 운동이에요. 이 기록에만 들어가고 라이브러리에는 추가되지 않아요.</span></button>`:'';
 if(!xs.length&&free)return free;
 if(!xs.length)return `<p class="empty sm" style="padding:10px 12px">'${esc(q)}'에 맞는 운동이 없어요. ${ui.role==='admin'?'운동·해부학 메뉴에서 먼저 등록해 주세요.':'관리자에게 운동 등록을 요청해 주세요.'}</p>`;
 return xs.map(e=>`<button type="button" class="sugi" role="option" data-act="pickEx" data-id="${e.id}"><b>${esc(e.name)}</b><span>${e.eq} · ${e.p.map(m=>MUSCLES[m].short).join(', ')}${e.s.length?' · 보조 '+e.s.map(m=>MUSCLES[m].short).join(', '):''}</span></button>`).join('')+free}
const ytId=u=>{const m=String(u||'').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/);return m?m[1]:''};
const exByName=n=>allEx().find(e=>e.name===String(n||'').trim());
// 횟수 칸에 "10,8,7"처럼 적으면 세트마다 다른 횟수 (점·띄어쓰기·/ 도 구분 기호로 인정)
const repsList=r=>{if(Array.isArray(r.repsList)&&r.repsList.length>1)return r.repsList;const p=String(r.reps??'').split(/[,./·\s]+/).map(x=>parseInt(x,10)).filter(n=>n>0);return p.length>1?p:null};
const rowTxt=r=>{const l=repsList(r),w=(r.drop?'↳ 드랍 ':'')+(num(r.kg)?r.kg+'kg':'맨몸');return l?`${w} × ${l.join(', ')}회 × ${l.length}set`:`${w} × ${num(r.reps)}회 × ${Math.max(1,num(r.sets))}set`};
const CARDIO_RX=/트레드밀|러닝|런닝|조깅|걷기|사이클|싸이클|자전거|스피닝|계단|스텝밀|일립티컬|로잉|줄넘기|유산소|수영/;
const cardioTxt=c=>c?[num(c.min)?c.min+'분':'',num(c.speed)?c.speed+'km/h':'',num(c.kcal)?c.kcal+'kcal':''].filter(Boolean).join(' · '):'';
const isCardioEx=n=>{const e=exByName(n);return !!(e&&e.eq==='유산소')};
const GTYPES=['컴파운드 세트','슈퍼세트','자이언트 세트','서킷'];
// 묶음(컴파운드·슈퍼세트) 번호: 묶인 운동은 3A, 3B처럼
function exLabels(log){const out=[];let n=0,k=0;(log||[]).forEach((e,i)=>{if(i>0&&e.link){k++}else{n++;k=0}out.push({n,k})});
 return out.map((o,i)=>{const grouped=(log[i].link)||(log[i+1]&&log[i+1].link);return grouped?`${o.n}${String.fromCharCode(65+o.k)}`:String(o.n)})}
const groupHead=(log,i)=>{let h=i;while(h>0&&log[h].link)h--;return h};
const exTxt=ex=>ex.cardio?cardioTxt(ex.cardio):ex.rows.map(rowTxt).join(', ');
const rowVol=r=>{const l=repsList(r);return num(r.kg)*(l?l.reduce((a,n)=>a+n,0):num(r.reps)*num(r.sets))};
function inviteCode(){const c='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let o='';for(let i=0;i<6;i++)o+=c[Math.floor(Math.random()*c.length)];return o}
function NOTICES(){const d=n=>iso(addDays(TODAY,n));return [
 {id:uid('n'),type:'notice',pinned:true,title:'12월 운영 시간 안내',body:'12월 25일(성탄절)과 1월 1일은 휴관합니다.\n12월 31일은 오후 6시까지 운영해요.\n휴관일에 잡힌 PT는 담당 트레이너와 일정을 조정해 주세요.',date:d(-3),start:'',end:''},
 {id:uid('n'),type:'notice',pinned:false,title:'여자 샤워실 보수 공사 안내',body:`${fmtD(d(4))}부터 ${fmtD(d(6))}까지 배관 공사로 여자 샤워실 이용이 어려워요.\n공사 기간에는 남자 샤워실을 시간제로 나눠 운영합니다. 프런트에 시간표가 있어요.`,date:d(-1),start:'',end:''},
 {id:uid('n'),type:'event',pinned:false,title:'친구 추천 이벤트',body:'추천한 친구가 PT 20회 이상 등록하면 회원님과 친구 모두에게 PT 2회를 추가로 드려요.\n프런트나 담당 트레이너에게 친구 이름을 알려주세요.',date:d(-10),start:d(-10),end:d(40)},
 {id:uid('n'),type:'event',pinned:false,title:'연말 재등록 10% 할인',body:'잔여 5회 이하인 회원이 기간 안에 재등록하면 등록 금액의 10%를 할인해 드려요.',date:d(0),start:d(5),end:d(41)},
 {id:uid('n'),type:'event',pinned:false,title:'인바디 챌린지',body:'4주 동안 체지방률을 가장 많이 줄인 회원 3명에게 프로틴 1통을 드렸어요. 참여해 주셔서 감사합니다!',date:d(-40),start:d(-40),end:d(-5)}
]}
const GOALS=['다이어트','바디프로필','근력 향상','근비대','체형 교정','재활'];
const SLOTS=['아침','점심','저녁','간식'];
const STATUS={planned:'예정',done:'완료',canceled:'취소'};

/* ================= seed (예시 데이터) ================= */
function seed(){
 const trainers=[{id:'t1',name:'김도윤',spec:'다이어트 · 바디프로필'},{id:'t2',name:'박서연',spec:'재활 · 체형 교정'},{id:'t3',name:'이준호',spec:'근비대 · 파워리프팅'}];
 // id,name,trainer,goal,total,remainTarget,expireDays,renewals,time,weekdays,strength,phone
 const MS=[
  ['m1','정하늘','t1','다이어트',30,12,70,1,'19:00',[1,3,5],.8,'4821'],
  ['m2','최민지','t1','바디프로필',20,3,20,0,'07:00',[1,3,5],.7,'1937'],
  ['m3','한지우','t1','근력 향상',30,22,120,1,'20:00',[2,4],1.1,'5502'],
  ['m4','오세훈','t1','체형 교정',10,2,12,0,'12:00',[2,5],.9,'7714'],
  ['m5','윤가람','t1','다이어트',20,13,150,2,'18:00',[1,4],.75,'3368'],
  ['m6','서다인','t1','근비대',30,5,40,1,'21:00',[3,6],1.0,'2290'],
  ['m7','임채원','t2','재활',20,10,60,1,'10:00',[1,3],.6,'8845'],
  ['m8','강도현','t2','체형 교정',10,1,8,0,'15:00',[2,4],.95,'6173'],
  ['m9','배수아','t2','다이어트',30,18,90,0,'19:00',[1,5],.65,'4406'],
  ['m10','문태양','t3','근비대',30,9,45,2,'20:00',[2,4,6],1.35,'9031'],
  ['m11','신유나','t3','근력 향상',20,4,25,1,'08:00',[1,3],.85,'1158']
 ];
 const TPL=[[['bench',50],['incdb',16],['lateral',7],['pushdown',22]],[['latpd',45],['row',45],['curl',22.5]],[['squat',60],['rdl',50],['legpress',120],['hipthrust',60]]];
 const MEMOS=['마지막 세트까지 자세 무너짐 없이 성공. 다음 수업 2.5kg 증량 예정','힙힌지 패턴 좋아짐. 허리 중립 잘 유지함','컨디션 저조 (수면 5시간). 볼륨 20% 줄여서 진행','무릎 모임 개선됨. 밴드 워밍업 계속하기',''];
 const genLog=(k,f,w)=>TPL[k%3].map(([ex,b])=>{const e=exById(ex),st=e.eq==='덤벨'?1:2.5;const top=rnd(b*f*(1+.03*(w+3)),st);
   return {name:e.name,note:'',rows:[{kg:rnd(top*.7,st),reps:12,sets:1},{kg:top,reps:10,sets:3}]}});
 const mon=weekMon(TODAY),nowH=new Date().getHours();
 const members=[],sessions=[];
 MS.forEach(([id,name,t,goal,total,remain,exp,ren,time,days,f,ph],mi)=>{
  const ms=[];let k=0;
  for(let w=-3;w<=1;w++)for(const dd of days){
   const ds=iso(addDays(mon,w*7+dd-1));
   const status=ds<TODAY_ISO?'done':ds>TODAY_ISO?'planned':(parseInt(time)<nowH?'done':'planned');
   const s={id:uid('s'),memberId:id,trainerId:t,date:ds,time,status,log:[],memo:''};
   if(status==='done'){s.log=genLog(k,f,w);s.memo=MEMOS[(k+mi)%MEMOS.length];}
   k++;ms.push(s);
  }
  const done=ms.filter(s=>s.status==='done').length;
  members.push({id,name,trainerId:t,goal,total,usedBefore:Math.max(0,total-remain-done),expire:iso(addDays(TODAY,exp)),renewals:ren,phone:`010-****-${ph}`,code:inviteCode(),joined:true});
  sessions.push(...ms);
 });
 // 식단
 const FOOD={
  '아침':[['그릭요거트 150g\n바나나 1개\n아몬드 10알',42,18,12,350],['통밀빵 2장\n삶은 달걀 2개\n아메리카노',38,17,11,320],['오트밀 50g\n프로틴 1스쿱\n블루베리 한 줌',45,30,6,360],['고등어구이 1토막\n현미밥 150g\n미역국',55,28,14,460]],
  '점심':[['현미밥 200g\n닭가슴살 150g\n브로콜리 100g',72,50,6,540],['잡곡밥 200g\n부채살 스테이크 200g\n배추김치 100g',75,52,15,640],['연어 포케\n(현미밥, 아보카도, 양배추)',68,34,20,590]],
  '저녁':[['연어 스테이크 150g\n고구마 150g\n샐러드',48,36,18,500],['닭가슴살 샐러드\n삶은 달걀 1개',18,40,12,350],['삼겹살 200g\n공기밥 반 공기\n소주 반 병',40,34,58,980]],
  '간식':[['프로틴 쉐이크 1스쿱',4,24,2,130]]
 };
 const meal=(mid,dOff,slot,idx,extra={})=>{const [foods,carb,protein,fat,kcal]=FOOD[slot][idx%FOOD[slot].length];return {id:uid('f'),memberId:mid,date:iso(addDays(TODAY,dOff)),slot,foods,carb,protein,fat,kcal,memo:'',photo:'',comments:[],...extra}};
 const at=(dOff,h,mm=0)=>{const d=addDays(TODAY,dOff);d.setHours(h,mm);return d.toISOString()};
 const meals=[
  meal('m1',-3,'아침',0),meal('m1',-3,'점심',0),meal('m1',-3,'저녁',0),meal('m1',-3,'간식',0),
  meal('m1',-2,'아침',1),meal('m1',-2,'점심',1,{comments:[{by:'staff',name:'김도윤 트레이너',text:'단백질 구성 아주 좋아요. 이 패턴 그대로 유지해요.',at:at(-2,14,10)}]}),meal('m1',-2,'저녁',1),
  meal('m1',-1,'아침',2),meal('m1',-1,'점심',2),meal('m1',-1,'저녁',2,{memo:'팀 회식이 있었어요 ㅠㅠ',comments:[{by:'staff',name:'김도윤 트레이너',text:'회식이었군요! 내일 아침은 가볍게 드시고 물 2L 이상 꼭 챙겨주세요.',at:at(-1,22,5)},{by:'member',name:'정하늘',text:'넵! 오늘 유산소 30분 추가할게요',at:at(-1,22,40)}]}),
  meal('m1',0,'아침',3,{memo:'아침으로 생선구이 먹었습니다!'}),
  meal('m2',-1,'아침',2),meal('m2',-1,'점심',0),meal('m2',-1,'저녁',1),meal('m2',0,'아침',0),
  meal('m3',-1,'점심',1),meal('m5',-1,'점심',2),meal('m5',-1,'저녁',0),meal('m6',-1,'점심',0),meal('m9',-1,'점심',1)
 ];
 const X=(name,kg,reps,sets,note='')=>({name,note,rows:reps?[{kg,reps,sets}]:[]});
 const personal=[
  {id:uid('p'),memberId:'m1',date:iso(addDays(TODAY,-2)),memo:'숙제 루틴대로 했어요!',log:[X('트레드밀 인클라인 걷기',0,0,0,'경사 12% · 속도 5.5 · 30분'),X('힙 쓰러스트',40,12,4),X('플랭크',0,0,0,'45초 × 3세트')],comments:[{by:'staff',name:'김도윤 트레이너',text:'숙제 완벽하게 하셨네요! 힙 쓰러스트는 다음엔 45kg 도전해봐요.',at:at(-2,21,30)}]},
  {id:uid('p'),memberId:'m1',date:iso(addDays(TODAY,-5)),memo:'',log:[X('천국의 계단',0,0,0,'20분'),X('랫풀다운',30,12,3)],comments:[]},
  {id:uid('p'),memberId:'m2',date:iso(addDays(TODAY,-1)),memo:'',log:[X('공복 걷기',0,0,0,'40분')],comments:[]}
 ];
 const plans=[
  {id:uid('l'),memberId:'m1',type:'diet',title:'11월 감량기 추천 식단',date:iso(addDays(TODAY,-6)),done:[],items:[
   {label:'식사1',detail:'부채살 스테이크 200g\n잡곡밥 200g\n배추김치 100g',carb:75.1,protein:51.6,fat:15.2,kcal:640},
   {label:'식사2',detail:'햇반 닭가슴살 오리지널 200g\n잡곡밥 200g\n배추김치 100g\n아몬드 20g',carb:70.8,protein:61.6,fat:15.4,kcal:668},
   {label:'식사3',detail:'연어 150g\n고구마 150g\n그린 샐러드 (드레싱 없이)',carb:48,protein:36,fat:18,kcal:500}]},
  {id:uid('l'),memberId:'m1',type:'routine',title:'개인 운동 숙제 (화 · 목)',date:iso(addDays(TODAY,-4)),done:[0],items:[
   {label:'트레드밀 인클라인 걷기',detail:'경사 12% · 속도 5.5 · 30분'},
   {label:'힙 쓰러스트',detail:'40kg 12회 4세트'},
   {label:'랫풀다운',detail:'30kg 12회 3세트'},
   {label:'플랭크',detail:'45초 3세트, 세트 사이 30초 휴식'}]},
  {id:uid('l'),memberId:'m2',type:'routine',title:'촬영 D-20 유산소 루틴',date:iso(addDays(TODAY,-2)),done:[],items:[
   {label:'공복 유산소',detail:'빠르게 걷기 40분 · 심박 120~130'},{label:'복부 서킷',detail:'크런치 20 · 레그레이즈 15 · 플랭크 45초 × 3라운드'}]}
 ];
 // 인바디
 const inbody=[];
 [[-120,72.4,26.1,33.5],[-90,70.8,26.3,32.0],[-60,69.5,26.5,30.6],[-30,67.9,26.8,29.0],[-2,66.1,27.0,27.2]].forEach(([d,w,mu,f])=>inbody.push({id:uid('b'),memberId:'m1',date:iso(addDays(TODAY,d)),weight:w,muscle:mu,fat:f}));
 const DELTA={'다이어트':[-1.1,.1,-1.2],'바디프로필':[-.9,.2,-1.4],'근력 향상':[.3,.3,-.3],'근비대':[.6,.4,.1],'체형 교정':[-.2,.2,-.4],'재활':[0,.2,-.3]};
 const BASE=[[0,0,0,0],[58.2,22.4,27.8],[74.5,33.1,18.2],[81.0,34.6,22.5],[69.8,24.3,31.9],[63.4,27.9,20.5],[55.1,20.6,29.4],[78.3,33.0,21.7],[61.5,21.9,31.2],[86.2,40.1,15.8],[57.6,24.4,23.9]];
 members.slice(1).forEach((m,i)=>{const [w,mu,f]=BASE[i+1],dl=DELTA[m.goal];for(let j=0;j<4;j++){const jit=((i+j)%3-1)*.1;inbody.push({id:uid('b'),memberId:m.id,date:iso(addDays(TODAY,-90+j*30-(i%5))),weight:+(w+dl[0]*j+jit).toFixed(1),muscle:+(mu+dl[1]*j).toFixed(1),fat:+(f+dl[2]*j-jit).toFixed(1)})}});
 const payments=seedPayments(members);
 return {v:2,payments,trainerPay:{t1:{mode:'pct',pct:50,inNew:10,inRe:5,tax:true},t2:{mode:'per',per:30000,inNew:0,inRe:0,tax:true},t3:{mode:'base',base:1500000,pct:30,inNew:10,inRe:5,tax:false}},settlements:[],notices:NOTICES(),notify:{trainer:{before:true,same:true},admin:{before:false,same:true},member:{before:true,same:true}},trainers,members,sessions,meals,personal,plans,inbody,photos:{},videos:{}};
}

function seedPayments(members){
 const unit={10:75000,20:68000,30:60000};const out=[];const M_=['카드','카드','계좌이체','현금'];
 members.forEach((m,i)=>{
  const parts=m.renewals>0?[Math.round(m.total/2/10)*10||10,0]:[m.total,0];parts[1]=m.total-parts[0];
  parts.filter(c=>c>0).forEach((c,j,arr)=>{
   const per=unit[c]||unit[c<=10?10:c<=20?20:30];const off=arr.length>1?(j===0?-150+i*3:-(i*4)%28):-(20+i*9)%95;
   const date=iso(addDays(TODAY,off>0?-off:off));const amount=Math.round(c*per/10000)*10000;
   out.push({id:'y'+m.id+j,memberId:m.id,trainerId:m.trainerId,memberName:m.name,kind:j===0?'new':'renew',date,count:c,amount,unit:Math.round(amount/c),discount:0,method:M_[(i+j)%4],memo:'',status:(i===1&&j===arr.length-1)||i===8?'pending':'confirmed',by:''});
  });
 });
 return out;
}

/* ================= state ================= */
const KEY='gymapp-demo-v1';
let S=null;
function initDemo(){try{S=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){S=null}if(!S||S.v!==2||!S.payments)S=seed();normState()}
function normState(){S.brand=S.brand||{};S.userFoods=S.userFoods||[];S.anat=S.anat||{};S.customEx=S.customEx||[];S.exImg=S.exImg||{};S.muscleImg=S.muscleImg||{};S.photos=S.photos||{};S.videos=S.videos||{};S.notices=S.notices||[];S.payments=S.payments||[];S.trainerPay=S.trainerPay||{};S.settlements=S.settlements||[];
 S.notify=S.notify||{};for(const r of ['trainer','admin','member'])S.notify[r]=S.notify[r]||{before:r!=='admin',same:true}}
function save(){if(LIVE){scheduleSync();return}try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('브라우저 저장 공간이 부족해요. 사진을 줄이거나 데모 데이터를 초기화해 주세요.')}}
let ME_T='t1',ME_M='m1';
const ui={role:'trainer',view:'schedule',memberId:null,mtab:'log',rtab:'log',week:0,selDay:TODAY_ISO,tf:'all',q:'',mf:'all',metric:'weight',pcat:'front',muscle:'',side:'front',lq:'',logView:'pt',nf:'all'};

const T=id=>S.trainers.find(t=>t.id===id)||(id?{id,name:'(삭제된 트레이너)',spec:'',left:true}:undefined);
const MB=id=>S.members.find(m=>m.id===id);
const bySched=(a,b)=>(a.date+a.time).localeCompare(b.date+b.time);
let used=m=>m.usedBefore+S.sessions.filter(s=>s.memberId===m.id&&s.status==='done').length;
const remain=m=>m.total-used(m);
const lvl=r=>r<=3?'bad':r<=6?'warn':'';
const upcoming=mid=>S.sessions.filter(s=>s.memberId===mid&&s.status==='planned'&&s.date>=TODAY_ISO).sort(bySched);
const volume=s=>(s.log||[]).reduce((a,e)=>a+e.rows.reduce((b,x)=>b+rowVol(x),0),0);
function reminders(){const tm=iso(addDays(TODAY,1));let ss=S.sessions.filter(s=>s.status==='planned'&&(s.date===TODAY_ISO||s.date===tm));
 if(ui.role==='member')ss=ss.filter(s=>s.memberId===ME_M);else if(ui.role==='trainer')ss=ss.filter(s=>s.trainerId===ME_T);return ss.sort(bySched)}
function evStatus(n){if(n.type!=='event')return null;return TODAY_ISO<n.start?['예정','plan']:TODAY_ISO>n.end?['종료','']:['진행 중','done']}
function scopeMembers(){
 if(ui.role==='trainer')return S.members.filter(m=>m.trainerId===ME_T);
 if(ui.role==='admin')return ui.tf==='all'?S.members:S.members.filter(m=>m.trainerId===ui.tf);
 return [MB(ME_M)];
}
function actorName(mid){
 if(ui.role==='member')return MB(ME_M).name;
 if(ui.role==='admin')return '센터 관리자';
 return T(ME_T).name+' 트레이너';
}

/* ================= icons & graphics ================= */
const ICP={
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2 .7 3.5 2.6 3.5 5.5"/>',
 dumbbell:'<path d="M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12"/>',
 chart:'<path d="M4 20V11M10 20V5M16 20v-6M2 20h20"/>',
 home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 note:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
 trend:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
 bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
 megaphone:'<path d="M3 10v4h3l8 4V6l-8 4z"/><path d="M17 9.5a3.5 3.5 0 0 1 0 5M19.5 7a7 7 0 0 1 0 10"/>'
};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICP[n]}</svg>`;

const BODY='<circle cx="100" cy="36" r="16"/><rect x="93" y="50" width="14" height="16" rx="4"/><rect x="70" y="66" width="60" height="118" rx="22"/><rect x="72" y="166" width="56" height="42" rx="14"/><rect x="46" y="74" width="19" height="80" rx="9.5"/><rect x="135" y="74" width="19" height="80" rx="9.5"/><rect x="42" y="138" width="16" height="54" rx="8"/><rect x="142" y="138" width="16" height="54" rx="8"/><circle cx="50" cy="198" r="7"/><circle cx="150" cy="198" r="7"/><rect x="73" y="196" width="26" height="104" rx="13"/><rect x="101" y="196" width="26" height="104" rx="13"/><rect x="76" y="290" width="20" height="62" rx="10"/><rect x="104" y="290" width="20" height="62" rx="10"/><ellipse cx="86" cy="356" rx="10" ry="5"/><ellipse cx="114" cy="356" rx="10" ry="5"/>';
const SH={front:[
 ['traps','path','M86 64 L100 68 L114 64 L124 74 L76 74 Z'],
 ['shoulders','ellipse','63 84 12 12'],['shoulders','ellipse','137 84 12 12'],
 ['chest','path','M99 76 L76 78 Q70 96 77 110 Q90 115 99 109 Z'],['chest','path','M101 76 L124 78 Q130 96 123 110 Q110 115 101 109 Z'],
 ['biceps','ellipse','56 116 7.5 17'],['biceps','ellipse','144 116 7.5 17'],
 ['forearms','ellipse','50 163 6.5 20'],['forearms','ellipse','150 163 6.5 20'],
 ['abs','rect','89 115 22 60 6'],['abs','path','M87 116 L78 114 Q73 146 80 176 L87 174 Z'],['abs','path','M113 116 L122 114 Q127 146 120 176 L113 174 Z'],
 ['quads','ellipse','86 238 12 36'],['quads','ellipse','114 238 12 36'],
 ['calves','ellipse','86 318 7 24'],['calves','ellipse','114 318 7 24']],
 back:[
 ['traps','path','M100 60 L79 74 L91 82 L100 114 L109 82 L121 74 Z'],
 ['shoulders','ellipse','63 84 12 12'],['shoulders','ellipse','137 84 12 12'],
 ['back','path','M89 86 L77 86 Q71 112 82 150 L98 141 L98 114 Z'],['back','path','M111 86 L123 86 Q129 112 118 150 L102 141 L102 114 Z'],
 ['lowerback','rect','90 143 20 34 6'],
 ['triceps','ellipse','56 116 7.5 17'],['triceps','ellipse','144 116 7.5 17'],
 ['forearms','ellipse','50 163 6.5 20'],['forearms','ellipse','150 163 6.5 20'],
 ['glutes','ellipse','88 194 14 15'],['glutes','ellipse','112 194 14 15'],
 ['hamstrings','ellipse','86 244 11.5 30'],['hamstrings','ellipse','114 244 11.5 30'],
 ['calves','ellipse','86 316 9 26'],['calves','ellipse','114 316 9 26']]};
function shapeOpen(t,a){const v=a.split(' ');if(t==='path')return `<path d="${a}"`;if(t==='ellipse')return `<ellipse cx="${v[0]}" cy="${v[1]}" rx="${v[2]}" ry="${v[3]}"`;return `<rect x="${v[0]}" y="${v[1]}" width="${v[2]}" height="${v[3]}" rx="${v[4]}"`}
function muscleMap(side,o={}){const A=S&&S.anat&&S.anat[side];return A&&A.img?anatMap(side,A,o):svgMap(side,o)}
function smoothD(pts,H){const P=pts.map(([x,y])=>[x*1000,y*H]),n=P.length;if(n<3)return '';const f=v=>v.toFixed(1);let d=`M${f(P[0][0])} ${f(P[0][1])}`;
 for(let i=0;i<n;i++){const p0=P[(i-1+n)%n],p1=P[i],p2=P[(i+1)%n],p3=P[(i+2)%n];d+=` C${f(p1[0]+(p2[0]-p0[0])/6)} ${f(p1[1]+(p2[1]-p0[1])/6)} ${f(p2[0]-(p3[0]-p1[0])/6)} ${f(p2[1]-(p3[1]-p1[1])/6)} ${f(p2[0])} ${f(p2[1])}`}return d+'Z'}
const FEATHER='<defs><filter id="fz" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter></defs>';
const polyPts=(pt,H)=>pt.map(([x,y])=>`${(x*1000).toFixed(1)},${(y*H).toFixed(1)}`).join(' ');
function strokeD(p,H){return p.map(([x,y],i)=>`${i?'L':'M'}${(x*1000).toFixed(1)} ${(y*H).toFixed(1)}`).join(' ')+(p.length===1?' l0.5 0':'')}
function regionEls(items,H){return items.map(it=>Array.isArray(it)?`<path class="rp" d="${smoothD(it,H)}"/>`:`<path class="rb" d="${strokeD(it.p,H)}" style="stroke-width:${(it.b*1000).toFixed(1)}px"/>`).join('')}
function anatMap(side,A,{hl=[],hl2=[],click=false}={}){
 const H=Math.round(1000*A.h/A.w);
 const gs=Object.entries(A.regions||{}).filter(([m,ps])=>ps.length).map(([m,ps])=>`<g class="mg ${hl.includes(m)?'hl':hl2.includes(m)?'hl2':''}"${click?` data-act="muscle" data-v="${m}" tabindex="0" role="button" aria-label="${MUSCLES[m].short}"`:''}><title>${MUSCLES[m].short} (${MUSCLES[m].name})</title>${regionEls(ps,H)}</g>`).join('');
 return `<div class="amap" style="aspect-ratio:${A.w}/${A.h}"><img src="${A.img}" alt="${side==='front'?'앞면':'뒷면'} 해부학 이미지"><svg viewBox="0 0 1000 ${H}" preserveAspectRatio="none">${FEATHER}${gs}</svg></div>`;
}
const hasRegion=(m,side)=>{const A=S.anat[side];return A&&A.img?!!(A.regions?.[m]?.length):SH[side].some(x=>x[0]===m)};
function svgMap(side,{hl=[],hl2=[],click=false,cls='mmap'}={}){
 return `<svg class="${cls} mmap" viewBox="34 16 132 348" role="img" aria-label="${side==='front'?'앞면':'뒷면'} 근육 지도"><g class="bodysil">${BODY}</g>${SH[side].map(([m,t,a])=>`${shapeOpen(t,a)} class="m ${hl.includes(m)?'hl':hl2.includes(m)?'hl2':''}" data-m="${m}"${click?` data-act="muscle" data-v="${m}" tabindex="0" role="button" aria-label="${MUSCLES[m].short}"`:''}><title>${MUSCLES[m].short} (${MUSCLES[m].name})</title></${t}>`).join('')}</svg>`;
}
const SIL='<svg viewBox="0 0 60 120" aria-hidden="true"><circle cx="30" cy="14" r="10"/><rect x="16" y="27" width="28" height="44" rx="10"/><rect x="5" y="29" width="9" height="38" rx="4.5"/><rect x="46" y="29" width="9" height="38" rx="4.5"/><rect x="17" y="66" width="12" height="50" rx="6"/><rect x="31" y="66" width="12" height="50" rx="6"/></svg>';

function lineChart(pts,unit){
 if(pts.length<2)return '<p class="empty">측정 기록이 2개 이상 쌓이면 변화 그래프가 그려져요.</p>';
 const W=360,H=200,L=44,R=18,Tp=22,B=26,n=pts.length;
 const ys=pts.map(p=>p.y);let lo=Math.min(...ys),hi=Math.max(...ys);const padv=(hi-lo)*.2||1;lo-=padv;hi+=padv;
 const X=i=>L+i*(W-L-R)/(n-1),Y=v=>Tp+(hi-v)/(hi-lo)*(H-Tp-B);
 const ticks=[0,1,2,3].map(k=>lo+(hi-lo)*k/3);
 const line=pts.map((p,i)=>`${i?'L':'M'}${X(i).toFixed(1)} ${Y(p.y).toFixed(1)}`).join(' ');
 const area=`${line} L${X(n-1).toFixed(1)} ${H-B} L${X(0).toFixed(1)} ${H-B} Z`;
 const step=n>8?2:1;
 return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="변화 그래프">
  <g class="grid">${ticks.map(t=>`<line x1="${L}" x2="${W-R}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}"/><text x="${L-6}" y="${(Y(t)+3).toFixed(1)}" text-anchor="end">${Math.abs(t)>=100?Math.round(t):t.toFixed(1)}</text>`).join('')}</g>
  <path class="area" d="${area}"/><path class="ln" d="${line}"/>
  ${pts.map((p,i)=>`<circle class="dot ${i===n-1?'last':''}" cx="${X(i).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="${i===n-1?4.5:3.2}"/>${i%step===0||i===n-1?`<text x="${X(i).toFixed(1)}" y="${H-8}" text-anchor="middle">${p.x}</text>`:''}`).join('')}
  <text class="vl" x="${X(n-1).toFixed(1)}" y="${(Y(pts[n-1].y)-10).toFixed(1)}" text-anchor="end">${pts[n-1].y}${unit}</text>
 </svg>`;
}

/* ================= shell ================= */
const NAV={
 trainer:[['schedule','스케줄','calendar'],['members','내 회원','users'],['library','운동·해부학','dumbbell'],['notice','공지·이벤트','megaphone']],
 admin:[['dashboard','대시보드','chart'],['schedule','전체 스케줄','calendar'],['members','전체 회원','users'],['library','운동·해부학','dumbbell'],['notice','공지·이벤트','megaphone']],
 member:[['home','홈','home'],['records','기록장','note'],['body','몸 변화','trend'],['library','운동·해부학','dumbbell'],['notice','공지·이벤트','megaphone']]
};
if(!LIVE)try{const r=localStorage.getItem(KEY+'-role');if(r&&NAV[r]){ui.role=r;ui.view=NAV[r][0][0]}}catch(e){}
const ROLES=[['trainer','트레이너'],['admin','관리자'],['member','회원']];
const roleSeg=()=>`<div class="seg" role="group" aria-label="보기 모드">${ROLES.map(([k,l])=>`<button class="${ui.role===k?'on':''}" data-act="role" data-v="${k}" aria-pressed="${ui.role===k}">${l}</button>`).join('')}</div>`;
function whoAmI(){return ui.role==='trainer'?`${T(ME_T)?.name||''} 트레이너`:ui.role==='admin'?'센터 관리자':`${MB(ME_M)?.name||''} 회원`}
function navOn(k){return ui.view===k||(ui.view==='member'&&k==='members')}

function render(){
 if(typeof syncMuscles==='function')syncMuscles();
 const nav=NAV[ui.role],nRem=reminders().length;
 $('#app').innerHTML=`
 <aside class="side">
  <div class="brand">${brandLogo("logo")}<span class="bname">${esc(brandName())}</span></div>
  ${LIVE?`<div class="acct"><b>${esc(whoAmI())}</b><span class="muted small">${esc(ME.email)}</span><button class="btn sm" data-act="account">내 계정 · 알림 설정</button></div>`
   :`<div style="display:flex;flex-direction:column;gap:8px"><span class="eyebrow" style="padding:0 8px">체험 모드 · 보기 전환</span>${roleSeg()}<span class="who">${whoAmI()}로 보는 중</span></div>`}
  <nav>${nav.map(([k,l,i])=>`<button class="${navOn(k)?'on':''}" data-act="nav" data-v="${k}">${ic(i)}${l}</button>`).join('')}</nav>
  <button class="btn" data-act="alerts" style="justify-content:flex-start">${ic('bell')}수업 알림${nRem?`<span class="pill bad" style="margin-left:auto">${nRem}</span>`:''}</button>
  <div class="foot"><span>오늘 ${fmtD(TODAY_ISO)}</span>${LIVE?'':'<span>체험 모드예요. 입력한 내용은 이 브라우저에만 저장돼요.</span><button class="btn sm" data-act="resetAsk">예시 데이터로 초기화</button>'}</div>
 </aside>
 <header class="topbar"><div class="brand">${brandLogo("logo")}<span class="bname">${esc(brandName())}</span></div><div class="topright">${LIVE?'':roleSeg()}<button class="bell" data-act="alerts" aria-label="수업 알림 ${nRem}개">${ic('bell')}${nRem?`<span class="dot">${nRem}</span>`:''}</button>${LIVE?`<button class="bell acctbtn" data-act="account" aria-label="내 계정">${esc((whoAmI()||'?')[0])}</button>`:''}</div></header>
 <main class="main"><div class="wrap">${LIVE?'':'<a class="demobar" href="guide.html" target="_blank" rel="noopener"><b>체험판</b> 예시 데이터예요 · 우리 센터에 설치하는 방법 ›</a>'}${VIEWS[ui.view]()}</div></main>
 <nav class="tabbar">${nav.map(([k,l,i])=>`<button class="${navOn(k)?'on':''}" data-act="nav" data-v="${k}">${ic(i)}<span>${l}</span></button>`).join('')}</nav>`;
}

/* ================= views ================= */
const trainerFilter=()=>`<div class="chips">${[['all','전체'],...S.trainers.filter(t=>!t.left).map(t=>[t.id,t.name])].map(([k,l])=>`<button class="chip ${ui.tf===k?'on':''}" data-act="tf" data-v="${k}">${l}</button>`).join('')}</div>`;

function vSchedule(){
 const mon=addDays(weekMon(TODAY),ui.week*7);
 const days=[...Array(7)].map((_,i)=>iso(addDays(mon,i)));
 if(!days.includes(ui.selDay))ui.selDay=days[(TODAY.getDay()+6)%7];
 const mids=new Set(scopeMembers().map(m=>m.id));
 const ss=S.sessions.filter(s=>mids.has(s.memberId)&&days.includes(s.date)).sort(bySched);
 const admin=ui.role==='admin';
 const active=ss.filter(s=>s.status!=='canceled');
 const sub=admin?`이번 주 ${active.length}개 수업 · 트레이너 ${S.trainers.length}명`:`${T(ME_T).name} 트레이너 · 이 주 ${active.length}개 수업 · 완료 ${ss.filter(s=>s.status==='done').length}개`;
 const card=s=>{const m=MB(s.memberId);return `<button class="sess ${s.status}" data-act="openSession" data-id="${s.id}"><span class="t num">${s.time}</span><b>${esc(m.name)}</b><span class="meta">${admin?T(s.trainerId).name+' · ':''}${s.status==='planned'?'잔여 '+remain(m)+'회'+(s.log.length||s.memo?' · ✎ 일지':''):STATUS[s.status]}</span></button>`};
 return `
 <div class="pagehead"><div><h1>${admin?'전체 수업 스케줄':'내 수업 스케줄'}</h1><p class="muted">${sub}</p></div><button class="btn primary" data-act="newSession">+ 수업 잡기</button></div>
 ${admin?trainerFilter():''}
 <div class="weeknav"><button class="btn icon" data-act="week" data-d="-1" aria-label="이전 주">‹</button><b class="num">${fmtYMD(days[0])} – ${fmtMD(days[6])}</b><button class="btn icon" data-act="week" data-d="1" aria-label="다음 주">›</button>${ui.week!==0?'<button class="btn sm ghost" data-act="week" data-d="0">이번 주로</button>':''}</div>
 <div class="daystrip">${days.map(d=>{const n=ss.filter(s=>s.date===d&&s.status!=='canceled').length,dt=parse(d);return `<button class="dchip ${d===ui.selDay?'on':''} ${d===TODAY_ISO?'today':''}" data-act="day" data-d="${d}"><span>${DAYS[dt.getDay()]}</span><b class="num">${dt.getDate()}</b><i>${n?n+'개':''}</i></button>`}).join('')}</div>
 <div class="week">${days.map(d=>{const dt=parse(d),list=ss.filter(s=>s.date===d);return `<div class="dcol ${d===ui.selDay?'sel':''} ${d===TODAY_ISO?'today':''}"><div class="dhead"><span>${DAYS[dt.getDay()]}${d===TODAY_ISO?' · 오늘':''}</span><b class="num">${dt.getMonth()+1}.${dt.getDate()}</b></div>${list.length?list.map(card).join(''):'<p class="empty sm">수업 없음</p>'}</div>`}).join('')}</div>`;
}

function vMembers(){
 const all=scopeMembers();
 return `
 <div class="pagehead"><div><h1>${ui.role==='admin'?'전체 회원':'내 회원'}</h1><p class="muted">${all.length}명 · 잔여 3회 이하 ${all.filter(m=>remain(m)<=3).length}명 · 30일 내 만료 ${all.filter(m=>dday(m.expire)<=30).length}명</p></div><button class="btn primary" data-act="newMember">+ 회원 등록</button></div>
 ${ui.role==='admin'?trainerFilter():''}
 <div class="filters"><input id="mq" class="search" type="search" placeholder="이름으로 검색" value="${esc(ui.q)}" aria-label="회원 이름 검색"><div class="chips">${[['all','전체'],['low','잔여 3회 이하'],['exp','만료 30일 이내']].map(([k,l])=>`<button class="chip ${ui.mf===k?'on':''}" data-act="mf" data-v="${k}">${l}</button>`).join('')}</div></div>
 <div id="mlist" class="mgrid">${memberCards()}</div>`;
}
function memberCards(){
 let list=scopeMembers();
 if(ui.q.trim())list=list.filter(m=>m.name.includes(ui.q.trim()));
 if(ui.mf==='low')list=list.filter(m=>remain(m)<=3);
 if(ui.mf==='exp')list=list.filter(m=>dday(m.expire)<=30);
 if(!list.length)return '<p class="empty">조건에 맞는 회원이 없어요.</p>';
 return list.map(m=>{const r=remain(m),u=used(m),nx=upcoming(m.id)[0],l=lvl(r);
  return `<button class="mcard" data-act="openMember" data-id="${m.id}">
   <div class="mtop"><span class="avatar">${esc(m.name[0])}</span><div class="mname"><b>${esc(m.name)}</b><span class="muted">${esc(m.goal)}${ui.role==='admin'?' · '+T(m.trainerId).name+' 트레이너':''}</span></div><span class="rem ${l}"><b class="num">${r}</b>회 남음</span></div>
   <div class="bar ${l}"><i style="width:${Math.min(100,u/m.total*100).toFixed(1)}%"></i></div>
   <div class="mfoot"><span class="num">${u}/${m.total}회 진행</span><span class="num">만료 ${fmtYMD(m.expire)} (${ddayTxt(dday(m.expire))})</span></div>
   <div class="mnext">${nx?'다음 수업 <span class="num">'+fmtDT(nx.date,nx.time)+'</span>':'<span class="muted">예정된 수업 없음</span>'}</div></button>`}).join('');
}

function vMember(){
 const m=MB(ui.memberId);if(!m){ui.view='members';return vMembers()}
 const r=remain(m),u=used(m),l=lvl(r);
 const tabs=[['log','수업 기록'],['diet','식단'],['inbody','인바디'],['photo','비포·애프터'],['plan','추천 식단'],...(typeof cPays==='function'?[['pay','결제']]:[])];
 const P={log:()=>cLog(m.id,'staff'),diet:()=>cDiet(m.id,'staff'),inbody:()=>cInbody(m.id),photo:()=>cPhotos(m.id),plan:()=>cPlans(m.id,'staff','diet'),pay:()=>cPays(m.id)};
 if(!P[ui.mtab])ui.mtab='log';
 return `<button class="back" data-act="nav" data-v="members">‹ 회원 목록</button>
 <section class="card profile">
  <div class="pf-top"><span class="avatar lg">${esc(m.name[0])}</span><div><h1>${esc(m.name)}</h1><p class="muted">${esc(m.goal)} · ${T(m.trainerId).name} 트레이너</p><p class="muted small num">${esc(m.phone)}${m.renewals?` · 재등록 ${m.renewals}회`:' · 첫 등록'}</p><div class="invite">${m.joined?'<span class="pill done">앱 가입 완료</span>':`<span class="pill warn">가입 대기</span>초대 코드 <span class="code">${m.code}</span><button class="btn sm ghost" data-act="copyCode" data-code="${m.code}">복사</button>`}</div></div></div>
  <div class="passbox"><p class="passnum ${l}"><b class="num">${r}</b>회 남음</p><div class="bar ${l}"><i style="width:${Math.min(100,u/m.total*100).toFixed(1)}%"></i></div><p class="muted small num">총 ${m.total}회 중 ${u}회 진행 · 만료 ${fmtYMD(m.expire)} (${ddayTxt(dday(m.expire))})</p></div>
  <div class="pf-actions"><button class="btn primary" data-act="newSession" data-mid="${m.id}">수업 잡기</button><button class="btn" data-act="renew" data-mid="${m.id}">PT 추가 등록</button></div>
 </section>
 <div class="tabs" role="tablist">${tabs.map(([k,lb])=>`<button role="tab" aria-selected="${ui.mtab===k}" class="${ui.mtab===k?'on':''}" data-act="mtab" data-v="${k}">${lb}</button>`).join('')}</div>
 <div>${P[ui.mtab]()}</div>`;
}

/* --- shared components --- */
function thread(kind,it){
 const cs=it.comments||[];
 return `<div class="thread">${cs.map(c=>`<div class="cmt ${c.by}"><span class="who">${esc(c.name)}</span><time class="num">${fmtStamp(c.at)}</time><p>${esc(c.text)}</p></div>`).join('')}
 <div class="cin"><input id="c-${it.id}" type="text" data-kind="${kind}" placeholder="${ui.role==='member'?'트레이너에게 남길 말':'피드백 코멘트 남기기'}" aria-label="코멘트 입력"><button class="btn sm primary" data-act="comment" data-kind="${kind}" data-id="${it.id}">등록</button></div></div>`;
}
const LOGV=[['all','PT + 개인 운동 (날짜순)'],['pt','PT 수업 일지'],['personal','개인 운동'],['homework','개인 운동 숙제']];
const setLine=r=>{const l=repsList(r),w=(r.drop?'↳ 드랍 ':'')+(num(r.kg)?r.kg+'kg':'맨몸');return l?`${w} × ${l.join(', ')}회 × ${l.length}set`:`${w} × ${num(r.reps)}회 × ${Math.max(1,num(r.sets))}set`};
function logBlock(log){log=log||[];const lb=exLabels(log);const one=(ex,i)=>`<div class="lx"><b>${log.length>1||ex.link?`<span class="lxn">${lb[i]}</span>`:''}${esc(ex.name)}</b>${ex.cardio?`<span class="num">${cardioTxt(ex.cardio)}</span>`:ex.rows.map(r=>`<span class="num${r.drop?' drop':''}">${setLine(r)}</span>`).join('')}${ex.note?`<span class="muted">${esc(ex.note)}</span>`:''}</div>`;
 const parts=[];for(let i=0;i<log.length;){let j=i+1;while(j<log.length&&log[j].link)j++;parts.push(j-i>1?`<div class="lgrp"><span class="gtag">${esc(log[i].gtype||GTYPES[0])}</span>${log.slice(i,j).map((e,k)=>one(e,i+k)).join('')}</div>`:one(log[i],i));i=j}
 return `<div class="lblk">${parts.join('')}</div>`}
function logBlockOld(log){return `<div class="lblk">${(log||[]).map(ex=>`<div class="lx"><b>${esc(ex.name)}</b>${ex.cardio?`<span class="num">${cardioTxt(ex.cardio)}</span>`:ex.rows.map(r=>`<span class="num">${setLine(r)}</span>`).join('')}${ex.note?`<span class="muted">${esc(ex.note)}</span>`:''}</div>`).join('')}</div>`}
const volTxt=v=>v?`<span class="volp num">총 ${v.toLocaleString()}kg</span>`:'';
function logLines(log){return logBlock(log)}
// 날짜 띠: dates는 최신순. 고른 날짜(sel)가 가운데 오고 ‹ › 로 하루씩 넘겨요
function dayStrip(dates,sel,act,sub){const ix=dates.indexOf(sel);
 return `<div class="mdnav"><button class="btn icon sm" data-act="${act}" data-v="${dates[ix+1]||''}" ${dates[ix+1]?'':'disabled'} aria-label="이전 기록 날짜">‹</button>
  <div class="mdstrip">${[...dates].reverse().map(d=>{const dt=parse(d);return `<button class="mdchip ${d===sel?'on':''} ${d===TODAY_ISO?'today':''}" data-act="${act}" data-v="${d}"><span>${d===TODAY_ISO?'오늘':DAYS[dt.getDay()]}</span><b class="num">${dt.getMonth()+1}.${dt.getDate()}</b><i class="num">${sub(d)}</i></button>`}).join('')}</div>
  <button class="btn icon sm" data-act="${act}" data-v="${dates[ix-1]||''}" ${dates[ix-1]?'':'disabled'} aria-label="다음 기록 날짜">›</button></div>`}
const volShort=v=>v?(v>=10000?(v/1000).toFixed(1).replace(/\.0$/,'')+'t':v.toLocaleString()+'kg'):'기록';
const ptCard=(s,staff)=>`<article class="card note ptcard"><div class="nhead"><b class="num">${fmtDT(s.date,s.time)}</b>${s.status==='noshow'?'<span class="pill warn">노쇼</span>':'<span class="pill plan">PT 수업</span>'}${volTxt(volume(s))}<span class="cardacts"><button class="lnk" data-act="openSession" data-id="${s.id}"${staff?' data-edit="1"':''}>${staff?'수정':'자세히'}</button></span></div>
   ${s.log.length?logBlock(s.log):`<p class="muted small">${s.status==='noshow'?'노쇼 · 1회 차감':'운동 기록 없음'}</p>`}
   ${s.memo?`<div class="fbk"><span class="eyebrow">트레이너 피드백 · ${esc(T(s.trainerId).name)}</span><p>${esc(s.memo)}</p></div>`:''}</article>`;
const pwCard=p=>`<article class="card note"><div class="nhead"><b class="num">${fmtD(p.date)}</b><span class="pill">개인 운동</span>${volTxt(volume(p))}<span class="cardacts"><button class="lnk" data-act="personalEdit" data-id="${p.id}">수정</button><button class="lnk del" data-act="personalEdit" data-id="${p.id}" data-del="1">삭제</button></span></div>${logLines(p.log)}${p.memo?`<p class="memo">${esc(p.memo)}</p>`:''}${thread('personal',p)}</article>`;
function cLog(mid,mode){
 const staff=mode==='staff',v=ui.logView,up=upcoming(mid).slice(0,6);
 let body='',btn='';
 if(v==='pt'){
  const done=S.sessions.filter(s=>s.memberId===mid&&(s.status==='done'||s.status==='noshow')).sort(bySched).reverse();
  if(staff)btn=`<button class="btn sm primary" data-act="newLog" data-mid="${mid}">+ 수업 일지 작성</button>`;
  const pre=staff?S.sessions.filter(s=>s.memberId===mid&&s.status==='planned'&&(s.log.length||s.memo)).sort(bySched):[];
  const preHtml=pre.length?`<p class="eyebrow" style="margin:4px 0 8px">미리 작성한 일지 · 수업 완료 전이라 회원에게는 아직 안 보여요</p><div class="list prelist">${pre.map(s=>`<button class="row" data-act="openSession" data-id="${s.id}"><div><span class="when num">${fmtDT(s.date,s.time)} <span class="pill plan">미리 작성 · 차감 전</span></span><span class="exs">${s.log.map(e=>esc(e.name)).join(' · ')||'피드백만 작성'}</span></div><span class="vol num">${volume(s)?volume(s).toLocaleString()+'kg':''}</span></button>`).join('')}</div>`:'';
  const pdates=[...new Set(done.map(s=>s.date))];if(!pdates.includes(ui.ptDay))ui.ptDay=pdates[0];const pday=done.filter(s=>s.date===ui.ptDay);
  body=preHtml+(done.length?`<p class="muted small">완료 ${done.length}회 · 볼륨 = 무게 × 횟수 × 세트 합계</p>${dayStrip(pdates,ui.ptDay,'ptDay',d=>volShort(done.filter(s=>s.date===d).reduce((a,s)=>a+volume(s),0)))}<div class="plans">${pday.map(s=>ptCard(s,staff)).join('')}</div>`:`<p class="empty">완료된 수업이 아직 없어요.${staff?' 수업이 끝나면 일지를 작성해 주세요.':''}</p>`);
 }else if(v==='all'){
  const done=S.sessions.filter(s=>s.memberId===mid&&(s.status==='done'||s.status==='noshow'));
  const pw=S.personal.filter(p=>p.memberId===mid);
  if(staff)btn=`<button class="btn sm primary" data-act="newLog" data-mid="${mid}">+ 수업 일지 작성</button>`;else btn='<button class="btn sm primary" data-act="addPersonal">+ 운동 기록</button>';
  const adates=[...new Set([...done.map(s=>s.date),...pw.map(p=>p.date)])].sort().reverse();if(!adates.includes(ui.allDay))ui.allDay=adates[0];
  const dayVol=d=>done.filter(s=>s.date===d).reduce((a,s)=>a+volume(s),0)+pw.filter(p=>p.date===d).reduce((a,p)=>a+volume(p),0);
  const items=[...done.filter(s=>s.date===ui.allDay).map(s=>({t:s.time||'',h:ptCard(s,staff)})),...pw.filter(p=>p.date===ui.allDay).map(p=>({t:'99',h:pwCard(p)}))].sort((a,b)=>a.t.localeCompare(b.t));
  body=adates.length?`<p class="muted small">PT 수업 ${done.length}회 · 개인 운동 ${pw.length}회를 날짜순으로 이어서 봐요</p>${dayStrip(adates,ui.allDay,'allDay',d=>volShort(dayVol(d)))}<div class="plans">${items.map(x=>x.h).join('')}</div>`:`<p class="empty">아직 운동 기록이 없어요.</p>`;
 }else if(v==='personal'){
  const pw=S.personal.filter(p=>p.memberId===mid).sort((a,b)=>b.date.localeCompare(a.date));
  if(!staff)btn='<button class="btn sm primary" data-act="addPersonal">+ 운동 기록</button>';
  const wdates=[...new Set(pw.map(p=>p.date))];if(!wdates.includes(ui.pwDay))ui.pwDay=wdates[0];
  body=pw.length?`${dayStrip(wdates,ui.pwDay,'pwDay',d=>volShort(pw.filter(p=>p.date===d).reduce((a,p)=>a+volume(p),0)))}<div class="plans">${pw.filter(p=>p.date===ui.pwDay).map(pwCard).join('')}</div>`:`<p class="empty">${staff?'아직 회원이 남긴 개인 운동 기록이 없어요.':'PT가 없는 날 한 운동을 기록하면 트레이너가 피드백을 남겨줘요.'}</p>`;
 }else{
  const ps=S.plans.filter(p=>p.memberId===mid&&p.type==='routine').sort((a,b)=>b.date.localeCompare(a.date));
  if(staff)btn=`<button class="btn sm primary" data-act="addPlan" data-type="routine" data-mid="${mid}">+ 숙제 내주기</button>`;
  body=ps.length?`<div class="plans">${ps.map(p=>planCard(p,mode)).join('')}</div>`:`<p class="empty">${staff?'PT가 없는 날 할 운동 루틴을 숙제로 보내보세요.':'아직 받은 숙제가 없어요.'}</p>`;
 }
 return `<div class="sec">
  <div class="sechead"><h2>예정된 수업</h2>${staff?`<button class="btn sm" data-act="newSession" data-mid="${mid}">+ 수업 잡기</button>`:''}</div>
  ${up.length?`<div class="uplist2">${up.map(s=>`<button class="row" data-act="openSession" data-id="${s.id}"><span class="when num">${fmtDT(s.date,s.time)}</span>${staff&&(s.log.length||s.memo)?'<span class="pill">✎ 일지 작성됨</span>':''}<span class="pill plan">${ddayTxt(dday(s.date))}</span></button>`).join('')}</div>`:'<p class="empty">예정된 수업이 없어요.</p>'}
  <div class="logbar"><select id="logView" aria-label="볼 기록 선택">${LOGV.map(([k,l])=>`<option value="${k}" ${v===k?'selected':''}>${l}</option>`).join('')}</select>${btn}</div>
  ${body}
 </div>`;
}
const sumMac=ms=>ms.reduce((a,x)=>({carb:a.carb+num(x.carb),protein:a.protein+num(x.protein),fat:a.fat+num(x.fat),sugar:a.sugar+num(x.sugar),kcal:a.kcal+num(x.kcal)}),{carb:0,protein:0,fat:0,sugar:0,kcal:0});
const r1=v=>Math.round(v*10)/10;
function macBar(t){const c=t.carb*4,p=t.protein*4,f=t.fat*9,s=c+p+f||1;return `<div class="macbar" title="탄수화물·단백질·지방 칼로리 비율"><i style="width:${c/s*100}%"></i><i style="width:${p/s*100}%"></i><i style="width:${f/s*100}%"></i></div>`}
function cDiet(mid,mode){
 const meals=S.meals.filter(x=>x.memberId===mid);
 const dates=[...new Set(meals.map(x=>x.date))].sort().reverse();
 const head=`<div class="sechead"><h2>${mode==='member'?'내 식단 기록':'회원 식단'}</h2><div class="legend"><span style="--c:var(--carb)">탄수화물</span><span style="--c:var(--prot)">단백질</span><span style="--c:var(--fatc)">지방</span></div>${mode==='member'?'<button class="btn sm primary" data-act="addMeal">+ 식단 기록</button>':''}</div>`;
 if(!dates.length)return head+`<p class="empty">${mode==='member'?'오늘 먹은 식사를 기록해 보세요. 트레이너가 확인하고 코멘트를 남겨요.':'회원이 아직 식단을 올리지 않았어요.'}</p>`;
 if(!dates.includes(ui.mealDay))ui.mealDay=dates[0];
 const sel=ui.mealDay,ix=dates.indexOf(sel),mealOrder=(a,b)=>(a.time||'').localeCompare(b.time||'')||SLOTS.indexOf(a.slot)-SLOTS.indexOf(b.slot);
 const strip=`<div class="mdnav"><button class="btn icon sm" data-act="mealDay" data-v="${dates[ix+1]||''}" ${dates[ix+1]?'':'disabled'} aria-label="이전 기록 날짜">‹</button>
  <div class="mdstrip" id="mdstrip">${[...dates].reverse().map(d=>{const dt=parse(d),t=sumMac(meals.filter(x=>x.date===d));return `<button class="mdchip ${d===sel?'on':''} ${d===TODAY_ISO?'today':''}" data-act="mealDay" data-v="${d}"><span>${d===TODAY_ISO?'오늘':DAYS[dt.getDay()]}</span><b class="num">${dt.getMonth()+1}.${dt.getDate()}</b><i class="num">${Math.round(t.kcal)}kcal</i></button>`}).join('')}</div>
  <button class="btn icon sm" data-act="mealDay" data-v="${dates[ix-1]||''}" ${dates[ix-1]?'':'disabled'} aria-label="다음 기록 날짜">›</button></div>`;
 const ms=meals.filter(x=>x.date===sel).sort(mealOrder),t=sumMac(ms);
 return `<div class="sec">${head}${strip}<section class="dayblk"><div class="dayhead"><b class="num">${fmtD(sel)}</b>${sel===TODAY_ISO?'<span class="pill plan">오늘</span>':''}<span class="macsum num">탄 ${r1(t.carb)}g · 단 ${r1(t.protein)}g · 지 ${r1(t.fat)}g · 당 ${r1(t.sugar)}g · <b>${Math.round(t.kcal).toLocaleString()}kcal</b></span>${macBar(t)}</div>
  <div class="meals">${ms.map(x=>`<article class="card meal"><div class="nhead"><span class="pill slot">${x.slot}</span>${x.time?`<span class="mtime num">${x.time}</span>`:''}<span class="kcal num">${x.kcal}kcal</span><span class="cardacts"><button class="lnk" data-act="mealEdit" data-id="${x.id}">수정</button><button class="lnk del" data-act="mealEdit" data-id="${x.id}" data-del="1">삭제</button></span></div><p class="pre foods">${esc(x.foods)}</p><div class="mac num"><span><i>탄</i>${x.carb}g</span><span><i>단</i>${x.protein}g</span><span><i>지</i>${x.fat}g</span>${x.sugar!=null&&x.sugar!==''?`<span><i>당</i>${x.sugar}g</span>`:''}</div>${x.memo?`<p class="memo">${esc(x.memo)}</p>`:''}${thread('meal',x)}</article>`).join('')}</div></section></div>`;
}
const METRICS={weight:['체중','kg',-1],muscle:['골격근량','kg',1],fat:['체지방률','%',-1]};
const ibv=(x,k)=>{const v=x[k];if(v===null||v===undefined||v==='')return null;const n=num(v);return k!=='weight'&&n===0?null:n};
function cInbody(mid){
 const xs=S.inbody.filter(x=>x.memberId===mid).sort((a,b)=>a.date.localeCompare(b.date));
 const l=xs[xs.length-1];
 const [mn,unit]=METRICS[ui.metric];
 const pts=xs.filter(x=>ibv(x,ui.metric)!==null).map(x=>({x:fmtMD(x.date),y:ibv(x,ui.metric)}));
 return `<div class="sec">
  <div class="sechead"><h2>인바디 변화</h2>${l?`<span class="muted small num">최근 측정 ${fmtYMD(l.date)}</span>`:''}<button class="btn sm primary" data-act="addInbody" data-mid="${mid}">+ 측정 기록</button></div>
  ${l?`<div class="tiles">${Object.entries(METRICS).map(([k,[n,u,good]])=>{const vs=xs.map(x=>ibv(x,k)).filter(v=>v!==null);const last=vs[vs.length-1],first=vs[0];const d=vs.length>1?r1(last-first):0;const cls=d===0?'flat':(d*good>0?'good':'badd');
    return `<button class="tile ${ui.metric===k?'on':''}" data-act="metric" data-v="${k}" aria-pressed="${ui.metric===k}"><span class="lbl">${n}</span><span class="val num">${last??'-'}<small>${last!=null?u:''}</small></span><span class="delta num ${cls}">${vs.length>1?(d>0?'+':'')+d+u+' (첫 측정 대비)':vs.length?'첫 측정':'기록 없음'}</span></button>`}).join('')}</div>
  <div class="card"><p class="eyebrow" style="margin-bottom:6px">${mn} 추이 (${unit})</p>${lineChart(pts,unit)}</div>
  <div class="card tblwrap"><table class="ibtbl"><thead><tr><th>측정일</th><th class="n">체중</th><th class="n">골격근량</th><th class="n">체지방률</th><th></th></tr></thead><tbody>${xs.slice().reverse().map(x=>{const m=ibv(x,'muscle'),f=ibv(x,'fat');return `<tr class="click" data-act="inbodyEdit" data-id="${x.id}" tabindex="0"><td class="num"><b>${fmtYMD(x.date)}</b></td><td class="n">${x.weight}kg</td><td class="n">${m!=null?m+'kg':'-'}</td><td class="n">${f!=null?f+'%':'-'}</td><td class="acts"><button class="btn sm" data-act="inbodyEdit" data-id="${x.id}">수정</button><button class="btn sm ghost" data-act="inbodyEdit" data-id="${x.id}" data-del="1">삭제</button></td></tr>`}).join('')}</tbody></table>
  <p class="muted small" style="margin-top:6px">줄을 누르면 수정할 수 있어요.</p></div>`:'<p class="empty">아직 측정 기록이 없어요. 첫 인바디 결과를 입력해 주세요.</p>'}
 </div>`;
}

const PCAT=[['front','전면'],['side','측면'],['back','후면']];
function cPhotos(mid){
 const p=(S.photos[mid]||{})[ui.pcat]||{};
 return `<div class="sec">
  <div class="sechead"><h2>비포 · 애프터 사진</h2></div>
  <div class="chips">${PCAT.map(([k,l])=>`<button class="chip ${ui.pcat===k?'on':''}" data-act="pcat" data-v="${k}">눈바디 (${l})</button>`).join('')}</div>
  <div class="ba">${['before','after'].map(k=>{const ph=p[k],src=photoSrc(ph);return `<figure class="bacard">${ph&&src?`<img src="${src}" alt="${k==='before'?'비포':'애프터'} 사진">`:ph?'<div class="ph"><span class="muted small">불러오는 중…</span></div>':`<div class="ph">${SIL}</div>`}<figcaption><b>${k==='before'?'Before':'After'}</b><span class="num muted small">${ph?fmtYMD(ph.date):'사진 없음'}</span></figcaption><label class="btn sm upl">${ph?'사진 바꾸기':'사진 올리기'}<input class="vh" type="file" accept="image/*" data-photo="${mid}|${ui.pcat}|${k}"></label></figure>`}).join('')}</div>
  <p class="muted small">같은 장소, 같은 조명, 같은 시간대(아침 공복)에 찍으면 비교가 정확해요.${LIVE?'':' 체험 모드에서는 사진이 이 브라우저에만 저장돼요.'}</p>
 </div>`;
}
function cPlans(mid,mode,type='diet'){
 const ps=S.plans.filter(p=>p.memberId===mid&&p.type===type).sort((a,b)=>b.date.localeCompare(a.date));
 return `<div class="sec">
  <div class="sechead"><h2>${mode==='member'?'트레이너 추천 식단':'추천 식단'}</h2>${mode==='staff'?`<button class="btn sm primary" data-act="addPlan" data-type="diet" data-mid="${mid}">+ 추천 식단 보내기</button>`:''}</div>
  ${ps.length?`<div class="plans">${ps.map(p=>planCard(p,mode)).join('')}</div>`:`<p class="empty">${mode==='member'?'트레이너가 아직 추천 식단을 보내지 않았어요.':'회원 목표에 맞는 식단을 짜서 보내보세요.'}</p>`}
 </div>`;
}
function planCard(p,mode){
 const diet=p.type==='diet';
 const head=`<div class="ph2"><span class="pill ${diet?'warn':'plan'}">${diet?'추천 식단':'숙제 루틴'}</span><h3>${esc(p.title)}</h3><span class="muted small num">${fmtYMD(p.date)}</span></div>`;
 if(diet){
  const t=sumMac(p.items);
  return `<article class="card plan">${head}${p.items.map(it=>`<div class="pitem"><span class="lbl">${esc(it.label)}</span><div class="macbox"><div><i>탄수화물</i><b>${it.carb}g</b></div><div><i>단백질</i><b>${it.protein}g</b></div><div><i>지방</i><b>${it.fat}g</b></div><div><i>칼로리</i><b>${it.kcal}</b></div></div><p class="pre small">${esc(it.detail)}</p></div>`).join('')}
  <p class="muted small num">하루 합계 탄 ${r1(t.carb)}g · 단 ${r1(t.protein)}g · 지 ${r1(t.fat)}g · ${Math.round(t.kcal)}kcal</p>
  ${mode==='member'?`<button class="btn block" data-act="importPlan" data-id="${p.id}">오늘 식단 기록으로 붙여넣기</button>`:`<button class="btn sm ghost" data-act="delPlan" data-id="${p.id}">삭제</button>`}</article>`;
 }
 const dn=p.done||[];
 return `<article class="card plan">${head}<p class="muted small">${dn.length}/${p.items.length}개 완료</p><div>${p.items.map((it,i)=>`<label class="chk"><input type="checkbox" data-plan="${p.id}" data-idx="${i}" ${dn.includes(i)?'checked':''} ${mode!=='member'?'disabled':''}><span><b>${esc(it.label)}</b><small>${esc(it.detail)}</small></span></label>`).join('')}</div>
 ${mode==='staff'?`<button class="btn sm ghost" data-act="delPlan" data-id="${p.id}">삭제</button>`:''}</article>`;
}

/* --- member views --- */
function vHome(){
 const m=MB(ME_M),t=T(m.trainerId),nx=upcoming(m.id),r=remain(m),u=used(m),l=lvl(r);
 const fb=[...S.meals.filter(x=>x.memberId===m.id).flatMap(x=>(x.comments||[]).filter(c=>c.by==='staff').map(c=>({...c,ctx:`식단 · ${fmtMD(x.date)} ${x.slot}`}))),
   ...S.personal.filter(x=>x.memberId===m.id).flatMap(x=>(x.comments||[]).filter(c=>c.by==='staff').map(c=>({...c,ctx:`개인 운동 · ${fmtMD(x.date)}`})))].sort((a,b)=>b.at.localeCompare(a.at)).slice(0,3);
 const rt=S.plans.filter(p=>p.memberId===m.id&&p.type==='routine').sort((a,b)=>b.date.localeCompare(a.date))[0];
 const last=S.sessions.filter(s=>s.memberId===m.id&&s.status==='done').sort(bySched).pop();
 return `
 <div class="pagehead"><div><p class="eyebrow num">${fmtD(TODAY_ISO)}</p><h1>${esc(m.name)} 회원님, 안녕하세요</h1><p class="muted">${t.name} 트레이너 · 목표 ${esc(m.goal)}</p></div></div>
 ${remindBanner()}${noticeStrip()}
 <div class="homegrid">
  <section class="card nextcard"><p class="eyebrow">다음 PT 수업</p>
   ${nx[0]?`<p class="nextdt num">${fmtD(nx[0].date)} <b>${nx[0].time}</b></p><div style="display:flex;gap:8px;align-items:center"><span class="pill plan" style="flex:none">${ddayTxt(dday(nx[0].date))}</span><span>${t.name} 트레이너</span></div>${nx.length>1?`<ul class="uplist">${nx.slice(1,4).map(s=>`<li class="num">${fmtDT(s.date,s.time)}</li>`).join('')}</ul>`:''}`:'<p style="margin-top:8px">예정된 수업이 없어요. 트레이너에게 일정을 문의해 주세요.</p>'}
  </section>
  <section class="card passbox"><p class="eyebrow">PT 이용권</p><p class="passnum ${l}"><b class="num">${r}</b>회 남음</p><div class="bar ${l}"><i style="width:${Math.min(100,u/m.total*100).toFixed(1)}%"></i></div><p class="muted small num">총 ${m.total}회 중 ${u}회 진행 · 만료 ${fmtYMD(m.expire)} (${ddayTxt(dday(m.expire))})</p>
   ${last?`<button class="row" data-act="openSession" data-id="${last.id}" style="margin-top:6px"><div><span class="small muted">지난 수업 일지</span><span class="when num">${fmtDT(last.date,last.time)}</span></div><span class="vol">보기 ›</span></button>`:''}</section>
  <section class="card"><h2>${rt?esc(rt.title):'숙제 루틴'}</h2>${rt?`<p class="muted small">${(rt.done||[]).length}/${rt.items.length}개 완료 · 체크하면 트레이너에게 보여요</p>${rt.items.map((it,i)=>`<label class="chk"><input type="checkbox" data-plan="${rt.id}" data-idx="${i}" ${(rt.done||[]).includes(i)?'checked':''}><span><b>${esc(it.label)}</b><small>${esc(it.detail)}</small></span></label>`).join('')}`:'<p class="empty">아직 받은 숙제가 없어요.</p>'}</section>
  <section class="card"><h2>최근 트레이너 피드백</h2>${fb.length?fb.map(c=>`<div class="fb"><small>${c.ctx} · ${fmtStamp(c.at)}</small><span>${esc(c.text)}</span></div>`).join(''):'<p class="empty">식단이나 운동을 기록하면 트레이너가 피드백을 남겨줘요.</p>'}</section>
 </div>
 <div class="quick"><button class="btn primary" data-act="addMeal">식단 기록하기</button><button class="btn" data-act="addPersonal">개인 운동 기록하기</button></div>`;
}
function vRecords(){
 const tabs=[['log','운동 기록'],['diet','식단 기록'],['plan','추천 식단']];
 const P={log:()=>cLog(ME_M,'member'),diet:()=>cDiet(ME_M,'member'),plan:()=>cPlans(ME_M,'member','diet')};
 return `<div class="pagehead"><div><h1>기록장</h1><p class="muted">PT 수업 일지, 개인 운동, 식단을 한곳에서 확인해요</p></div></div>
 <div class="tabs" role="tablist">${tabs.map(([k,l])=>`<button role="tab" aria-selected="${ui.rtab===k}" class="${ui.rtab===k?'on':''}" data-act="rtab" data-v="${k}">${l}</button>`).join('')}</div><div>${P[ui.rtab]()}</div>`;
}
function vBody(){
 return `<div class="pagehead"><div><h1>몸 변화</h1><p class="muted">인바디 기록과 비포·애프터 사진</p></div></div>${cInbody(ME_M)}${cPhotos(ME_M)}`;
}

/* --- admin --- */
function vDashboard(){
 const mon=weekMon(TODAY),wk=[...Array(7)].map((_,i)=>iso(addDays(mon,i))),mp=TODAY_ISO.slice(0,7),mLabel=`${TODAY.getMonth()+1}월`;
 const rows=S.trainers.filter(t=>!t.left).map(t=>{const ms=S.members.filter(m=>m.trainerId===t.id),ss=S.sessions.filter(s=>s.trainerId===t.id);
  return {t,members:ms.length,active:ms.filter(m=>remain(m)>0).length,month:ss.filter(s=>s.status==='done'&&s.date.startsWith(mp)).length,week:ss.filter(s=>s.status==='planned'&&wk.includes(s.date)&&s.date>=TODAY_ISO).length,ren:ms.length?Math.round(ms.filter(m=>m.renewals>0).length/ms.length*100):0,low:ms.filter(m=>remain(m)<=3).length}});
 const sum=k=>rows.reduce((a,r)=>a+r[k],0);
 const renAll=S.members.length?Math.round(S.members.filter(m=>m.renewals>0).length/S.members.length*100):0;
 const todayCnt=S.sessions.filter(s=>s.date===TODAY_ISO&&s.status!=='canceled').length;
 const alerts=S.members.filter(m=>remain(m)<=3||dday(m.expire)<=21).sort((a,b)=>remain(a)-remain(b));
 const max=Math.max(...rows.map(r=>r.month),1);
 return `
 <div class="pagehead"><div><p class="eyebrow num">${fmtD(TODAY_ISO)}</p><h1>센터 대시보드</h1><p class="muted">트레이너 ${S.trainers.length}명 · 회원 ${S.members.length}명</p></div><button class="btn" data-act="brandOpen">센터 설정</button></div>
 <div class="kpis">
  <div class="card kpi"><span class="lbl">${mLabel} 완료 수업</span><span class="val num">${sum('month')}<small>회</small></span><span class="sub">오늘 수업 ${todayCnt}개</span></div>
  <div class="card kpi"><span class="lbl">이번 주 남은 수업</span><span class="val num">${sum('week')}<small>회</small></span><span class="sub num">${fmtMD(wk[0])} – ${fmtMD(wk[6])}</span></div>
  <div class="card kpi"><span class="lbl">이용 중인 회원</span><span class="val num">${sum('active')}<small>명</small></span><span class="sub">잔여 3회 이하 ${sum('low')}명</span></div>
  <div class="card kpi"><span class="lbl">재등록 회원 비율</span><span class="val num">${renAll}<small>%</small></span><span class="sub">한 번 이상 재등록한 회원</span></div>
 </div>
 <div class="dash2">
  <section class="card"><h2>트레이너별 현황</h2><div class="tblwrap"><table><thead><tr><th>트레이너</th><th class="n">담당 회원</th><th class="n">${mLabel} 완료</th><th class="n">이번 주 남은 수업</th><th class="n">재등록 비율</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${r.t.name}</b><br><span class="muted small">${r.t.spec}</span></td><td class="n">${r.members}명</td><td class="n">${r.month}회</td><td class="n">${r.week}회</td><td class="n">${r.ren}%</td></tr>`).join('')}</tbody></table></div></section>
  <section class="card"><h2>${mLabel} 완료 수업 (트레이너별)</h2><div class="hbars">${rows.map(r=>`<div class="hb"><span>${r.t.name}</span><div class="hbt"><i style="width:${(r.month/max*100).toFixed(1)}%"></i></div><b class="num">${r.month}</b></div>`).join('')}</div></section>
 </div>
 <section class="card"><div class="sechead"><h2>재등록 상담이 필요한 회원</h2><span class="muted small">잔여 3회 이하 또는 만료 21일 이내</span></div>
  ${alerts.length?alerts.map(m=>{const r=remain(m),dd=dday(m.expire);return `<div class="alert"><span class="avatar">${esc(m.name[0])}</span><div><b>${esc(m.name)}</b><small>${T(m.trainerId).name} 트레이너 · ${esc(m.goal)}</small></div>${r<=3?`<span class="pill ${r<=1?'bad':'warn'}">잔여 ${r}회</span>`:''}${dd<=21?`<span class="pill ${dd<=10?'bad':'warn'} num">만료 ${ddayTxt(dd)}</span>`:''}<button class="btn sm" data-act="openMember" data-id="${m.id}">보기</button></div>`}).join(''):'<p class="empty">지금은 상담이 필요한 회원이 없어요.</p>'}
 </section>
 <section class="card"><div class="sechead"><h2>트레이너 계정</h2><button class="btn sm primary" data-act="newTrainer">+ 트레이너 추가</button></div>
  ${S.trainers.length?S.trainers.map(t=>`<div class="alert"><span class="avatar">${esc((t.name||'?')[0])}</span><div><b>${esc(t.name)}</b><small>${esc(t.spec||'')}</small></div>${t.joined===false?`<span class="pill warn">가입 대기</span><span class="code">${esc(t.code||'')}</span><button class="btn sm ghost" data-act="copyCode" data-code="${esc(t.code||'')}">복사</button>`:`<span class="pill done">${LIVE?'가입 완료':'체험'}</span>`}</div>`).join(''):'<p class="empty">아직 트레이너가 없어요. 트레이너를 추가하면 초대 코드가 생겨요.</p>'}
 </section>`;
}

/* --- library --- */
function vLibrary(){
 const mu=ui.muscle;
 return `<div class="pagehead"><div><h1>운동 자세 · 해부학</h1><p class="muted">근육을 누르면 해부학 정보와 관련 운동이 나와요${ui.role==='admin'?' · 운동 등록과 이미지·영상 관리는 관리자만 할 수 있어요':''}</p></div>${ui.role==='admin'?'<button class="btn primary" data-act="newEx">+ 운동 등록</button>':''}</div>
 <div class="libgrid">
  <section class="card mappanel">
   <div class="seg">${[['front','앞면'],['back','뒷면']].map(([k,l])=>`<button class="${ui.side===k?'on':''}" data-act="side" data-v="${k}">${l}</button>`).join('')}</div>
   <div class="mapwrap">${muscleMap(ui.side,{hl:mu?[mu]:[],click:true})}</div>
   ${ui.role==='admin'?`<button class="btn sm" data-act="anatOpen">${S.anat[ui.side]?.img?'해부학 이미지 · 근육 영역 설정':'실제 해부학 이미지 넣기'}</button>`:''}
   <div class="mchips">${Object.entries(MUSCLES).map(([k,v])=>`<button class="chip ${mu===k?'on':''}" data-act="muscle" data-v="${k}">${v.short}</button>`).join('')}</div>
  </section>
  <div class="libright">
   ${mu?muscleInfo(mu):''}
   <div class="filters"><input id="lq" class="search" type="search" placeholder="운동 이름 검색" value="${esc(ui.lq)}" aria-label="운동 이름 검색"></div>
   <div id="exlist">${exList()}</div>
  </div>
 </div>`;
}
function exList(){
 const mu=ui.muscle;
 const list=allEx().filter(e=>(!mu||e.p.includes(mu)||e.s.includes(mu))&&(!ui.lq.trim()||e.name.includes(ui.lq.trim())));
 return `<div class="sechead"><h2>${mu?MUSCLES[mu].short+' 운동':'전체 운동'}</h2><span class="muted small">${list.length}개</span>${mu?'<button class="btn sm ghost" data-act="muscle" data-v="">근육 선택 해제</button>':''}</div>
 ${list.length?`<div class="exgrid">${list.map(e=>{const side=(MUSCLES[(e.p||[])[0]]||{side:'front'}).side;return `<button class="excard" data-act="openEx" data-id="${e.id}"><span class="mini">${S.exImg[e.id]?`<img class="thumb" src="${S.exImg[e.id]}" alt="">`:muscleMap(side,{hl:e.p,hl2:e.s})}</span><div><b>${e.name}</b><span class="muted small">${e.eq}${e.custom?' · 센터 등록':''}${S.videos[e.id]?' · 영상 있음':''}</span><div class="mtags">${e.p.map(k=>`<span class="mtag">${MUSCLES[k].short}</span>`).join('')}${e.s.map(k=>`<span class="mtag s">${MUSCLES[k].short}</span>`).join('')}</div></div></button>`}).join('')}</div>`:'<p class="empty">검색 결과가 없어요.</p>'}`;
}
function muscleInfo(k){
 const v=MUSCLES[k];
 return `<section class="card minfo"><div><h2>${v.short} · ${v.name}</h2><p class="en">${v.en}</p></div>
 ${S.muscleImg[k]?`<img class="anatimg" src="${S.muscleImg[k]}" alt="${v.name} 해부학 이미지">`:''}
 <dl class="anat"><dt>기시</dt><dd>${v.o}</dd><dt>정지</dt><dd>${v.i}</dd><dt>주요 기능</dt><dd>${v.a}</dd></dl><p class="tip">${v.tip}</p>
 ${ui.role==='admin'?imgCtl(`data-musimg="${k}"`,S.muscleImg[k],'muscle',k):''}</section>`;
}

function remindBanner(){const r=reminders();if(!r.length)return '';const s=r[0];return `<button class="banner" data-act="alerts">${ic('bell')}<span><b>${s.date===TODAY_ISO?'오늘':'내일'} ${s.time} PT 수업</b>이 있어요 · ${T(s.trainerId).name} 트레이너</span></button>`}
function noticeStrip(){
 const pin=S.notices.filter(n=>n.type==='notice'&&n.pinned).sort((a,b)=>b.date.localeCompare(a.date))[0];
 const ev=S.notices.filter(n=>evStatus(n)?.[0]==='진행 중');
 const items=[pin&&`<button class="banner" data-act="nav" data-v="notice"><span class="pill plan">공지</span><span><b>${esc(pin.title)}</b></span></button>`,...ev.slice(0,2).map(n=>`<button class="banner ev" data-act="nav" data-v="notice"><span class="pill warn">이벤트</span><span><b>${esc(n.title)}</b> <span class="muted small num">~ ${fmtYMD(n.end)}</span></span></button>`)].filter(Boolean);
 return items.length?`<div class="banners">${items.join('')}</div>`:'';
}
function vNotice(){
 const admin=ui.role==='admin';
 let list=S.notices.slice().sort((a,b)=>(b.pinned-a.pinned)||b.date.localeCompare(a.date));
 if(ui.nf!=='all')list=list.filter(n=>n.type===ui.nf);
 return `<div class="pagehead"><div><h1>공지 · 이벤트</h1><p class="muted">센터 운영 소식과 이벤트${admin?' · 관리자만 글을 쓸 수 있어요':''}</p></div>${admin?'<button class="btn primary" data-act="newNotice">+ 글쓰기</button>':''}</div>
 <div class="chips">${[['all','전체'],['notice','공지'],['event','이벤트']].map(([k,l])=>`<button class="chip ${ui.nf===k?'on':''}" data-act="nf" data-v="${k}">${l}</button>`).join('')}</div>
 ${list.length?`<div class="nlist">${list.map(n=>{const st=evStatus(n);return `<article class="card ncard"><div class="nhead"><span class="pill ${n.type==='event'?'warn':'plan'}">${n.type==='event'?'이벤트':'공지'}</span>${n.pinned?'<span class="pill">상단 고정</span>':''}${st?`<span class="pill ${st[1]}">${st[0]}</span>`:''}<span class="muted small num" style="margin-left:auto">${fmtYMD(n.date)}</span></div><h3>${esc(n.title)}</h3>${n.type==='event'?`<p class="small num"><b>기간</b> ${fmtD(n.start)} ~ ${fmtD(n.end)}</p>`:''}<p class="body">${esc(n.body)}</p>${admin?`<div style="display:flex;gap:6px"><button class="btn sm" data-act="editNotice" data-id="${n.id}">수정</button><button class="btn sm ghost" data-act="delNotice" data-id="${n.id}">삭제</button></div>`:''}</article>`}).join('')}</div>`:'<p class="empty">등록된 글이 없어요.</p>'}`;
}
const VIEWS={notice:vNotice,schedule:vSchedule,members:vMembers,member:vMember,library:vLibrary,dashboard:vDashboard,home:vHome,records:vRecords,body:vBody};

/* ================= modals ================= */
let M=null;
function openModal(kind,draft={}){M={kind,draft};M.full=kind==='personal'||(kind==='session'&&ui.role!=='member');if(M.full&&location.hash!=='#write'){try{location.hash='write'}catch(e){}}document.body.classList.add('lock');renderModal()}
function closeModal(fromHash){const wasFull=M&&M.full;M=null;document.body.classList.remove('lock');renderModal();if(wasFull&&fromHash!==true&&location.hash==='#write'){try{history.back()}catch(e){}}}
window.addEventListener('hashchange',()=>{if(M&&M.full&&location.hash!=='#write')closeModal(true)});
function renderModal(){
 const root=$('#modal');
 if(!M){root.hidden=true;root.innerHTML='';return}
 const st=root.querySelector('.mb')?.scrollTop||0;const ae0=root.querySelector('.anatedit');renderModal._ae=ae0?[ae0.scrollLeft,ae0.scrollTop]:null;
 root.hidden=false;root.classList.toggle('full',!!M.full);
 const again=renderModal._m===M&&!!root.querySelector('.sheet');renderModal._m=M;
 root.innerHTML=`<div class="scrim" data-act="closeModal"></div><div class="sheet${again?' still':''}" role="dialog" aria-modal="true">${MODALS[M.kind]()}</div>`;
 const mb=root.querySelector('.mb');if(mb)mb.scrollTop=st;const ae=root.querySelector('.anatedit');if(ae&&renderModal._ae){ae.scrollLeft=renderModal._ae[0];ae.scrollTop=renderModal._ae[1]}
}
const shell=(eyebrow,title,sub,body,foot)=>`<div class="mh">${M&&M.full?'<button class="backbtn" data-act="closeModal" aria-label="뒤로">‹</button>':''}<div>${eyebrow?`<p class="eyebrow">${eyebrow}</p>`:''}<h2>${title}</h2>${sub?`<p class="muted small">${sub}</p>`:''}</div>${M&&M.full?'':'<button class="x" data-act="closeModal" aria-label="닫기">×</button>'}</div><div class="mb">${body}</div>${foot?`<div class="mf">${foot}</div>`:''}`;
const fld=(label,inner)=>`<label class="field">${label}${inner}</label>`;
const bind=(path,val,attrs='')=>`data-bind="${path}" value="${esc(val)}" ${attrs}`;
const timeOpts=sel=>{const ts=[];for(let h=5;h<=23;h++)for(const mm of ['00','30'])ts.push(`${pad(h)}:${mm}`);if(sel&&!ts.includes(sel)){ts.push(sel);ts.sort()}return ts.map(t=>`<option ${t===sel?'selected':''}>${t}</option>`).join('')};

function comboHtml(){return `<div class="combo"><input type="search" id="addExName" autocomplete="off" enterkeyhint="done" placeholder="운동 검색 (예: 힙, 가슴, 스쿼트)" aria-label="추가할 운동 검색" role="combobox" aria-controls="exsug" aria-expanded="false"><div id="exsug" class="sug" role="listbox" hidden></div></div>`}
function exEditor(d){
 d.log.forEach(ex=>ex.rows.forEach(r=>{if(Array.isArray(r.repsList)&&r.repsList.length>1){r.reps=r.repsList.join(',');r.sets=r.repsList.length;delete r.repsList}}));
 const LB=exLabels(d.log);
 const rowsHtml=(ex,i)=>{
  if(!ex.rows.length&&!ex.cardio&&!isCardioEx(ex.name))ex.rows.push({kg:'',reps:'',sets:''});
  if(!ex.rows.length){ex.cardio=ex.cardio||{min:'',speed:'',kcal:''};const c=ex.cardio,u=(id,k,unit,ph,lbl)=>`<span class="uin"><input id="${id}${i}" inputmode="decimal" autocomplete="off" enterkeyhint="next" placeholder="${ph}" aria-label="${esc(ex.name)} ${lbl}" ${bind(`log.${i}.cardio.${k}`,c[k])}><i>${unit}</i></span>`;
   return `<div class="lgr cardio"><div class="lgn"><span class="exnum">${LB[i]}</span><b>${esc(ex.name)}</b><span class="cbadge">유산소</span></div>${u('cm','min','분','시간','시간(분)')}${u('cs','speed','km/h','속도','속도(km/h)')}${u('ck','kcal','kcal','칼로리','기계에 표시된 칼로리')}<button class="del" data-act="mDelEx" data-i="${i}" aria-label="${esc(ex.name)} 삭제">×</button></div>
   <div class="lgr cnote"><input class="lgnote" id="enote${i}" placeholder="메모 (예: 경사 12%, 레벨 8)" aria-label="${esc(ex.name)} 메모" ${bind(`log.${i}.note`,ex.note||'')}></div>
   <div class="lgfoot"><button class="lnk" data-act="mKind" data-i="${i}" data-v="str">무게·횟수로 적기</button>${i>0?(ex.link?`<button class="lnk sub" data-act="mLink" data-i="${i}">묶음 풀기</button>`:`<button class="lnk sub" data-act="mLink" data-i="${i}">↑ 위 운동과 묶기</button>`):''}</div>`}
  return ex.rows.map((r,j)=>`<div class="lgr ${j?'sub':''}"><div class="lgn">${j?(r.drop?'<span class="small dropl">↳ 드랍</span>':'<span class="muted small">└ 무게 변경</span>'):`<span class="exnum">${LB[i]}</span><b>${esc(ex.name)}</b>`}</div><span class="uin kgin"><input id="k${i}-${j}" inputmode="text" autocomplete="off" enterkeyhint="next" placeholder="맨몸" aria-label="${esc(ex.name)} 무게(kg)" ${bind(`log.${i}.rows.${j}.kg`,r.kg)}><i>kg</i></span><input id="r${i}-${j}" inputmode="text" autocomplete="off" enterkeyhint="next" placeholder="10 또는 10,8,7" aria-label="${esc(ex.name)} 횟수 (세트마다 다르면 10,8,7)" ${bind(`log.${i}.rows.${j}.reps`,r.reps)}><input id="s${i}-${j}" inputmode="numeric" aria-label="${esc(ex.name)} 세트" ${repsList(r)?'readonly class="auto" title="횟수 개수로 자동 계산돼요"':''} ${bind(`log.${i}.rows.${j}.sets`,repsList(r)?repsList(r).length:r.sets)}><button class="del" data-act="${ex.rows.length>1?'mDelRow':'mDelEx'}" data-i="${i}" data-j="${j}" aria-label="이 줄 삭제">×</button></div>`).join('')
   +`<div class="lgfoot"><button class="lnk" data-act="mAddRow" data-i="${i}">+ 무게 바꿔서 한 줄 더</button><button class="lnk" data-act="mAddRow" data-i="${i}" data-drop="1">+ 드랍세트</button>${i>0?(ex.link?`<button class="lnk sub" data-act="mLink" data-i="${i}">묶음 풀기</button>`:`<button class="lnk sub" data-act="mLink" data-i="${i}">↑ 위 운동과 묶기</button>`):''}${isCardioEx(ex.name)?`<button class="lnk sub" data-act="mKind" data-i="${i}" data-v="cardio">유산소로 적기</button>`:''}</div>`;
 };
 const v=volume(d);
 return `<div class="lg"><div class="lgr lghead"><span>운동종목</span><span>무게(kg)</span><span>횟수</span><span>세트</span><span></span></div>
  ${d.log.length?d.log.map((ex,i)=>{const inG=ex.link||(d.log[i+1]&&d.log[i+1].link),head=inG&&!ex.link;return `<div class="lgg${inG?' ingrp':''}${head?' ghead':''}${inG&&!(d.log[i+1]&&d.log[i+1].link)?' gtail':''}">${head?`<div class="gbar"><span>묶음</span><select data-act-change="gtype" data-i="${i}" aria-label="묶음 종류">${GTYPES.map(g=>`<option ${g===(ex.gtype||GTYPES[0])?'selected':''}>${g}</option>`).join('')}</select><span class="muted small">쉬지 않고 이어서 하는 운동이에요</span></div>`:''}${rowsHtml(ex,i)}</div>`}).join(''):'<p class="empty" style="padding:16px 12px">아래 검색창에서 운동을 골라 추가하세요.</p>'}</div>
 <p class="muted small">세트마다 횟수가 다르면 횟수 칸에 <b>10,8,7</b>처럼 적으세요 (점이나 띄어쓰기로 구분해도 돼요). 세트 수는 자동으로 맞춰져요. 트레드밀·사이클 같은 유산소는 <b>시간 · 속도 · 칼로리</b>를 적어요.</p>
 ${v?`<p class="muted small num" style="text-align:right">총 볼륨 ${v.toLocaleString()}kg (무게 × 횟수 × 세트 합계)</p>`:''}
 ${comboHtml()}`;
}
function anatEditInner(){
 const d=M.draft,A=S.anat[d.side],H=Math.round(1000*A.h/A.w),regs=A.regions||{};
 const gs=Object.entries(regs).filter(([m,ps])=>ps.length).map(([m,ps])=>`<g class="mg ${m===d.m?'hl':'ghost'}">${regionEls(ps,H)}</g>`).join('');
 const cur=d.mode==='points'&&d.pts.length?`${d.pts.length>=3?`<path d="${smoothD(d.pts,H)}" class="drawfill"/>`:''}<polyline points="${polyPts(d.pts,H)}" class="draw"/>${d.pts.map(([x,y],i)=>`<circle cx="${(x*1000).toFixed(1)}" cy="${(y*H).toFixed(1)}" r="${(7/d.zoom).toFixed(1)}" class="dpt ${i===0?'first':''}"/>`).join('')}`:'';
 return FEATHER+gs+cur;
}
const BRUSH={s:.03,m:.05,l:.08};
function imgCtl(attr,has,kind,id){return `<div class="imgctl"><label class="btn sm upl">${has?'해부학 이미지 바꾸기':'해부학 이미지 올리기'}<input class="vh" type="file" accept="image/*" ${attr}></label>${has?`<button class="btn sm ghost" data-act="delImg" data-kind="${kind}" data-id="${id}">이미지 삭제</button>`:''}</div>`}
function recDelAsk(d,kind){return d.ask==='del'?`<div class="delask"><p><b>이 ${kind==='meal'?'식단':'개인 운동'} 기록을 삭제할까요?</b> 남겨진 코멘트도 함께 지워지고 되돌릴 수 없어요.</p><div class="askrow"><button class="btn" data-act="recAsk" data-v="">아니요</button><button class="btn danger" data-act="recDel">삭제</button></div></div>`:''}
const MODALS={
 session(){
  const d=M.draft,m=MB(d.memberId),staff=ui.role!=='member';
  const sub=`${fmtDT(d.date,d.time)} · ${T(d.trainerId).name} 트레이너`;
  const status=d.isNew?'<span class="pill plan">새 일지</span>':`<span class="pill ${d.status}">${STATUS[d.status]}</span>`;
  if(!staff){
   const body=`<div>${status}</div>${d.log.length&&d.status!=='planned'?d.log.map((ex,i)=>{const e=exByName(ex.name);return `<section class="exblk"><div class="exhead"><span class="exnum">${i+1}</span><b>${esc(ex.name)}</b>${e?`<button class="btn sm ghost" data-act="openEx" data-id="${e.id}">자세 보기</button>`:''}</div><div class="ro num">${ex.cardio?`<span>${cardioTxt(ex.cardio)}</span>`:ex.rows.map(r=>`<span>${rowTxt(r)}</span>`).join('')}${ex.note?`<span class="muted">${esc(ex.note)}</span>`:''}</div></section>`}).join(''):`<p class="empty">${d.status==='planned'?'수업이 끝나면 트레이너가 운동 기록을 남겨줘요.':'운동 기록이 없어요.'}</p>`}
   ${d.memo&&d.status!=='planned'?`<div><p class="eyebrow">트레이너 메모</p><p class="memo" style="margin-top:6px">${esc(d.memo)}</p></div>`:''}${volume(d)?`<p class="muted small num">총 볼륨 ${volume(d).toLocaleString()}kg</p>`:''}`;
   return shell('PT 수업 일지',`${esc(m.name)} 회원`,sub,body,'<button class="btn" data-act="closeModal">닫기</button>');
  }
  const nth=d.status==='done'&&!d.isNew?m.usedBefore+S.sessions.filter(s=>s.memberId===m.id&&s.status==='done'&&(s.date+s.time)<=(d.date+d.time)).length:used(m)+1;
  const body=`<div class="lgmeta">${status}<b class="num">${nth}회차</b><span class="muted small">잔여 ${remain(m)}회 / 총 ${m.total}회</span>
   <input type="date" id="sd" aria-label="수업 날짜" ${bind('date',d.date)}><select id="stime" data-bind="time" aria-label="수업 시간">${timeOpts(d.time)}</select></div>
   ${prevLogs(d)}
   ${exEditor(d)}
   ${fld('피드백 (회원에게도 보여요)',`<textarea id="smemo" data-bind="memo" placeholder="자세 피드백, 다음 수업 계획 등">${esc(d.memo)}</textarea>`)}`;
  const foot=d.isNew?`<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="saveSession">일지 저장</button>`
   :d.status==='planned'?`<button class="btn danger" data-act="setStatus" data-v="canceled">수업 취소</button><button class="btn primary" data-act="saveSession">일지 저장</button>`
   :d.status==='done'?`<button class="btn" data-act="setStatus" data-v="planned">완료 취소 (횟수 복구)</button><button class="btn primary" data-act="saveSession">저장</button>`
   :`<button class="btn" data-act="setStatus" data-v="planned">예정으로 되돌리기</button>`;
  return shell('PT 수업 일지',`${esc(m.name)} 회원`,`${T(d.trainerId).name} 트레이너`,body,foot);
 },
 newSession(){
  const d=M.draft,ms=scopeMembers();
  const body=`${fld('회원',`<select id="nsm" data-bind="memberId">${ms.map(m=>`<option value="${m.id}" ${m.id===d.memberId?'selected':''}>${esc(m.name)} · 잔여 ${remain(m)}회${ui.role==='admin'?' · '+T(m.trainerId).name:''}</option>`).join('')}</select>`)}
   <div class="grid2">${fld('날짜',`<input type="date" id="nsd" ${bind('date',d.date)}>`)}${fld('시간',`<select id="nst" data-bind="time">${timeOpts(d.time)}</select>`)}</div>
   ${fld('반복',`<select id="nsr" data-bind="repeat"><option value="1" ${d.repeat=='1'?'selected':''}>이번 한 번만</option><option value="4" ${d.repeat=='4'?'selected':''}>4주 동안 매주 같은 요일·시간</option><option value="8" ${d.repeat=='8'?'selected':''}>8주 동안 매주 같은 요일·시간</option></select>`)}
   <p class="muted small">같은 트레이너의 같은 시간에 이미 수업이 있으면 그 날짜는 건너뛰어요.</p>`;
  return shell('스케줄','수업 잡기','',body,'<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="createSession">수업 잡기</button>');
 },
 meal(){
  const d=M.draft;
  const body=`<div class="grid2">${fld('날짜',`<input type="date" id="mld" ${bind('date',d.date)}>`)}${fld('식사',`<select id="mls" data-bind="slot">${SLOTS.map(s=>`<option ${s===d.slot?'selected':''}>${s}</option>`).join('')}</select>`)}</div>
   ${fld('먹은 음식',`<textarea id="mlf" data-bind="foods" placeholder="예) 현미밥 200g&#10;닭가슴살 150g">${esc(d.foods)}</textarea>`)}
   <div class="grid4">${fld('탄수화물(g)',`<input id="mlc" inputmode="decimal" ${bind('carb',d.carb)}>`)}${fld('단백질(g)',`<input id="mlp" inputmode="decimal" ${bind('protein',d.protein)}>`)}${fld('지방(g)',`<input id="mlt" inputmode="decimal" ${bind('fat',d.fat)}>`)}${fld('칼로리',`<input id="mlk" inputmode="decimal" placeholder="자동" ${bind('kcal',d.kcal)}>`)}</div>
   <p class="muted small">칼로리를 비워두면 탄수화물·단백질 4kcal, 지방 9kcal로 계산해요.</p>
   ${fld('메모',`<input type="text" id="mlm" ${bind('memo',d.memo)} placeholder="트레이너에게 남길 말">`)}`;
  return shell('식단 기록','식단 기록하기','',body,'<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="saveMeal">저장</button>');
 },
 personal(){
  const d=M.draft;
  return shell('기록장',d.id?'개인 운동 수정':'개인 운동 기록','',`${recDelAsk(d,'personal')}<div class="lgmeta"><span class="muted small">날짜</span><input type="date" id="pwd" aria-label="운동한 날짜" ${bind('date',d.date)}></div>${prevLogs(d)}${exEditor(d)}${fld('메모',`<input type="text" id="pwm" ${bind('memo',d.memo)} placeholder="트레이너에게 남길 말">`)}`,`${d.id&&!d.ask?'<button class="btn danger" data-act="recAsk" data-v="del">삭제</button>':''}<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="savePersonal">저장</button>`);
 },
 inbody(){
  const d=M.draft;
  const del=d.ask==='del'?`<div class="delask"><p><b>${fmtYMD(d.date)} 측정 기록을 삭제할까요?</b> 되돌릴 수 없어요.</p><div class="askrow"><button class="btn" data-act="inbodyAsk" data-v="">아니요</button><button class="btn danger" data-act="inbodyDel">삭제</button></div></div>`:'';
  return shell('인바디',`${esc(MB(d.memberId).name)} 회원 ${d.id?'측정 기록 수정':'측정 기록'}`,'',`${fld('측정일',`<input type="date" id="ibd" ${bind('date',d.date)}>`)}<div class="grid2">${fld('체중(kg)',`<input id="ibw" inputmode="decimal" ${bind('weight',d.weight)}>`)}${fld('골격근량(kg)',`<input id="ibm" inputmode="decimal" placeholder="모르면 비워 두세요" ${bind('muscle',d.muscle)}>`)}${fld('체지방률(%)',`<input id="ibf" inputmode="decimal" placeholder="모르면 비워 두세요" ${bind('fat',d.fat)}>`)}</div>${del}`,
   `${d.id&&!d.ask?'<button class="btn danger" data-act="inbodyAsk" data-v="del">삭제</button>':''}<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="saveInbody">저장</button>`);
 },
 plan(){
  const d=M.draft,diet=d.type==='diet';
  const body=`${fld('제목',`<input type="text" id="plt" ${bind('title',d.title)} placeholder="${diet?'예) 12월 감량기 식단':'예) 개인 운동 숙제 (화 · 목)'}">`)}
   ${d.items.map((it,i)=>`<div class="itemrow">${diet?`<div class="grid2" style="grid-template-columns:1fr auto;align-items:end">${fld('식사 이름',`<input type="text" id="pil${i}" ${bind(`items.${i}.label`,it.label)}>`)}<button class="btn sm ghost" data-act="pDelItem" data-i="${i}">삭제</button></div>`:`<div class="exhead"><span class="exnum">${i+1}</span><b class="exname">${esc(it.label)}</b><button class="btn sm ghost" data-act="pDelItem" data-i="${i}">삭제</button></div>`}
    ${fld(diet?'구성':'세트 · 횟수 · 강도',diet?`<textarea id="pid${i}" data-bind="items.${i}.detail" placeholder="부채살 스테이크 200g&#10;잡곡밥 200g">${esc(it.detail)}</textarea>`:`<input type="text" id="pid${i}" ${bind(`items.${i}.detail`,it.detail)} placeholder="예) 20kg 12회 3세트">`)}
    ${diet?`<div class="grid4">${fld('탄(g)',`<input id="pic${i}" inputmode="decimal" ${bind(`items.${i}.carb`,it.carb)}>`)}${fld('단(g)',`<input id="pip${i}" inputmode="decimal" ${bind(`items.${i}.protein`,it.protein)}>`)}${fld('지(g)',`<input id="pif${i}" inputmode="decimal" ${bind(`items.${i}.fat`,it.fat)}>`)}${fld('kcal',`<input id="pik${i}" inputmode="decimal" placeholder="자동" ${bind(`items.${i}.kcal`,it.kcal)}>`)}</div>`:''}</div>`).join('')}
   ${diet?'<button class="btn" data-act="pAddItem">+ 식사 추가</button>':`${d.items.length?'':'<p class="muted small">아래 검색창에서 숙제로 줄 운동을 골라 주세요.</p>'}${comboHtml()}<p class="muted small">운동을 고른 뒤 무게·횟수·세트를 적어요. 예) 20kg 12회 3세트</p>`}`;
  return shell(`${esc(MB(d.memberId).name)} 회원에게 보내기`,diet?'추천 식단 만들기':'숙제 루틴 만들기','',body,'<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="savePlan">회원에게 보내기</button>');
 },
 renew(){
  const d=M.draft,m=MB(d.memberId);
  return shell('이용권',`${esc(m.name)} 회원 PT 추가 등록`,`현재 잔여 ${remain(m)}회 · 만료 ${fmtYMD(m.expire)}`,`
   <div class="field">추가 횟수<div class="cntchips">${[10,20,30].map(n=>`<button class="chip ${num(d.count)===n?'on':''}" data-act="rnCount" data-v="${n}">${n}회</button>`).join('')}</div></div>
   ${fld('새 만료일',`<input type="date" id="rne" ${bind('expire',d.expire)}>`)}<p class="muted small">등록하면 재등록 횟수가 1 늘어나고 관리자 대시보드에 반영돼요.</p>`,'<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="saveRenew">등록</button>');
 },
 newMember(){
  const d=M.draft;
  return shell('회원','새 회원 등록','',`<div class="grid2">${fld('이름',`<input type="text" id="nmn" ${bind('name',d.name)}>`)}${fld('연락처 뒤 4자리',`<input id="nmp" inputmode="numeric" maxlength="4" ${bind('phone',d.phone)}>`)}</div>
   <div class="grid2">${fld('운동 목표',`<select id="nmg" data-bind="goal">${GOALS.map(g=>`<option ${g===d.goal?'selected':''}>${g}</option>`).join('')}</select>`)}${ui.role==='admin'?fld('담당 트레이너',`<select id="nmt" data-bind="trainerId">${S.trainers.map(t=>`<option value="${t.id}" ${t.id===d.trainerId?'selected':''}>${t.name}</option>`).join('')}</select>`):fld('담당 트레이너',`<input type="text" value="${T(ME_T).name}" disabled>`)}</div>
   <div class="grid2">${fld('PT 등록 횟수',`<select id="nmc" data-bind="total">${[10,20,30,50].map(n=>`<option value="${n}" ${num(d.total)===n?'selected':''}>${n}회</option>`).join('')}</select>`)}${fld('만료일',`<input type="date" id="nme" ${bind('expire',d.expire)}>`)}</div>`,'<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="saveMember">등록</button>');
 },
 ex(){
  const e=exById(M.draft.id),staff=ui.role==='admin',custom=S.videos[e.id];
  const yt=`https://www.youtube.com/results?search_query=${encodeURIComponent(e.name+' 자세')}`;
  const body=`${S.exImg[e.id]?`<img class="anatimg" src="${S.exImg[e.id]}" alt="${esc(e.name)} 해부학 이미지">`:''}${staff?imgCtl(`data-eximg="${e.id}"`,S.exImg[e.id],'ex',e.id):''}
   <div class="exmaps"><figure>${muscleMap('front',{hl:e.p,hl2:e.s})}<figcaption>앞면</figcaption></figure><figure>${muscleMap('back',{hl:e.p,hl2:e.s})}<figcaption>뒷면</figcaption></figure></div>
   <div class="mtags" style="justify-content:center">${e.p.map(k=>`<span class="mtag">주동근 · ${MUSCLES[k].name}</span>`).join('')}${e.s.map(k=>`<span class="mtag s">보조 · ${MUSCLES[k].name}</span>`).join('')}</div>
   <div><p class="eyebrow" style="margin-bottom:6px">자세 영상</p><div class="list">
    ${custom&&ytId(custom)?`<div class="yt"><iframe src="https://www.youtube-nocookie.com/embed/${ytId(custom)}" title="${esc(e.name)} 자세 영상" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>`:''}
    ${custom?`<a class="vlink" href="${esc(custom)}" target="_blank" rel="noopener"><span class="play"><svg viewBox="0 0 10 10"><path d="M2 1l7 4-7 4z"/></svg></span><span><b>센터에서 등록한 자세 영상</b><small>${esc(custom)}</small></span></a>`:''}
    <a class="vlink" href="${yt}" target="_blank" rel="noopener"><span class="play"><svg viewBox="0 0 10 10"><path d="M2 1l7 4-7 4z"/></svg></span><span><b>유튜브에서 '${e.name} 자세' 영상 찾기</b><small>새 탭에서 열려요</small></span></a></div>
    ${staff?`<div class="addex" style="margin-top:8px"><input type="url" id="vurl" ${bind('url',M.draft.url)} placeholder="영상 링크 붙여넣기 (유튜브, 인스타그램 등)" aria-label="자세 영상 링크"><button class="btn" data-act="saveVideo">저장</button></div>`:''}</div>
   ${e.cues.length?`<div><p class="eyebrow" style="margin-bottom:6px">자세 포인트 (순서대로)</p><ol class="cues">${e.cues.map(c=>`<li>${esc(c)}</li>`).join('')}</ol></div>`:''}
   ${e.bad.length?`<div><p class="eyebrow" style="margin-bottom:6px">흔한 실수</p><ul class="bads">${e.bad.map(c=>`<li>${esc(c)}</li>`).join('')}</ul></div>`:''}
   ${e.p.map(k=>`<div><p class="eyebrow" style="margin-bottom:6px">해부학 · ${MUSCLES[k].name} (${MUSCLES[k].en})</p><dl class="anat"><dt>기시</dt><dd>${MUSCLES[k].o}</dd><dt>정지</dt><dd>${MUSCLES[k].i}</dd><dt>기능</dt><dd>${MUSCLES[k].a}</dd></dl></div>`).join('')}`;
  return shell(`${e.eq} · 운동 가이드`,esc(e.name),'',body,staff?`<button class="btn danger" data-act="delEx" data-id="${e.id}">삭제</button>${e.edited?`<button class="btn" data-act="resetEx" data-id="${e.id}">기본 내용으로 되돌리기</button>`:''}<button class="btn primary" data-act="editEx" data-id="${e.id}">수정</button>`:'');
 },
 anat(){
  const d=M.draft,A=S.anat[d.side]||{},regs=A.regions||{};
  const MODES=[['brush','붓으로 칠하기'],['erase','지우개'],['points','점 찍기'],['pan','화면 이동']];
  const help={brush:'근육 위를 손가락(마우스)으로 문질러 칠해요. 칠한 부분이 운동할 때 빨갛게 표시돼요.',erase:'잘못 칠한 부분을 문지르면 지워져요.',points:'근육 테두리를 따라 점을 찍고 [영역 완성]을 눌러요. 점은 부드러운 곡선으로 이어져요.',pan:'확대했을 때 손가락으로 화면을 움직여요. 이 모드에서는 칠해지지 않아요.'}[d.mode];
  const body=`<div class="seg">${[['front','앞면'],['back','뒷면']].map(([k,l])=>`<button class="${d.side===k?'on':''}" data-act="anatSide" data-v="${k}">${l}</button>`).join('')}</div>
   <div class="imgctl"><label class="btn sm upl">${A.img?'기본 이미지 바꾸기':'기본 해부학 이미지 올리기'}<input class="vh" type="file" accept="image/*" data-anatimg="${d.side}"></label>${A.img?`<button class="btn sm ghost" data-act="anatClearImg">이미지 삭제</button>`:''}</div>
   ${A.img?`<div class="mchips" style="justify-content:flex-start">${Object.entries(MUSCLES).map(([k,v])=>`<button class="chip ${d.m===k?'on':''}" data-act="anatM" data-v="${k}">${v.short}${regs[k]?.length?' ✓':''}</button>`).join('')}</div>
   <div class="seg anatmodes">${MODES.map(([k,l])=>`<button class="${d.mode===k?'on':''}" data-act="anatMode" data-v="${k}">${l}</button>`).join('')}</div>
   <div class="anattools">${d.mode==='brush'||d.mode==='erase'?`<span class="muted small">붓 크기</span>${[['s','작게'],['m','보통'],['l','크게']].map(([k,l])=>`<button class="chip ${d.size===k?'on':''}" data-act="anatSize" data-v="${k}">${l}</button>`).join('')}`:''}<span class="muted small" style="margin-left:auto">확대</span>${[1,2,3].map(z=>`<button class="chip ${d.zoom===z?'on':''}" data-act="anatZoom" data-v="${z}">${z}배</button>`).join('')}</div>
   <p class="muted small">${help}</p>
   <div class="anatedit"><div class="amap edit mode-${d.mode}" style="aspect-ratio:${A.w}/${A.h};height:${d.zoom*60}vh"><img src="${A.img}" alt="편집 중인 해부학 이미지"><svg id="anatSvg" data-act="anatTap" viewBox="0 0 1000 ${Math.round(1000*A.h/A.w)}" preserveAspectRatio="none">${anatEditInner()}</svg></div></div>
   <div class="anatbar"><span id="anatPts" class="muted small">${MUSCLES[d.m].short}${d.mode==='points'?`: 점 ${d.pts.length}개`:''}</span><button class="btn sm" data-act="anatUndo">되돌리기</button><button class="btn sm ghost" data-act="anatClearM">${MUSCLES[d.m].short} 전부 지우기</button>${d.mode==='points'?'<button class="btn sm primary" data-act="anatDone">영역 완성</button>':''}</div>`
   :'<p class="muted">정면(앞면)과 뒷면 해부학 이미지를 각각 올려 주세요. 올린 이미지는 운동·해부학 화면과 운동 상세 화면에 쓰여요. 센터에서 사용 권한이 있는 이미지를 써 주세요.</p>'}`;
  return shell('운동 · 해부학','해부학 이미지 설정','',body,'<button class="btn primary" data-act="closeModal">완료</button>');
 },
 newEx(){
  const d=M.draft;
  const chipsFor=role=>`<div class="mchips" style="justify-content:flex-start">${Object.entries(MUSCLES).map(([k,v])=>`<button class="chip ${d[role].includes(k)?'on':''}" data-act="tglMus" data-role="${role}" data-k="${k}">${v.short}</button>`).join('')}</div>`;
  const body=`<div class="grid2">${fld('운동 이름',`<input type="text" id="nxn" ${bind('name',d.name)} placeholder="예) 스미스 머신 스쿼트">`)}${fld('장비',`<select id="nxe" data-bind="eq">${['바벨','덤벨','머신','케이블','맨몸','밴드','유산소','기타'].map(x=>`<option ${x===d.eq?'selected':''}>${x}</option>`).join('')}</select>`)}</div>
   <div class="field">주동근 (주로 쓰는 근육)${chipsFor('p')}</div>
   <div class="field">보조근${chipsFor('s')}</div>
   <div class="field">해부학 이미지<div class="photo-in">${d.img?`<img src="${d.img}" alt="미리보기">`:''}<label class="btn sm upl">${d.img?'이미지 바꾸기':'이미지 올리기'}<input class="vh" type="file" accept="image/*" data-newimg="1"></label></div></div>
   ${fld('자세 영상 링크',`<input type="url" id="nxv" ${bind('url',d.url)} placeholder="https://youtu.be/...">`)}
   ${fld('자세 포인트 (한 줄에 하나씩)',`<textarea id="nxc" data-bind="cues">${esc(d.cues)}</textarea>`)}
   ${fld('흔한 실수 (한 줄에 하나씩)',`<textarea id="nxb" data-bind="bad">${esc(d.bad)}</textarea>`)}`;
  return shell('운동 · 해부학','운동 등록','센터에서 쓰는 운동을 라이브러리에 추가해요',body,'<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="saveEx">등록</button>');
 },
 notice(){
  const d=M.draft,ev=d.type==='event';
  const body=`<div class="grid2">${fld('종류',`<select id="ntt" data-bind="type" data-rerender="1"><option value="notice" ${!ev?'selected':''}>공지</option><option value="event" ${ev?'selected':''}>이벤트</option></select>`)}${fld('상단 고정',`<select id="ntp" data-bind="pinned"><option value="" ${!d.pinned?'selected':''}>고정 안 함</option><option value="1" ${d.pinned?'selected':''}>고정</option></select>`)}</div>
   ${fld('제목',`<input type="text" id="ntti" ${bind('title',d.title)}>`)}
   ${ev?`<div class="grid2">${fld('시작일',`<input type="date" id="nts" ${bind('start',d.start)}>`)}${fld('종료일',`<input type="date" id="nte" ${bind('end',d.end)}>`)}</div>`:''}
   ${fld('내용',`<textarea id="ntb" data-bind="body" style="min-height:150px">${esc(d.body)}</textarea>`)}
   <p class="muted small">상단 고정한 공지와 진행 중인 이벤트는 회원 홈 화면 위쪽에도 보여요.</p>`;
  return shell('공지 · 이벤트',d.id?'글 수정':'새 글 쓰기','',body,'<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="saveNotice">게시</button>');
 },
 alerts(){
  const r=reminders(),nf=S.notify[ui.role];
  const who=s=>ui.role==='member'?`${T(s.trainerId).name} 트레이너`:`${esc(MB(s.memberId).name)} 회원${ui.role==='admin'?' · '+T(s.trainerId).name+' 트레이너':''}`;
  const body=`<div><p class="eyebrow" style="margin-bottom:8px">오늘 · 내일 수업</p>${r.length?`<div class="list">${r.map(s=>`<button class="row" data-act="openSession" data-id="${s.id}"><div><span class="when num">${s.date===TODAY_ISO?'오늘':'내일'} ${s.time}</span><span class="exs">${who(s)}</span></div><span class="pill ${s.date===TODAY_ISO?'plan':''}">${s.date===TODAY_ISO?'오늘':'내일'}</span></button>`).join('')}</div>`:'<p class="empty">오늘과 내일은 예정된 수업이 없어요.</p>'}</div>
   <div><p class="eyebrow">알림 설정</p>
    <label class="toggle"><span><b>수업 전날 알림 받기</b><small>${nf.before?'수업 전날 저녁 8시에 내일 수업 시간을 휴대폰으로 알려줘요':'꺼져 있어요. 수업 알림이 휴대폰으로 오지 않아요'}</small></span><input type="checkbox" data-notify="before" ${nf.before?'checked':''}></label>
    ${ui.role!=='member'?`<label class="toggle"><span><b>회원 기록 알림 받기</b><small>${nf.member!==false?(ui.role==='admin'?'회원이 식단·개인 운동을 기록하거나 숙제를 끝내면 바로 알려줘요':'담당 회원이 식단·개인 운동을 기록하거나 숙제를 끝내면 바로 알려줘요'):'꺼져 있어요'}</small></span><input type="checkbox" data-notify="member" ${nf.member!==false?'checked':''}></label>`:''}</div>
   ${LIVE?pushBlock():`<p class="muted small">체험 모드라 휴대폰 알림은 가지 않아요. 실제 앱에서는 이 시간에 웹 푸시가 가요. 아이폰은 사파리에서 '홈 화면에 추가'를 해야 받을 수 있어요.</p>`}`;
  return shell('알림','수업 알림','',body,'');
 },
 reset(){
  return shell('데모','예시 데이터로 초기화할까요?','',`<p>지금까지 입력한 수업 기록, 식단, 사진이 모두 지워지고 처음 예시 데이터로 돌아가요.</p>`,'<button class="btn" data-act="closeModal">취소</button><button class="btn danger" data-act="reset">초기화</button>');
 }
};

/* ================= actions ================= */
function toast(msg){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(toast._t);toast._t=setTimeout(()=>t.hidden=true,2600)}
function setPath(o,path,v){const ks=path.split('.');let x=o;for(let i=0;i<ks.length-1;i++)x=x[ks[i]];x[ks[ks.length-1]]=v}
function go(){render();window.scrollTo(0,0)}
function readImage(file,cb,max=720){
 const fr=new FileReader();
 fr.onload=()=>{const img=new Image();img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);cb(c.toDataURL('image/jpeg',.82),c.width,c.height)};img.onerror=()=>toast('이미지를 읽지 못했어요. JPG나 PNG 파일을 선택해 주세요.');img.src=fr.result};
 fr.readAsDataURL(file);
}
function flushPending(){}
const cleanCardio=c=>{if(!c)return null;const o={min:num(c.min),speed:num(c.speed),kcal:num(c.kcal)};return o.min||o.speed||o.kcal?o:null};
// 이전 일지: 작성 창 안에서 지난 수업 기록을 보고, 운동 구성(또는 무게·횟수까지)을 불러와요
function prevItems(d){
 const staff=ui.role!=='member';
 const pt=S.sessions.filter(s=>s.memberId===d.memberId&&s.id!==d.id&&s.log&&s.log.length&&(s.status==='done'||s.status==='noshow'||(staff&&s.status==='planned'))).map(s=>({kind:'pt',id:s.id,date:s.date,time:s.time||'',log:s.log,memo:s.memo,planned:s.status==='planned',who:T(s.trainerId).name}));
 const pw=S.personal.filter(p=>p.memberId===d.memberId&&p.id!==d.id&&p.log&&p.log.length).map(p=>({kind:'pw',id:p.id,date:p.date,time:'',log:p.log,memo:p.memo}));
 return [...pt,...pw].sort((a,b)=>(b.date+(b.time||'99')).localeCompare(a.date+(a.time||'99')));
}
function prevLogs(d){
 const all=prevItems(d);if(!all.length)return '';
 const f=ui.prevKind||'all',list=all.filter(x=>f==='all'||x.kind===f);
 const open=ui.prevOpen,n=ui.prevN||6,sel=list.find(x=>x.kind+x.id===ui.prevSel)||list[0];
 const nPt=all.filter(x=>x.kind==='pt').length,nPw=all.length-nPt;
 if(!open)return `<button class="btn block prevtoggle" data-act="prevToggle">📋 이전 기록 보기 · 불러오기 <span class="muted small">(PT ${nPt} · 개인 ${nPw})</span></button>`;
 const tag=x=>x.kind==='pt'?(x.planned?'PT·미리':'PT'):'개인';
 return `<section class="prevbox"><div class="prevhead"><b>이전 기록</b><div class="seg prevseg">${[['all','전체'],['pt','PT 수업'],['pw','개인 운동']].map(([k,l])=>`<button class="${f===k?'on':''}" data-act="prevKind" data-v="${k}">${l}</button>`).join('')}</div><button class="lnk" data-act="prevToggle">접기</button></div>
  ${list.length?`<div class="prevchips">${list.slice(0,n).map(x=>`<button class="chip ${sel&&x.kind+x.id===sel.kind+sel.id?'on':''}" data-act="prevSel" data-id="${x.kind+x.id}"><b class="ptag ${x.kind}">${tag(x)}</b>${fmtMD(x.date)}<i class="num">${volume(x)?volShort(volume(x)):''}</i></button>`).join('')}${list.length>n?`<button class="chip" data-act="prevMore">더 보기</button>`:''}</div>
  <div class="prevcard"><div class="nhead"><b class="num">${x2dt(sel)}</b><span class="pill ${sel.kind==='pt'?'plan':''}">${sel.kind==='pt'?'PT 수업':'개인 운동'}</span>${volTxt(volume(sel))}</div>${logBlock(sel.log)}${sel.memo?`<div class="fbk"><span class="eyebrow">${sel.kind==='pt'?'피드백':'메모'}</span><p>${esc(sel.memo)}</p></div>`:''}
   <div class="prevacts"><button class="btn sm" data-act="prevLoad" data-id="${sel.kind+sel.id}" data-v="names">운동 구성만 불러오기</button><button class="btn sm primary" data-act="prevLoad" data-id="${sel.kind+sel.id}" data-v="full">무게·횟수까지 불러오기</button></div></div>`:'<p class="muted small">이 종류의 기록이 아직 없어요.</p>'}</section>`;
}
const x2dt=x=>x.time?fmtDT(x.date,x.time):fmtD(x.date);
function cleanLog(log){return log.filter(e=>String(e.name||'').trim()).map((e,i)=>({name:e.name.trim(),note:String(e.note||'').trim(),...(i>0&&e.link?{link:true}:{}),...(e.gtype&&!(i>0&&e.link)?{gtype:e.gtype}:{}),...(e.rows.length||!cleanCardio(e.cardio)?{}:{cardio:cleanCardio(e.cardio)}),rows:e.rows.filter(r=>num(r.reps)||num(r.kg)).map(r=>{const l=repsList(r);const dr=r.drop?{drop:true}:{};return l?{kg:num(r.kg),reps:l[0],sets:l.length,repsList:l,...dr}:{kg:num(r.kg),reps:num(r.reps),sets:Math.max(1,num(r.sets)),...dr}})}))}
function sessionSave(){
 flushPending();const d=M.draft;d.log=cleanLog(d.log);ui.ptDay=d.date;ui.allDay=d.date;
 if(d.isNew){delete d.isNew;S.sessions.push(d)}else{const i=S.sessions.findIndex(s=>s.id===d.id);S.sessions[i]=d}
 save();
}
const ACT={
 role(el){ui.role=el.dataset.v;ui.view=NAV[ui.role][0][0];ui.memberId=null;ui.tf='all';try{localStorage.setItem(KEY+'-role',ui.role)}catch(e){}go()},
 nav(el){ui.view=el.dataset.v;ui.memberId=null;if(ui.view==='schedule'){ui.week=0;ui.selDay=TODAY_ISO}go()},
 tf(el){ui.tf=el.dataset.v;render()},
 week(el){const d=+el.dataset.d;if(d===0){ui.week=0;ui.selDay=TODAY_ISO}else{ui.week+=d;ui.selDay=iso(addDays(parse(ui.selDay),7*d))}render()},
 day(el){ui.selDay=el.dataset.d;render()},
 mf(el){ui.mf=el.dataset.v;render()},
 openMember(el){ui.view='member';ui.memberId=el.dataset.id;ui.mtab='log';go()},
 mtab(el){ui.mtab=el.dataset.v;render()},
 rtab(el){ui.rtab=el.dataset.v;render()},
 metric(el){ui.metric=el.dataset.v;render()},
 pcat(el){ui.pcat=el.dataset.v;render()},
 side(el){ui.side=el.dataset.v;render()},
 muscle(el){const v=el.dataset.v;ui.muscle=ui.muscle===v?'':v;if(ui.muscle&&!hasRegion(ui.muscle,ui.side)){const o=ui.side==='front'?'back':'front';if(hasRegion(ui.muscle,o))ui.side=o}render()},
 openEx(el){openModal('ex',{id:el.dataset.id,url:S.videos[el.dataset.id]||''})},
 saveVideo(){const u=(M.draft.url||'').trim();if(u&&!/^https?:\/\//.test(u)){toast('https:// 로 시작하는 링크를 넣어 주세요.');return}if(u)S.videos[M.draft.id]=u;else delete S.videos[M.draft.id];save();toast(u?'자세 영상을 등록했어요.':'등록한 영상을 지웠어요.');renderModal();render()},
 closeModal(){closeModal()},
 openSession(el){const s=S.sessions.find(x=>x.id===el.dataset.id);openModal('session',clone(s))},
 mAddRow(el){const i=+el.dataset.i,ex=M.draft.log[i];ex.rows.push(el.dataset.drop?{kg:'',reps:'',sets:'',drop:true}:{kg:'',reps:'',sets:''});renderModal();$(`#k${i}-${ex.rows.length-1}`)?.focus()},
 mDelRow(el){M.draft.log[+el.dataset.i].rows.splice(+el.dataset.j,1);renderModal()},
 pickEx(el){const e=el.dataset.name?{name:el.dataset.name,eq:''}:exById(el.dataset.id);if(!e||!M)return;const cardio=e.eq==='유산소';
  if(M.kind==='plan'){M.draft.items.push({label:e.name,detail:''});renderModal();$(`#pid${M.draft.items.length-1}`)?.focus({preventScroll:false});return}
  M.draft.log.push(cardio?{name:e.name,note:'',rows:[],cardio:{min:'',speed:'',kcal:''}}:{name:e.name,note:'',rows:[{kg:'',reps:'',sets:''}]});renderModal();const n=M.draft.log.length-1;(cardio?$(`#cm${n}`):$(`#k${n}-0`))?.focus()},
 prevToggle(){ui.prevOpen=!ui.prevOpen;renderModal()},
 prevSel(el){ui.prevSel=el.dataset.id;renderModal()},
 prevKind(el){ui.prevKind=el.dataset.v;ui.prevN=6;renderModal()},
 prevMore(){ui.prevN=(ui.prevN||6)+10;renderModal()},
 prevLoad(el){flushPending();if(!M)return;const s=prevItems(M.draft).find(x=>x.kind+x.id===el.dataset.id);if(!s)return;const names=el.dataset.v==='names';
  const add=clone(s.log).map(e=>{if(!names)return e;const o={name:e.name,note:''};if(e.link)o.link=true;if(e.gtype)o.gtype=e.gtype;
   if(e.cardio){o.rows=[];o.cardio={min:'',speed:'',kcal:''}}else o.rows=(e.rows.length?e.rows:[{}]).map(r=>({kg:'',reps:'',sets:'',...(r.drop?{drop:true}:{})}));return o});
  if(add[0])delete add[0].link;
  M.draft.log=[...M.draft.log,...add];ui.prevOpen=false;renderModal();toast(`${fmtMD(s.date)} ${s.kind==='pt'?'PT 일지':'개인 운동'}에서 운동 ${add.length}개를 ${names?'구성만':'무게·횟수까지'} 불러왔어요.`)},
 mLink(el){const i=+el.dataset.i,ex=M.draft.log[i];if(!ex||i<1)return;ex.link=!ex.link;const h=groupHead(M.draft.log,i);if(ex.link&&!M.draft.log[h].gtype)M.draft.log[h].gtype=GTYPES[0];renderModal()},
 mKind(el){const ex=M.draft.log[+el.dataset.i];if(el.dataset.v==='cardio'){ex.rows=[];ex.cardio={min:'',speed:'',kcal:''}}else{delete ex.cardio;ex.rows=[{kg:'',reps:'',sets:''}]}renderModal();$(el.dataset.v==='cardio'?`#cm${el.dataset.i}`:`#k${el.dataset.i}-0`)?.focus()},
 newLog(el){const m=MB(el.dataset.mid);const td=upcoming(m.id).find(s=>s.date===TODAY_ISO);if(td){openModal('session',clone(td));return}const h=Math.min(22,Math.max(6,new Date().getHours()));openModal('session',{id:uid('s'),memberId:m.id,trainerId:m.trainerId,date:TODAY_ISO,time:`${pad(h)}:00`,status:'planned',isNew:true,log:[],memo:''})},
 nf(el){ui.nf=el.dataset.v;render()},
 anatOpen(){openModal('anat',{side:ui.side,m:ui.muscle||'chest',pts:[],zoom:1,mode:'brush',size:'m'})},
 anatMode(el){M.draft.mode=el.dataset.v;M.draft.pts=[];renderModal()},
 anatSize(el){M.draft.size=el.dataset.v;renderModal()},
 anatSide(el){M.draft.side=el.dataset.v;M.draft.pts=[];renderModal()},
 anatM(el){M.draft.m=el.dataset.v;M.draft.pts=[];renderModal()},
 anatZoom(el){M.draft.zoom=+el.dataset.v;renderModal()},
 anatTap(el,e){if(M.draft.mode!=='points')return;const svg=el.closest('svg'),r=svg.getBoundingClientRect();const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;if(x<0||x>1||y<0||y>1)return;M.draft.pts.push([+x.toFixed(4),+y.toFixed(4)]);svg.innerHTML=anatEditInner();$('#anatPts').textContent=`${MUSCLES[M.draft.m].short}: 점 ${M.draft.pts.length}개`},
 anatUndo(){const d=M.draft;if(d.mode==='points'&&d.pts.length){d.pts.pop()}else{const A=S.anat[d.side],a=A?.regions?.[d.m];if(!a||!a.length){toast('되돌릴 게 없어요.');return}a.pop();if(!a.length)delete A.regions[d.m];save();render()}const svg=$('#anatSvg');if(svg)svg.innerHTML=anatEditInner();$('#anatPts').textContent=`${MUSCLES[d.m].short}${d.mode==='points'?`: 점 ${d.pts.length}개`:''}`},
 anatDone(){const d=M.draft;if(d.pts.length<3){toast('점을 3개 이상 찍어 주세요.');return}const A=S.anat[d.side];A.regions=A.regions||{};(A.regions[d.m]=A.regions[d.m]||[]).push(d.pts);d.pts=[];save();renderModal();render();toast(`${MUSCLES[d.m].short} 영역을 저장했어요.`)},
 anatClearM(){const d=M.draft,A=S.anat[d.side];if(A.regions)delete A.regions[d.m];d.pts=[];save();renderModal();render();toast(`${MUSCLES[d.m].short} 영역을 지웠어요.`)},
 anatClearImg(){removeStored('media',S.anat[M.draft.side]?.img);delete S.anat[M.draft.side];M.draft.pts=[];save();renderModal();render();toast('이미지를 삭제했어요. 기본 그림으로 돌아가요.')},
 newEx(){openModal('newEx',{name:'',eq:'바벨',p:ui.muscle?[ui.muscle]:[],s:[],img:'',url:'',cues:'',bad:''})},
 tglMus(el){const a=M.draft[el.dataset.role],k=el.dataset.k,i=a.indexOf(k);if(i>=0)a.splice(i,1);else a.push(k);const o=el.dataset.role==='p'?'s':'p';M.draft[o]=M.draft[o].filter(x=>x!==k);document.querySelectorAll('#modal [data-act=tglMus]').forEach(b=>b.classList.toggle('on',M.draft[b.dataset.role].includes(b.dataset.k)))},
 async saveEx(){const d=M.draft,name=d.name.trim();if(!name){toast('운동 이름을 입력해 주세요.');return}if(!d.p.length){toast('주동근을 하나 이상 골라 주세요.');return}if(exByName(name)){toast('같은 이름의 운동이 이미 있어요.');return}
  const u=(d.url||'').trim();if(u&&!/^https?:\/\//.test(u)){toast('영상 링크는 https:// 로 시작해야 해요.');return}
  const lines=t=>String(t||'').split('\n').map(x=>x.trim()).filter(Boolean);
  const e={id:uid('x'),name,eq:d.eq,p:d.p.slice(),s:d.s.slice(),cues:lines(d.cues),bad:lines(d.bad),custom:true};
  if(d.img){const u=await storeImage('media',`ex/${e.id}-${Date.now()}.jpg`,d.img);if(u)S.exImg[e.id]=u}S.customEx.push(e);if(u)S.videos[e.id]=u;save();closeModal();ui.muscle='';ui.lq='';render();toast(`${name}을(를) 라이브러리에 등록했어요.`)},
 delEx(el){const id=el.dataset.id;if(S.exImg[id])removeStored('media',S.exImg[id]);S.customEx=S.customEx.filter(e=>e.id!==id);delete S.exImg[id];delete S.videos[id];save();closeModal();render();toast('운동을 삭제했어요.')},
 delImg(el){const mp=el.dataset.kind==='ex'?S.exImg:S.muscleImg;removeStored('media',mp[el.dataset.id]);delete mp[el.dataset.id];save();render();if(M)renderModal();toast('이미지를 삭제했어요.')},
 alerts(){openModal('alerts')},
 newNotice(){openModal('notice',{id:'',type:'notice',pinned:'',title:'',body:'',start:TODAY_ISO,end:iso(addDays(TODAY,30))})},
 editNotice(el){const n=S.notices.find(x=>x.id===el.dataset.id);openModal('notice',{...n,pinned:n.pinned?'1':'',start:n.start||TODAY_ISO,end:n.end||iso(addDays(TODAY,30))})},
 delNotice(el){S.notices=S.notices.filter(n=>n.id!==el.dataset.id);save();render();toast('삭제했어요.')},
 saveNotice(){const d=M.draft;if(!d.title.trim()||!d.body.trim()){toast('제목과 내용을 입력해 주세요.');return}if(d.type==='event'&&(!d.start||!d.end||d.end<d.start)){toast('이벤트 기간을 확인해 주세요. 종료일이 시작일보다 빨라요.');return}
  const n={id:d.id||uid('n'),type:d.type,pinned:!!d.pinned,title:d.title.trim(),body:d.body.trim(),date:d.date||TODAY_ISO,start:d.type==='event'?d.start:'',end:d.type==='event'?d.end:''};
  const i=S.notices.findIndex(x=>x.id===n.id);if(i>=0)S.notices[i]=n;else S.notices.push(n);save();closeModal();render();toast(d.id?'수정했어요.':'게시했어요. 회원들에게 보여요.')},
 copyCode(el){const c=el.dataset.code;try{navigator.clipboard.writeText(c).then(()=>toast(`초대 코드 ${c}를 복사했어요.`),()=>toast(`초대 코드: ${c}`))}catch(e){toast(`초대 코드: ${c}`)}},
 mDelEx(el){M.draft.log.splice(+el.dataset.i,1);renderModal()},
 saveSession(){const pl=M.draft.status==='planned';sessionSave();closeModal();render();toast(pl?'일지를 저장했어요. 횟수는 수업 후 스케줄에서 [수업 완료]를 눌러야 차감돼요.':'수업 일지를 저장했어요.')},
 setStatus(el){const v=el.dataset.v,m=MB(M.draft.memberId);M.draft.status=v;if(v==='done')ui.logView='pt';sessionSave();closeModal();render();
  toast(v==='done'?`수업 완료 · ${m.name} 회원 잔여 ${remain(m)}회`:v==='canceled'?'수업을 취소했어요. 횟수는 차감되지 않아요.':'수업을 예정 상태로 되돌렸어요.')},
 newSession(el){const mid=el.dataset.mid||'';const date=ui.view==='schedule'&&ui.selDay>=TODAY_ISO?ui.selDay:TODAY_ISO;openModal('newSession',{memberId:mid,date,time:'19:00',repeat:'1'})},
 createSession(){const d=M.draft,m=d.memberId&&S.members.find(x=>x.id===d.memberId);if(!m){toast('회원 이름을 검색해서 골라 주세요.');$('#nsmq')?.focus();return}if(!d.date){toast('날짜를 선택해 주세요.');return}
  let made=0,skip=0;for(let w=0;w<num(d.repeat);w++){const date=iso(addDays(parse(d.date),7*w));if(S.sessions.some(s=>s.trainerId===m.trainerId&&s.date===date&&s.time===d.time&&s.status!=='canceled')){skip++;continue}S.sessions.push({id:uid('s'),memberId:m.id,trainerId:m.trainerId,date,time:d.time,status:'planned',log:[],memo:''});made++}
  save();closeModal();ui.selDay=d.date;ui.week=Math.floor((weekMon(parse(d.date))-weekMon(TODAY))/(7*864e5)+.5);render();
  toast(made?`${m.name} 회원 수업 ${made}개를 잡았어요.${skip?` (겹치는 ${skip}개 제외)`:''}`:'같은 시간에 이미 수업이 있어요. 다른 시간을 골라 주세요.')},
 addMeal(){const n=new Date();openModal('meal',{memberId:ME_M,date:TODAY_ISO,time:`${pad(n.getHours())}:${pad(n.getMinutes())}`,slot:n.getHours()<11?'아침':n.getHours()<16?'점심':'저녁',foods:'',carb:'',protein:'',fat:'',sugar:'',kcal:'',memo:'',photo:''})},
 saveMeal(){const d=M.draft;if(!d.foods.trim()){toast('먹은 음식을 입력해 주세요.');return}
  const c=num(d.carb),p=num(d.protein),f=num(d.fat),old=d.id&&S.meals.find(x=>x.id===d.id);
  const rec={id:d.id||uid('f'),memberId:d.memberId,date:d.date,time:d.time||'',slot:d.slot,foods:d.foods.trim(),carb:c,protein:p,fat:f,sugar:num(d.sugar),kcal:String(d.kcal).trim()===''?Math.round(c*4+p*4+f*9):num(d.kcal),memo:(d.memo||'').trim(),photo:d.photo||'',comments:old?old.comments||[]:[]};
  if(old)S.meals[S.meals.indexOf(old)]=rec;else{S.meals.push(rec);if(typeof notifyStaff==='function')notifyStaff('meal',rec.id)}
  save();closeModal();ui.mealDay=rec.date;if(ui.role==='member'&&!old){ui.view='records';ui.rtab='diet'}go();toast(old?'식단을 수정했어요.':'식단을 기록했어요. 트레이너에게 공유돼요.')},
 allDay(el){if(!el.dataset.v)return;ui.allDay=el.dataset.v;render()},
 ptDay(el){if(!el.dataset.v)return;ui.ptDay=el.dataset.v;render()},
 pwDay(el){if(!el.dataset.v)return;ui.pwDay=el.dataset.v;render()},
 mealDay(el){if(!el.dataset.v)return;ui.mealDay=el.dataset.v;render()},
 mealEdit(el){const x=S.meals.find(m=>m.id===el.dataset.id);if(!x)return;openModal('meal',{...x,time:x.time||'',carb:String(x.carb),protein:String(x.protein),fat:String(x.fat),sugar:x.sugar==null?'':String(x.sugar),kcal:String(x.kcal),ask:el.dataset.del?'del':''})},
 personalEdit(el){const x=S.personal.find(m=>m.id===el.dataset.id);if(!x)return;openModal('personal',{...clone(x),ask:el.dataset.del?'del':''})},
 recAsk(el){M.draft.ask=el.dataset.v;renderModal();const mb=$('#modal .mb');if(mb)mb.scrollTop=0},
 recDel(){const d=M.draft,k=M.kind==='meal'?'meals':'personal';S[k]=S[k].filter(x=>x.id!==d.id);save();closeModal();render();toast(k==='meals'?'식단 기록을 삭제했어요.':'개인 운동 기록을 삭제했어요.')},
 addPersonal(){openModal('personal',{memberId:ME_M,date:TODAY_ISO,log:[],memo:''})},
 savePersonal(){flushPending();const d=M.draft,log=cleanLog(d.log);if(!log.length){toast('운동 검색창에서 운동을 골라 주세요.');return}
  const old=d.id&&S.personal.find(x=>x.id===d.id),rec={id:d.id||uid('p'),memberId:d.memberId,date:d.date,log,memo:String(d.memo||'').trim(),comments:old?old.comments||[]:[]};
  if(old){S.personal[S.personal.indexOf(old)]=rec;ui.pwDay=rec.date;ui.allDay=rec.date;save();closeModal();render();toast('개인 운동을 수정했어요.');return}
  S.personal.push(rec);ui.pwDay=rec.date;ui.allDay=rec.date;if(typeof notifyStaff==='function')notifyStaff('personal',rec.id);save();closeModal();if(ui.role==='member'){ui.view='records';ui.rtab='log';ui.logView='personal'}go();toast('개인 운동을 기록했어요. 트레이너에게 공유돼요.')},
 addInbody(el){const mid=el.dataset.mid,last=S.inbody.filter(x=>x.memberId===mid).sort((a,b)=>a.date.localeCompare(b.date)).pop();openModal('inbody',{memberId:mid,date:TODAY_ISO,weight:last?.weight??'',muscle:last?.muscle??'',fat:last?.fat??''})},
 saveInbody(){const d=M.draft,opt=v=>String(v??'').trim()===''?null:num(v);const w=num(d.weight),mu=opt(d.muscle),fa=opt(d.fat);
  if(!d.date){toast('측정일을 입력해 주세요.');return}
  if(!(w>=20&&w<=300)){toast(`체중이 ${d.weight||'비어 있'}${d.weight?'kg로 입력됐':''}어요. 20~300kg 사이로 다시 확인해 주세요.`);return}
  if(mu!==null&&!(mu>0&&mu<w)){toast('골격근량은 0보다 크고 체중보다 작아야 해요. 다시 확인해 주세요.');return}
  if(fa!==null&&!(fa>=1&&fa<=70)){toast('체지방률은 1~70% 사이로 입력해 주세요.');return}
  const rec={id:d.id||uid('b'),memberId:d.memberId,date:d.date,weight:w,muscle:mu,fat:fa};
  const i=S.inbody.findIndex(x=>x.id===rec.id);if(i>=0)S.inbody[i]=rec;else S.inbody.push(rec);
  save();closeModal();render();toast(d.id?'측정 기록을 수정했어요.':'측정 기록을 추가했어요.')},
 inbodyEdit(el){const x=S.inbody.find(r=>r.id===el.dataset.id);if(!x)return;openModal('inbody',{id:x.id,memberId:x.memberId,date:x.date,weight:String(x.weight),muscle:ibv(x,'muscle')??'',fat:ibv(x,'fat')??'',ask:el.dataset.del?'del':''})},
 inbodyAsk(el){M.draft.ask=el.dataset.v;renderModal()},
 inbodyDel(){const d=M.draft;S.inbody=S.inbody.filter(x=>x.id!==d.id);save();closeModal();render();toast(`${fmtYMD(d.date)} 측정 기록을 삭제했어요.`)},
 addPlan(el){const type=el.dataset.type;openModal('plan',{memberId:el.dataset.mid||ui.memberId,type,title:'',items:type==='diet'?[{label:'식사1',detail:'',carb:'',protein:'',fat:'',kcal:''}]:[]})},
 pAddItem(){const d=M.draft;d.items.push(d.type==='diet'?{label:`식사${d.items.length+1}`,detail:'',carb:'',protein:'',fat:'',kcal:''}:{label:'',detail:''});renderModal()},
 pDelItem(el){M.draft.items.splice(+el.dataset.i,1);renderModal()},
 savePlan(){const d=M.draft;const items=d.items.filter(it=>it.label.trim()||it.detail.trim());if(!d.title.trim()||!items.length){toast('제목과 항목을 하나 이상 입력해 주세요.');return}
  if(d.type==='diet')items.forEach(it=>{it.carb=num(it.carb);it.protein=num(it.protein);it.fat=num(it.fat);it.kcal=it.kcal===''?Math.round(it.carb*4+it.protein*4+it.fat*9):num(it.kcal)});
  S.plans.push({id:uid('l'),memberId:d.memberId,type:d.type,title:d.title.trim(),date:TODAY_ISO,done:[],items});if(d.type==='routine')ui.logView='homework';save();closeModal();render();toast(`${MB(d.memberId).name} 회원에게 보냈어요.`)},
 delPlan(el){S.plans=S.plans.filter(p=>p.id!==el.dataset.id);save();render();toast('삭제했어요.')},
 importPlan(el){const p=S.plans.find(x=>x.id===el.dataset.id);p.items.forEach((it,i)=>S.meals.push({id:uid('f'),memberId:p.memberId,date:TODAY_ISO,slot:SLOTS[Math.min(i,3)],foods:it.detail,carb:it.carb,protein:it.protein,fat:it.fat,kcal:it.kcal,memo:`추천 식단 '${p.title}'에서 가져옴`,photo:'',comments:[]}));save();ui.rtab='diet';go();toast('오늘 식단 기록에 붙여넣었어요. 실제 먹은 대로 고쳐도 돼요.')},
 renew(el){const m=MB(el.dataset.mid);const base=m.expire>TODAY_ISO?parse(m.expire):TODAY;openModal('renew',{memberId:m.id,count:20,expire:iso(addDays(base,120))})},
 rnCount(el){M.draft.count=+el.dataset.v;renderModal()},
 saveRenew(){const d=M.draft,m=MB(d.memberId);m.total+=num(d.count);m.renewals++;if(d.expire)m.expire=d.expire;save();closeModal();render();toast(`${m.name} 회원 ${d.count}회 추가 등록 · 잔여 ${remain(m)}회`)},
 newMember(){if(!S.trainers.length){toast('먼저 대시보드에서 트레이너를 추가해 주세요.');return}openModal('newMember',{name:'',phone:'',goal:GOALS[0],trainerId:ui.role==='admin'?(ui.tf!=='all'?ui.tf:S.trainers[0].id):ME_T,total:'20',expire:iso(addDays(TODAY,120))})},
 saveMember(){const d=M.draft;if(!d.name.trim()){toast('이름을 입력해 주세요.');return}
  const m={id:uid('m'),name:d.name.trim(),trainerId:d.trainerId,goal:d.goal,total:num(d.total),usedBefore:0,expire:d.expire,renewals:0,phone:`010-****-${(d.phone||'0000').padStart(4,'0').slice(-4)}`,code:inviteCode(),joined:false};
  S.members.push(m);save();closeModal();ui.view='member';ui.memberId=m.id;ui.mtab='log';go();toast(`${m.name} 회원 등록 완료 · 초대 코드 ${m.code}를 회원에게 알려주세요.`)},
 comment(el){const inp=$(`#c-${el.dataset.id}`);const text=inp?.value.trim();if(!text)return;
  const col=el.dataset.kind==='meal'?S.meals:S.personal;const it=col.find(x=>x.id===el.dataset.id);
  (it.comments=it.comments||[]).push({by:ui.role==='member'?'member':'staff',name:actorName(),text,at:new Date().toISOString()});save();render();toast('코멘트를 남겼어요.')},
 resetAsk(){openModal('reset')},
 reset(){S=seed();save();closeModal();go();toast('예시 데이터로 초기화했어요.')}
};

/* ================= events ================= */
function showSug(inp){const box=$('#exsug');if(!box)return;box.innerHTML=sugHtml(inp.value);box.hidden=false;inp.setAttribute('aria-expanded','true')}
document.addEventListener('focusin',e=>{if(e.target.id==='addExName')showSug(e.target)});
document.addEventListener('click',e=>{if(!e.target.closest('.combo')){const b=$('#exsug');if(b&&!b.hidden){b.hidden=true;$('#addExName')?.setAttribute('aria-expanded','false')}}},true);
let PAINT=null;
function svgPt(svg,e){const r=svg.getBoundingClientRect();return [Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))]}
function eraseAt(pt){const d=M.draft,A=S.anat[d.side],a=A.regions?.[d.m];if(!a)return false;const rad=BRUSH[d.size]/2,asp=A.h/A.w;let hit=false;
 for(let k=a.length-1;k>=0;k--){const it=a[k];const pts=Array.isArray(it)?it:it.p;const before=pts.length;
  if(Array.isArray(it)){if(pts.some(([x,y])=>Math.hypot(x-pt[0],(y-pt[1])*asp)<rad)){a.splice(k,1);hit=true}continue}
  const keep=it.p.filter(([x,y])=>Math.hypot(x-pt[0],(y-pt[1])*asp)>=rad);if(keep.length!==before){hit=true;if(keep.length)it.p=keep;else a.splice(k,1)}}
 if(!a.length)delete A.regions[d.m];return hit}
document.addEventListener('pointerdown',e=>{const svg=e.target.closest?.('#anatSvg');if(!svg||!M||M.kind!=='anat')return;const d=M.draft;if(d.mode!=='brush'&&d.mode!=='erase')return;
 e.preventDefault();svg.setPointerCapture?.(e.pointerId);const pt=svgPt(svg,e);
 if(d.mode==='erase'){PAINT={svg,erase:true};if(eraseAt(pt))svg.innerHTML=anatEditInner();return}
 const A=S.anat[d.side],H=Math.round(1000*A.h/A.w);const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('class','rb live');path.style.strokeWidth=(BRUSH[d.size]*1000)+'px';svg.appendChild(path);
 PAINT={svg,path,H,p:[pt]};path.setAttribute('d',strokeD(PAINT.p,H))});
document.addEventListener('pointermove',e=>{if(!PAINT)return;e.preventDefault();const pt=svgPt(PAINT.svg,e);
 if(PAINT.erase){if(eraseAt(pt))PAINT.svg.innerHTML=anatEditInner();return}
 const l=PAINT.p[PAINT.p.length-1];if(Math.hypot(pt[0]-l[0],pt[1]-l[1])<.004)return;PAINT.p.push(pt);PAINT.path.setAttribute('d',strokeD(PAINT.p,PAINT.H))},{passive:false});
function endPaint(){if(!PAINT)return;const P=PAINT;PAINT=null;const d=M?.draft;if(!d)return;
 if(P.erase){save();render();renderModal();return}
 const A=S.anat[d.side];A.regions=A.regions||{};(A.regions[d.m]=A.regions[d.m]||[]).push({b:BRUSH[d.size],p:P.p.map(([x,y])=>[+x.toFixed(4),+y.toFixed(4)])});save();P.svg.innerHTML=anatEditInner();render();const c=document.querySelector(`#modal [data-act=anatM][data-v="${d.m}"]`);if(c&&!c.textContent.includes('✓'))c.textContent+=' ✓'}
document.addEventListener('pointerup',endPaint);document.addEventListener('pointercancel',endPaint);
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el)return;const f=ACT[el.dataset.act];if(f){e.preventDefault();f(el,e)}});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&M){closeModal();return}
 const el=e.target;
 if((e.key==='Enter'||e.key===' ')&&el instanceof SVGElement&&el.dataset.act){e.preventDefault();ACT[el.dataset.act]?.(el)}
 if(e.key==='Enter'&&el.id==='addExName'&&!e.isComposing){e.preventDefault();showSug(el);const f=$('#exsug .sugi');if(f)ACT.pickEx(f);return}
 if(e.key==='Enter'&&el.id?.startsWith('c-')&&!e.isComposing){e.preventDefault();ACT.comment({dataset:{id:el.id.slice(2),kind:el.dataset.kind}})}
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.dataset.bind&&M){setPath(M.draft,el.dataset.bind,el.value);return}
 if(el.id==='addExName'){showSug(el);return}
 if(el.id==='mq'){ui.q=el.value;$('#mlist').innerHTML=memberCards()}
 if(el.id==='lq'){ui.lq=el.value;$('#exlist').innerHTML=exList()}
});
document.addEventListener('input',e=>{const m=(e.target.dataset.bind||'').match(/^log\.(\d+)\.rows\.(\d+)\.reps$/);if(!m||!M)return;
 const row=M.draft.log[+m[1]]?.rows[+m[2]];if(!row)return;delete row.repsList;const l=repsList(row),st=$(`#s${m[1]}-${m[2]}`);
 if(l){row.sets=l.length;row._autoSets=false;if(st){st.value=l.length;st.readOnly=true;st.classList.add('auto')}}
 else{if(st&&st.readOnly){st.readOnly=false;st.classList.remove('auto')}const one=parseInt(String(row.reps).replace(/[^0-9]/g,''),10)>0;
  if(one&&(String(row.sets??'').trim()===''||row._autoSets||st&&st.dataset.auto==='1')){row.sets=1;row._autoSets=true;if(st){st.value=1;st.dataset.auto='1'}}
  else if(!one&&row._autoSets){row.sets='';row._autoSets=false;if(st){st.value='';st.dataset.auto=''}}}});
document.addEventListener('input',e=>{const m=(e.target.dataset.bind||'').match(/^log\.(\d+)\.rows\.(\d+)\.sets$/);if(!m||!M)return;const row=M.draft.log[+m[1]]?.rows[+m[2]];if(row)row._autoSets=false;e.target.dataset.auto=''});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.dataset.actChange==='gtype'&&M&&M.draft.log){const x=M.draft.log[+el.dataset.i];if(x)x.gtype=el.value;return}
 if(el.dataset.bind&&M&&el.tagName==='SELECT'){setPath(M.draft,el.dataset.bind,el.value);if(el.dataset.rerender)renderModal();return}
 if(el.id==='logView'){ui.logView=el.value;render();return}
 if(el.dataset.notify){S.notify[ui.role][el.dataset.notify]=el.checked;save();toast(`${el.dataset.notify==='member'?'회원 기록 알림':'수업 전날 알림'}을 ${el.checked?'켰어요':'껐어요'}.`);if(M&&M.kind==='alerts')renderModal();return}
 if(el.dataset.plan){const p=S.plans.find(x=>x.id===el.dataset.plan),i=+el.dataset.idx;p.done=p.done||[];p.done=el.checked?[...new Set([...p.done,i])]:p.done.filter(x=>x!==i);save();render();if(p.done.length===p.items.length){toast('숙제를 모두 끝냈어요! 트레이너에게 알려 드렸어요.');if(typeof notifyStaff==='function')notifyStaff('plan',p.id)}return}
 if(el.dataset.photo&&el.files?.[0]){const [mid,cat,slot]=el.dataset.photo.split('|');readImage(el.files[0],async src=>{const old=S.photos[mid]?.[cat]?.[slot];const v=await storeImage('photos',`${mid}/${cat}-${slot}-${Date.now()}.jpg`,src);if(!v)return;S.photos[mid]=S.photos[mid]||{};S.photos[mid][cat]=S.photos[mid][cat]||{};S.photos[mid][cat][slot]=LIVE?{path:v,date:TODAY_ISO}:{src:v,date:TODAY_ISO};if(old?.path)removeStored('photos',old.path);save();render();toast('사진을 저장했어요.')});return}
 if(el.dataset.anatimg&&el.files?.[0]){const side=el.dataset.anatimg;readImage(el.files[0],async(src0,w,h)=>{const src=await storeImage('media',`anat/${side}-${Date.now()}.jpg`,src0);if(!src)return;const old=S.anat[side];if(old?.img)removeStored('media',old.img);S.anat[side]={img:src,w,h,regions:old?.regions||{}};save();if(M)renderModal();render();toast(old?.regions&&Object.keys(old.regions).length?'이미지를 바꿨어요. 근육 영역이 어긋나면 다시 그려 주세요.':'이미지를 올렸어요. 이제 근육 영역을 그려 주세요.')},1400);return}
 if(el.dataset.eximg&&el.files?.[0]){const id=el.dataset.eximg;readImage(el.files[0],async src0=>{const src=await storeImage('media',`ex/${id}-${Date.now()}.jpg`,src0);if(!src)return;if(S.exImg[id])removeStored('media',S.exImg[id]);S.exImg[id]=src;save();render();if(M)renderModal();toast('해부학 이미지를 저장했어요.')});return}
 if(el.dataset.musimg&&el.files?.[0]){const k=el.dataset.musimg;readImage(el.files[0],async src0=>{const src=await storeImage('media',`muscle/${k}-${Date.now()}.jpg`,src0);if(!src)return;if(S.muscleImg[k])removeStored('media',S.muscleImg[k]);S.muscleImg[k]=src;save();render();toast('해부학 이미지를 저장했어요.')});return}
 if(el.dataset.newimg&&el.files?.[0]&&M){readImage(el.files[0],src=>{M.draft.img=src;renderModal()})}
});


/* 무게 칸: 숫자 바로 옆에 kg (숫자보다 2px 작게) */
(function(){
 const cv=document.createElement('canvas').getContext('2d');
 function placeKg(inp){const i=inp&&inp.nextElementSibling;if(!i||!inp.closest('.kgin'))return;
  const cs=getComputedStyle(inp),fs=parseFloat(cs.fontSize)||16;i.style.fontSize=(fs-2)+'px';
  if(!inp.value){return}
  cv.font=`${cs.fontWeight} ${fs}px ${cs.fontFamily}`;const w=cv.measureText(inp.value).width;
  const R=inp.getBoundingClientRect(),P=inp.parentElement.getBoundingClientRect(),n=k=>parseFloat(cs[k])||0;
  const x0=R.left-P.left+n('borderLeftWidth')+n('paddingLeft'),cw=R.width-n('borderLeftWidth')-n('borderRightWidth')-n('paddingLeft')-n('paddingRight');
  const left=x0+Math.min(cw,(cw+w)/2)+3;i.style.left=Math.min(left,R.left-P.left+R.width-i.offsetWidth-4)+'px'}
 const all=()=>document.querySelectorAll('#modal .kgin input').forEach(placeKg);
 document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('.kgin'))placeKg(e.target)});
 const mo=new MutationObserver(()=>requestAnimationFrame(all));
 const start=()=>{const m=document.getElementById('modal');if(m)mo.observe(m,{childList:true,subtree:false})};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
 window.addEventListener('resize',all);
})();
