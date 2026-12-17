/* =====================================================================
   관리자: 센터 설정 (이름 · 로고 · 색 · 개인정보 처리방침 정보 · 알림 연결)
   ===================================================================== */
const BRAND_PRESETS = [['#2456E6', '파랑'], ['#0E7C66', '초록'], ['#E4572E', '주황'], ['#D7263D', '빨강'], ['#7B3FE4', '보라'], ['#E83E8C', '분홍'], ['#FFC400', '노랑'], ['#1F2430', '검정']];
const BTABS = [['look', '이름 · 로고'], ['color', '색상'], ['info', '개인정보 안내'], ['push', '휴대폰 알림']];
let PUSHST = null; // 알림 연결 상태

const colorRow = (k, label, v, auto) => `<div class="colrow"><span>${label}</span><label class="swatch" style="--sw:${esc(v || auto)}"><input type="color" data-bcolor="${k}" value="${esc(v || auto)}" aria-label="${label}"></label><input type="text" class="num hexin" data-bhex="${k}" value="${esc((v || '').toUpperCase())}" placeholder="자동" maxlength="7" aria-label="${label} 색상 코드">${k !== 'color' ? `<button class="btn sm ghost" data-act="bAuto" data-k="${k}" ${v ? '' : 'disabled'}>자동</button>` : ''}</div>`;

