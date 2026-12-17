/* =====================================================================
   빠른 관리
   - 스케줄에서 수업을 누르면 바로: 수업 완료 / 노쇼 / 수업 취소 / 시간 변경 / 일지 / 삭제
   - 노쇼는 1회 차감(수업한 것으로 계산), 취소는 차감 없음, 삭제는 기록 자체를 지움
   - 관리자: 전체 회원 메뉴에 [회원 | 트레이너] 탭, 회원·트레이너 삭제 버튼을 바로 보이게
   ===================================================================== */
STATUS.noshow = '노쇼';
ui.mview = ui.mview || 'members';
const COUNTED = s => s.status === 'done' || s.status === 'noshow'; // 횟수가 차감되는 수업

// 노쇼도 1회 차감
used = m => m.usedBefore + S.sessions.filter(s => s.memberId === m.id && COUNTED(s)).length;
// 수업 매출·정산도 노쇼를 수업 1회로 계산
lessonRevenue = function (ym, trainerId) {
  let amount = 0, count = 0, unpriced = 0, noshow = 0;
  for (const m of S.members) {
    const q = priceQueue(m);
    S.sessions.filter(s => s.memberId === m.id && COUNTED(s)).sort(bySched).forEach((s, k) => {
      if (!s.date.startsWith(ym) || (trainerId && s.trainerId !== trainerId)) return;
      const price = q[m.usedBefore + k];
      count++; if (s.status === 'noshow') noshow++;
      if (price == null) unpriced++; else amount += price;
    });
  }
  return { amount, count, unpriced, noshow };
};

