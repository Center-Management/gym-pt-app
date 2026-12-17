/* =====================================================================
   자료실 [운동 | 해부학 | 음식]
   - 운동: 운동 목록(부위 필터·검색), 관리자 운동 등록
   - 해부학: [근육 | 뼈·관절] — 근육 지도·설명·관련 운동 / 뼈·관절 목록(관리자 추가·수정·이미지)
   - 음식: 음식 성분표 (foods.js)
   ===================================================================== */
const BONE_GROUPS = ['척추·몸통', '상체', '하체', '관절', '기타'];
// [id, 이름, 영어, 분류, 위치, 연결 관절, 움직임, 운동 포인트]
const DEFAULT_BONES = [
  ['cspine', '경추 (목뼈)', 'Cervical spine · C1–C7', '척추·몸통', '머리 아래 목 부분, 척추 맨 위 7개 뼈', '두개골, 흉추', '머리 숙이기·젖히기·돌리기', '데드리프트·스쿼트 때 턱을 살짝 당겨 목을 척추와 일직선으로 둬요. 크런치 때 손으로 목을 당기지 않아요.'],
  ['tspine', '흉추 (등뼈)', 'Thoracic spine · T1–T12', '척추·몸통', '등 가운데, 갈비뼈가 붙는 12개 뼈', '경추, 요추, 늑골', '몸통 회전, 등 펴기', '흉추가 굳으면 어깨와 허리가 대신 움직여요. 폼롤러 흉추 펴기로 가동성을 먼저 확보해요.'],
  ['lspine', '요추 (허리뼈)', 'Lumbar spine · L1–L5', '척추·몸통', '허리 부분의 굵은 5개 뼈', '흉추, 천골', '허리 숙이기·젖히기', '무거운 무게를 들 때는 움직이지 않고 버티는 부위예요. 둥글게 말리거나 과하게 젖히지 않게 복압으로 고정해요.'],
  ['sacrum', '천골·미골 (엉치뼈·꼬리뼈)', 'Sacrum · Coccyx', '척추·몸통', '척추 맨 아래, 골반 뒤쪽 가운데', '요추, 장골(천장관절)', '골반과 함께 움직임', '스쿼트 맨 아래에서 꼬리뼈가 말려 들어가는 "벗 윙크"가 생기면 내려가는 깊이를 조절해요.'],
  ['ribs', '흉골·늑골 (복장뼈·갈비뼈)', 'Sternum · Ribs', '척추·몸통', '가슴 앞 가운데 흉골과 12쌍의 갈비뼈', '흉추, 쇄골', '호흡할 때 오르내림', '브레이싱할 때 갈비뼈를 골반 쪽으로 내려 고정해요. 갈비뼈가 들리면 허리가 과하게 젖혀져요.'],
  ['clavicle', '쇄골 (빗장뼈)', 'Clavicle', '상체', '목 아래 가슴 위쪽 가로로 놓인 뼈', '흉골, 견갑골(견봉)', '어깨 올리기·내리기와 함께 움직임', '대흉근 윗부분과 삼각근 앞부분이 붙는 곳이라 인클라인 프레스와 관련이 깊어요.'],
  ['scapula', '견갑골 (날개뼈)', 'Scapula', '상체', '등 위쪽 양옆의 삼각형 뼈', '상완골(어깨관절), 쇄골', '모으기(후인)·벌리기(전인)·올리기·내리기·회전', '벤치프레스는 모으고 내린 상태로 고정, 풀업·랫풀다운은 먼저 내리고 당겨요. 어깨 통증의 많은 원인이 견갑골 움직임이에요.'],
  ['humerus', '상완골 (위팔뼈)', 'Humerus', '상체', '어깨에서 팔꿈치까지 위팔', '견갑골(어깨관절), 요골·척골(팔꿈치)', '팔 들기·내리기·돌리기', '어깨관절은 움직임이 크지만 불안정해요. 프레스 때 팔꿈치를 너무 벌리지 않아요(몸통과 약 45~70°).'],
  ['forearm', '요골·척골 (아래팔뼈)', 'Radius · Ulna', '상체', '팔꿈치에서 손목까지 아래팔의 두 뼈', '상완골(팔꿈치), 손목뼈', '손바닥 뒤집기(회내·회외)', '컬 그립(손바닥 위·아래·중립)에 따라 이두와 전완 자극이 달라져요.'],
  ['pelvis', '골반 (장골·좌골·치골)', 'Pelvis · Ilium · Ischium · Pubis', '하체', '엉덩이 부분의 큰 뼈', '천골, 대퇴골(고관절)', '앞으로·뒤로 기울이기(전방·후방경사)', '힙힌지는 골반을 축으로 접는 동작이에요. 힙 쓰러스트 끝에서 골반을 살짝 말아(후방경사) 둔근을 쥐어짜요. 햄스트링은 좌골결절에 붙어요.'],
  ['femur', '대퇴골 (넙다리뼈)', 'Femur', '하체', '엉덩이에서 무릎까지 허벅지', '골반(고관절), 경골(무릎), 슬개골', '다리 들기·뒤로 차기·벌리기·돌리기', '몸에서 가장 길고 강한 뼈예요. 대퇴골이 긴 사람은 스쿼트 때 상체가 더 숙여지는 게 자연스러워요.'],
  ['patella', '슬개골 (무릎뼈)', 'Patella', '하체', '무릎 앞 동그란 뼈', '대퇴골', '무릎 펼 때 지렛대 역할', '대퇴사두근 힘을 정강이로 전달해요. 무릎이 발끝 방향을 따라가야 슬개골이 바르게 움직여요.'],
  ['tibia', '경골·비골 (정강이뼈·종아리뼈)', 'Tibia · Fibula', '하체', '무릎에서 발목까지 종아리', '대퇴골(무릎), 발목뼈', '무릎 굽히기, 발목 움직임과 함께', '스쿼트 때 정강이가 앞으로 기울어지는 건 정상이에요. 발목이 뻣뻣하면 뒤꿈치가 들려요.'],
  ['foot', '발뼈 (거골·종골)', 'Talus · Calcaneus', '하체', '발목과 발꿈치', '경골·비골(발목관절)', '발끝 들기·내리기', '종아리 근육이 아킬레스건으로 종골에 붙어요. 운동할 때 발 전체(엄지 뿌리·새끼 뿌리·뒤꿈치)로 바닥을 눌러요.'],
  ['shoulderjoint', '어깨관절', 'Glenohumeral joint', '관절', '견갑골과 상완골이 만나는 곳', '견갑골, 상완골', '모든 방향 회전 (몸에서 가장 넓은 범위)', '넓게 움직이는 대신 불안정해요. 회전근개 강화와 견갑골 안정화가 함께 필요해요.'],
  ['hipjoint', '고관절', 'Hip joint', '관절', '골반과 대퇴골이 만나는 곳', '골반, 대퇴골', '굽히기·펴기·벌리기·모으기·회전', '스쿼트·데드리프트·힙 쓰러스트의 중심축이에요. 허리 대신 고관절을 접는 연습이 기본이에요.'],
  ['kneejoint', '무릎관절', 'Knee joint', '관절', '대퇴골과 경골이 만나는 곳', '대퇴골, 경골, 슬개골', '굽히기·펴기 (약간의 회전)', '무릎이 안으로 모이지 않게(발끝 방향 유지) 하는 것이 하체 운동의 핵심이에요.'],
].map(([id, name, en, group, where, joints, move, tip]) => ({ id, name, en, group, where, joints, move, tip, img: '' }));
const boneList = () => (Array.isArray(S.bones) && S.bones.length ? S.bones : DEFAULT_BONES);
function ensureBones() { if (!(Array.isArray(S.bones) && S.bones.length)) S.bones = DEFAULT_BONES.map(b => ({ ...b })); }
ui.libtab = ['ex', 'anat', 'food'].includes(ui.libtab) ? ui.libtab : 'ex';
ui.anattab = ui.anattab || 'muscle';
ui.bg = ui.bg || 'all';
for (const r of ['trainer', 'admin', 'member']) { const n = NAV[r].find(x => x[0] === 'library'); if (n) { n[1] = '자료실'; n[2] = 'book'; } }
ICP.book = '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5A2.5 2.5 0 0 1 6.5 19H20v3H6.5"/><path d="M9 7h7M9 11h5"/>';

