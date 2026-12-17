/* ===== 휴대폰 뒤로가기 버튼: 앱 종료 대신 바로 전 화면으로 ===== */
(function () {
  let inited = false, ignorePop = 0, restoring = false, exitArmed = false;
  const pageKey = () => ({ view: ui.view, memberId: ui.memberId || null, libtab: ui.libtab || null });
  const same = (a, b) => a && b && a.view === b.view && a.memberId === b.memberId && a.libtab === b.libtab;
  const hs = () => history.state && history.state.gymnav ? history.state : null;

  function initHist() {
    inited = true;
    const pg = pageKey();
    history.replaceState({ gymnav: 1, root: true, page: pg }, '');
    history.pushState({ gymnav: 1, page: pg }, '');
  }
  function syncPage() {
    if (restoring) return;
    if (!inited) { initHist(); return; }
    const st = hs(), pg = pageKey();
    if (st && !st.modal && same(st.page, pg)) return;
    exitArmed = false;
    history.pushState({ gymnav: 1, page: pg }, '');
  }

  const _render = render;
  render = function () { _render.apply(this, arguments); if (document.querySelector('#app .main')) syncPage(); };

  // 팝업(작성 창 포함)을 열면 기록을 하나 쌓고, 닫으면 그 기록을 지워요
  openModal = function (kind, draft = {}) {
    M = { kind, draft }; M.full = kind === 'personal' || (kind === 'session' && ui.role !== 'member');
    document.body.classList.add('lock'); renderModal();
    if (inited && !(hs() && hs().modal)) history.pushState({ gymnav: 1, modal: true, page: pageKey() }, '');
  };
  closeModal = function (fromPop) {
    M = null; document.body.classList.remove('lock'); renderModal();
    if (fromPop === true) return;
    setTimeout(() => { if (!M && hs() && hs().modal) { ignorePop++; history.back(); } }, 0);
  };

  window.addEventListener('popstate', e => {
    if (ignorePop) { ignorePop--; return; }
    const st = e.state && e.state.gymnav ? e.state : null;
    if (!st) return;
    if (M) { closeModal(true); if (st.modal) history.back(); return; }
    if (st.modal) { history.back(); return; } // 남아 있던 팝업 기록은 건너뛰기
    const cur = pageKey();
    if (!same(st.page, cur)) {
      restoring = true;
      ui.view = st.page.view; ui.memberId = st.page.memberId; if (st.page.libtab) ui.libtab = st.page.libtab;
      try { render(); window.scrollTo(0, 0); } finally { restoring = false; }
    }
    if (st.root) {
      if (exitArmed) { history.back(); return; }
      exitArmed = true;
      history.pushState({ gymnav: 1, page: pageKey() }, '');
      toast('뒤로 버튼을 한 번 더 누르면 앱이 닫혀요.');
      setTimeout(() => { exitArmed = false; }, 2500);
    }
  });
})();

/* ===== 휴대폰: 입력 칸 위에서 위·아래로 밀어도 화면이 스크롤되게 =====
   일부 안드로이드 키보드는 입력 칸에서 시작한 세로 밀기를 커서 이동으로 처리해서 화면이 안 내려가요.
   톡 누르기는 그대로 두고, 확실한 세로 밀기만 가장 가까운 스크롤 영역(작성 창)을 직접 움직여요. */
(function () {
  let drag = null;
  const scroller = el => { for (let n = el.parentElement; n; n = n.parentElement) { const o = getComputedStyle(n).overflowY; if ((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight + 1) return n; } return document.scrollingElement; };
  document.addEventListener('touchstart', e => {
    const t = e.target; drag = null;
    if (e.touches.length !== 1 || !t.matches || !t.matches('input:not([type=range]):not([type=checkbox]):not([type=radio]), select')) return;
    const s = scroller(t); if (!s) return;
    drag = { x: e.touches[0].clientX, y: e.touches[0].clientY, s, top: s.scrollTop, on: false };
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!drag || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - drag.x, dy = e.touches[0].clientY - drag.y;
    if (!drag.on) { if (Math.abs(dy) < 10 || Math.abs(dy) < Math.abs(dx) * 1.5) return; drag.on = true; }
    e.preventDefault(); drag.s.scrollTop = drag.top - dy;
  }, { passive: false });
  const end = () => { drag = null; };
  document.addEventListener('touchend', end, { passive: true });
  document.addEventListener('touchcancel', end, { passive: true });
})();
