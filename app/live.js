/* =====================================================================
   실서비스 연결 (로그인, 서버 저장, 사진 업로드, 푸시 알림)
   config.js 에 Supabase 주소와 키가 없으면 체험 모드(예시 데이터)로 동작해요.
   ===================================================================== */
let ME = { id: '', email: '', role: '', notify: null };
const AUTH = { view: 'loading', invite: null, code: '', email: '', msg: '', busy: false };
let SNAP = null, syncTimer = null, syncing = false, syncAgain = false, LAST_LOAD = 0;

function emptyState() {
  return { v: 2, payments: [], trainerPay: {}, settlements: [], trainers: [], members: [], sessions: [], meals: [], personal: [], plans: [], inbody: [], notices: [], customEx: [], userFoods: [],
    photos: {}, videos: {}, exImg: {}, muscleImg: {}, anat: {}, notify: {} };
}
const omit = (o, ks) => { const r = { ...o }; ks.forEach(k => delete r[k]); return r; };
const plainCol = (k, t) => ({ k, t, sel: 'id,data', to: r => ({ id: r.id, data: omit(r, ['id']) }), from: x => ({ ...x.data, id: x.id }) });
const memberCol = k => ({ k, t: k, sel: 'id,member_id,data', to: r => ({ id: r.id, member_id: r.memberId, data: omit(r, ['id']) }), from: x => ({ ...x.data, id: x.id }) });
const COLS = [
  { k: 'trainers', t: 'trainers', sel: 'id,data', to: r => ({ id: r.id, data: omit(r, ['id', 'code', 'joined']) }), from: x => ({ ...x.data, id: x.id }) },
  { k: 'invites', t: 'trainer_invites', key: 'trainer_id', noDelete: true, adminOnly: true, rows: () => S.trainers.filter(t => t.code).map(t => ({ trainer_id: t.id, code: t.code })) },
  { k: 'trainerPay', t: 'trainer_pay', key: 'trainer_id', noDelete: true, adminOnly: true, rows: () => Object.entries(S.trainerPay || {}).map(([trainer_id, data]) => ({ trainer_id, data })) },
  { k: 'settlements', t: 'settlements', sel: 'id,trainer_id,data', adminOnly: true,
    to: r => ({ id: r.id, trainer_id: r.trainerId, data: omit(r, ['id', 'trainerId']) }), from: x => ({ ...x.data, id: x.id, trainerId: x.trainer_id }) },
  { k: 'members', t: 'members', sel: 'id,trainer_id,invite_code,user_id,data',
    to: r => ({ id: r.id, trainer_id: r.trainerId, invite_code: r.code || null, data: omit(r, ['id', 'code', 'joined', 'trainerId']) }),
    from: x => ({ ...x.data, id: x.id, trainerId: x.trainer_id, code: x.invite_code, joined: !!x.user_id }) },
  { k: 'payments', t: 'payments', sel: 'id,member_id,trainer_id,status,data',
    to: r => ({ id: r.id, member_id: r.memberId || null, trainer_id: r.trainerId, status: r.status || 'pending', data: omit(r, ['id', 'status', 'memberId', 'trainerId']) }),
    from: x => ({ ...x.data, id: x.id, memberId: x.member_id, trainerId: x.trainer_id, status: x.status }) },
  { k: 'sessions', t: 'sessions', sel: 'id,member_id,trainer_id,data', to: r => ({ id: r.id, member_id: r.memberId, trainer_id: r.trainerId, data: omit(r, ['id']) }), from: x => ({ ...x.data, id: x.id }) },
  memberCol('meals'), memberCol('personal'), memberCol('plans'), memberCol('inbody'),
  plainCol('notices', 'notices'), plainCol('customEx', 'exercises'), { ...plainCol('userFoods', 'user_foods'), optional: true },
  { k: 'photos', t: 'photos', rows: photoRows },
  { k: 'settings', t: 'settings', key: 'key', noDelete: true, adminOnly: true, rows: () => ['videos', 'exImg', 'muscleImg', 'anat', 'foods', 'bones', 'muscleText', 'brand'].map(key => ({ key, data: S[key] || {} })) },
];
function photoRows() {
  const out = [];
  for (const [mid, cats] of Object.entries(S.photos || {}))
    for (const [cat, slots] of Object.entries(cats || {}))
      for (const [slot, ph] of Object.entries(slots || {}))
        if (ph && ph.path) out.push({ id: `${mid}|${cat}|${slot}`, member_id: mid, data: { cat, slot, path: ph.path, date: ph.date } });
  return out;
}
const rowsOf = c => c.rows ? c.rows() : (S[c.k] || []).map(c.to);
function snapshot() {
  SNAP = {};
  for (const c of COLS) SNAP[c.k] = new Map(rowsOf(c).map(r => [r[c.key || 'id'], JSON.stringify(r)]));
  SNAP.notify = JSON.stringify(S.notify[ME.role] || {});
}