/* ---------- 운동 ---------- */
function vExercises() {
  const mu = ui.muscle;
  return `<div class="pagehead"><div><h1>운동</h1><p class="muted">운동을 누르면 자세 포인트, 흔한 실수, 영상, 쓰는 근육이 나와요</p></div>${ui.role === 'admin' ? '<button class="btn primary" data-act="newEx">+ 운동 등록</button>' : ''}</div>
   <div class="filters"><input id="lq" class="search" type="search" placeholder="운동 이름 검색" value="${esc(ui.lq)}" aria-label="운동 이름 검색"></div>
   <div class="chips"><button class="chip ${!mu ? 'on' : ''}" data-act="exPart" data-v="">전체 부위</button>${Object.entries(MUSCLES).map(([k, v]) => `<button class="chip ${mu === k ? 'on' : ''}" data-act="exPart" data-v="${k}">${v.short}</button>`).join('')}</div>
   <div id="exlist">${exList()}</div>`;
}
ACT.exPart = el => { ui.muscle = el.dataset.v; render(); };

/* ---------- 해부학: 근육 ---------- */
function relatedEx(k) {
  const xs = allEx().filter(e => e.p.includes(k) || e.s.includes(k)).sort((a, b) => (b.p.includes(k) - a.p.includes(k)));
  if (!xs.length) return '<p class="empty sm">이 근육을 쓰는 운동이 아직 없어요.</p>';
  return `<div class="relex">${xs.map(e => `<button class="chip" data-act="openEx" data-id="${e.id}">${esc(e.name)}${e.p.includes(k) ? '' : ' · 보조'}</button>`).join('')}</div>`;
}
function vMuscles() {
  const mu = ui.muscle;
  return `<div class="libgrid">
   <section class="card mappanel">
    <div class="seg">${[['front', '앞면'], ['back', '뒷면']].map(([k, l]) => `<button class="${ui.side === k ? 'on' : ''}" data-act="side" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="mapwrap">${muscleMap(ui.side, { hl: mu ? [mu] : [], click: true })}</div>
    ${ui.role === 'admin' ? `<button class="btn sm" data-act="anatOpen">${S.anat[ui.side]?.img ? '해부학 이미지 · 근육 영역 설정' : '실제 해부학 이미지 넣기'}</button>` : ''}
   </section>
   <div class="libright">
    ${mu ? `${muscleInfo(mu)}<section class="card"><h2>${MUSCLES[mu].short} 근육을 쓰는 운동</h2>${relatedEx(mu)}</section>` : '<p class="tip">근육 지도나 아래 목록에서 근육을 누르면 기시·정지·기능과 그 근육을 쓰는 운동이 나와요.</p>'}
    <section class="card"><h2>근육 목록</h2><div class="mlist">${Object.entries(MUSCLES).map(([k, v]) => `<button class="mitem ${mu === k ? 'on' : ''}" data-act="muscle" data-v="${k}"><b>${v.short}</b><span>${v.name}</span><small>${v.en}</small></button>`).join('')}</div></section>
   </div></div>`;
}

/* ---------- 해부학: 뼈·관절 ---------- */
function vBones() {
  const admin = ui.role === 'admin', bs = boneList().filter(b => ui.bg === 'all' || b.group === ui.bg);
  return `<div class="sechead"><div class="chips">${[['all', '전체'], ...BONE_GROUPS.filter(g => boneList().some(b => b.group === g)).map(g => [g, g])].map(([k, l]) => `<button class="chip ${ui.bg === k ? 'on' : ''}" data-act="bg" data-v="${k}">${l}</button>`).join('')}</div>${admin ? '<button class="btn sm primary" data-act="boneEdit" data-id="">+ 뼈·관절 추가</button>' : ''}</div>
   ${admin && !(Array.isArray(S.bones) && S.bones.length) ? '<p class="tip">기본 목록이에요. 설명을 고치거나 이미지를 올리면 센터 자료로 저장돼요.</p>' : ''}
   ${bs.length ? `<div class="bgrid">${bs.map(b => `<button class="bcard" data-act="boneOpen" data-id="${b.id}">${b.img ? `<img src="${esc(b.img)}" alt="">` : ''}<div><span class="pill">${esc(b.group)}</span><b>${esc(b.name)}</b><small>${esc(b.en || '')}</small><span class="muted small">${esc(b.where || '')}</span></div></button>`).join('')}</div>` : '<p class="empty">이 분류에는 아직 항목이 없어요.</p>'}`;
}
function vAnatomy() {
  const tabs = `<div class="seg subtabs">${[['muscle', '근육'], ['bone', '뼈·관절']].map(([k, l]) => `<button class="${ui.anattab === k ? 'on' : ''}" data-act="anattab" data-v="${k}">${l}</button>`).join('')}</div>`;
  return `<div class="pagehead"><div><h1>해부학</h1><p class="muted">${ui.anattab === 'bone' ? '운동할 때 알아두면 좋은 뼈와 관절이에요' : '근육을 누르면 기시·정지·기능과 관련 운동이 나와요'}</p></div>${tabs}</div>${ui.anattab === 'bone' ? vBones() : vMuscles()}`;
}

/* ---------- 자료실 ---------- */
VIEWS.library = function () {
  const tabs = `<div class="tabs libtabs" role="tablist">${[['ex', '운동'], ['anat', '해부학'], ['food', '음식']].map(([k, l]) => `<button role="tab" aria-selected="${ui.libtab === k}" class="${ui.libtab === k ? 'on' : ''}" data-act="libtab" data-v="${k}">${l}</button>`).join('')}</div>`;
  return tabs + (ui.libtab === 'food' ? vFoods() : ui.libtab === 'anat' ? vAnatomy() : vExercises());
};
Object.assign(ACT, {
  libtab(el) { ui.libtab = el.dataset.v; render(); },
  anattab(el) { ui.anattab = el.dataset.v; render(); },
  bg(el) { ui.bg = el.dataset.v; render(); },
  boneOpen(el) { openModal('bone', { id: el.dataset.id }); },
  boneEdit(el) {
    const b = boneList().find(x => x.id === el.dataset.id);
    openModal('boneEdit', b ? { ...b } : { id: '', name: '', en: '', group: ui.bg !== 'all' ? ui.bg : '상체', where: '', joints: '', move: '', tip: '', img: '' });
  },
  boneSave() {
    const d = M.draft, name = (d.name || '').trim(); if (!name) { toast('이름을 입력해 주세요.'); return; }
    ensureBones();
    const item = { id: d.id || uid('bn'), name, en: (d.en || '').trim(), group: d.group, where: (d.where || '').trim(), joints: (d.joints || '').trim(), move: (d.move || '').trim(), tip: (d.tip || '').trim(), img: d.img || '' };
    const i = S.bones.findIndex(b => b.id === item.id); if (i >= 0) S.bones[i] = item; else S.bones.push(item);
    save(); closeModal(); render(); toast(`${name}을(를) 저장했어요.`);
  },
  boneDel(el) {
    ensureBones(); const b = S.bones.find(x => x.id === el.dataset.id); if (!b) return;
    if (b.img) removeStored('media', b.img);
    S.bones = S.bones.filter(x => x.id !== b.id); save(); closeModal(); render(); toast(`${b.name}을(를) 삭제했어요.`);
  },
});
Object.assign(MODALS, {
  bone() {
    const b = boneList().find(x => x.id === M.draft.id); if (!b) return shell('해부학', '항목을 찾을 수 없어요', '', '', '<button class="btn" data-act="closeModal">닫기</button>');
    const admin = ui.role === 'admin';
    return shell(`해부학 · ${esc(b.group)}`, esc(b.name), esc(b.en || ''), `${b.img ? `<img class="anatimg" src="${esc(b.img)}" alt="${esc(b.name)} 이미지">` : ''}
      <dl class="anat"><dt>위치</dt><dd>${esc(b.where || '-')}</dd><dt>연결 관절</dt><dd>${esc(b.joints || '-')}</dd><dt>움직임</dt><dd>${esc(b.move || '-')}</dd></dl>
      ${b.tip ? `<p class="tip"><b>운동 포인트</b> · ${esc(b.tip)}</p>` : ''}`,
      admin ? `<button class="btn danger" data-act="boneDel" data-id="${b.id}">삭제</button><button class="btn primary" data-act="boneEdit" data-id="${b.id}">수정</button>` : '<button class="btn" data-act="closeModal">닫기</button>');
  },
  boneEdit() {
    const d = M.draft;
    return shell('해부학 · 뼈·관절', d.id ? '항목 수정' : '뼈·관절 추가', '', `<div class="grid2">${fld('이름', `<input type="text" id="bnn" ${bind('name', d.name)} placeholder="예) 견갑골 (날개뼈)">`)}${fld('영어 이름 (선택)', `<input type="text" id="bne" ${bind('en', d.en)} placeholder="예) Scapula">`)}</div>
      ${fld('분류', `<select id="bng" data-bind="group">${BONE_GROUPS.map(g => `<option ${g === d.group ? 'selected' : ''}>${g}</option>`).join('')}</select>`)}
      ${fld('위치', `<input type="text" id="bnw" ${bind('where', d.where)}>`)}
      ${fld('연결 관절 · 이어진 뼈', `<input type="text" id="bnj" ${bind('joints', d.joints)}>`)}
      ${fld('움직임', `<input type="text" id="bnm" ${bind('move', d.move)}>`)}
      ${fld('운동 포인트', `<textarea id="bnt" data-bind="tip">${esc(d.tip)}</textarea>`)}
      <div class="field">이미지 (선택)<div class="photo-in">${d.img ? `<img src="${esc(d.img)}" alt="미리보기">` : ''}<label class="btn sm upl">${d.img ? '이미지 바꾸기' : '이미지 올리기'}<input class="vh" type="file" accept="image/*" data-boneimg="1"></label>${d.img ? '<button class="btn sm ghost" data-act="boneImgDel">이미지 빼기</button>' : ''}</div></div>`,
      '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="boneSave">저장</button>');
  },
});
ACT.boneImgDel = () => { M.draft.img = ''; renderModal(); };
document.addEventListener('change', e => {
  const el = e.target; if (!el.dataset?.boneimg || !el.files?.[0] || !M) return;
  readImage(el.files[0], async src0 => {
    const src = await storeImage('media', `bone/${M.draft.id || 'new'}-${Date.now()}.jpg`, src0); if (!src || !M) return;
    M.draft.img = src; renderModal();
  }, 1200);
});

/* ---------- 관리자: 운동 수정·삭제·되돌리기 ---------- */
const isBuiltinEx = id => EX.some(e => e.id === id);
function upsertCustomEx(item) { S.customEx = S.customEx || []; const i = S.customEx.findIndex(c => c.id === item.id); if (i >= 0) S.customEx[i] = item; else S.customEx.push(item); }
const _newExModal = MODALS.newEx;
MODALS.newEx = function () {
  const h = _newExModal();
  if (!M.draft.id) return h;
  return h.replace("'운동 등록'", '').replace('>운동 등록<', '>운동 수정<').replace('센터에서 쓰는 운동을 라이브러리에 추가해요', isBuiltinEx(M.draft.id) ? '기본 운동이에요. 고치면 센터 내용으로 바뀌고, 나중에 기본 내용으로 되돌릴 수 있어요' : '센터에서 등록한 운동이에요')
    .replace('data-act="saveEx">등록<', 'data-act="saveEx">저장<');
};
Object.assign(ACT, {
  editEx(el) {
    const e = allEx().find(x => x.id === el.dataset.id); if (!e) return;
    closeModal();
    openModal('newEx', { id: e.id, name: e.name, eq: e.eq, p: e.p.slice(), s: e.s.slice(), img: S.exImg[e.id] || '', url: S.videos[e.id] || '', cues: (e.cues || []).join('\n'), bad: (e.bad || []).join('\n') });
  },
  async saveEx() {
    const d = M.draft, name = (d.name || '').trim();
    if (!name) { toast('운동 이름을 입력해 주세요.'); return; }
    if (!d.p.length) { toast('주동근을 하나 이상 골라 주세요.'); return; }
    if (allEx().some(x => x.id !== d.id && nrm(x.name) === nrm(name))) { toast('같은 이름의 운동이 이미 있어요.'); return; }
    const u = (d.url || '').trim(); if (u && !/^https?:\/\//.test(u)) { toast('영상 링크는 https:// 로 시작해야 해요.'); return; }
    const lines = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);
    const id = d.id || uid('x');
    const item = { id, name, eq: d.eq, p: d.p.slice(), s: d.s.slice(), cues: lines(d.cues), bad: lines(d.bad), custom: !isBuiltinEx(id) };
    if (d.img && String(d.img).startsWith('data:')) { const url = await storeImage('media', `ex/${id}-${Date.now()}.jpg`, d.img); if (url) { if (S.exImg[id]) removeStored('media', S.exImg[id]); S.exImg[id] = url; } }
    else if (!d.img && S.exImg[id]) { removeStored('media', S.exImg[id]); delete S.exImg[id]; }
    if (u) S.videos[id] = u; else delete S.videos[id];
    upsertCustomEx(item); save(); closeModal(); render();
    toast(d.id ? `${name} 운동을 수정했어요.` : `${name}을(를) 운동 목록에 등록했어요.`);
  },
  delEx(el) {
    const id = el.dataset.id, e = allEx().find(x => x.id === id); if (!e) return;
    if (M?.draft?.askDel !== id) { M.draft.askDel = id; renderModal(); toast('한 번 더 누르면 삭제돼요.'); const b = $(`#modal [data-act=delEx][data-id="${id}"]`); if (b) b.textContent = '정말 삭제'; return; }
    if (S.exImg[id]) { removeStored('media', S.exImg[id]); delete S.exImg[id]; }
    delete S.videos[id];
    if (isBuiltinEx(id)) upsertCustomEx({ id, hidden: true }); else S.customEx = S.customEx.filter(c => c.id !== id);
    save(); closeModal(); render(); toast(`${e.name} 운동을 목록에서 삭제했어요. 이미 쓴 수업 일지에는 그대로 남아요.`);
  },
  resetEx(el) {
    const id = el.dataset.id; S.customEx = (S.customEx || []).filter(c => c.id !== id);
    save(); closeModal(); render(); toast('기본 내용으로 되돌렸어요.');
  },
});
// 삭제 버튼 두 번 누르기 상태를 화면에 반영
const _exModal = MODALS.ex;
MODALS.ex = function () { const h = _exModal(); return M.draft.askDel ? h.replace('data-act="delEx" data-id="' + M.draft.askDel + '">삭제<', 'data-act="delEx" data-id="' + M.draft.askDel + '">정말 삭제<') : h; };