MODALS.brand = function () {
  const d = M.draft, p = brandPalette(d).light, tab = d._tab;
  const warn = brandWarnings(d);
  const look = `${fld('앱에 보이는 이름', `<input type="text" id="brn" maxlength="20" ${bind('name', d.name)} placeholder="예) 오늘의 GYM">`)}
    <div class="field">로고<div class="logoedit">${d.logo ? `<img src="${esc(d.logo)}" alt="지금 로고">` : `<span class="monoprev">${brandLogo('logo')}</span>`}<div><label class="btn sm upl">${d.logo ? '로고 바꾸기' : '로고 올리기'}<input class="vh" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" data-blogo="1"></label>${d.logo ? '<button class="btn sm ghost" data-act="bLogoDel">로고 빼기</button>' : ''}<p class="muted small">정사각형 이미지가 가장 예뻐요. 배경이 투명한 PNG도 돼요. 로고가 없으면 이름 첫 글자로 만들어 줘요.</p></div></div></div>
    <div class="field">로고 배경 (휴대폰 홈 화면 아이콘)<div class="cntchips">${[['white', '흰색'], ['color', '대표색'], ['black', '검정']].map(([k, l]) => `<button class="chip ${(d.iconBg || 'white') === k ? 'on' : ''}" data-act="bSet" data-k="iconBg" data-v="${k}">${l}</button>`).join('')}</div></div>
    <p class="muted small">회원에게 나눠 줄 <a href="install.html" target="_blank" rel="noopener">앱 설치 안내지 만들기</a> (A4, QR 포함). 이름과 로고를 저장한 뒤에 열어 주세요.</p>`;
  const color = `<div class="field">대표색<div class="presets">${BRAND_PRESETS.map(([c, n]) => `<button class="preset ${(d.color || DEFAULT_COLOR).toUpperCase() === c ? 'on' : ''}" style="--sw:${c}" data-act="bSet" data-k="color" data-v="${c}" aria-label="${n}" title="${n}"></button>`).join('')}</div></div>
    ${colorRow('color', '직접 고르기', d.color || DEFAULT_COLOR, DEFAULT_COLOR)}
    <p class="muted small">버튼, 메뉴, 그래프 색이 함께 바뀌어요. 글자는 잘 읽히도록 진하기를 자동으로 맞춰요.</p>
    <div class="field">화면 모드<div class="cntchips">${[['', '휴대폰 설정 따르기'], ['light', '항상 밝게'], ['dark', '항상 어둡게']].map(([k, l]) => `<button class="chip ${(d.mode || '') === k ? 'on' : ''}" data-act="bSet" data-k="mode" data-v="${k}">${l}</button>`).join('')}</div></div>
    <details class="mgmt" ${d.bg || d.surface || d.fg || d._more ? 'open' : ''}><summary>배경 · 카드 · 글자 색도 바꾸기</summary><div class="colrows">
     ${colorRow('bg', '배경색', d.bg, p.bg)}${colorRow('surface', '카드색', d.surface, p.surface)}${colorRow('fg', '글자색', d.fg, p.fg)}
     <p class="muted small">밝은 화면에만 적용돼요. 비워 두면 대표색에 맞춰 자동으로 정해요.</p></div></details>
    ${warn.map(w => `<p class="authmsg" role="alert">${w}</p>`).join('')}`;
  const info = `<p class="muted small">회원이 가입할 때 보는 <a href="privacy.html" target="_blank" rel="noopener">개인정보 처리방침</a>에 들어가요. 회원을 받기 전에 꼭 채워 주세요. 게시 전에 전문가 검토를 권장해요.</p>
    ${fld('정식 상호 (사업자등록증 이름)', `<input type="text" id="brf" ${bind('full', d.full)} placeholder="예) 오늘의짐 퍼스널트레이닝">`)}
    <div class="grid2">${fld('보호책임자 이름', `<input type="text" id="bro" ${bind('officer', d.officer)}>`)}${fld('직책', `<input type="text" id="brt" ${bind('officerTitle', d.officerTitle)} placeholder="예) 대표">`)}</div>
    <div class="grid2">${fld('연락처', `<input type="tel" id="brp" ${bind('phone', d.phone)}>`)}${fld('이메일', `<input type="email" id="bre" ${bind('email', d.email)}>`)}</div>
    <div class="grid2">${fld('시행일', `<input type="date" id="brd" ${bind('effective', d.effective)}>`)}${fld('이용 종료 뒤 보관 기간', `<input type="text" id="brk" ${bind('retention', d.retention)} placeholder="예) 1년">`)}</div>`;
  const st = PUSHST, ok = v => `<span class="pill ${v ? 'done' : 'warn'}">${v ? '됨' : '안 됨'}</span>`;
  const push = !LIVE ? '<p class="muted">체험 모드에서는 알림을 연결할 수 없어요. 내 서버에 설치한 뒤에 쓸 수 있어요.</p>'
    : `<p class="muted small">수업 전날 저녁 8시 알림과, 회원이 식단·운동을 기록했을 때 오는 알림이에요. Supabase에 send-reminders 함수를 먼저 올린 다음 아래 버튼을 눌러 주세요. <a href="guide.html#push" target="_blank" rel="noopener">방법 보기</a></p>
     <dl class="anat pushst"><dt>알림 함수 연결</dt><dd>${st ? ok(st.linked) : '확인 중…'}</dd><dt>10분마다 확인</dt><dd>${st ? ok(st.cron) : '확인 중…'}${st?.error ? `<br><small class="muted">${esc(st.error)}</small>` : ''}</dd><dt>마지막 확인</dt><dd class="num">${st ? (st.last_run ? fmtStamp(st.last_run) : '아직 없어요') : '확인 중…'}</dd></dl>
     <button class="btn primary block" data-act="pushLink">${st?.linked ? '다시 연결하기' : '알림 연결하기'}</button>
     ${st?.linked ? `${pushBlock()}<button class="btn block" data-act="pushTest">관리자 휴대폰으로 시험 알림 보내기</button>` : ''}`;
  return shell('관리자', '센터 설정', '저장하면 모든 사람의 앱에 적용돼요', `<div class="tabs" role="tablist">${BTABS.map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? 'on' : ''}" data-act="bTab" data-v="${k}">${l}</button>`).join('')}</div>
    ${tab === 'look' || tab === 'color' ? `<div class="brprev" aria-label="미리보기"><div class="brand">${d.logo ? `<img class="logo" src="${esc(d.logo)}" alt="">` : brandLogo('logo')}<span class="bname">${esc(brandName())}</span></div><div><span class="pill plan">PT 수업</span><button class="btn sm primary" tabindex="-1" type="button">버튼</button></div></div>` : ''}
    ${{ look, color, info, push }[tab]}`,
    '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="brandSave">저장</button>');
};
const draftBrand = d => Object.fromEntries(Object.entries(d).filter(([k]) => !k.startsWith('_')));
function previewBrand() { applyBrand(draftBrand(M.draft)); }
async function loadPushStatus() { if (!LIVE) return; const { data } = await sb.rpc('reminder_status'); PUSHST = data || {}; if (M?.kind === 'brand' && M.draft._tab === 'push') renderModal(); }

function imageToPng(file, max) {
  return new Promise((res, rej) => {
    const fr = new FileReader(); fr.onerror = rej;
    fr.onload = () => { const img = new Image(); img.onerror = rej; img.onload = () => {
      const w = img.naturalWidth || max, h = img.naturalHeight || max, k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/png'));
    }; img.src = fr.result; };
    fr.readAsDataURL(file);
  });
}
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => rej(new Error('로고 이미지를 읽지 못했어요')); i.src = src; });
// 휴대폰 홈 화면 아이콘 만들기 (가장자리가 둥글게 잘려도 로고가 안 잘리게 여백을 둬요)
async function makeIcon(b, size) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = size;
  const col = isHex(b.color) ? b.color : DEFAULT_COLOR;
  if (b.logo) {
    x.fillStyle = { color: col, black: '#101114' }[b.iconBg] || '#FFFFFF'; x.fillRect(0, 0, size, size);
    const i = await loadImg(b.logo), box = size * 0.74, k = box / Math.max(i.width, i.height), w = i.width * k, h = i.height * k;
    x.drawImage(i, (size - w) / 2, (size - h) / 2, w, h);
  } else {
    x.fillStyle = col; x.fillRect(0, 0, size, size); x.fillStyle = onColor(col); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.font = `700 ${Math.round(size * 0.5)}px "IBM Plex Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif`;
    const ch = [...(b.name || '')].find(q => /[\p{L}\p{N}]/u.test(q)) || 'G', m = x.measureText(ch);
    x.fillText(ch, size / 2, size / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  }
  return c.toDataURL('image/png');
}
async function putMedia(path, blob, type) {
  const { error } = await sb.storage.from('media').upload(path, blob, { contentType: type, upsert: true, cacheControl: '31536000' });
  if (error) throw error;
  return sb.storage.from('media').getPublicUrl(path).data.publicUrl;
}
async function publishBrand(b, old) {
  const ts = Date.now();
  if (b.logo && b.logo.startsWith('data:')) b.logo = await putMedia(`brand/logo-${ts}.png`, dataUrlToBlob(b.logo), 'image/png');
  b.icon512 = await putMedia(`brand/icon-512-${ts}.png`, dataUrlToBlob(await makeIcon(b, 512)), 'image/png');
  b.icon192 = await putMedia(`brand/icon-192-${ts}.png`, dataUrlToBlob(await makeIcon(b, 192)), 'image/png');
  const home = new URL('./', location.href).href.split(/[?#]/)[0], pal = brandPalette(b);
  const mf = { id: home, name: b.name, short_name: b.name, description: `${b.name} 회원 관리`, lang: 'ko', start_url: home, scope: home, display: 'standalone', background_color: pal.light.bg, theme_color: pal.light.accent,
    icons: [['192', b.icon192], ['512', b.icon512]].flatMap(([s, src]) => ['any', 'maskable'].map(purpose => ({ src, sizes: `${s}x${s}`, type: 'image/png', purpose }))) };
  b.manifest = await putMedia(`brand/manifest-${ts}.json`, new Blob([JSON.stringify(mf)], { type: 'application/json' }), 'application/json');
  return () => { for (const k of ['logo', 'icon512', 'icon192', 'manifest']) if (old[k] && old[k] !== b[k]) removeStored('media', old[k]).catch(() => {}); };
}

Object.assign(ACT, {
  brandOpen() {
    if (ui.role !== 'admin') return;
    const b = S.brand || {}; if (M) { M = null; }
    openModal('brand', { name: '', full: '', officer: '', officerTitle: '대표', phone: '', email: '', effective: TODAY_ISO, retention: '1년', color: DEFAULT_COLOR, ...clone(b), _tab: 'look' });
  },
  bTab(el) { M.draft._tab = el.dataset.v; renderModal(); if (el.dataset.v === 'push') loadPushStatus().catch(() => {}); },
  bSet(el) { M.draft[el.dataset.k] = el.dataset.v; previewBrand(); renderModal(); },
  bAuto(el) { M.draft[el.dataset.k] = ''; M.draft._more = true; previewBrand(); renderModal(); },
  bLogoDel() { M.draft.logo = ''; previewBrand(); renderModal(); },
  async brandSave(el) {
    const me = M, b = draftBrand(me.draft); b.name = String(b.name || '').trim();
    if (!b.name) { me.draft._tab = 'look'; renderModal(); toast('앱에 보이는 이름을 입력해 주세요.'); $('#brn')?.focus(); return; }
    if (el && el.setAttribute) { el.disabled = true; el.textContent = '저장 중…'; }
    let cleanup = () => {};
    if (LIVE) {
      try { cleanup = await publishBrand(b, S.brand || {}); }
      catch (e) { console.error(e); toast(`로고를 올리지 못했어요. (${e.message || e})`); if (M === me) renderModal(); return; }
    }
    S.brand = b; save(); if (M === me) closeModal(); applyBrand(S.brand); render();
    toast('센터 설정을 저장했어요.'); setTimeout(cleanup, 4000);
  },
  async pushLink() {
    toast('알림 함수를 연결하고 있어요…');
    const { data, error } = await sb.functions.invoke('send-reminders', { body: { setup: true, url: `${CFG.supabaseUrl}/functions/v1/send-reminders` } });
    if (error || !data?.publicKey) { toast('알림 함수를 찾지 못했어요. Supabase에 send-reminders 함수를 올리고 Verify JWT를 껐는지 확인해 주세요.'); return; }
    CFG.vapidPublicKey = data.publicKey; await loadPushStatus(); toast('알림을 연결했어요. 이제 휴대폰마다 [이 기기에서 알림 받기]를 눌러 주세요.');
  },
  async pushTest() {
    const { data, error } = await sb.functions.invoke('send-reminders', { body: { test: true } });
    if (error) { toast('시험 알림을 보내지 못했어요. 잠시 뒤에 다시 눌러 주세요.'); return; }
    toast(data.sent ? `시험 알림을 ${data.sent}대에 보냈어요.` : data.admin_devices ? `보내지 못했어요. (${data.error || '알 수 없는 오류'})` : '알림을 켠 관리자 휴대폰이 없어요. 위에서 [이 기기에서 알림 받기]를 먼저 눌러 주세요.');
  },
});
// 저장하지 않고 닫으면 원래 모습으로
const _closeModalBrand = closeModal;
closeModal = function () { const was = M && M.kind === 'brand'; const r = _closeModalBrand.apply(this, arguments); if (was) { applyBrand(S.brand); render(); } return r; };

document.addEventListener('input', e => {
  if (!M || M.kind !== 'brand') return; const el = e.target;
  if (el.dataset.bcolor) { M.draft[el.dataset.bcolor] = el.value; el.parentElement.style.setProperty('--sw', el.value); const h = $(`[data-bhex="${el.dataset.bcolor}"]`); if (h) h.value = el.value.toUpperCase(); previewBrand(); }
  if (el.dataset.bhex) { let v = el.value.trim(); if (v && v[0] !== '#') v = '#' + v; if (isHex(v)) { M.draft[el.dataset.bhex] = v; previewBrand(); } }
  if (el.dataset.bind === 'name') { previewBrand(); const n = $('.brprev .bname'); if (n) n.textContent = brandName(); const t = $$b('.brprev svg text, .monoprev svg text'); t.forEach(x => { x.textContent = firstLetter(); }); }
});
const $$b = s => [...document.querySelectorAll('#modal ' + s.split(',').join(',#modal '))];
document.addEventListener('change', async e => {
  if (!M || M.kind !== 'brand') return; const el = e.target;
  if (el.dataset.bcolor || el.dataset.bhex) { if (el.dataset.bhex && el.value.trim() === '' && el.dataset.bhex !== 'color') M.draft[el.dataset.bhex] = ''; M.draft._more = M.draft._more || !['color'].includes(el.dataset.bcolor || el.dataset.bhex); previewBrand(); renderModal(); return; }
  if (el.dataset.blogo && el.files?.[0]) {
    const me = M;
    try { me.draft.logo = await imageToPng(el.files[0], 512); if (M === me) { previewBrand(); renderModal(); } }
    catch (_) { toast('이미지를 읽지 못했어요. PNG나 JPG 파일을 골라 주세요.'); }
  }
});
