/* =====================================================================
   센터 꾸미기: 이름 · 로고 · 색
   - 관리자가 [센터 설정]에서 정한 값(S.brand)을 화면 전체에 입혀요
   - 로그인 전에도 보여야 해서, 이 값만 서버에서 공개로 읽어요 (get_brand)
   - privacy.html 에서도 같은 파일을 써요
   ===================================================================== */
const BRAND_LIVE = !!(window.GYM_CONFIG && GYM_CONFIG.supabaseUrl && GYM_CONFIG.supabaseAnonKey);
const DEFAULT_COLOR = '#2456E6';
const BRAND_CACHE = 'gym_brand';
let BRAND = {}, BRAND_READY = !BRAND_LIVE;
const brandName = () => (BRAND.name || '').trim() || (BRAND_LIVE ? '우리 센터' : '오늘의 GYM');
const bEsc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- 색 계산 ---------- */
const isHex = s => /^#[0-9a-f]{6}$/i.test(String(s || ''));
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const toLin = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGam = v => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const lum = h => { const [r, g, b] = hexRgb(h).map(toLin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// 사람 눈에 맞춘 색 공간(OKLCH): 밝기만 바꿔도 색감이 유지돼요
function toLch(hex) {
  const [r, g, b] = hexRgb(hex).map(toLin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), Math.atan2(B, A)];
}
function fromLch(L, C, h) {
  for (let c = C; ; c = Math.max(0, c - 0.005)) { // 화면에 없는 색이면 채도를 줄여요
    const a = c * Math.cos(h), b = c * Math.sin(h);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
    if (c === 0 || rgb.every(v => v >= -0.0005 && v <= 1.0005)) return '#' + rgb.map(v => Math.round(toGam(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, '0')).join('');
  }
}
// 배경 위에서 글자로 읽히는 밝기(명암비 4.5 이상)가 될 때까지 밝기를 옮겨요
function readable(hex, bgs, dir) {
  let [L, C, h] = toLch(hex), c = hex;
  for (let i = 0; i < 60 && bgs.some(b => contrast(c, b) < 4.5); i++) { L += dir * 0.015; if (L <= 0 || L >= 1) break; c = fromLch(L, C, h); }
  return c;
}
const onColor = h => (contrast('#FFFFFF', h) >= 3.2 ? '#FFFFFF' : '#14161A');

function brandPalette(b) {
  const color = isHex(b.color) ? b.color : DEFAULT_COLOR, [L, C, h] = toLch(color), k = Math.min(1, C / 0.1);
  const n = (l, c) => fromLch(l, c * k, h);
  const bg = isHex(b.bg) ? b.bg : n(0.968, 0.004), surface = isHex(b.surface) ? b.surface : '#FFFFFF', soft = fromLch(0.95, Math.min(C, 0.032), h);
  const fg = isHex(b.fg) ? b.fg : n(0.22, 0.016);
  const light = { bg, surface, 'surface-2': isHex(b.bg) ? shade(b.bg, 0.028) : n(0.94, 0.01), line: isHex(b.bg) ? shade(b.bg, 0.075) : n(0.893, 0.014), fg, muted: readable(isHex(b.fg) ? mixL(b.fg, 0.2) : n(0.48, 0.018), [bg, surface], lum(surface) > 0.3 ? -1 : 1),
    accent: color, 'accent-soft': soft, 'on-accent': onColor(color), 'accent-ink': readable(color, [surface, bg, soft], -1), body: n(0.91, 0.014), muscle: n(0.815, 0.02) };
  const dAcc = fromLch(Math.max(L, 0.7), C, h), dSurf = n(0.212, 0.01), dSoft = fromLch(0.31, Math.min(C, 0.055), h);
  const dark = { bg: n(0.172, 0.008), surface: dSurf, 'surface-2': n(0.256, 0.012), line: n(0.325, 0.015), fg: n(0.945, 0.006), muted: n(0.72, 0.015),
    accent: dAcc, 'accent-soft': dSoft, 'on-accent': onColor(dAcc), 'accent-ink': readable(dAcc, [dSurf, dSoft], 1), body: n(0.285, 0.014), muscle: n(0.385, 0.02) };
  return { light, dark };
}
function shade(hex, d) { const [L, C, h] = toLch(hex); return fromLch(L > 0.5 ? L - d : L + d, C, h); }
function mixL(hex, d) { const [L, C, h] = toLch(hex); return fromLch(L < 0.5 ? L + d : L - d, C, h); }
// 직접 고른 색이 읽기 어려우면 알려줘요
function brandWarnings(b) {
  const p = brandPalette(b).light, w = [];
  if (contrast(p.fg, p.surface) < 4.5) w.push('글자색이 카드색과 비슷해서 글이 잘 안 보여요.');
  if (contrast(p.fg, p.bg) < 4.5) w.push('글자색이 배경색과 비슷해서 글이 잘 안 보여요.');
  return w;
}

/* ---------- 로고 ---------- */
const firstLetter = () => [...brandName()].find(c => /[\p{L}\p{N}]/u.test(c)) || 'G';
function brandLogo(cls) {
  if (BRAND.logo) return `<img class="${cls}" src="${bEsc(BRAND.logo)}" alt="">`;
  return `<span class="${cls} mono" aria-hidden="true"><svg viewBox="0 0 100 100"><rect width="100" height="100" rx="24"/><text x="50" y="53" text-anchor="middle" dominant-baseline="central">${bEsc(firstLetter())}</text></svg></span>`;
}

/* ---------- 화면에 입히기 ---------- */
function applyBrand(b) {
  BRAND = b && typeof b === 'object' ? b : {};
  const p = brandPalette(BRAND), css = o => Object.entries(o).map(([k, v]) => `--${k}:${v}`).join(';');
  let st = document.getElementById('brandcss'); if (!st) { st = document.createElement('style'); st.id = 'brandcss'; document.head.appendChild(st); }
  st.textContent = `:root{${css(p.light)}}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){${css(p.dark)}}}:root[data-theme="dark"]{${css(p.dark)}}`;
  const mode = BRAND.mode === 'light' || BRAND.mode === 'dark' ? BRAND.mode : '';
  if (mode) document.documentElement.dataset.theme = mode; else delete document.documentElement.dataset.theme;
  const set = (sel, attr, v) => { const e = document.querySelector(sel); if (e && v) e.setAttribute(attr, v); };
  if (!document.body.dataset.page) document.title = brandName();
  set('meta[name="theme-color"]', 'content', p.light.accent);
  set('meta[name="apple-mobile-web-app-title"]', 'content', brandName());
  set('link[rel="icon"]', 'href', BRAND.icon192); set('link[rel="apple-touch-icon"]', 'href', BRAND.icon192); set('link[rel="manifest"]', 'href', BRAND.manifest);
  if (BRAND_LIVE) try { localStorage.setItem(BRAND_CACHE, JSON.stringify(BRAND)); } catch (e) {}
}
// 로그인 전: 서버에서 센터 이름·로고·색만 읽어요. 문제가 있으면 안내 문구를 돌려줘요
async function fetchBrand() {
  let msg = '';
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(`${GYM_CONFIG.supabaseUrl}/rest/v1/rpc/get_brand`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: GYM_CONFIG.supabaseAnonKey }, body: '{}', signal: ctl.signal });
    clearTimeout(t);
    if (r.ok) { const d = await r.json(); applyBrand(d.brand); GYM_CONFIG.vapidPublicKey = d.push || ''; }
    else msg = r.status === 404 ? '데이터베이스 설치가 아직 안 됐어요. Supabase SQL Editor에서 setup.sql을 실행해 주세요.'
      : r.status === 401 ? 'Supabase 키가 맞지 않아요. Vercel의 SUPABASE_PUBLISHABLE_KEY 값을 확인해 주세요.' : `서버 설정을 읽지 못했어요. (${r.status})`;
  } catch (e) { msg = '서버에 연결하지 못했어요. 인터넷 연결이나 Supabase 주소를 확인해 주세요.'; }
  BRAND_READY = true;
  return msg;
}
if (BRAND_LIVE) { try { const c = JSON.parse(localStorage.getItem(BRAND_CACHE) || 'null'); if (c) { applyBrand(c); BRAND_READY = true; } else applyBrand({}); } catch (e) { applyBrand({}); } }
else applyBrand({});