async function loadAll() {
  const base = COLS.filter(c => c.sel);
  const res = await Promise.all([
    ...base.map(c => sb.from(c.t).select(c.sel)),
    sb.from('photos').select('id,member_id,data'),
    sb.from('settings').select('key,data'),
    sb.from('trainer_pay').select('trainer_id,data'),
  ]);
  // 아직 SQL을 실행하지 않아 없는 표(optional)는 건너뛰고, 그 기능만 꺼 둬요
  base.forEach((c, i) => { if (c.optional) { c.off = !!res[i].error; if (c.off) res[i] = { data: [], error: null }; } });
  const bad = res.find(r => r.error);
  if (bad) throw bad.error;
  const s = emptyState();
  base.forEach((c, i) => { s[c.k] = res[i].data.map(c.from); });
  for (const x of res[base.length].data) {
    const d = x.data || {};
    ((s.photos[x.member_id] ??= {})[d.cat] ??= {})[d.slot] = { path: d.path, date: d.date };
  }
  for (const x of res[base.length + 1].data) s[x.key] = x.data;
  for (const x of res[base.length + 2].data) s.trainerPay[x.trainer_id] = x.data;
  if (ME.role === 'admin') {
    const { data } = await sb.rpc('admin_trainer_codes');
    for (const r of data || []) { const t = s.trainers.find(t => t.id === r.id); if (t) { t.code = r.invite_code; t.joined = r.joined; } }
  }
  s.notify = { [ME.role]: ME.notify || { before: true, same: true } };
  S = s; normState(); snapshot(); applyBrand(S.brand); LAST_LOAD = Date.now();
}

