/* =====================================================================
   매출 (결제 기록, 매출 화면, 회원·트레이너 관리)
   - 결제는 PT 등록/추가 등록 화면에서 함께 입력 → 트레이너 입력은 '확인 대기', 관리자가 확인
   - 결제 매출: 그달 실제로 받은 돈(확인된 결제) / 수업 매출: 그달 진행한 수업 × 회당 단가
   - 회원에게는 금액이 보이지 않아요 (서버에서도 막음)
   ===================================================================== */
const won = n => `${Math.round(num(n)).toLocaleString('ko-KR')}원`;
const man = n => { const v = num(n) / 10000; return v >= 100 ? `${Math.round(v).toLocaleString('ko-KR')}만` : `${(Math.round(v * 10) / 10).toLocaleString('ko-KR')}만`; };
const vatSplit = a => { const supply = Math.round(num(a) / 1.1); return { supply, vat: num(a) - supply }; };
const digits = v => num(String(v ?? '').replace(/[^\d]/g, ''));
const ymOf = d => d.slice(0, 7);
const addMonth = (ym, k) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + k, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const ymLabel = ym => { const [y, m] = ym.split('-').map(Number); return `${y}년 ${m}월`; };
const METHODS = ['카드', '현금', '계좌이체'];
const activeTrainers = () => S.trainers.filter(t => !t.left);
const isStaff = () => ui.role === 'admin' || ui.role === 'trainer';
ui.sm = ui.sm || TODAY_ISO.slice(0, 7);
ui.stf = ui.stf || 'all';
ui.showArch = false;

/* ---------- 계산 ---------- */
function payOf(memberId) { return (S.payments || []).filter(p => p.memberId === memberId).sort((a, b) => (a.date + a.id).localeCompare(b.date + b.id)); }
// 회원의 수업 1회마다 단가를 순서대로 배정 (먼저 결제한 것부터 소진)
function priceQueue(m) {
  const ps = payOf(m.id), paid = ps.reduce((a, p) => a + num(p.count), 0);
  const q = Array(Math.max(0, m.total - paid)).fill(null); // 결제 기록이 없는 기존 횟수
  for (const p of ps) for (let i = 0; i < num(p.count); i++) q.push(num(p.count) ? num(p.amount) / num(p.count) : 0);
  return q;
}
function lessonRevenue(ym, trainerId) {
  let amount = 0, count = 0, unpriced = 0;
  for (const m of S.members) {
    const q = priceQueue(m);
    const done = S.sessions.filter(s => s.memberId === m.id && s.status === 'done').sort(bySched);
    done.forEach((s, k) => {
      if (!s.date.startsWith(ym) || (trainerId && s.trainerId !== trainerId)) return;
      const price = q[m.usedBefore + k];
      count++;
      if (price == null) unpriced++; else amount += price;
    });
  }
  return { amount, count, unpriced };
}
function unspentValue(trainerId) {
  let v = 0;
  for (const m of S.members) {
    if (trainerId && m.trainerId !== trainerId) continue;
    const q = priceQueue(m);
    for (let i = used(m); i < q.length; i++) v += q[i] || 0;
  }
  return v;
}
function monthPays(ym, trainerId) { return (S.payments || []).filter(p => p.date.startsWith(ym) && (!trainerId || p.trainerId === trainerId)); }
function paySum(list) { return list.reduce((a, p) => a + num(p.amount), 0); }
function salesScopeTrainer() { return ui.role === 'trainer' ? ME_T : (ui.stf === 'all' ? '' : ui.stf); }