/* ---------- 관리자: 근육 설명 수정·되돌리기 ---------- */
const MUSCLES_BASE = JSON.parse(JSON.stringify(MUSCLES));
function syncMuscles() { for (const k of Object.keys(MUSCLES_BASE)) Object.assign(MUSCLES[k], MUSCLES_BASE[k], (S && S.muscleText && S.muscleText[k]) || {}); }
const MUSCLE_FIELDS = [['short', '부위 이름', 'input'], ['name', '근육 이름', 'input'], ['en', '영어 이름', 'input'], ['o', '기시 (시작하는 곳)', 'input'], ['i', '정지 (붙는 곳)', 'input'], ['a', '주요 기능', 'textarea'], ['tip', '운동 팁', 'textarea']];
MODALS.muscleEdit = function () {
  const d = M.draft, k = d.key, edited = !!(S.muscleText && S.muscleText[k]);
  return shell('해부학 · 근육', `${esc(MUSCLES_BASE[k].short)} 설명 수정`, '근육 지도와 운동 연결은 그대로 두고 설명만 바뀌어요',
    MUSCLE_FIELDS.map(([f, l, t]) => fld(l, t === 'input' ? `<input type="text" id="mt-${f}" ${bind(f, d[f])}>` : `<textarea id="mt-${f}" data-bind="${f}">${esc(d[f])}</textarea>`)).join(''),
    `${edited ? '<button class="btn" data-act="muscleReset">기본 내용으로 되돌리기</button>' : ''}<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="muscleSave">저장</button>`);
};
Object.assign(ACT, {
  muscleEdit(el) { const k = el.dataset.k, m = MUSCLES[k]; openModal('muscleEdit', { key: k, ...Object.fromEntries(MUSCLE_FIELDS.map(([f]) => [f, m[f] || ''])) }); },
  muscleSave() {
    const d = M.draft, k = d.key; if (!String(d.short || '').trim() || !String(d.name || '').trim()) { toast('부위 이름과 근육 이름은 비울 수 없어요.'); return; }
    S.muscleText = { ...(S.muscleText || {}) };
    const diff = {}; for (const [f] of MUSCLE_FIELDS) { const v = String(d[f] || '').trim(); if (v !== MUSCLES_BASE[k][f]) diff[f] = v; }
    if (Object.keys(diff).length) S.muscleText[k] = diff; else delete S.muscleText[k];
    save(); closeModal(); render(); toast(`${d.short} 설명을 저장했어요.`);
  },
  muscleReset() { const k = M.draft.key; S.muscleText = { ...(S.muscleText || {}) }; delete S.muscleText[k]; save(); closeModal(); render(); toast('기본 내용으로 되돌렸어요.'); },
});
const _vMuscles = vMuscles;
vMuscles = function () {
  const h = _vMuscles();
  if (ui.role !== 'admin' || !ui.muscle) return h;
  return h.replace('<section class="card minfo">', `<section class="card minfo"><button class="btn sm editbtn" data-act="muscleEdit" data-k="${ui.muscle}">설명 수정</button>`);
};