let syncPending = false;
function scheduleSync() { syncPending = true; clearTimeout(syncTimer); syncTimer = setTimeout(runSync, 250); }
let syncRetry = 0;
// 회원이 기록을 남기면, 서버에 저장된 뒤 담당 트레이너·관리자에게 알림을 보내요
const STAFF_NOTES = [];
function notifyStaff(kind, id) { if (LIVE && ME && ME.role === 'member' && id) STAFF_NOTES.push({ event: kind, id }); }
function flushStaffNotes() {
  while (STAFF_NOTES.length) {
    const b = STAFF_NOTES.shift();
    try { sb.functions.invoke('send-reminders', { body: b }).catch(e => console.warn('notify', e)); } catch (e) { console.warn('notify', e); }
  }
}
async function runSync() {
  if (!SNAP) return;
  if (syncing) { syncAgain = true; return; }
  syncing = true; syncPending = false;
  try {
    const dels = [];
    for (const c of COLS) {
      if ((c.adminOnly && ME.role !== 'admin') || c.off) continue;
      const key = c.key || 'id', prev = SNAP[c.k], rows = rowsOf(c);
      const ups = rows.filter(r => prev.get(r[key]) !== JSON.stringify(r));
      if (ups.length) {
        const { error } = await sb.from(c.t).upsert(ups, { onConflict: key });
        if (error) throw error;
        ups.forEach(r => prev.set(r[key], JSON.stringify(r)));
      }
      if (!c.noDelete) {
        const ids = new Set(rows.map(r => r[key]));
        const gone = [...prev.keys()].filter(id => !ids.has(id));
        if (gone.length) dels.push([c, gone]);
      }
    }
    for (const [c, gone] of dels.reverse()) {
      const { error } = await sb.from(c.t).delete().in(c.key || 'id', gone);
      if (error) throw error;
      gone.forEach(id => SNAP[c.k].delete(id));
    }
    const nf = JSON.stringify(S.notify[ME.role] || {});
    if (nf !== SNAP.notify) {
      const { error } = await sb.from('profiles').update({ notify: S.notify[ME.role] }).eq('id', ME.id);
      if (error) throw error;
      SNAP.notify = nf;
    }
    syncRetry = 0;
    flushStaffNotes();
  } catch (e) {
    console.error(e);
    const msg = String(e && (e.message || e.code) || e);
    const authErr = /jwt|token|expired|401|not authenticated/i.test(msg) || e?.status === 401;
    const netErr = /fetch|network|load failed|timeout|offline|aborted/i.test(msg) || (typeof navigator !== 'undefined' && navigator.onLine === false);
    if ((authErr || netErr) && syncRetry < 4) {
      // 로그인 만료나 잠깐 끊긴 인터넷: 바꾼 내용은 그대로 두고 다시 저장해요
      syncRetry++;
      if (authErr) { try { await sb.auth.refreshSession(); } catch (_) {} }
      if (syncRetry === 2) toast('인터넷 연결이 불안정해요. 입력한 내용은 그대로 두고 다시 저장하고 있어요.');
      syncing = false; syncPending = true;
      setTimeout(runSync, authErr && syncRetry === 1 ? 300 : 2500 * syncRetry);
      return;
    }
    syncRetry = 0;
    toast(authErr ? '로그인이 만료됐어요. 다시 로그인한 뒤 저장해 주세요.' : netErr ? '인터넷에 연결되지 않아 저장하지 못했어요. 연결된 뒤 다시 저장해 주세요.' : `저장하지 못했어요. 방금 바꾼 내용은 되돌렸어요. (원인: ${msg})`);
    if (!netErr) { try { await loadAll(); render(); } catch (_) {} }
  }
  syncing = false;
  if (syncAgain) { syncAgain = false; runSync(); }
}

/* ---------- 사진 업로드 ---------- */
function dataUrlToBlob(u) {
  const [h, b] = u.split(','); const bin = atob(b); const a = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
  return new Blob([a], { type: h.slice(5, h.indexOf(';')) });
}
async function storeImage(bucket, path, dataUrl) {
  if (!LIVE) return dataUrl;
  toast('사진을 올리는 중이에요…');
  const { error } = await sb.storage.from(bucket).upload(path, dataUrlToBlob(dataUrl), { contentType: 'image/jpeg', upsert: true });
  if (error) { toast(`사진을 올리지 못했어요. (${error.message})`); return null; }
  return bucket === 'media' ? sb.storage.from('media').getPublicUrl(path).data.publicUrl : path;
}
async function removeStored(bucket, pathOrUrl) {
  if (!LIVE || !pathOrUrl || pathOrUrl.startsWith('data:')) return;
  const path = bucket === 'media' ? pathOrUrl.split('/object/public/media/')[1] : pathOrUrl;
  if (path) await sb.storage.from(bucket).remove([path]);
}
const SIGNED = {};
function photoSrc(ph) {
  if (!ph) return '';
  if (ph.src) return ph.src;
  if (!LIVE || !ph.path) return '';
  const c = SIGNED[ph.path];
  if (c && c.url && c.exp > Date.now()) return c.url;
  if (!c || (!c.pending && c.exp <= Date.now())) {
    SIGNED[ph.path] = { pending: true };
    sb.storage.from('photos').createSignedUrl(ph.path, 3600).then(({ data }) => {
      SIGNED[ph.path] = data ? { url: data.signedUrl, exp: Date.now() + 3500e3 } : { exp: 0 };
      if (data) render();
    });
  }
  return '';
}