/* ---------- 수업 빠른 처리 시트 ---------- */
const _openSession = ACT.openSession;
ACT.openSession = function (el) {
  if (ui.role === 'member' || el.dataset.edit) return _openSession(el);
  openModal('sessAct', { id: el.dataset.id, ask: '' });
};
Object.assign(MODALS, {
  sessAct() {
    const d = M.draft, s = S.sessions.find(x => x.id === d.id);
    if (!s) return shell('수업', '수업을 찾을 수 없어요', '', '<p class="muted">이미 삭제된 수업이에요.</p>', '<button class="btn" data-act="closeModal">닫기</button>');
    const m = MB(s.memberId), st = s.status;
    const b = (act, v, label, sub, cls = '') => `<button class="qa ${cls}" data-act="${act}" data-v="${v || ''}" data-id="${s.id}"><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
    let grid = '';
    if (st === 'planned') grid = b('quickStatus', 'done', '수업 완료', '1회 차감', 'ok') + b('openLog', '', s.log.length ? '일지 보기·수정' : '일지 미리 쓰기', s.log.length ? `${s.log.length}개 운동 작성됨 · 차감 없음` : '저장해도 차감 안 돼요') + b('quickStatus', 'noshow', '노쇼', '1회 차감', 'warn') + b('quickStatus', 'canceled', '수업 취소', '차감 없음') + b('openLog', 'time', '시간 변경', '날짜·시간 바꾸기');
    else if (st === 'done') grid = b('openLog', '', '일지 보기·수정', `${s.log.length}개 운동`) + b('quickStatus', 'planned', '완료 취소', '예정으로 · 횟수 복구') + b('quickStatus', 'noshow', '노쇼로 바꾸기', '1회 차감 유지', 'warn') + b('openLog', 'time', '시간 변경', '잘못 적은 날짜·시간 고치기');
    else grid = b('quickStatus', 'planned', '예정으로 되돌리기', st === 'noshow' ? '횟수 복구' : '다시 수업 잡힘') + (st === 'noshow' ? b('quickStatus', 'canceled', '취소로 바꾸기', '횟수 복구') : b('quickStatus', 'noshow', '노쇼로 바꾸기', '1회 차감', 'warn')) + b('openLog', 'time', '시간 변경', '날짜·시간 바꾸기');
    grid += `<button class="qa" data-act="openMember" data-id="${m.id}"><b>회원 정보</b><small>${esc(m.name)} 회원 상세</small></button>`;
    const del = d.ask === 'del'
      ? `<div class="delask"><p><b>이 수업을 삭제할까요?</b> 일지 기록도 함께 지워지고 되돌릴 수 없어요.${COUNTED(s) ? ' 차감된 1회는 돌아와요.' : ''}</p><div class="askrow"><button class="btn" data-act="sessDelAsk" data-v="">아니요</button><button class="btn danger" data-act="sessDel" data-id="${s.id}">삭제</button></div></div>`
      : `<button class="btn danger block" data-act="sessDelAsk" data-v="del">수업 삭제</button>`;
    return shell('수업', `${esc(m.name)} 회원`, `${fmtDT(s.date, s.time)} · ${esc(T(s.trainerId).name)} 트레이너`,
      `<div class="qhead"><span class="pill ${st}">${STATUS[st]}</span><span class="muted small">잔여 ${remain(m)}회 / 총 ${m.total}회</span></div>
       <div class="qgrid">${grid}</div>${del}`, '');
  },
});
Object.assign(ACT, {
  quickStatus(el) {
    const s = S.sessions.find(x => x.id === el.dataset.id), m = MB(s.memberId), v = el.dataset.v;
    s.status = v; save(); closeModal(); render();
    toast({ done: `수업 완료 · ${m.name} 회원 잔여 ${remain(m)}회`, noshow: `노쇼 처리 · 1회 차감돼서 잔여 ${remain(m)}회`, canceled: '수업을 취소했어요. 횟수는 차감되지 않아요.', planned: `예정으로 되돌렸어요 · 잔여 ${remain(m)}회` }[v]);
  },
  openLog(el) { const id = el.dataset.id, t = el.dataset.v === 'time'; closeModal(); _openSession({ dataset: { id, edit: '1' } }); if (t) setTimeout(() => { const x = $('#sd'); if (x) { x.scrollIntoView({ block: 'center' }); x.classList.add('flash'); x.focus(); } }, 60); },
  sessDelAsk(el) { M.draft.ask = el.dataset.v; renderModal(); },
  sessDel(el) {
    const s = S.sessions.find(x => x.id === el.dataset.id), m = MB(s.memberId);
    S.sessions = S.sessions.filter(x => x.id !== s.id); save(); closeModal(); render();
    toast(`${m.name} 회원 ${fmtDT(s.date, s.time)} 수업을 삭제했어요.`);
  },
});

/* ---------- 회원 상세: 관리 버튼을 바로 보이게 ---------- */
patchMember = function (h, m) {
  const extra = m.archived ? '<span class="pill">이용 종료</span>' : '';
  const btns = ui.role === 'admin'
    ? `<div class="mgmtrow"><button class="btn sm" data-act="memberEdit" data-mid="${m.id}">정보 수정</button><button class="btn sm" data-act="transfer" data-mid="${m.id}">담당 변경</button><button class="btn sm" data-act="archive" data-mid="${m.id}">${m.archived ? '이용 재개' : '이용 종료'}</button><button class="btn sm danger" data-act="delMember" data-mid="${m.id}">회원 삭제</button></div>`
    : `<div class="mgmtrow"><button class="btn sm" data-act="memberEdit" data-mid="${m.id}">정보 수정</button><button class="btn sm" data-act="archive" data-mid="${m.id}">${m.archived ? '이용 재개' : '이용 종료'}</button></div>`;
  return h.replace('<button class="btn" data-act="renew"', `<button class="btn" data-act="renew"`)
    .replace(/(<div class="pf-actions">[\s\S]*?)<\/div>\s*<\/section>/, `$1${btns}</div>\n </section>`)
    .replace('</h1><p class="muted">', `</h1>${extra}<p class="muted">`);
};

/* ---------- 전체 회원: [회원 | 트레이너] ---------- */
const _vMembers2 = VIEWS.members;
VIEWS.members = function () {
  if (ui.role !== 'admin') return _vMembers2();
  const tabs = `<div class="tabs" role="tablist">${[['members', `회원 ${S.members.filter(m => !m.archived).length}`], ['trainers', `트레이너 ${activeTrainers().length}`]].map(([k, l]) => `<button role="tab" aria-selected="${ui.mview === k}" class="${ui.mview === k ? 'on' : ''}" data-act="mview" data-v="${k}">${l}</button>`).join('')}</div>`;
  if (ui.mview !== 'trainers') return tabs + _vMembers2();
  return `${tabs}<div class="pagehead"><div><h1>트레이너</h1><p class="muted">트레이너 추가·퇴사·삭제를 여기서 해요</p></div><button class="btn primary" data-act="newTrainer">+ 트레이너 추가</button></div>${trainerAccounts()}`;
};
ACT.mview = el => { ui.mview = el.dataset.v; render(); };
const _nav2 = ACT.nav;
ACT.nav = function (el) { if (el.dataset.v === 'members' && ui.view !== 'member') ui.mview = 'members'; return _nav2(el); };

// 트레이너 목록: 퇴사 처리 + 삭제 버튼, 삭제된 트레이너는 숨김
trainerAccounts = function () {
  const act = activeTrainers(), left = S.trainers.filter(t => t.left && !t.deleted);
  const row = t => { const n = S.members.filter(m => m.trainerId === t.id).length;
    return `<div class="alert"><span class="avatar">${esc((t.name || '?')[0])}</span><div><b>${esc(t.name)}</b><small>${esc(t.spec || '')} · 담당 회원 ${n}명</small></div>
     ${t.joined === false ? `<span class="pill warn">가입 대기</span><span class="code">${esc(t.code || '')}</span><button class="btn sm ghost" data-act="copyCode" data-code="${esc(t.code || '')}">복사</button>` : `<span class="pill done">${LIVE ? '가입 완료' : '체험'}</span>`}
     <button class="btn sm" data-act="trainerOut" data-id="${t.id}">퇴사 처리</button><button class="btn sm danger" data-act="trainerDel" data-id="${t.id}">삭제</button></div>`; };
  return `<section class="card"><div class="sechead"><h2>트레이너 계정</h2><button class="btn sm primary" data-act="newTrainer">+ 트레이너 추가</button></div>
   ${act.length ? act.map(row).join('') : '<p class="empty">아직 트레이너가 없어요. 트레이너를 추가하면 초대 코드가 생겨요.</p>'}
   ${left.length ? `<details class="mgmt"><summary>퇴사한 트레이너 ${left.length}명</summary>${left.map(t => `<div class="alert"><span class="avatar">${esc((t.name || '?')[0])}</span><div><b>${esc(t.name)}</b><small>퇴사 ${t.leftAt ? fmtYMD(t.leftAt) : ''} · 지난 기록과 매출은 그대로 남아 있어요</small></div><button class="btn sm ghost" data-act="restoreTrainer" data-id="${t.id}">복귀</button><button class="btn sm danger" data-act="trainerDel" data-id="${t.id}">삭제</button></div>`).join('')}</details>` : ''}
  </section>`;
};
Object.assign(MODALS, {
  trainerDel() {
    const d = M.draft, t = T(d.trainerId), ms = S.members.filter(m => m.trainerId === t.id), others = activeTrainers().filter(x => x.id !== t.id);
    return shell('트레이너 관리', `${esc(t.name)} 트레이너를 삭제할까요?`, '목록에서 완전히 사라져요',
      `<p>이 트레이너 계정은 로그인해도 아무것도 볼 수 없게 되고, 트레이너 목록에서도 사라져요. 지난 수업·결제·정산 기록에는 이름이 그대로 남아요.</p>
       ${ms.length ? (others.length ? fld(`담당 회원 ${ms.length}명을 넘겨받을 트레이너`, `<select id="tdt" data-bind="to">${others.map(x => `<option value="${x.id}" ${x.id === d.to ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>`)
         : '<p class="authmsg">담당 회원을 넘겨받을 다른 트레이너가 없어요. 먼저 트레이너를 추가하거나 회원을 삭제해 주세요.</p>') : ''}
       ${fld(`확인을 위해 트레이너 이름(${esc(t.name)})을 입력해 주세요`, `<input type="text" id="tdn" ${bind('confirm', d.confirm)}>`)}`,
      `<button class="btn" data-act="closeModal">취소</button>${ms.length && !others.length ? '' : '<button class="btn danger" data-act="doTrainerDel">삭제</button>'}`);
  },
});
Object.assign(ACT, {
  trainerDel(el) { const o = activeTrainers().filter(t => t.id !== el.dataset.id); openModal('trainerDel', { trainerId: el.dataset.id, to: o[0]?.id || '', confirm: '' }); },
  async doTrainerDel() {
    const d = M.draft, t = T(d.trainerId);
    if ((d.confirm || '').trim() !== t.name) { toast('트레이너 이름이 맞지 않아요.'); return; }
    const ms = S.members.filter(m => m.trainerId === t.id);
    if (ms.length && !d.to) { toast('담당 회원을 넘겨받을 트레이너를 골라 주세요.'); return; }
    if (LIVE && !t.left) { const { data, error } = await sb.rpc('deactivate_trainer', { p_tid: t.id }); if (error || data !== 'ok') { toast(`삭제하지 못했어요. (${error?.message || data})`); return; } }
    ms.forEach(m => { m.trainerId = d.to; S.sessions.filter(s => s.memberId === m.id && s.status === 'planned' && s.date >= TODAY_ISO).forEach(s => { s.trainerId = d.to; }); });
    const hasHistory = S.sessions.some(s => s.trainerId === t.id) || (S.payments || []).some(p => p.trainerId === t.id) || (S.settlements || []).some(x => x.trainerId === t.id);
    if (hasHistory) { t.left = true; t.deleted = true; t.leftAt = t.leftAt || TODAY_ISO; delete t.code; t.joined = true; }
    else { S.trainers = S.trainers.filter(x => x.id !== t.id); if (S.trainerPay) delete S.trainerPay[t.id]; }
    save(); closeModal(); render();
    toast(`${t.name} 트레이너를 삭제했어요.${ms.length ? ` 회원 ${ms.length}명은 ${T(d.to).name} 트레이너에게 넘어갔어요.` : ''}`);
  },
});

/* ---------- 수업 잡기: 회원 이름을 치면 바로 목록이 뜨는 검색 ---------- */
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const choOf = t => [...String(t)].map(ch => { const c = ch.charCodeAt(0) - 0xAC00; return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : ch; }).join('');
const memMatch = (m, q) => { q = q.replace(/\s/g, ''); if (!q) return true; const n = m.name.replace(/\s/g, ''); return n.includes(q) || (/^[ㄱ-ㅎ]+$/.test(q) && choOf(n).includes(q)) || (m.phone || '').replace(/\D/g, '').endsWith(q); };
function memSugHtml(q) {
  const ms = scopeMembers().filter(m => !m.archived && memMatch(m, q));
  if (!ms.length) return `<p class="empty sm" style="padding:10px 12px">'${esc(q)}' 회원을 찾을 수 없어요.</p>`;
  return ms.slice(0, 50).map(m => `<button type="button" class="sugi ${m.id === M?.draft?.memberId ? 'on' : ''}" data-act="pickMem" data-id="${m.id}"><b>${esc(m.name)}</b><span>잔여 ${remain(m)}회${ui.role === 'admin' ? ' · ' + esc(T(m.trainerId).name) + ' 트레이너' : ''}${upcoming(m.id)[0] ? ' · 다음 수업 ' + fmtDT(upcoming(m.id)[0].date, upcoming(m.id)[0].time) : ''}</span></button>`).join('');
}
const _newSessModal = MODALS.newSession;
MODALS.newSession = function () {
  const d = M.draft, m = d.memberId && S.members.find(x => x.id === d.memberId);
  const combo = `<div class="field">회원<div class="combo memcombo"><input type="search" id="nsmq" autocomplete="off" enterkeyhint="done" placeholder="회원 이름 검색 (초성도 돼요 · 예: ㅈㅎㄴ)" value="${m ? esc(m.name) : ''}" aria-label="회원 이름 검색" role="combobox" aria-controls="memsug"><div id="memsug" class="sug" role="listbox" hidden></div></div>
    <span class="memsel muted small" id="memsel">${m ? `선택: <b>${esc(m.name)}</b> · 잔여 ${remain(m)}회${ui.role === 'admin' ? ' · ' + esc(T(m.trainerId).name) + ' 트레이너' : ''}` : '회원을 골라 주세요'}</span></div>`;
  return _newSessModal().replace(/<label class="field">회원<select id="nsm"[\s\S]*?<\/select><\/label>/, combo);
};
function showMemSug(inp, all) { const b = $('#memsug'); if (!b) return; b.innerHTML = memSugHtml(all ? '' : inp.value.trim()); b.hidden = false; inp.setAttribute('aria-expanded', 'true'); }
function hideMemSug() { const b = $('#memsug'); if (b) b.hidden = true; $('#nsmq')?.setAttribute('aria-expanded', 'false'); }
ACT.pickMem = function (el) {
  const m = MB(el.dataset.id); if (!m || !M) return;
  M.draft.memberId = m.id; const inp = $('#nsmq'); if (inp) { inp.value = m.name; inp.blur(); }
  const s = $('#memsel'); if (s) s.innerHTML = `선택: <b>${esc(m.name)}</b> · 잔여 ${remain(m)}회${ui.role === 'admin' ? ' · ' + esc(T(m.trainerId).name) + ' 트레이너' : ''}`;
  hideMemSug();
};
document.addEventListener('input', e => { if (e.target.id === 'nsmq') showMemSug(e.target); });
document.addEventListener('focusin', e => { if (e.target.id === 'nsmq') { e.target.select(); showMemSug(e.target, true); } });
document.addEventListener('click', e => { if (!e.target.closest('.memcombo')) { const b = $('#memsug'); if (b && !b.hidden) { hideMemSug(); const m = M?.draft?.memberId && MB(M.draft.memberId), i = $('#nsmq'); if (i && m) i.value = m.name; } } }, true);
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nsmq' && !e.isComposing) { e.preventDefault(); const f = $('#memsug .sugi'); if (f) ACT.pickMem(f); } });


/* ---------- 회원 정보 수정 (이름·연락처·목표·만료일·총 횟수) ---------- */
MODALS.memberEdit = function () {
  const d = M.draft, m = MB(d.memberId), u = used(m);
  return shell('회원', `${esc(m.name)} 회원 정보 수정`, '잘못 적은 내용을 고칠 수 있어요', `
    <div class="grid2">${fld('이름', `<input type="text" id="men" ${bind('name', d.name)}>`)}${fld('연락처 뒤 4자리', `<input id="mep" inputmode="numeric" maxlength="4" ${bind('phone', d.phone)}>`)}</div>
    <div class="grid2">${fld('운동 목표', `<select id="meg" data-bind="goal">${[...new Set([d.goal, ...GOALS])].map(g => `<option ${g === d.goal ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>`)}${fld('이용 만료일', `<input type="date" id="mee" ${bind('expire', d.expire)}>`)}</div>
    ${fld('총 PT 횟수', `<input id="met" inputmode="numeric" ${bind('total', d.total)}>`)}
    <p class="muted small">지금까지 ${u}회 진행했어요. 총 횟수는 ${u}회보다 적게 할 수 없어요. 총 횟수를 바꿔도 결제(매출) 기록은 바뀌지 않아요 — 결제가 잘못됐다면 결제 탭에서 고쳐 주세요.</p>`,
    '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="saveMemberEdit">저장</button>');
};
Object.assign(ACT, {
  memberEdit(el) {
    const m = MB(el.dataset.mid); if (!m) return;
    openModal('memberEdit', { memberId: m.id, name: m.name, phone: String(m.phone || '').replace(/\D/g, '').slice(-4), goal: m.goal || GOALS[0], expire: m.expire || '', total: String(m.total) });
  },
  saveMemberEdit() {
    const d = M.draft, m = MB(d.memberId); if (!m) return;
    const name = (d.name || '').trim(), total = parseInt(d.total, 10), u = used(m);
    if (!name) { toast('이름을 입력해 주세요.'); return; }
    if (!d.expire) { toast('이용 만료일을 입력해 주세요.'); return; }
    if (!(total > 0)) { toast('총 PT 횟수를 숫자로 입력해 주세요.'); return; }
    if (total < u) { toast(`이미 ${u}회 진행해서 총 횟수를 ${u}회보다 적게 할 수 없어요.`); return; }
    const ph = String(d.phone || '').replace(/\D/g, '');
    m.name = name; m.goal = d.goal; m.expire = d.expire; m.total = total;
    if (ph) m.phone = `010-****-${ph.padStart(4, '0').slice(-4)}`;
    save(); closeModal(); render(); toast(`${name} 회원 정보를 고쳤어요.`);
  },
});
