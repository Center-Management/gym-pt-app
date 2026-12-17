/* =====================================================================
   트레이너 정산
   - 트레이너별 정산 방식: 수업 1회당 고정 / 수업 매출의 % / 기본급 + 수업 매출 %
   - 등록 인센티브(신규·재등록 결제 매출의 %), 프리랜서 3.3% 공제
   - '지급 완료'로 확정하면 그달 금액을 저장해 두고, 이후 방식이 바뀌어도 그대로 유지
   - 관리자만 설정·확정, 트레이너는 본인 정산만 보기
   ===================================================================== */
const PAY_MODES = { per: '수업 1회당 고정', pct: '수업 매출의 %', base: '기본급 + 수업 매출 %' };
const DEFAULT_PAY = { mode: 'pct', per: 30000, pct: 50, base: 0, inNew: 0, inRe: 0, tax: true };
ui.stab = ui.stab || 'sales';

function payCfg(tid) { return { ...DEFAULT_PAY, ...((S.trainerPay || {})[tid] || {}) }; }
function settleFacts(tid, ym) {
  const l = lessonRevenue(ym, tid);
  const conf = monthPays(ym, tid).filter(p => p.status === 'confirmed');
  return { lessons: l.count, lesRev: l.amount, unpriced: l.unpriced,
    payNew: paySum(conf.filter(p => p.kind === 'new')), payRe: paySum(conf.filter(p => p.kind === 'renew')) };
}
function settleCalc(f, c) {
  const lesson = c.mode === 'per' ? f.lessons * num(c.per) : f.lesRev * num(c.pct) / 100;
  const base = c.mode === 'base' ? num(c.base) : 0;
  const inc = f.payNew * num(c.inNew) / 100 + f.payRe * num(c.inRe) / 100;
  const gross = Math.round(lesson + base + inc);
  const tax = c.tax ? Math.floor(gross * 0.033 / 10) * 10 : 0;
  return { lesson: Math.round(lesson), base, inc: Math.round(inc), gross, tax, net: gross - tax };
}
const settleId = (tid, ym) => `${tid}|${ym}`;
function settleOf(tid, ym) { return (S.settlements || []).find(x => x.id === settleId(tid, ym)); }
// 지급 완료된 달은 저장된 값, 아니면 현재 방식으로 계산
function settleView(tid, ym) {
  const done = settleOf(tid, ym);
  if (done) return { done, f: done.facts, c: done.cfg, r: done.result };
  const f = settleFacts(tid, ym), c = payCfg(tid);
  return { done: null, f, c, r: settleCalc(f, c) };
}
function settleTrainers(ym) {
  return S.trainers.filter(t => !t.left || settleOf(t.id, ym) || settleFacts(t.id, ym).lessons || settleFacts(t.id, ym).payNew + settleFacts(t.id, ym).payRe);
}