/* ---------- 자동 로그인 ---------- */
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
const autoLoginOn = () => lsGet('gym_autologin') !== '0';
const sessAlive = () => { try { return sessionStorage.getItem('gym_alive') === '1'; } catch (e) { return false; } };
function setAutoLogin(on) { lsSet('gym_autologin', on ? null : '0'); try { sessionStorage.setItem('gym_alive', '1'); } catch (e) {} }

/* ---------- 로그인 화면 ---------- */
const field = (id, label, type = 'text', extra = '') => `<label class="field">${label}<input id="${id}" type="${type}" ${extra}></label>`;
function renderAuth() {
  M = null; document.body.classList.remove('lock'); $('#modal').hidden = true; $('#modal').innerHTML = '';
  const v = AUTH.view, inv = AUTH.invite;
  const msg = AUTH.msg ? `<p class="authmsg" role="alert">${esc(AUTH.msg)}</p>` : '';
  const views = {
    loading: `<p class="muted">불러오는 중이에요…</p>`,
    login: `${field('a-email', '이메일', 'email', 'autocomplete="email" inputmode="email"')}${field('a-pw', '비밀번호', 'password', 'autocomplete="current-password"')}
      <label class="autologin"><input type="checkbox" id="a-auto" ${autoLoginOn() ? 'checked' : ''}><span>자동 로그인</span><small>앱을 다시 열어도 로그인 상태를 유지해요</small></label>${msg}
      <button class="btn primary block" data-act="aLogin" data-primary>로그인</button>
      <div class="authlinks"><button class="lnk" data-act="aGo" data-v="signup">처음이에요 · 초대 코드로 가입</button><button class="lnk" data-act="aGo" data-v="forgot">비밀번호를 잊었어요</button></div>`,
    signup: `<p class="muted">담당 트레이너(또는 관리자)에게 받은 6자리 초대 코드를 넣어 주세요. 센터를 처음 여는 관리자는 설치할 때 나온 관리자 가입 코드를 넣어요.</p>
      ${field('a-code', '초대 코드', 'text', 'autocomplete="off" autocapitalize="characters" maxlength="10" style="text-transform:uppercase;letter-spacing:.2em;font-family:var(--f-num)"')}${msg}
      <button class="btn primary block" data-act="aCheckCode" data-primary>다음</button>
      <div class="authlinks"><button class="lnk" data-act="aGo" data-v="login">이미 계정이 있어요 · 로그인</button></div>`,
    signup2: inv ? `<p class="authhi">${inv.kind === 'admin' ? '<b>센터 관리자</b>로 가입해요.' : `<b>${esc(inv.name || '')}</b> ${inv.kind === 'trainer' ? '트레이너님' : '회원님'}으로 가입해요.`}</p>
      ${field('a-email', '이메일 (로그인 아이디)', 'email', 'autocomplete="email" inputmode="email"')}
      ${field('a-pw', '비밀번호 (8자 이상)', 'password', 'autocomplete="new-password" minlength="8"')}
      ${field('a-pw2', '비밀번호 확인', 'password', 'autocomplete="new-password"')}
      <div class="consents">
        <label><input type="checkbox" id="a-c1"> <span>[필수] 개인정보 수집·이용에 동의해요 (이메일, 이름, 수업·운동 기록)</span></label>
        <label><input type="checkbox" id="a-c2"> <span>[필수] 민감정보(건강정보) 처리에 동의해요 (인바디, 식단, 체형 사진)</span></label>
        <a href="privacy.html" target="_blank" rel="noopener">개인정보 처리방침 보기</a>
      </div>${msg}
      <button class="btn primary block" data-act="aSignup" data-primary>가입하기</button>
      <div class="authlinks"><button class="lnk" data-act="aGo" data-v="signup">초대 코드 다시 입력</button></div>` : '',
    sent: `<p>${esc(AUTH.email)} 로 확인 메일을 보냈어요.</p><p class="muted">메일의 링크를 누르면 가입이 끝나요. 그다음 이 화면에서 로그인해 주세요.</p>
      <button class="btn block" data-act="aGo" data-v="login">로그인 화면으로</button>`,
    forgot: `<p class="muted">가입한 이메일로 비밀번호를 다시 정하는 링크를 보내드려요.</p>${field('a-email', '이메일', 'email', 'autocomplete="email" inputmode="email"')}${msg}
      <button class="btn primary block" data-act="aForgot" data-primary>링크 보내기</button>
      <div class="authlinks"><button class="lnk" data-act="aGo" data-v="login">로그인 화면으로</button></div>`,
    reset: `<p class="muted">새 비밀번호를 정해 주세요.</p>${field('a-pw', '새 비밀번호 (8자 이상)', 'password', 'autocomplete="new-password"')}${field('a-pw2', '새 비밀번호 확인', 'password', 'autocomplete="new-password"')}${msg}
      <button class="btn primary block" data-act="aReset" data-primary>비밀번호 바꾸기</button>`,
    claim: `<p>${esc(ME.email)} 계정이 아직 센터와 연결되지 않았어요.</p><p class="muted">트레이너(또는 관리자)에게 받은 초대 코드를 넣어 주세요.</p>
      ${field('a-code', '초대 코드', 'text', 'autocomplete="off" maxlength="10" style="text-transform:uppercase;letter-spacing:.2em;font-family:var(--f-num)"')}${msg}
      <button class="btn primary block" data-act="aClaim" data-primary>연결하기</button>
      <div class="authlinks"><button class="lnk" data-act="logout">다른 계정으로 로그인</button></div>`,
  };
  $('#app').innerHTML = `<div class="auth"><div class="authcard">
    ${BRAND_READY ? brandLogo('authlogo') : ''}
    <h1>${BRAND_READY ? esc(brandName()) : '&nbsp;'}</h1>${views[v] || ''}</div></div>`;
  { const e = $('#a-email'); if (e && AUTH.email) e.value = AUTH.email; }
  const first = $('.authcard input'); if (first && !first.value) first.focus({ preventScroll: true });
}
const authErr = m => {
  if (/Invalid login credentials/i.test(m)) return '이메일 또는 비밀번호가 맞지 않아요.';
  if (/Email not confirmed/i.test(m)) return '가입 확인 메일의 링크를 먼저 눌러 주세요.';
  if (/already registered|already been registered/i.test(m)) return '이미 가입한 이메일이에요. 로그인해 주세요.';
  if (/Password should be/i.test(m)) return '비밀번호는 8자 이상으로 정해 주세요.';
  if (/not authorized|error sending|email_address_not_authorized/i.test(m)) return '이 센터는 아직 메일 보내기가 설정되지 않았어요. 센터 관리자에게 알려 주세요. (관리자: 사용법 페이지의 "메일" 항목)';
  if (/rate limit/i.test(m)) return '요청이 너무 많아요. 잠시 뒤에 다시 시도해 주세요.';
  return m;
};
function authMsg(t) {
  AUTH.msg = t;
  let el = $('.authmsg');
  if (!el) { el = document.createElement('p'); el.className = 'authmsg'; el.setAttribute('role', 'alert'); $('[data-primary]')?.before(el); }
  el.textContent = t;
}
const val = id => ($('#' + id)?.value || '').trim();
async function authBusy(fn) {
  if (AUTH.busy) return; AUTH.busy = true;
  if ($('#a-email')) AUTH.email = val('a-email');
  const b = $('[data-primary]'); if (b) { b.disabled = true; b.dataset.t = b.textContent; b.textContent = '잠시만요…'; }
  try { await fn(); } catch (e) { authMsg(authErr(e.message || String(e))); }
  AUTH.busy = false;
  const b2 = $('[data-primary]'); if (b2 && b2.dataset.t) { b2.disabled = false; b2.textContent = b2.dataset.t; }
}