/* ---------- 결제 입력 폼 (회원 등록 · PT 추가 등록에서 함께 사용) ---------- */
function payDefaults(memberId) {
  const last = memberId ? payOf(memberId).slice(-1)[0] : null;
  return { count: last ? String(last.count) : '20', mode: 'total', unit: last ? String(Math.round(last.amount / last.count)) : '', total: '', discount: '', date: TODAY_ISO, method: '카드', memo: '' };
}
function payCalc(p) {
  const c = digits(p.count);
  const amount = p.mode === 'unit' ? Math.max(0, c * digits(p.unit) - digits(p.discount)) : digits(p.total);
  const unit = c ? amount / c : 0;
  return { count: c, amount, unit, ...vatSplit(amount) };
}
function payCalcHtml(p) {
  const r = payCalc(p);
  return r.amount
    ? `<b class="num">${won(r.amount)}</b><span class="muted small num">공급가 ${won(r.supply)} · 부가세 ${won(r.vat)} · 회당 ${won(r.unit)}</span>`
    : '<span class="muted small">금액을 입력하면 공급가·부가세가 자동으로 계산돼요.</span>';
}
function updatePayCalc() { const el = $('#payCalc'); if (el && M?.draft?.pay) el.innerHTML = payCalcHtml(M.draft.pay); }
const money = (id, path, v, ph = '') => `<input id="${id}" inputmode="numeric" class="num" placeholder="${ph}" ${bind(path, v ? digits(v).toLocaleString('ko-KR') : '')} data-money="1">`;
function payForm(p) {
  return `<fieldset class="payf"><legend>결제 정보 <span class="muted small">· 트레이너·관리자만 볼 수 있어요</span></legend>
   <div class="field">횟수<div class="cntchips">${[10, 20, 30, 50].map(n => `<button class="chip ${digits(p.count) === n ? 'on' : ''}" data-act="payCount" data-v="${n}">${n}회</button>`).join('')}<input id="pyc" inputmode="numeric" class="num cntin" placeholder="직접" aria-label="횟수 직접 입력" ${bind('pay.count', p.count)}></div></div>
   <div class="seg">${[['total', '총액으로 입력'], ['unit', '회당 단가로 입력']].map(([k, l]) => `<button class="${p.mode === k ? 'on' : ''}" data-act="payMode" data-v="${k}">${l}</button>`).join('')}</div>
   ${p.mode === 'total' ? fld('받은 금액 (부가세 포함)', money('pyt', 'pay.total', p.total, '예) 1,320,000'))
    : `<div class="grid2">${fld('회당 단가', money('pyu', 'pay.unit', p.unit, '예) 66,000'))}${fld('할인 금액', money('pyd', 'pay.discount', p.discount, '0'))}</div>`}
   <div class="paycalc" id="payCalc" aria-live="polite">${payCalcHtml(p)}</div>
   <div class="grid2">${fld('결제일', `<input type="date" id="pydt" ${bind('pay.date', p.date)}>`)}<div class="field">결제 수단<div class="cntchips">${METHODS.map(x => `<button class="chip ${p.method === x ? 'on' : ''}" data-act="payMethod" data-v="${x}">${x}</button>`).join('')}</div></div></div>
   ${fld('메모', `<input type="text" id="pym" ${bind('pay.memo', p.memo)} placeholder="예) 3개월 할부, 지인 할인">`)}
   ${ui.role === 'trainer' ? '<p class="muted small">저장하면 관리자 확인 대기로 들어가요. 관리자가 확인하면 확정 매출이 돼요.</p>' : ''}
  </fieldset>`;
}
function makePayment(memberId, trainerId, memberName, pay, kind) {
  const r = payCalc(pay);
  return { id: uid('y'), memberId, trainerId, memberName, kind, date: pay.date || TODAY_ISO, count: r.count, amount: r.amount,
    unit: Math.round(r.unit), discount: pay.mode === 'unit' ? digits(pay.discount) : 0, method: pay.method, memo: (pay.memo || '').trim(),
    status: ui.role === 'admin' ? 'confirmed' : 'pending', by: ui.role === 'admin' ? '관리자' : (T(ME_T)?.name || '') };
}
function payValid(pay) {
  const r = payCalc(pay);
  if (!r.count) { toast('PT 횟수를 입력해 주세요.'); return false; }
  if (!pay.date) { toast('결제일을 입력해 주세요.'); return false; }
  return true;
}