/* ---------- 화면 ---------- */
function payInput(tid, k, label, step, disabled) {
  const c = payCfg(tid);
  return `<label class="field">${label}<input id="sp-${tid}-${k}" type="number" inputmode="numeric" min="0" step="${step}" value="${num(c[k])}" data-pay-t="${tid}" data-pay-k="${k}" ${disabled ? 'disabled' : ''}></label>`;
}
function settleCard(t, ym, admin) {
  const { done, f, c, r } = settleView(t.id, ym);
  const lock = !admin || !!done;
  const share = f.lesRev ? Math.max(0, Math.min(100, (r.lesson + r.base) / f.lesRev * 100)) : 0;
  const cfgHtml = lock
    ? `<dl class="anat"><dt>정산 방식</dt><dd>${PAY_MODES[c.mode]}</dd>
       ${c.mode === 'per' ? `<dt>1회당</dt><dd class="num">${won(c.per)}</dd>` : ''}${c.mode !== 'per' ? `<dt>수업 매출의</dt><dd class="num">${num(c.pct)}%</dd>` : ''}${c.mode === 'base' ? `<dt>기본급</dt><dd class="num">${won(c.base)}</dd>` : ''}
       <dt>등록 인센티브</dt><dd class="num">신규 ${num(c.inNew)}% · 재등록 ${num(c.inRe)}%</dd><dt>3.3% 공제</dt><dd>${c.tax ? '적용' : '미적용'}</dd></dl>
       ${admin && done ? '<p class="muted small">지급 완료된 달이라 방식을 바꿀 수 없어요. 바꾸려면 지급 완료를 취소하세요.</p>' : ''}
       ${!admin ? '<p class="muted small">정산 방식은 관리자가 정해요.</p>' : ''}`
    : `<label class="field">정산 방식<select id="sp-${t.id}-mode" data-pay-t="${t.id}" data-pay-k="mode">${Object.entries(PAY_MODES).map(([k, l]) => `<option value="${k}" ${c.mode === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
       <div class="grid2">${c.mode === 'per' ? payInput(t.id, 'per', '수업 1회당 (원)', 1000) : ''}${c.mode !== 'per' ? payInput(t.id, 'pct', '수업 매출의 (%)', 1) : ''}${c.mode === 'base' ? payInput(t.id, 'base', '기본급 (원)', 10000) : ''}</div>
       <div class="grid2">${payInput(t.id, 'inNew', '신규 등록 인센티브 (%)', 1)}${payInput(t.id, 'inRe', '재등록 인센티브 (%)', 1)}</div>
       <label class="chk"><input type="checkbox" id="sp-${t.id}-tax" data-pay-t="${t.id}" data-pay-k="tax" ${c.tax ? 'checked' : ''}><span><b>프리랜서 3.3% 공제</b><small>소득세 3% + 지방소득세 0.3%</small></span></label>
       <p class="muted small">바꾸면 이 트레이너의 다음 정산부터 적용돼요. 이미 지급 완료한 달은 그대로예요.</p>`;
  return `<article class="settle">
   <div class="scfg">
    <div class="pf-top"><span class="avatar">${esc((t.name || '?')[0])}</span><div><h3>${esc(t.name)} 트레이너 ${t.left ? '<span class="pill">퇴사</span>' : ''}</h3><p class="muted small">${esc(t.spec || '')}</p></div></div>
    <div class="facts3"><div><i>진행 수업</i><b class="num">${f.lessons}회</b></div><div><i>수업 매출</i><b class="num">${man(f.lesRev)}</b></div><div><i>결제 매출</i><b class="num">${man(f.payNew + f.payRe)}</b></div></div>
    ${f.unpriced ? `<p class="muted small">결제 기록이 없는 수업 ${f.unpriced}회는 수업 매출에서 빠져 있어요.${c.mode === 'per' ? ' (회당 고정 방식은 포함해서 계산)' : ''}</p>` : ''}
    ${cfgHtml}
   </div>
   <div class="scalc" aria-live="polite">
    ${c.mode === 'base' ? `<div class="sline"><span>기본급</span><b class="num">${won(r.base)}</b></div>` : ''}
    <div class="sline"><span>수업 수당<small class="num">${c.mode === 'per' ? `${f.lessons}회 × ${won(c.per)}` : `수업 매출 ${won(f.lesRev)} × ${num(c.pct)}%`}</small></span><b class="num">${won(r.lesson)}</b></div>
    <div class="sline"><span>등록 인센티브<small class="num">신규 ${won(f.payNew)} × ${num(c.inNew)}% + 재등록 ${won(f.payRe)} × ${num(c.inRe)}%</small></span><b class="num">${won(r.inc)}</b></div>
    <div class="sline tot"><span>세전 합계</span><b class="num">${won(r.gross)}</b></div>
    ${c.tax ? `<div class="sline minus"><span>3.3% 공제</span><b class="num">− ${won(r.tax)}</b></div>` : ''}
    <div class="sline net"><span>실지급액</span><b class="num">${won(r.net)}</b></div>
    <div class="share"><div class="sbar"><i class="t" style="width:${share.toFixed(1)}%"></i></div><div class="legend2"><span>트레이너 몫 ${share.toFixed(0)}%</span><span>센터 몫 ${(100 - share).toFixed(0)}%</span></div></div>
    ${done ? `<p class="paid"><span class="pill done">지급 완료</span> <span class="muted small num">${fmtYMD(done.paidAt)} 확정</span>${admin ? ` <button class="btn sm ghost" data-act="unsettle" data-id="${done.id}">지급 완료 취소</button>` : ''}</p>`
      : (admin ? `<button class="btn primary" data-act="settle" data-t="${t.id}" ${ym > TODAY_ISO.slice(0, 7) ? 'disabled' : ''}>${ym > TODAY_ISO.slice(0, 7) ? '아직 정산할 수 없는 달이에요' : `${+ym.slice(5)}월 정산 지급 완료로 표시`}</button>` : '<p class="muted small">이번 달 정산은 아직 확정되지 않았어요. 수업과 결제가 늘면 금액이 바뀌어요.</p>')}
   </div></article>`;
}
function vSettle() {
  const admin = ui.role === 'admin', ym = ui.sm;
  const ts = admin ? settleTrainers(ym) : [T(ME_T)].filter(Boolean);
  const views = ts.map(t => ({ t, ...settleView(t.id, ym) }));
  const S_ = k => views.reduce((a, v) => a + num(v.r[k]), 0);
  const lesTot = views.reduce((a, v) => a + v.f.lesRev, 0), payTot = views.reduce((a, v) => a + v.f.payNew + v.f.payRe, 0);
  const nDone = views.filter(v => v.done).length;
  const hist = !admin ? [...Array(6)].map((_, i) => addMonth(ym, -i)).map(m => ({ m, ...settleView(ME_T, m) })) : [];
  return `
  ${admin ? `<div class="kpis">
   <div class="card kpi"><span class="lbl">수업 매출</span><span class="val num">${man(lesTot)}<small>원</small></span><span class="sub num">진행 수업 ${views.reduce((a, v) => a + v.f.lessons, 0)}회</span></div>
   <div class="card kpi"><span class="lbl">결제 매출 (확정)</span><span class="val num">${man(payTot)}<small>원</small></span><span class="sub">인센티브 계산 기준</span></div>
   <div class="card kpi attn"><span class="lbl">정산 총액 (실지급)</span><span class="val num">${man(S_('net'))}<small>원</small></span><span class="sub num">세전 ${won(S_('gross'))} · 공제 ${won(S_('tax'))}</span></div>
   <div class="card kpi"><span class="lbl">센터에 남는 금액</span><span class="val num">${man(lesTot - S_('gross'))}<small>원</small></span><span class="sub">수업 매출 − 세전 정산액 · 지급 완료 ${nDone}/${views.length}명</span></div>
  </div>` : ''}
  ${views.length ? views.map(v => settleCard(v.t, ym, admin)).join('') : '<p class="empty">이 달에는 정산할 트레이너가 없어요.</p>'}
  ${admin && views.length ? `<section class="card"><h2>${+ym.slice(5)}월 트레이너별 비교</h2><div class="tblwrap"><table><thead><tr><th>트레이너</th><th>정산 방식</th><th class="n">수업</th><th class="n">수업 매출</th><th class="n">수업 수당</th><th class="n">기본급</th><th class="n">인센티브</th><th class="n">세전</th><th class="n">공제</th><th class="n">실지급</th><th>상태</th></tr></thead><tbody>
    ${views.map(v => `<tr><td><b>${esc(v.t.name)}</b></td><td>${PAY_MODES[v.c.mode]}</td><td class="n">${v.f.lessons}회</td><td class="n">${won(v.f.lesRev)}</td><td class="n">${won(v.r.lesson)}</td><td class="n">${won(v.r.base)}</td><td class="n">${won(v.r.inc)}</td><td class="n">${won(v.r.gross)}</td><td class="n">${won(v.r.tax)}</td><td class="n"><b>${won(v.r.net)}</b></td><td>${v.done ? '<span class="pill done">지급 완료</span>' : '<span class="pill warn">예정</span>'}</td></tr>`).join('')}
    <tr class="total"><td>합계</td><td></td><td class="n">${views.reduce((a, v) => a + v.f.lessons, 0)}회</td><td class="n">${won(lesTot)}</td><td class="n">${won(S_('lesson'))}</td><td class="n">${won(S_('base'))}</td><td class="n">${won(S_('inc'))}</td><td class="n">${won(S_('gross'))}</td><td class="n">${won(S_('tax'))}</td><td class="n"><b>${won(S_('net'))}</b></td><td></td></tr></tbody></table></div></section>` : ''}
  ${!admin ? `<section class="card"><h2>최근 6개월 정산</h2><div class="tblwrap"><table><thead><tr><th>월</th><th class="n">수업</th><th class="n">세전</th><th class="n">공제</th><th class="n">실지급</th><th>상태</th></tr></thead><tbody>
    ${hist.map(h => `<tr><td class="num">${ymLabel(h.m)}</td><td class="n">${h.f.lessons}회</td><td class="n">${won(h.r.gross)}</td><td class="n">${won(h.r.tax)}</td><td class="n"><b>${won(h.r.net)}</b></td><td>${h.done ? '<span class="pill done">지급 완료</span>' : '<span class="pill">예정</span>'}</td></tr>`).join('')}</tbody></table></div></section>` : ''}`;
}
// 매출 화면에 [매출 | 정산] 탭 추가
const _vSales = VIEWS.sales;
VIEWS.sales = function () {
  const tabs = `<div class="tabs" role="tablist">${[['sales', ui.role === 'admin' ? '매출' : '내 매출'], ['settle', ui.role === 'admin' ? '트레이너 정산' : '내 정산']].map(([k, l]) => `<button role="tab" aria-selected="${ui.stab === k}" class="${ui.stab === k ? 'on' : ''}" data-act="stab" data-v="${k}">${l}</button>`).join('')}</div>`;
  const h = _vSales();
  const i = h.indexOf('<div class="weeknav">'), j = h.indexOf('</div>', h.indexOf('</button>', h.indexOf('data-d="1"', i))) + 6;
  const head = h.slice(0, i), nav = h.slice(i, j), body = h.slice(j);
  if (ui.stab !== 'settle') return head + tabs + nav + body;
  return head.replace(/<h1>[^<]*<\/h1><p class="muted">[^<]*<\/p>/, `<h1>${ui.role === 'admin' ? '트레이너 정산' : '내 정산'}</h1><p class="muted">${ui.role === 'admin' ? '진행한 수업과 확인된 결제를 기준으로 트레이너별 지급액을 계산해요' : '관리자가 정한 방식으로 계산한 내 정산이에요. 다른 트레이너는 볼 수 없어요'}</p>`) + tabs + nav + vSettle();
};
Object.assign(ACT, {
  stab(el) { ui.stab = el.dataset.v; render(); },
  settle(el) {
    const tid = el.dataset.t, ym = ui.sm, f = settleFacts(tid, ym), c = payCfg(tid);
    S.settlements = S.settlements || [];
    S.settlements.push({ id: settleId(tid, ym), trainerId: tid, ym, paidAt: TODAY_ISO, facts: f, cfg: c, result: settleCalc(f, c) });
    save(); render(); toast(`${T(tid).name} 트레이너 ${+ym.slice(5)}월 정산을 지급 완료로 표시했어요.`);
  },
  unsettle(el) { S.settlements = (S.settlements || []).filter(x => x.id !== el.dataset.id); save(); render(); toast('지급 완료를 취소했어요. 현재 방식으로 다시 계산해요.'); },
});
document.addEventListener('change', e => {
  const el = e.target; if (!el.dataset?.payT || ui.role !== 'admin') return;
  const tid = el.dataset.payT, k = el.dataset.payK;
  S.trainerPay = S.trainerPay || {};
  const c = payCfg(tid);
  c[k] = el.type === 'checkbox' ? el.checked : el.tagName === 'SELECT' ? el.value : Math.max(0, num(el.value));
  S.trainerPay[tid] = c; save(); render();
  const again = $(`#sp-${tid}-${k}`); if (again) again.focus({ preventScroll: true });
});
// 대시보드 매출 요약에 이번 달 정산 예정액 추가
const _vDash2 = VIEWS.dashboard;
VIEWS.dashboard = function () {
  const ym = TODAY_ISO.slice(0, 7), net = settleTrainers(ym).reduce((a, t) => a + num(settleView(t.id, ym).r.net), 0);
  return _vDash2().replace('<div><span class="lbl">확인 대기</span>', `<div><span class="lbl">정산 예정 (실지급)</span><b class="num">${won(net)}</b><button class="lnk" data-act="goSettle">정산 보기 ›</button></div><div><span class="lbl">확인 대기</span>`);
};
const _nav = ACT.nav;
ACT.nav = function (el) { if (el.dataset.v === 'sales') ui.stab = 'sales'; return _nav(el); };
ACT.goSettle = () => { ACT.nav({ dataset: { v: 'sales' } }); ui.stab = 'settle'; ui.sm = TODAY_ISO.slice(0, 7); render(); };