Object.assign(ACT, {
  aGo(el) { AUTH.view = el.dataset.v; AUTH.msg = ''; renderAuth(); },
  aLogin() { authBusy(async () => {
    const email = val('a-email'), password = $('#a-pw').value;
    if (!email || !password) return authMsg('이메일과 비밀번호를 입력해 주세요.');
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    setAutoLogin(!!$('#a-auto')?.checked);
    AUTH.msg = ''; await afterLogin();
  }); },
  aCheckCode() { authBusy(async () => {
    const code = val('a-code').toUpperCase();
    if (code.length !== 6 && code.length !== 10) return authMsg('초대 코드 6자리를 입력해 주세요. (관리자 가입 코드는 10자리)');
    const { data, error } = await sb.rpc('check_invite', { p_code: code });
    if (error) throw error;
    if (!data || data.kind === 'invalid') return authMsg('사용할 수 없는 코드예요. 이미 가입했거나 잘못 입력했을 수 있어요.');
    AUTH.code = code; AUTH.invite = data; AUTH.msg = ''; AUTH.view = 'signup2'; renderAuth();
  }); },
  aSignup() { authBusy(async () => {
    const email = val('a-email'), pw = $('#a-pw').value, pw2 = $('#a-pw2').value;
    AUTH.email = email;
    if (!email) return authMsg('이메일을 입력해 주세요.');
    if (pw.length < 8) return authMsg('비밀번호는 8자 이상으로 정해 주세요.');
    if (pw !== pw2) return authMsg('비밀번호 확인이 달라요.');
    if (!$('#a-c1').checked || !$('#a-c2').checked) return authMsg('필수 동의 두 가지에 체크해 주세요.');
    const { data, error } = await sb.auth.signUp({ email, password: pw, options: { data: { invite_code: AUTH.code, consent: 'true' }, emailRedirectTo: location.origin + location.pathname } });
    if (error) throw error;
    if (data.session) { await afterLogin(); return; }
    AUTH.view = 'sent'; AUTH.msg = ''; renderAuth();
  }); },
  aForgot() { authBusy(async () => {
    const email = val('a-email'); if (!email) return authMsg('이메일을 입력해 주세요.');
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    if (error) throw error;
    AUTH.msg = ''; AUTH.view = 'login'; renderAuth(); toast('메일을 보냈어요. 메일의 링크를 눌러 새 비밀번호를 정해 주세요.');
  }); },
  aReset() { authBusy(async () => {
    const pw = $('#a-pw').value, pw2 = $('#a-pw2').value;
    if (pw.length < 8) return authMsg('비밀번호는 8자 이상으로 정해 주세요.');
    if (pw !== pw2) return authMsg('비밀번호 확인이 달라요.');
    const { error } = await sb.auth.updateUser({ password: pw });
    if (error) throw error;
    toast('비밀번호를 바꿨어요.'); await afterLogin();
  }); },
  aClaim() { authBusy(async () => {
    const code = val('a-code').toUpperCase();
    const { data, error } = await sb.rpc('claim_invite', { p_code: code });
    if (error) throw error;
    if (data === 'member' || data === 'trainer' || data === 'admin') { AUTH.msg = ''; await afterLogin(); return; }
    authMsg('사용할 수 없는 코드예요. 코드를 다시 확인해 주세요.');
  }); },
  async logout() { try { await sb.auth.signOut(); } catch (e) {} location.hash = ''; location.reload(); },
  account() { openModal('account'); },
  enablePush() { enablePush(); },
  newTrainer() { openModal('trainer', { name: '', spec: '' }); },
  saveTrainer() {
    const d = M.draft; if (!d.name.trim()) { toast('이름을 입력해 주세요.'); return; }
    const t = { id: uid('t'), name: d.name.trim(), spec: d.spec.trim(), code: inviteCode(), joined: false };
    S.trainers.push(t); save(); closeModal(); render();
    toast(`${t.name} 트레이너를 추가했어요. 초대 코드 ${t.code}를 전달해 주세요.`);
  },
});