/* ---------- 모달 ---------- */
Object.assign(MODALS, {
  newMember() {
    const d = M.draft, ts = activeTrainers();
    return shell('회원', '새 회원 등록', '', `<div class="grid2">${fld('이름', `<input type="text" id="nmn" ${bind('name', d.name)}>`)}${fld('연락처 뒤 4자리', `<input id="nmp" inputmode="numeric" maxlength="4" ${bind('phone', d.phone)}>`)}</div>
      <div class="grid2">${fld('운동 목표', `<select id="nmg" data-bind="goal">${GOALS.map(g => `<option ${g === d.goal ? 'selected' : ''}>${g}</option>`).join('')}</select>`)}${ui.role === 'admin' ? fld('담당 트레이너', `<select id="nmt" data-bind="trainerId">${ts.map(t => `<option value="${t.id}" ${t.id === d.trainerId ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>`) : fld('담당 트레이너', `<input type="text" value="${esc(T(ME_T).name)}" disabled>`)}</div>
      ${fld('이용 만료일', `<input type="date" id="nme" ${bind('expire', d.expire)}>`)}
      ${payForm(d.pay)}`, '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="saveMember">등록</button>');
  },
  renew() {
    const d = M.draft, m = MB(d.memberId);
    return shell('이용권', `${esc(m.name)} 회원 PT 추가 등록`, `현재 잔여 ${remain(m)}회 · 만료 ${fmtYMD(m.expire)}`,
      `${fld('새 만료일', `<input type="date" id="rne" ${bind('expire', d.expire)}>`)}${payForm(d.pay)}`,
      '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="saveRenew">등록</button>');
  },
  transfer() {
    const d = M.draft, m = MB(d.memberId);
    return shell('회원 관리', `${esc(m.name)} 회원 담당 변경`, `지금 담당: ${esc(T(m.trainerId).name)} 트레이너`,
      `${fld('새 담당 트레이너', `<select id="trf" data-bind="to">${activeTrainers().filter(t => t.id !== m.trainerId).map(t => `<option value="${t.id}" ${t.id === d.to ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>`)}
       <p class="muted small">앞으로 예정된 수업도 새 트레이너에게 넘어가요. 지난 수업과 결제(매출) 기록은 원래 트레이너 것으로 남아요.</p>`,
      '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="saveTransfer">변경</button>');
  },
  delMember() {
    const m = MB(M.draft.memberId);
    return shell('회원 관리', `${esc(m.name)} 회원을 삭제할까요?`, '되돌릴 수 없어요',
      `<p>수업 일지, 식단, 인바디, 사진, 숙제가 <b>모두 지워져요.</b> 결제(매출) 기록은 이름만 남기고 유지돼요.</p>
       <p class="muted small">기록을 남겨 두려면 삭제 대신 <b>이용 종료</b>를 쓰세요. 회원 목록에서 숨겨지고 나중에 다시 살릴 수 있어요.</p>
       ${fld(`확인을 위해 회원 이름(${esc(m.name)})을 입력해 주세요`, `<input type="text" id="dmn" ${bind('confirm', M.draft.confirm)}>`)}`,
      '<button class="btn" data-act="closeModal">취소</button><button class="btn danger" data-act="doDelMember">완전 삭제</button>');
  },
  trainerOut() {
    const d = M.draft, t = T(d.trainerId), ms = S.members.filter(m => m.trainerId === t.id);
    const others = activeTrainers().filter(x => x.id !== t.id);
    return shell('트레이너 관리', `${esc(t.name)} 트레이너 퇴사 처리`, '',
      `<p>퇴사 처리하면 이 트레이너 계정은 로그인해도 아무것도 볼 수 없어요. 초대 코드도 사용할 수 없게 돼요.</p>
       ${ms.length ? (others.length ? fld(`담당 회원 ${ms.length}명을 넘겨받을 트레이너`, `<select id="tot" data-bind="to">${others.map(x => `<option value="${x.id}" ${x.id === d.to ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>`)
         : '<p class="authmsg">담당 회원을 넘겨받을 다른 트레이너가 없어요. 먼저 트레이너를 추가해 주세요.</p>') : '<p class="muted small">담당 회원이 없어요.</p>'}
       <p class="muted small">지난 수업과 결제(매출) 기록은 그대로 남아 매출 화면에서 계속 볼 수 있어요.</p>`,
      `<button class="btn" data-act="closeModal">취소</button>${ms.length && !others.length ? '' : '<button class="btn danger" data-act="doTrainerOut">퇴사 처리</button>'}`);
  },
});

/* ---------- 동작 ---------- */
function setPayField(k, v) { M.draft.pay[k] = v; renderModal(); }
Object.assign(ACT, {
  payCount(el) { setPayField('count', el.dataset.v); },
  payMode(el) { setPayField('mode', el.dataset.v); },
  payMethod(el) { setPayField('method', el.dataset.v); },
  newMember() {
    const ts = activeTrainers(); if (!ts.length) { toast('먼저 대시보드에서 트레이너를 추가해 주세요.'); return; }
    openModal('newMember', { name: '', phone: '', goal: GOALS[0], trainerId: ui.role === 'admin' ? (ui.tf !== 'all' && ts.some(t => t.id === ui.tf) ? ui.tf : ts[0].id) : ME_T, expire: iso(addDays(TODAY, 120)), pay: payDefaults() });
  },
  saveMember() {
    const d = M.draft; if (!d.name.trim()) { toast('이름을 입력해 주세요.'); return; }
    if (!payValid(d.pay)) return;
    const c = payCalc(d.pay).count;
    const m = { id: uid('m'), name: d.name.trim(), trainerId: d.trainerId, goal: d.goal, total: c, usedBefore: 0, expire: d.expire, renewals: 0, phone: `010-****-${(d.phone || '0000').padStart(4, '0').slice(-4)}`, code: inviteCode(), joined: false };
    S.members.push(m); S.payments.push(makePayment(m.id, m.trainerId, m.name, d.pay, 'new'));
    save(); closeModal(); ui.view = 'member'; ui.memberId = m.id; ui.mtab = 'log'; go();
    toast(`${m.name} 회원 등록 완료 · 초대 코드 ${m.code}를 회원에게 알려주세요.`);
  },
  renew(el) { const m = MB(el.dataset.mid); const base = m.expire > TODAY_ISO ? parse(m.expire) : TODAY; openModal('renew', { memberId: m.id, expire: iso(addDays(base, 120)), pay: payDefaults(m.id) }); },
  saveRenew() {
    const d = M.draft, m = MB(d.memberId); if (!payValid(d.pay)) return;
    const c = payCalc(d.pay).count;
    m.total += c; m.renewals++; if (d.expire) m.expire = d.expire;
    S.payments.push(makePayment(m.id, m.trainerId, m.name, d.pay, 'renew'));
    save(); closeModal(); render();
    toast(`${m.name} 회원 ${c}회 추가 등록 · 잔여 ${remain(m)}회${ui.role === 'trainer' ? ' · 결제는 관리자 확인 대기' : ''}`);
  },
  payConfirm(el) {
    const p = S.payments.find(x => x.id === el.dataset.id); if (!p || ui.role !== 'admin') return;
    p.status = 'confirmed'; save(); render(); if (M) renderModal(); toast(`${p.memberName} 회원 결제 ${won(p.amount)}을 확인했어요.`);
  },
  payReject(el) {
    const p = S.payments.find(x => x.id === el.dataset.id); if (!p) return;
    if (p.status === 'confirmed' && ui.role !== 'admin') return;
    const m = MB(p.memberId);
    if (m) { m.total = Math.max(used(m), m.total - num(p.count)); if (p.kind === 'renew') m.renewals = Math.max(0, m.renewals - 1); }
    S.payments = S.payments.filter(x => x.id !== p.id); save(); render(); if (M) renderModal();
    toast(ui.role === 'admin' ? '결제를 반려했어요. 등록한 횟수도 빠졌어요.' : '등록을 취소했어요. 등록한 횟수도 빠졌어요.');
  },
  sm(el) { ui.sm = el.dataset.d === '0' ? TODAY_ISO.slice(0, 7) : addMonth(ui.sm, +el.dataset.d); render(); },
  stf(el) { ui.stf = el.dataset.v; render(); },
  transfer(el) { const m = MB(el.dataset.mid); const o = activeTrainers().filter(t => t.id !== m.trainerId); if (!o.length) { toast('넘겨줄 다른 트레이너가 없어요.'); return; } openModal('transfer', { memberId: m.id, to: o[0].id }); },
  saveTransfer() {
    const d = M.draft, m = MB(d.memberId);
    m.trainerId = d.to;
    S.sessions.filter(s => s.memberId === m.id && s.status === 'planned' && s.date >= TODAY_ISO).forEach(s => { s.trainerId = d.to; });
    save(); closeModal(); render(); toast(`${m.name} 회원 담당을 ${T(d.to).name} 트레이너로 바꿨어요.`);
  },
  archive(el) {
    const m = MB(el.dataset.mid); m.archived = !m.archived; save(); render();
    toast(m.archived ? `${m.name} 회원을 이용 종료했어요. 회원 목록의 '종료 회원'에서 볼 수 있어요.` : `${m.name} 회원을 다시 이용 중으로 바꿨어요.`);
  },
  delMember(el) { openModal('delMember', { memberId: el.dataset.mid, confirm: '' }); },
  doDelMember() {
    const mid = M.draft.memberId, m = MB(mid);
    if ((M.draft.confirm || '').trim() !== m.name) { toast('회원 이름이 맞지 않아요.'); return; }
    for (const cat of Object.values(S.photos[mid] || {})) for (const ph of Object.values(cat || {})) if (ph?.path) removeStored('photos', ph.path);
    delete S.photos[mid];
    for (const k of ['sessions', 'meals', 'personal', 'plans', 'inbody']) S[k] = S[k].filter(x => x.memberId !== mid);
    S.payments.forEach(p => { if (p.memberId === mid) p.memberId = null; });
    S.members = S.members.filter(x => x.id !== mid);
    save(); closeModal(); ui.view = 'members'; ui.memberId = null; go(); toast(`${m.name} 회원을 삭제했어요.`);
  },
  trainerOut(el) { const o = activeTrainers().filter(t => t.id !== el.dataset.id); openModal('trainerOut', { trainerId: el.dataset.id, to: o[0]?.id || '' }); },
  async doTrainerOut() {
    const d = M.draft, t = T(d.trainerId);
    const ms = S.members.filter(m => m.trainerId === t.id);
    if (ms.length && !d.to) { toast('담당 회원을 넘겨받을 트레이너를 골라 주세요.'); return; }
    ms.forEach(m => { m.trainerId = d.to; S.sessions.filter(s => s.memberId === m.id && s.status === 'planned' && s.date >= TODAY_ISO).forEach(s => { s.trainerId = d.to; }); });
    t.left = true; t.leftAt = TODAY_ISO; delete t.code; t.joined = true;
    if (LIVE) { const { data, error } = await sb.rpc('deactivate_trainer', { p_tid: t.id }); if (error || data !== 'ok') { toast(`퇴사 처리를 하지 못했어요. (${error?.message || data})`); return; } }
    save(); closeModal(); render(); toast(`${t.name} 트레이너를 퇴사 처리했어요.${ms.length ? ` 회원 ${ms.length}명은 ${T(d.to).name} 트레이너에게 넘어갔어요.` : ''}`);
  },
  restoreTrainer(el) {
    const t = T(el.dataset.id); t.left = false; delete t.leftAt; t.code = inviteCode(); t.joined = false; save(); render();
    toast(`${t.name} 트레이너를 복귀시켰어요. 새 초대 코드 ${t.code}로 다시 가입해야 해요.`);
  },
  showArch(el) { ui.showArch = el.dataset.v === '1'; render(); },
});

/* ---------- 화면: 매출 ---------- */
function trendSvg(trainerId) {
  const months = [...Array(6)].map((_, i) => addMonth(ui.sm, i - 5));
  const data = months.map(ym => ({ ym, pay: paySum(monthPays(ym, trainerId).filter(p => p.status === 'confirmed')), les: lessonRevenue(ym, trainerId).amount }));
  const max = Math.max(1, ...data.flatMap(d => [d.pay, d.les]));
  const W = 360, H = 190, L = 8, B = 26, Tp = 22, gw = (W - L * 2) / 6, bw = Math.min(18, gw / 3);
  const y = v => Tp + (1 - v / max) * (H - Tp - B);
  return `<svg class="chart trend" viewBox="0 0 ${W} ${H}" role="img" aria-label="최근 6개월 결제 매출과 수업 매출">
    <line x1="${L}" x2="${W - L}" y1="${H - B}" y2="${H - B}" class="axis"/>
    ${data.map((d, i) => { const cx = L + gw * i + gw / 2, on = d.ym === ui.sm; return `
      <rect x="${(cx - bw - 1).toFixed(1)}" y="${y(d.pay).toFixed(1)}" width="${bw}" height="${(H - B - y(d.pay)).toFixed(1)}" rx="3" class="bpay ${on ? 'on' : ''}"><title>${ymLabel(d.ym)} 결제 매출 ${won(d.pay)}</title></rect>
      <rect x="${(cx + 1).toFixed(1)}" y="${y(d.les).toFixed(1)}" width="${bw}" height="${(H - B - y(d.les)).toFixed(1)}" rx="3" class="bles ${on ? 'on' : ''}"><title>${ymLabel(d.ym)} 수업 매출 ${won(d.les)}</title></rect>
      ${d.pay ? `<text x="${(cx - bw / 2 - 1).toFixed(1)}" y="${(y(d.pay) - 4).toFixed(1)}" text-anchor="middle" class="bv">${man(d.pay)}</text>` : ''}
      <text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" class="${on ? 'vl' : ''}">${+d.ym.slice(5)}월</text>`; }).join('')}
  </svg>`;
}
function payRow(p, admin) {
  const st = p.status === 'confirmed' ? '<span class="pill done">확인</span>' : '<span class="pill warn">확인 대기</span>';
  const act = p.status === 'pending' ? (admin ? `<button class="btn sm primary" data-act="payConfirm" data-id="${p.id}">확인</button><button class="btn sm ghost" data-act="payReject" data-id="${p.id}">반려</button>`
    : `<button class="btn sm ghost" data-act="payReject" data-id="${p.id}">등록 취소</button>`) : '';
  const vs = vatSplit(p.amount);
  return `<tr><td class="num">${fmtYMD(p.date)}</td><td>${p.memberId && MB(p.memberId) ? `<button class="lnk" data-act="openMember" data-id="${p.memberId}">${esc(p.memberName)}</button>` : esc(p.memberName || '삭제된 회원')}</td>
    ${admin ? `<td>${esc(T(p.trainerId).name)}</td>` : ''}<td>${p.kind === 'new' ? '신규' : '재등록'}</td><td class="n">${p.count}회</td><td class="n">${won(p.unit)}</td>
    <td class="n"><b>${won(p.amount)}</b></td><td class="n muted">${won(vs.supply)}</td><td class="n muted">${won(vs.vat)}</td><td>${esc(p.method)}</td><td>${st}</td><td class="acts">${act}</td></tr>
    ${p.memo ? `<tr class="memo-row"><td></td><td colspan="${admin ? 11 : 10}" class="muted small">메모: ${esc(p.memo)}</td></tr>` : ''}`;
}
function payTable(list, admin) {
  if (!list.length) return '<p class="empty">이 달에는 결제 기록이 없어요.</p>';
  return `<div class="tblwrap"><table class="paytbl"><thead><tr><th>결제일</th><th>회원</th>${admin ? '<th>트레이너</th>' : ''}<th>구분</th><th class="n">횟수</th><th class="n">회당</th><th class="n">결제 금액</th><th class="n">공급가</th><th class="n">부가세</th><th>수단</th><th>상태</th><th></th></tr></thead>
   <tbody>${list.map(p => payRow(p, admin)).join('')}</tbody></table></div>`;
}
function vSales() {
  const admin = ui.role === 'admin', tid = salesScopeTrainer(), ym = ui.sm;
  const pays = monthPays(ym, tid).sort((a, b) => b.date.localeCompare(a.date));
  const conf = pays.filter(p => p.status === 'confirmed'), pend = (S.payments || []).filter(p => p.status === 'pending' && (!tid || p.trainerId === tid));
  const cSum = paySum(conf), cv = vatSplit(cSum), les = lessonRevenue(ym, tid);
  const prev = addMonth(ym, -1), pSum = paySum(monthPays(prev, tid).filter(p => p.status === 'confirmed'));
  const diff = pSum ? Math.round((cSum - pSum) / pSum * 100) : null;
  const trs = S.trainers.filter(t => !t.left || monthPays(ym, t.id).length || lessonRevenue(ym, t.id).count);
  const rows = trs.map(t => { const ps = monthPays(ym, t.id), c = ps.filter(p => p.status === 'confirmed'), s = paySum(c), l = lessonRevenue(ym, t.id);
    return { t, pay: s, ...vatSplit(s), n: c.length, nNew: c.filter(p => p.kind === 'new').length, nRe: c.filter(p => p.kind === 'renew').length, pend: ps.filter(p => p.status === 'pending').length, les: l.amount, lesN: l.count }; });
  return `
  <div class="pagehead"><div><h1>${admin ? '매출' : '내 매출'}</h1><p class="muted">${admin ? '트레이너가 등록한 결제는 관리자가 확인해야 확정 매출에 들어가요' : '내가 등록한 결제와 진행한 수업 기준이에요. 금액은 회원에게 보이지 않아요'}</p></div></div>
  <div class="weeknav"><button class="btn icon" data-act="sm" data-d="-1" aria-label="이전 달">‹</button><b class="num">${ymLabel(ym)}</b><button class="btn icon" data-act="sm" data-d="1" aria-label="다음 달">›</button>${ym !== TODAY_ISO.slice(0, 7) ? '<button class="btn sm ghost" data-act="sm" data-d="0">이번 달로</button>' : ''}</div>
  ${admin ? `<div class="chips">${[['all', '전체'], ...S.trainers.filter(t => !t.left).map(t => [t.id, t.name])].map(([k, l]) => `<button class="chip ${ui.stf === k ? 'on' : ''}" data-act="stf" data-v="${k}">${esc(l)}</button>`).join('')}</div>` : ''}
  <div class="kpis">
   <div class="card kpi"><span class="lbl">결제 매출 (확정)</span><span class="val num">${man(cSum)}<small>원</small></span><span class="sub num">공급가 ${won(cv.supply)} · 부가세 ${won(cv.vat)}</span><span class="sub">${diff === null ? '지난달 기록 없음' : `지난달보다 ${diff >= 0 ? '+' : ''}${diff}%`}</span></div>
   <div class="card kpi"><span class="lbl">수업 매출</span><span class="val num">${man(les.amount)}<small>원</small></span><span class="sub num">완료 수업 ${les.count}회${les.unpriced ? ` · 단가 없는 수업 ${les.unpriced}회 제외` : ''}</span></div>
   <div class="card kpi ${pend.length ? 'attn' : ''}"><span class="lbl">확인 대기</span><span class="val num">${pend.length}<small>건</small></span><span class="sub num">${won(paySum(pend))}</span></div>
   <div class="card kpi"><span class="lbl">남은 수업 금액</span><span class="val num">${man(unspentValue(tid))}<small>원</small></span><span class="sub">결제했지만 아직 진행 안 한 수업</span></div>
  </div>
  ${pend.length ? `<section class="card"><div class="sechead"><h2>확인 대기 결제</h2><span class="muted small">${admin ? '확인하면 확정 매출에 들어가요. 반려하면 등록한 횟수도 빠져요' : '관리자가 확인하면 확정돼요'}</span></div>${payTable(pend, admin)}</section>` : ''}
  <div class="stack">
   <section class="card"><div class="sechead"><h2>최근 6개월</h2><div class="legend"><span style="--c:var(--accent)">결제 매출</span><span style="--c:var(--muscle)">수업 매출</span></div></div>${trendSvg(tid)}</section>
   ${admin ? `<section class="card"><h2>${+ym.slice(5)}월 트레이너별</h2><div class="tblwrap"><table><thead><tr><th>트레이너</th><th class="n">결제 매출</th><th class="n">공급가</th><th class="n">부가세</th><th class="n">신규/재등록</th><th class="n">수업 매출</th></tr></thead>
     <tbody>${rows.map(r => `<tr><td><b>${esc(r.t.name)}</b>${r.t.left ? ' <span class="pill">퇴사</span>' : ''}${r.pend ? ` <span class="pill warn">대기 ${r.pend}</span>` : ''}</td><td class="n"><b>${won(r.pay)}</b></td><td class="n">${won(r.supply)}</td><td class="n">${won(r.vat)}</td><td class="n">${r.nNew}/${r.nRe}건</td><td class="n">${won(r.les)}<br><span class="muted small">${r.lesN}회</span></td></tr>`).join('')}
     <tr class="total"><td>합계</td><td class="n"><b>${won(rows.reduce((a, r) => a + r.pay, 0))}</b></td><td class="n">${won(rows.reduce((a, r) => a + r.supply, 0))}</td><td class="n">${won(rows.reduce((a, r) => a + r.vat, 0))}</td><td class="n">${rows.reduce((a, r) => a + r.nNew, 0)}/${rows.reduce((a, r) => a + r.nRe, 0)}건</td><td class="n">${won(rows.reduce((a, r) => a + r.les, 0))}</td></tr></tbody></table></div></section>`
    : `<section class="card"><h2>${+ym.slice(5)}월 요약</h2><dl class="anat"><dt>결제 건수</dt><dd class="num">${conf.length}건 (신규 ${conf.filter(p => p.kind === 'new').length} · 재등록 ${conf.filter(p => p.kind === 'renew').length})</dd><dt>평균 회당 단가</dt><dd class="num">${conf.length ? won(cSum / conf.reduce((a, p) => a + num(p.count), 0)) : '-'}</dd><dt>진행한 수업</dt><dd class="num">${les.count}회</dd></dl></section>`}
  </div>
  <section class="card"><div class="sechead"><h2>${+ym.slice(5)}월 결제 내역</h2><span class="muted small">${pays.length}건 · 확인된 결제만 매출에 들어가요</span></div>${payTable(pays, admin)}</section>`;
}
VIEWS.sales = vSales;

/* ---------- 회원 상세: 결제 탭 ---------- */
function cPays(mid) {
  const m = MB(mid), ps = payOf(mid).slice().reverse(), admin = ui.role === 'admin';
  const paidCount = ps.reduce((a, p) => a + num(p.count), 0), paid = paySum(ps);
  const q = priceQueue(m); let left = 0; for (let i = used(m); i < q.length; i++) left += q[i] || 0;
  return `<div class="sec">
   <div class="sechead"><h2>결제 내역</h2><span class="muted small">트레이너·관리자만 볼 수 있어요</span><button class="btn sm primary" data-act="renew" data-mid="${mid}">+ PT 추가 등록</button></div>
   <div class="tiles">
    <div class="tile"><span class="lbl">총 결제</span><span class="val num">${man(paid)}<small>원</small></span><span class="delta flat num">${ps.length}건 · ${paidCount}회</span></div>
    <div class="tile"><span class="lbl">평균 회당 단가</span><span class="val num">${paidCount ? Math.round(paid / paidCount).toLocaleString('ko-KR') : '-'}<small>${paidCount ? '원' : ''}</small></span><span class="delta flat">할인 반영</span></div>
    <div class="tile"><span class="lbl">남은 수업 금액</span><span class="val num">${man(left)}<small>원</small></span><span class="delta flat num">잔여 ${remain(m)}회</span></div>
   </div>
   ${m.total > paidCount ? `<p class="muted small">결제 기록이 없는 기존 횟수 ${m.total - paidCount}회는 매출 계산에서 빠져요.</p>` : ''}
   ${ps.length ? `<div class="card">${payTable(ps, admin)}</div>` : '<p class="empty">아직 결제 기록이 없어요. PT 추가 등록을 하면 결제가 함께 기록돼요.</p>'}
  </div>`;
}

/* ---------- 화면 연결 ---------- */
NAV.admin.splice(1, 0, ['sales', '매출', 'won']);
NAV.trainer.splice(2, 0, ['sales', '내 매출', 'won']);
ICP.won = '<path d="M4 7l3 10 3-8 2 0 3 8 3-10"/><path d="M3 11h18M3 14h18"/>';

// 회원 목록: 이용 종료 회원 숨기기
const _scope = scopeMembers;
scopeMembers = function () { const l = _scope(); return ui.role === 'member' ? l : l.filter(m => !!m.archived === ui.showArch); };
const _vMembers = VIEWS.members;
VIEWS.members = function () {
  const html = _vMembers();
  const nArch = S.members.filter(m => m.archived && (ui.role === 'admin' || m.trainerId === ME_T)).length;
  const sw = `<div class="seg"><button class="${!ui.showArch ? 'on' : ''}" data-act="showArch" data-v="0">이용 중</button><button class="${ui.showArch ? 'on' : ''}" data-act="showArch" data-v="1">종료 회원 ${nArch}</button></div>`;
  return html.replace('<div class="filters">', `${sw}<div class="filters">`);
};
// 회원 상세: 결제 탭 + 관리자 관리 버튼
const _vMember = VIEWS.member;
VIEWS.member = function () { const m = MB(ui.memberId); return m ? patchMember(_vMember(), m) : _vMember(); };
function patchMember(h, m) {
  const extra = `${m.archived ? '<span class="pill">이용 종료</span>' : ''}`;
  const mgmt = ui.role === 'admin' ? `<details class="mgmt"><summary>회원 관리</summary><div class="mgmtb">
     <button class="btn sm" data-act="transfer" data-mid="${m.id}">담당 트레이너 변경</button>
     <button class="btn sm" data-act="archive" data-mid="${m.id}">${m.archived ? '이용 재개' : '이용 종료'}</button>
     <button class="btn sm danger" data-act="delMember" data-mid="${m.id}">완전 삭제</button></div></details>`
    : (ui.role === 'trainer' ? `<button class="btn sm ghost" data-act="archive" data-mid="${m.id}">${m.archived ? '이용 재개' : '이용 종료'}</button>` : '');
  return h.replace('<button class="btn" data-act="renew"', `${mgmt}<button class="btn" data-act="renew"`).replace('</h1><p class="muted">', `</h1>${extra}<p class="muted">`);
}
// 대시보드: 이번 달 매출 요약 + 확인 대기, 트레이너 관리
const _vDash = VIEWS.dashboard;
VIEWS.dashboard = function () {
  let h = _vDash();
  const ym = TODAY_ISO.slice(0, 7), conf = monthPays(ym).filter(p => p.status === 'confirmed'), s = paySum(conf), v = vatSplit(s), les = lessonRevenue(ym);
  const pend = (S.payments || []).filter(p => p.status === 'pending');
  const block = `<section class="card salesbox"><div class="sechead"><h2>${+ym.slice(5)}월 매출</h2><button class="btn sm" data-act="nav" data-v="sales">매출 자세히 보기 ›</button></div>
    <div class="sgrid"><div><span class="lbl">결제 매출 (확정)</span><b class="num">${won(s)}</b><span class="muted small num">공급가 ${won(v.supply)} · 부가세 ${won(v.vat)}</span></div>
    <div><span class="lbl">수업 매출</span><b class="num">${won(les.amount)}</b><span class="muted small num">완료 수업 ${les.count}회</span></div>
    <div><span class="lbl">확인 대기</span><b class="num">${pend.length}건</b><span class="muted small num">${won(paySum(pend))}</span></div></div>
    ${pend.length ? `<div class="pendlist">${pend.slice(0, 5).map(p => `<div class="alert"><div><b>${esc(p.memberName)}</b><small class="num">${esc(T(p.trainerId).name)} · ${fmtYMD(p.date)} · ${p.kind === 'new' ? '신규' : '재등록'} ${p.count}회 · ${esc(p.method)}</small></div><b class="num">${won(p.amount)}</b><button class="btn sm primary" data-act="payConfirm" data-id="${p.id}">확인</button><button class="btn sm ghost" data-act="payReject" data-id="${p.id}">반려</button></div>`).join('')}${pend.length > 5 ? `<button class="lnk" data-act="nav" data-v="sales">대기 ${pend.length - 5}건 더 보기</button>` : ''}</div>` : ''}
   </section>`;
  h = h.replace('<div class="kpis">', `${block}<div class="kpis">`);
  // 트레이너 계정 목록을 관리 버튼이 있는 버전으로 교체
  const i = h.lastIndexOf('<section class="card"><div class="sechead"><h2>트레이너 계정</h2>');
  if (i >= 0) h = h.slice(0, i) + trainerAccounts();
  return h;
};
function trainerAccounts() {
  const act = activeTrainers(), left = S.trainers.filter(t => t.left);
  const row = t => { const n = S.members.filter(m => m.trainerId === t.id).length;
    return `<div class="alert"><span class="avatar">${esc((t.name || '?')[0])}</span><div><b>${esc(t.name)}</b><small>${esc(t.spec || '')} · 담당 회원 ${n}명</small></div>
     ${t.joined === false ? `<span class="pill warn">가입 대기</span><span class="code">${esc(t.code || '')}</span><button class="btn sm ghost" data-act="copyCode" data-code="${esc(t.code || '')}">복사</button>` : `<span class="pill done">${LIVE ? '가입 완료' : '체험'}</span>`}
     <button class="btn sm ghost" data-act="trainerOut" data-id="${t.id}">퇴사 처리</button></div>`; };
  return `<section class="card"><div class="sechead"><h2>트레이너 계정</h2><button class="btn sm primary" data-act="newTrainer">+ 트레이너 추가</button></div>
   ${act.length ? act.map(row).join('') : '<p class="empty">아직 트레이너가 없어요. 트레이너를 추가하면 초대 코드가 생겨요.</p>'}
   ${left.length ? `<details class="mgmt"><summary>퇴사한 트레이너 ${left.length}명</summary>${left.map(t => `<div class="alert"><span class="avatar">${esc((t.name || '?')[0])}</span><div><b>${esc(t.name)}</b><small>퇴사 ${t.leftAt ? fmtYMD(t.leftAt) : ''} · 지난 기록과 매출은 그대로 남아 있어요</small></div><button class="btn sm ghost" data-act="restoreTrainer" data-id="${t.id}">복귀</button></div>`).join('')}</details>` : ''}
  </section>`;
}
// 금액 입력칸: 천 단위 쉼표 자동
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset?.money) { const v = digits(el.value); const f = v ? v.toLocaleString('ko-KR') : ''; if (el.value !== f) { el.value = f; setPath(M.draft, el.dataset.bind, f); } }
  if (el.dataset?.bind?.startsWith('pay.')) updatePayCalc();
});