Object.assign(MODALS, {
  account() {
    const roleTxt = { admin: '센터 관리자', trainer: '트레이너', member: '회원' }[ME.role] || '';
    return shell('내 계정', whoAmI(), `${esc(ME.email)} · ${roleTxt}`,
      `${ME.role === 'admin' ? '<button class="btn block" data-act="brandOpen">센터 설정 · 이름, 로고, 색상</button>' : ''}${pushBlock()}<p class="muted small"><a href="guide.html#use" target="_blank" rel="noopener">앱 사용법 보기</a></p><p class="muted small">비밀번호를 바꾸려면 로그아웃한 뒤 로그인 화면의 "비밀번호를 잊었어요"를 눌러 주세요.</p>`,
      '<button class="btn danger" data-act="logout">로그아웃</button><button class="btn primary" data-act="closeModal">닫기</button>');
  },
  trainer() {
    const d = M.draft;
    return shell('관리자', '트레이너 추가', '추가하면 6자리 초대 코드가 생겨요. 트레이너는 그 코드로 가입해요.',
      `${fld('이름', `<input type="text" id="trn" ${bind('name', d.name)}>`)}${fld('전문 분야', `<input type="text" id="trs" ${bind('spec', d.spec)} placeholder="예) 다이어트 · 체형 교정">`)}`,
      '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="saveTrainer">추가</button>');
  },
});

/* ---------- 푸시 알림 ---------- */
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function pushSupport() {
  if (!LIVE) return 'demo';
  if (!CFG.vapidPublicKey) return 'nokey';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return isIOS && !isStandalone() ? 'ios-install' : 'unsupported';
  return Notification.permission;
}
function pushBlock() {
  const st = pushSupport();
  const txt = {
    demo: '체험 모드에서는 휴대폰 알림이 가지 않아요.',
    nokey: '알림 키가 아직 설정되지 않았어요. 관리자에게 알려 주세요.',
    'ios-install': '아이폰은 사파리 아래쪽 공유 버튼 → "홈 화면에 추가"로 앱을 설치한 뒤, 설치된 앱에서 알림을 켤 수 있어요.',
    unsupported: '이 브라우저는 알림을 지원하지 않아요. 크롬이나 사파리(홈 화면에 추가)를 써 주세요.',
    denied: '알림이 차단돼 있어요. 휴대폰 설정 → 알림에서 이 앱(또는 브라우저)의 알림을 허용해 주세요.',
    granted: '이 기기에서 수업 알림을 받고 있어요.',
    default: '이 기기에서 수업 전날 알림(저녁 8시)을 받으려면 아래 버튼을 눌러 주세요.',
  }[st] || '';
  const btn = st === 'default' ? '<button class="btn primary block" data-act="enablePush">이 기기에서 알림 받기</button>'
    : st === 'granted' ? '<button class="btn block" data-act="enablePush">알림 다시 연결하기</button>' : '';
  return `<div class="pushbox"><p class="eyebrow">휴대폰 알림</p><p class="small">${txt}</p>${btn}</div>`;
}
function b64ToU8(s) { const p = '='.repeat((4 - s.length % 4) % 4); const b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...b].map(c => c.charCodeAt(0))); }
// 이 기기를 지금 로그인한 계정의 알림 받는 기기로 등록해요.
// 같은 휴대폰을 다른 계정이 먼저 등록해 둔 경우(보안 규칙에 막힘)에는 알림 주소를 새로 받아서 다시 등록해요.
async function registerPush(silent) {
  const reg = await navigator.serviceWorker.register('sw.js');
  await navigator.serviceWorker.ready;
  const key = b64ToU8(CFG.vapidPublicKey);
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const save = s => { const j = s.toJSON(); return sb.from('push_subscriptions').upsert({ endpoint: j.endpoint, user_id: ME.id, keys: j.keys }, { onConflict: 'endpoint' }); };
  let { error } = await save(sub);
  if (error && /row-level security|42501|permission/i.test(`${error.message} ${error.code}`)) {
    try { await sub.unsubscribe(); } catch (_) {}
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    ({ error } = await save(sub));
  }
  if (error) throw error;
}
async function enablePush() {
  const st = pushSupport();
  if (!['default', 'granted'].includes(st)) { toast('이 기기에서는 알림을 켤 수 없어요. 안내 문구를 확인해 주세요.'); return; }
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { toast('알림을 허용하지 않았어요.'); if (M) renderModal(); return; }
    await registerPush();
    toast('이 기기에서 수업 알림을 받아요.'); if (M) renderModal();
  } catch (e) { console.error(e); toast(`알림을 켜지 못했어요. (${e.message || e})`); }
}
// 이미 알림을 허용한 기기에서 로그인하면, 그 계정으로 조용히 다시 연결해요
function autoPush() {
  try { if (pushSupport() === 'granted' && ME && ME.id && ME.role !== 'pending') registerPush(true).catch(e => console.warn('push', e)); } catch (_) {}
}

/* ---------- 시작 ---------- */
async function afterLogin() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) { AUTH.view = 'login'; renderAuth(); return; }
  let { data: p, error: pe } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (pe) { ME = { id: user.id, email: user.email, role: 'pending' }; AUTH.view = 'login'; renderAuth(); authMsg(`계정 정보를 읽지 못했어요. 관리자에게 이 문구를 전달해 주세요: ${pe.message}`); return; }
  ME = { id: user.id, email: user.email, role: p?.role || 'pending', notify: p?.notify };
  if (!p || p.role === 'pending') { AUTH.view = 'claim'; renderAuth(); return; }
  ME_T = p.trainer_id || ''; ME_M = p.member_id || '';
  ui.role = p.role; ui.view = NAV[p.role][0][0]; ui.memberId = null;
  AUTH.view = 'loading'; renderAuth();
  await loadAll();
  render();
  autoPush();
  if (p.role === 'admin' && !(S.brand && S.brand.name)) ACT.brandOpen();
}
async function boot() {
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (!LIVE) { initDemo(); applyBrand(S.brand); render(); return; }
  document.body.classList.add('live');
  AUTH.view = 'loading'; renderAuth();
  sb.auth.onAuthStateChange((ev) => {
    if (ev === 'PASSWORD_RECOVERY') { AUTH.view = 'reset'; AUTH.msg = ''; setTimeout(renderAuth, 0); }
  });
  const bErr = await fetchBrand();
  if (bErr) AUTH.msg = bErr;
  renderAuth();
  try {
    let { data: { session } } = await sb.auth.getSession();
    if (IS_RECOVERY) { if (session) { AUTH.view = 'reset'; AUTH.msg = ''; } else { AUTH.view = 'login'; AUTH.msg = '링크가 만료됐어요. 비밀번호 찾기를 다시 해 주세요.'; } renderAuth(); return; }
    // 자동 로그인을 끄고 로그인했다면, 앱(브라우저)을 완전히 닫았다 다시 열 때 로그아웃
    if (session && !autoLoginOn() && !sessAlive()) { try { await sb.auth.signOut({ scope: 'local' }); } catch (e) {} session = null; }
    if (session) await afterLogin(); else { AUTH.view = 'login'; renderAuth(); }
  } catch (e) { AUTH.view = 'login'; AUTH.msg = `서버에 연결하지 못했어요. (${e.message || e})`; renderAuth(); }
}
// 앱으로 돌아오면 최신 데이터로 새로고침 (다른 사람이 쓴 기록 반영)
document.addEventListener('visibilitychange', async () => {
  if (!LIVE || document.hidden || !SNAP || M || syncing || syncPending) return;
  if (Date.now() - LAST_LOAD < 60e3) return;
  try { await loadAll(); render(); } catch (e) {}
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.closest?.('.authcard') && e.target.tagName === 'INPUT' && !e.isComposing) {
    e.preventDefault(); $('[data-primary]')?.click();
  }
});
boot();
