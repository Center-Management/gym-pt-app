/* =====================================================================
   음식 성분표 + 식단 자동 계산 (AI 없이, 센터가 등록한 표로 계산)
   - 관리자: 운동·음식 메뉴의 [음식 성분표]에서 100g당 탄·단·지·칼로리와 단위(1개=50g 등)를 관리
   - 회원·트레이너: "현미밥 200g", "계란 2개", "프로틴 1스쿱"처럼 적으면 표를 보고 자동 계산
   - 기본 목록은 일반 영양 자료 기준의 참고값 → 센터에서 확인·수정해서 쓰세요
   ===================================================================== */
// [이름, 탄, 단, 지, 당, kcal (100g 또는 100ml당), 단위 이름, 1단위 양, 음료면 1(ml 기준)]
// 마지막 칸: 1 = 음료(100ml 기준), 2 = 1개·1그릇 기준(값이 1단위 기준)
// 10번째 칸(선택): 다른 이름·오타 목록 (예: ['소세지', '삼각김밤'])
const FOOD_ROW = ([name, carb, protein, fat, sugar, kcal, unitName, unitG, ml, alias], id) => ({ id, name, carb, protein, fat, sugar, kcal, unitName, unitG, base: ml === 2 ? 'unit' : ml ? 'ml' : 'g', ...(alias ? { alias } : {}) });
const DEFAULT_FOODS = [
  ['흰쌀밥', 33, 2.6, 0.3, 0.1, 147, '공기', 210], ['현미밥', 32, 2.9, 0.9, 0.4, 150, '공기', 210], ['잡곡밥', 32.5, 3.2, 0.7, 0.3, 150, '공기', 210],
  ['오트밀', 66.3, 16.9, 6.9, 1, 389, '', 0], ['고구마', 30, 1.5, 0.2, 6, 130, '개', 150], ['감자', 19, 2, 0.1, 0.8, 85, '개', 150],
  ['통밀빵', 41, 13, 3.4, 4, 247, '장', 35], ['식빵', 49, 9, 3.2, 5, 265, '장', 35], ['바나나', 22.8, 1.1, 0.3, 12.2, 89, '개', 120],
  ['사과', 13.8, 0.3, 0.2, 10.4, 52, '개', 250], ['블루베리', 14.5, 0.7, 0.3, 10, 57, '컵', 150], ['방울토마토', 3.9, 0.9, 0.2, 2.6, 18, '개', 15],
  ['닭가슴살(익힌)', 0, 31, 3.6, 0, 165, '팩', 100], ['닭가슴살(생)', 0, 23, 1.9, 0, 109, '', 0], ['계란', 1.1, 12.6, 10.6, 1.1, 155, '개', 50],
  ['계란 흰자', 0.7, 10.9, 0.2, 0.7, 52, '개', 33], ['소고기 우둔', 0, 22, 4, 0, 130, '', 0], ['소고기 부채살', 0, 24, 15, 0, 235, '', 0],
  ['돼지 안심', 0, 22, 3.5, 0, 121, '', 0], ['삼겹살', 0, 17, 35, 0, 380, '', 0], ['연어', 0, 20, 13, 0, 208, '', 0],
  ['고등어', 0, 19, 14, 0, 205, '토막', 100], ['참치캔(살코기)', 0, 25, 1, 0, 116, '캔', 100], ['두부', 2, 9, 5, 0.7, 84, '모', 300],
  ['그릭요거트(무가당)', 3.6, 10, 0.4, 3.2, 59, '컵', 150], ['우유', 4.8, 3.3, 3.3, 4.8, 61, '잔', 200, 1], ['저지방 우유', 5, 3.4, 1, 5, 42, '잔', 200, 1],
  ['프로틴(웨이)', 8, 75, 5, 4, 380, '스쿱', 30], ['브로콜리', 6.6, 2.8, 0.4, 1.7, 34, '', 0], ['양배추', 5.8, 1.3, 0.1, 3.2, 25, '', 0],
  ['샐러드 채소', 3, 1.5, 0.2, 1.5, 17, '접시', 100], ['배추김치', 3, 1.5, 0.5, 1, 19, '접시', 50], ['아몬드', 21.6, 21.2, 49.9, 4.4, 579, '알', 1.2],
  ['땅콩버터', 20, 25, 50, 9, 588, '스푼', 15], ['아보카도', 8.5, 2, 14.7, 0.7, 160, '개', 150], ['올리브유', 0, 0, 100, 0, 884, '스푼', 10],
  ['라면', 65, 8.5, 14, 3, 420, '봉', 120], ['소주', 0, 0, 0, 0, 112, '병', 360, 1], ['맥주', 3.6, 0.5, 0, 0.3, 43, '캔', 355, 1],
  ['아메리카노', 0, 0.1, 0, 0, 2, '잔', 350, 1],
].map((r, i) => FOOD_ROW(r, 'fd' + i));
// 나중에 추가한 기본 음료 (센터 성분표를 이미 만든 경우에도 목록에 보여줘요)
const NEW_DRINKS = [
  ['콜라', 10.6, 0, 0, 10.6, 42, '캔', 355, 1],
  ['제로 콜라', 0, 0, 0, 0, 0.4, '캔', 355, 1],
  ['사이다', 10, 0, 0, 10, 40, '캔', 355, 1],
  ['오렌지주스', 10.4, 0.7, 0.2, 8.4, 45, '잔', 200, 1],
  ['이온음료', 6.2, 0, 0, 6, 25, '병', 500, 1],
  ['카페라떼', 4.7, 3.4, 3.2, 4.7, 56, '잔', 350, 1],
  ['바닐라라떼', 11, 3, 3, 10, 82, '잔', 350, 1],
  ['두유', 5.5, 3.3, 2, 3.5, 54, '팩', 190, 1],
  ['단백질 음료', 2.4, 8, 0.8, 0.6, 50, '팩', 250, 1]
].map((r, i) => FOOD_ROW(r, 'fdd' + i));
const DEF_BY_NAME = Object.fromEntries([...DEFAULT_FOODS, ...NEW_DRINKS].map(f => [f.name, f]));
const fillFood = f => { const d = DEF_BY_NAME[f.name]; return { ...f, sugar: f.sugar != null && f.sugar !== '' ? f.sugar : (d ? d.sugar : 0), base: f.base || (d ? d.base : 'g') }; };
const officialFoods = () => {
  if (!(Array.isArray(S.foods) && S.foods.length)) return [...DEFAULT_FOODS, ...NEW_DRINKS];
  const own = S.foods.map(fillFood);
  if (S.foods.some(f => f.v2)) return own;
  const names = new Set(own.map(f => nrm(f.name)));
  return [...own, ...NEW_DRINKS.filter(f => !names.has(nrm(f.name)))];
};
// 회원·트레이너가 직접 추가한 음식 (센터 성분표에 같은 이름이 있으면 센터 것을 써요)
const userFoodList = () => { const off = new Set(officialFoods().map(f => nrm(f.name))); return (S.userFoods || []).filter(f => f && f.name && !off.has(nrm(f.name))).map(f => ({ ...fillFood(f), user: true })); };
const foodList = () => [...officialFoods(), ...userFoodList()];
const fbase = f => (f && f.base === 'ml' ? 'ml' : 'g');
const isUnit = f => !!(f && f.base === 'unit');
// 화면에 보여줄 기준: 100g / 100ml / 1그릇
const basisTxt = f => isUnit(f) ? `1${f.unitName || '개'}` : '100' + fbase(f);
const r1f = v => Math.round(v * 10) / 10;
const UNIT_RE = 'ml|mL|ML|L|l|리터|cc|kg|g|그램|봉지|그릇|토막|포|마리|스쿱|줄|장|개|공기|장|스쿱|잔|컵|팩|캔|알|스푼|큰술|모|봉|병|접시|줌|인분|조각|토막';

function matchFood(name) {
  const k = nrm(name); if (!k) return null;
  const fs = foodList(), bn = n => nrm(String(n).replace(/\(.*?\)/g, ''));
  const names = f => [f.name, ...(Array.isArray(f.alias) ? f.alias : String(f.alias || '').split(',').filter(Boolean))];
  // 적은 이름의 '앞'이나 '뒤'에 성분표 이름이 있을 때만 맞춰요 ('닭가슴살 약' ✓, '빨강·노랑 파프리카' ✓, '하이뮨 프로틴 밸런스' ✗)
  const edge = b => b.length >= 2 && (k.startsWith(b) || k.endsWith(b));
  const longest = f => Math.max(...names(f).filter(n => edge(bn(n))).map(n => bn(n).length));
  return fs.find(f => names(f).some(n => nrm(n) === k)) || fs.find(f => names(f).some(n => bn(n) === k))
    || fs.filter(f => names(f).some(n => bn(n) && edge(bn(n)))).sort((a, b) => longest(b) - longest(a))[0]
    || fs.filter(f => nrm(f.name).includes(k)).sort((a, b) => a.name.length - b.name.length)[0] || null;
}
function parseFoodLine(line) {
  // 괄호 안에 적은 실제 무게 (예: '사과 3쪽 (약 60g)' → 60g). 여러 개면 마지막 것
  const pw = [...String(line).matchAll(/\(([^)]*)\)/g)].map(x => [...x[1].matchAll(/(\d+(?:\.\d+)?)\s*(kg|g|ml|mL|ML|L|l)(?![a-zA-Z])/g)].pop()).filter(Boolean).pop();
  const parenG = pw ? +pw[1] * (/^(kg|l)$/i.test(pw[2]) ? 1000 : 1) : null;
  const t = line.trim().replace(/^[-·•*]\s*/, '')
    .replace(/\([^)]*\)/g, ' ')                                   // (밥그릇 1개 분량) 같은 메모는 빼고
    .replace(/(^|\s)(약|대략|한)\s*(?=\d)/g, '$1')                    // '약 200g' → '200g'
    .replace(/(\d+(?:\.\d+)?)\s*[~∼-]\s*(\d+(?:\.\d+)?)/g, (_, a, b) => String((+a + +b) / 2)) // '5~6알' → 5.5알
    .replace(/(\d+)\s*\/\s*(\d+)/g, (_, a, b) => String(+(+a / +b).toFixed(3)))                 // '1/2컵' → 0.5컵
    .replace(/(^|\s)반\s*(?=(마리|공기|개|그릇|컵|팩|캔|봉지|봉|조각|인분|잔|접시|스쿱|포)(\s|$))/g, '$1 0.5')  // '반 마리' → 0.5마리
    .replace(/\s+/g, ' ').trim();
  if (!t) return null;
  const m = t.match(new RegExp(`^(.+?)\\s*([0-9]+(?:\\.[0-9]+)?)\\s*(${UNIT_RE})?\\s*$`));
  const name = m ? m[1].trim() : t, qty = m ? +m[2] : null, unit = m ? (m[3] || 'g') : '';
  const f = matchFood(name);
  if (!f) return { line: t, name, unknown: true };
  let g;
  const u = (unit || '').toLowerCase();
  if (isUnit(f)) {
    // 1개·1그릇 기준으로 적은 음식: 개수만큼 곱해요 (무게로 적었고 1단위 무게를 알면 무게로 환산)
    const w = ['g', '그램', 'ml', 'cc'].includes(u) ? qty : (u === 'kg' || u === 'l' || u === '리터') ? qty * 1000 : null;
    const n = qty == null ? 1 : (m && !m[3]) ? qty : w != null ? (f.unitG ? w / f.unitG : 1) : qty;
    return { line: t, food: f, name: f.name, g: n, base: f.unitName || '개', carb: f.carb * n, protein: f.protein * n, fat: f.fat * n, sugar: num(f.sugar) * n, kcal: f.kcal * n };
  }
  if (qty == null) g = f.unitG || 100;
  else if (['g', '그램', 'ml', 'cc'].includes(u)) g = qty;
  else if (u === 'kg' || u === 'l' || u === '리터') g = qty * 1000;
  else g = qty * (f.unitG || 100);
  if (parenG && !(qty != null && ['g', '그램', 'ml', 'cc', 'kg', 'l', '리터'].includes(u))) g = parenG;
  const k = g / 100;
  return { line: t, food: f, name: f.name, g, base: fbase(f), carb: f.carb * k, protein: f.protein * k, fat: f.fat * k, sugar: num(f.sugar) * k, kcal: f.kcal * k };
}
function calcFoods(text) {
  const split = l => { const out = []; let d = 0, cur = ''; for (const ch of l) { if (ch === '(') d++; if (ch === ')') d = Math.max(0, d - 1); if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; };
  const rows = String(text || '').split('\n').flatMap(split).map(parseFoodLine).filter(Boolean);
  const ok = rows.filter(r => !r.unknown);
  const tot = ok.reduce((a, r) => ({ carb: a.carb + r.carb, protein: a.protein + r.protein, fat: a.fat + r.fat, sugar: a.sugar + r.sugar, kcal: a.kcal + r.kcal }), { carb: 0, protein: 0, fat: 0, sugar: 0, kcal: 0 });
  return { rows, ok, unknown: rows.filter(r => r.unknown), tot };
}
function foodCalcHtml(text) {
  const c = calcFoods(text);
  if (!c.rows.length) return '<p class="muted small">한 줄에 하나씩 적으면 센터 음식 성분표로 탄단지·칼로리를 자동 계산해요. 예) 현미밥 200g · 계란 2개 · 콜라 355ml</p>';
  return `<div class="tblwrap"><table class="fcalc"><thead><tr><th>음식</th><th class="n">양</th><th class="n">탄</th><th class="n">단</th><th class="n">지</th><th class="n">당</th><th class="n">kcal</th></tr></thead><tbody>
    ${c.rows.map(r => r.unknown ? `<tr class="unk"><td>${esc(r.line)}</td><td colspan="6" class="muted small unkcell"><span>성분표에 없는 음식이에요</span><button type="button" class="btn sm" data-act="ufAdd" data-name="${esc(r.name)}">+ 성분 추가</button></td></tr>`
      : `<tr><td>${esc(r.name)}</td><td class="n">${r1f(r.g)}${r.base}</td><td class="n">${r1f(r.carb)}</td><td class="n">${r1f(r.protein)}</td><td class="n">${r1f(r.fat)}</td><td class="n">${r1f(r.sugar)}</td><td class="n">${Math.round(r.kcal)}</td></tr>`).join('')}
    <tr class="total"><td>합계</td><td></td><td class="n">${r1f(c.tot.carb)}g</td><td class="n">${r1f(c.tot.protein)}g</td><td class="n">${r1f(c.tot.fat)}g</td><td class="n">${r1f(c.tot.sugar)}g</td><td class="n">${Math.round(c.tot.kcal)}</td></tr></tbody></table></div>`;
}
// 식단 입력칸이 바뀔 때마다 계산해서 탄단지·칼로리 칸을 채움
function recalcMeal() {
  if (!M || M.kind !== 'meal') return;
  const c = calcFoods(M.draft.foods), box = $('#foodCalc'); if (box) box.innerHTML = foodCalcHtml(M.draft.foods);
  if (!c.ok.length) return;
  const vals = { carb: r1f(c.tot.carb), protein: r1f(c.tot.protein), fat: r1f(c.tot.fat), sugar: r1f(c.tot.sugar), kcal: Math.round(c.tot.kcal) };
  for (const [k, id] of [['carb', 'mlc'], ['protein', 'mlp'], ['fat', 'mlt'], ['sugar', 'mlsu'], ['kcal', 'mlk']]) { M.draft[k] = String(vals[k]); const el = $('#' + id); if (el) el.value = vals[k]; }
  const dbx = $('#mealDiff'); if (dbx) dbx.outerHTML = mealDiffBox(M.draft);
}
function foodSugHtml(q) {
  const k = nrm(q), fs = foodList().filter(f => !k || nrm(f.name).includes(k));
  if (!fs.length) return `<p class="empty sm" style="padding:10px 12px">'${esc(q)}'은(는) 성분표에 없어요. 아래 칸에 직접 적어도 돼요.</p>`;
  return fs.slice(0, 40).map(f => `<button type="button" class="sugi" data-act="pickFood" data-id="${f.id}"><b>${esc(f.name)}</b><span>${basisTxt(f)}당 탄 ${f.carb} · 단 ${f.protein} · 지 ${f.fat} · 당 ${num(f.sugar)} · ${f.kcal}kcal${f.unitName && !isUnit(f) ? ` · 1${f.unitName}=${f.unitG}${fbase(f)}` : ''}</span></button>`).join('');
}

/* ---------- 식단 기록 화면 ---------- */
MODALS.meal = function () {
  const d = M.draft;
  return shell('식단 기록', d.id ? '식단 수정' : '식단 기록하기', '', `${recDelAsk(d, 'meal')}<div class="grid3">${fld('날짜', `<input type="date" id="mld" ${bind('date', d.date)}>`)}${fld('먹은 시간', `<input type="time" id="mltm" ${bind('time', d.time || '')}>`)}${fld('식사', `<select id="mls" data-bind="slot">${SLOTS.map(s => `<option ${s === d.slot ? 'selected' : ''}>${s}</option>`).join('')}</select>`)}</div>
   <div class="combo fcombo"><input type="search" id="addFoodName" autocomplete="off" enterkeyhint="done" placeholder="음식 검색해서 추가 (예: 닭가슴살, 현미밥)" aria-label="음식 검색"><div id="foodsug" class="sug" hidden></div></div>
   ${fld('먹은 음식 (한 줄에 하나씩)', `<textarea id="mlf" data-bind="foods" placeholder="현미밥 200g&#10;닭가슴살 150g&#10;계란 2개&#10;콜라 355ml">${esc(d.foods)}</textarea>`)}
   <div id="foodCalc" class="foodcalc" aria-live="polite">${foodCalcHtml(d.foods)}</div>
   ${mealDiffBox(d)}
   <div class="grid5">${fld('탄수화물(g)', `<input id="mlc" inputmode="decimal" ${bind('carb', d.carb)}>`)}${fld('단백질(g)', `<input id="mlp" inputmode="decimal" ${bind('protein', d.protein)}>`)}${fld('지방(g)', `<input id="mlt" inputmode="decimal" ${bind('fat', d.fat)}>`)}${fld('당(g)', `<input id="mlsu" inputmode="decimal" ${bind('sugar', d.sugar ?? '')}>`)}${fld('칼로리', `<input id="mlk" inputmode="decimal" placeholder="자동" ${bind('kcal', d.kcal)}>`)}</div>
   <p class="muted small">위 칸은 성분표로 자동 계산돼요. 성분표에 없는 음식이 있으면 숫자를 직접 고쳐 주세요.</p>
   ${fld('메모', `<input type="text" id="mlm" ${bind('memo', d.memo)} placeholder="트레이너에게 남길 말">`)}`,
   `${d.id && !d.ask ? '<button class="btn danger" data-act="recAsk" data-v="del">삭제</button>' : ''}<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="saveMeal">저장</button>`);
};
// 저장된 숫자와 성분표 계산이 다르면 바꾸기 버튼을 보여줘요 (직접 고친 값은 덮어쓰지 않도록 누를 때만)
function mealDiffBox(d) {
  const c = calcFoods(d.foods); if (!c.ok.length) return '';
  const k = Math.round(c.tot.kcal), same = Math.abs(k - num(d.kcal)) < 2 && Math.abs(r1f(c.tot.carb) - num(d.carb)) < 0.5 && Math.abs(r1f(c.tot.protein) - num(d.protein)) < 0.5 && Math.abs(r1f(c.tot.fat) - num(d.fat)) < 0.5;
  if (same) return '<div id="mealDiff"></div>';
  return `<div id="mealDiff" class="mealdiff"><span>아래 숫자(${num(d.kcal)}kcal)가 성분표 계산(<b>${k}kcal</b>)과 달라요.${c.unknown.length ? ` 성분표에 없는 음식 ${c.unknown.length}개는 계산에서 빠져요.` : ''}</span><button class="btn sm primary" data-act="mealRecalc">성분표 값으로 바꾸기</button></div>`;
}
ACT.mealRecalc = function () { recalcMeal(); toast('성분표 값으로 바꿨어요. 저장을 눌러 주세요.'); };
ACT.pickFood = function (el) {
  const f = foodList().find(x => x.id === el.dataset.id); if (!f || !M) return;
  const line = `${f.name} ${f.unitName ? `1${f.unitName}` : '100' + fbase(f)}`;
  M.draft.foods = (M.draft.foods ? M.draft.foods.replace(/\s*$/, '') + '\n' : '') + line;
  const ta = $('#mlf'); if (ta) { ta.value = M.draft.foods; }
  const inp = $('#addFoodName'); if (inp) inp.value = '';
  const box = $('#foodsug'); if (box) box.hidden = true;
  recalcMeal();
  if (ta) { ta.focus(); const end = ta.value.length; ta.setSelectionRange(end, end); }
  toast(`${f.name} 추가 · 양을 고치면 다시 계산돼요`);
};
document.addEventListener('input', e => {
  if (e.target.id === 'mlf') recalcMeal();
  if (e.target.id === 'addFoodName') { const b = $('#foodsug'); if (b) { b.innerHTML = foodSugHtml(e.target.value); b.hidden = false; } }
  if (e.target.id === 'fq') { ui.fq = e.target.value; const l = $('#foodlist'); if (l) l.innerHTML = foodTable(); }
});
document.addEventListener('focusin', e => { if (e.target.id === 'addFoodName') { const b = $('#foodsug'); if (b) { b.innerHTML = foodSugHtml(e.target.value); b.hidden = false; } } });
document.addEventListener('click', e => { if (!e.target.closest('.fcombo')) { const b = $('#foodsug'); if (b && !b.hidden) b.hidden = true; } }, true);
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'addFoodName' && !e.isComposing) { e.preventDefault(); const f = $('#foodsug .sugi'); if (f) ACT.pickFood(f); }
});

/* ---------- 추천 식단에도 자동 계산 ---------- */
const _planModal = MODALS.plan;
MODALS.plan = function () {
  let h = _planModal();
  if (M.draft.type !== 'diet') return h;
  return h.replace(/(<textarea id="pid(\d+)"[\s\S]*?<\/textarea><\/label>)/g, (all, x, i) => `${x}<button class="btn sm" data-act="planCalc" data-i="${i}">성분표로 탄단지 계산</button>`);
};
ACT.planCalc = function (el) {
  const it = M.draft.items[+el.dataset.i], c = calcFoods(it.detail);
  if (!c.ok.length) { toast('성분표에서 찾은 음식이 없어요. "부채살 200g"처럼 한 줄에 하나씩 적어 주세요.'); return; }
  it.carb = String(r1f(c.tot.carb)); it.protein = String(r1f(c.tot.protein)); it.fat = String(r1f(c.tot.fat)); it.kcal = String(Math.round(c.tot.kcal));
  renderModal(); toast(c.unknown.length ? `계산했어요. 성분표에 없는 음식 ${c.unknown.length}개는 빠졌어요.` : '탄단지·칼로리를 계산했어요.');
};

/* ---------- 라이브러리: [운동·해부학 | 음식 성분표] ---------- */
ui.libtab = ui.libtab || 'ex'; ui.fq = '';
for (const r of ['trainer', 'admin', 'member']) { const n = NAV[r].find(x => x[0] === 'library'); if (n) n[1] = '운동·음식'; }
function foodTable() {
  const admin = ui.role === 'admin', k = nrm(ui.fq), fs = foodList().filter(f => !k || nrm(f.name).includes(k));
  if (!fs.length) return '<p class="empty">찾는 음식이 없어요.</p>';
  return `<div class="tblwrap"><table><thead><tr><th>음식</th><th class="n">탄수화물</th><th class="n">단백질</th><th class="n">지방</th><th class="n">당</th><th class="n">칼로리</th><th>기준·단위</th><th></th></tr></thead><tbody>
   ${fs.map(f => `<tr${f.user ? ' class="ufrow"' : ''}><td><b>${esc(f.name)}</b>${f.user ? `<span class="ufbadge">회원 추가${f.byName ? ' · ' + esc(f.byName) : ''}</span>` : ''}</td><td class="n">${f.carb}g</td><td class="n">${f.protein}g</td><td class="n">${f.fat}g</td><td class="n">${num(f.sugar)}g</td><td class="n">${f.kcal}</td><td class="muted small">${isUnit(f) ? `<b>1${esc(f.unitName || '개')}당</b>${f.unitG ? ` (${f.unitG}g)` : ''}` : `100${fbase(f)}${f.unitName ? ` · 1${esc(f.unitName)} = ${f.unitG}${fbase(f)}` : ''}`}</td>
     <td class="acts">${f.user ? ((admin || f.by === ufOwner()) ? `<button class="btn sm" data-act="ufEdit" data-id="${f.id}">수정</button><button class="btn sm ghost" data-act="ufDel" data-id="${f.id}">삭제</button>${admin ? `<button class="btn sm ghost" data-act="ufPromote" data-id="${f.id}">센터로 옮기기</button>` : ''}` : '') : (admin ? `<button class="btn sm" data-act="foodEdit" data-id="${f.id}">수정</button><button class="btn sm ghost" data-act="foodDel" data-id="${f.id}">삭제</button>` : '')}</td></tr>`).join('')}</tbody></table></div>`;
}
function vFoods() {
  const admin = ui.role === 'admin';
  return `<div class="pagehead"><div><h1>음식 성분표</h1><p class="muted">음식은 <b>100g</b>, 음료는 <b>100ml</b> 기준이에요. 식단에 "현미밥 200g", "계란 2개", "콜라 355ml"처럼 적으면 이 표로 자동 계산해요</p></div><div class="headacts">${admin ? '<button class="btn primary" data-act="foodEdit" data-id="">+ 센터 음식 추가</button>' : ''}<button class="btn${admin ? '' : ' primary'}" data-act="ufAdd" data-name="">+ 음식 직접 추가</button></div></div>
   ${admin && !(Array.isArray(S.foods) && S.foods.length) ? '<p class="tip">지금은 기본 목록이에요. 일반 영양 자료 기준의 참고값이라 센터에서 쓰는 제품 값으로 확인·수정해 주세요. 처음 수정하면 센터 성분표로 저장돼요.</p>' : ''}
   <div class="filters"><input id="fq" class="search" type="search" placeholder="음식 이름 검색" value="${esc(ui.fq)}" aria-label="음식 이름 검색"><span class="muted small">${foodList().length}개</span></div>
   <section class="card" id="foodlist">${foodTable()}</section>`;
}
const _vLibrary = VIEWS.library;
VIEWS.library = function () {
  const tabs = `<div class="tabs" role="tablist">${[['ex', '운동·해부학'], ['food', '음식 성분표']].map(([k, l]) => `<button role="tab" aria-selected="${ui.libtab === k}" class="${ui.libtab === k ? 'on' : ''}" data-act="libtab" data-v="${k}">${l}</button>`).join('')}</div>`;
  return tabs + (ui.libtab === 'food' ? vFoods() : _vLibrary());
};
ACT.libtab = el => { ui.libtab = el.dataset.v; render(); };

MODALS.foodEdit = function () {
  const d = M.draft;
  const ml = d.base === 'ml', un = d.base === 'unit', u = ml ? 'ml' : 'g', uName = (d.unitName || '').trim() || '개';
  return shell('음식 성분표', d.id ? '음식 수정' : '음식 추가', un ? `영양 성분을 1${uName} 기준으로 적어 주세요` : `영양 성분은 모두 100${u} 기준으로 적어 주세요`, `
   ${fld('음식 이름', `<input type="text" id="fen" ${bind('name', d.name)} placeholder="예) 닭가슴살(익힌), 콜라, ○○ 단백질 음료">`)}
   <div class="field">기준<div class="seg basis3"><button class="${!ml && !un ? 'on' : ''}" data-act="foodBase" data-v="g">음식 · 100g</button><button class="${ml ? 'on' : ''}" data-act="foodBase" data-v="ml">음료 · 100ml</button><button class="${un ? 'on' : ''}" data-act="foodBase" data-v="unit">1개 · 1그릇</button></div></div>
   ${un ? `<p class="tip">아래 칸에 <b>1${esc(uName)}을 먹었을 때</b>의 값을 그대로 적어 주세요. 회원이 "${esc(d.name || '해물순두부덮밥')} 1${esc(uName)}"처럼 적으면 그대로 계산돼요.</p>` : ''}
   <div class="grid5">${fld('탄수화물(g)', `<input id="fec" inputmode="decimal" ${bind('carb', d.carb)}>`)}${fld('단백질(g)', `<input id="fep" inputmode="decimal" ${bind('protein', d.protein)}>`)}${fld('지방(g)', `<input id="fef" inputmode="decimal" ${bind('fat', d.fat)}>`)}${fld('당(g)', `<input id="fes" inputmode="decimal" ${bind('sugar', d.sugar)}>`)}${fld('칼로리', `<input id="fek" inputmode="decimal" placeholder="자동" ${bind('kcal', d.kcal)}>`)}</div>
   <div class="grid2">${fld(un ? '단위 이름 (필수)' : '단위 이름 (선택)', `<input type="text" id="feu" ${bind('unitName', d.unitName)} placeholder="${ml ? '예) 캔, 잔, 병, 팩' : un ? '예) 그릇, 개, 접시, 인분' : '예) 개, 공기, 스쿱, 팩'}">`)}${fld(un ? '1단위 무게(g) · 모르면 비워도 돼요' : `1단위 ${ml ? '용량(ml)' : '무게(g)'}`, `<input id="feg" inputmode="decimal" ${bind('unitG', d.unitG)} placeholder="${ml ? '예) 355' : '예) 50'}">`)}</div>
   <p class="muted small">${un ? '포장지나 메뉴판에 1개·1인분 값이 적혀 있으면 이 방식이 가장 편해요. 무게까지 적어 두면 "225g"처럼 무게로 적어도 계산돼요.' : '단위를 정해 두면 회원이 "계란 2개"처럼 적어도 계산돼요. 포장지 영양정보가 1개·1회 제공량 기준이면 위에서 <b>1개 · 1그릇</b>을 고르고 그대로 적으면 돼요.'}</p>`,
   '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="foodSave">저장</button>');
};
function ensureFoods() { if (!(Array.isArray(S.foods) && S.foods.length && S.foods.some(f => f.v2))) S.foods = officialFoods().map(f => ({ ...f, v2: true })); }
Object.assign(ACT, {
  foodEdit(el) {
    const f = foodList().find(x => x.id === el.dataset.id);
    openModal('foodEdit', f ? { ...f, carb: String(f.carb), protein: String(f.protein), fat: String(f.fat), sugar: String(num(f.sugar)), kcal: String(f.kcal), unitG: f.unitG ? String(f.unitG) : '', base: isUnit(f) ? 'unit' : fbase(f) } : { id: '', name: '', carb: '', protein: '', fat: '', sugar: '', kcal: '', unitName: '', unitG: '', base: 'g' });
  },
  foodSave() {
    const d = M.draft, name = (d.name || '').trim();
    if (!name) { toast('음식 이름을 입력해 주세요.'); return; }
    if (foodList().some(f => f.id !== d.id && nrm(f.name) === nrm(name))) { toast('같은 이름의 음식이 이미 있어요.'); return; }
    const c = num(d.carb), p = num(d.protein), fa = num(d.fat);
    const unitName = (d.unitName || '').trim(), unitG = num(d.unitG);
    if (d.base === 'unit' && !unitName) { toast('1개·1그릇 기준이면 단위 이름(그릇, 개 등)을 적어 주세요.'); return; }
    if (unitName && !unitG && d.base !== 'unit') { toast(d.base === 'ml' ? '단위를 쓰려면 1단위 용량(ml)도 적어 주세요.' : '단위를 쓰려면 1단위 무게(g)도 적어 주세요.'); return; }
    ensureFoods();
    const item = { id: d.id || uid('fd'), name, carb: c, protein: p, fat: fa, sugar: num(d.sugar), kcal: String(d.kcal).trim() === '' ? Math.round(c * 4 + p * 4 + fa * 9) : num(d.kcal), unitName, unitG: unitName ? unitG : 0, ...(d.alias ? { alias: d.alias } : {}), base: d.base === 'unit' ? 'unit' : d.base === 'ml' ? 'ml' : 'g', v2: true };
    const i = S.foods.findIndex(f => f.id === item.id); if (i >= 0) S.foods[i] = item; else S.foods.push(item);
    save(); closeModal(); render(); toast(`${name}을(를) 성분표에 저장했어요.`);
  },
  foodBase(el) { M.draft.base = el.dataset.v; renderModal(); },
  foodDel(el) {
    ensureFoods(); const f = S.foods.find(x => x.id === el.dataset.id); if (!f) return;
    S.foods = S.foods.filter(x => x.id !== f.id); save(); render(); toast(`${f.name}을(를) 성분표에서 뺐어요.`);
  },
});

/* ---------- 식단 날짜 띠: 고른 날짜가 가운데 오도록 ---------- */
(function () {
  const _r = render;
  render = function () {
    _r.apply(this, arguments);
    document.querySelectorAll('.mdstrip').forEach(st => { const on = st.querySelector('.mdchip.on');
      if (on) st.scrollLeft = on.offsetLeft - st.offsetLeft - st.clientWidth / 2 + on.offsetWidth / 2; });
  };
})();
// 먹은 시간을 고르면 아침·점심·저녁을 맞춰줘요 (간식은 그대로)
document.addEventListener('change', e => {
  if (e.target.id !== 'mltm' || !M || M.kind !== 'meal' || M.draft.slot === '간식') return;
  const h = +String(e.target.value).slice(0, 2); if (isNaN(h)) return;
  M.draft.slot = h < 11 ? '아침' : h < 16 ? '점심' : '저녁';
  const s = $('#mls'); if (s) s.value = M.draft.slot;
});

/* ---------- 센터 추가 음식 (포장 영양표시 기준) : 관리자가 [한 번에 넣기]로 성분표에 추가 ---------- */
const FOOD_PACK = [
  ['서울우유 더진한 플레인 요거트', 5, 3, 4, 4, 70, '컵', 150, 1],
  ['하루웰빙견과 딜리셔스', 30.0, 20.0, 35.0, 20.0, 525.0, '봉', 20],
  ['연세 고단백 플레인 PRO', 3.54, 10.0, 2.21, 0.92, 75.0, '팩', 240, 1],
  ['미주라 소이아 크래커', 63.0, 15.0, 14.0, 5.5, 437.5, '봉지', 40],
  ['목우촌 순살닭강정', 20, 13, 8, 7, 205, '팩', 220],
  ['비비고 순살 임연수구이', 0, 21.67, 3.0, 0, 116.67, '팩', 60],
  ['찰옥수수', 29.4, 4.9, 1.2, 3, 142, '', 0],
  ['구운란', 5.71, 14.29, 6.57, 1, 142.86, '개', 35],
  ['담백한 베지밀A', 4.21, 3.16, 3.16, 3.16, 57.89, '팩', 190, 1],
  ['무절임(단무지)', 3.2, 0.5, 0, 0.5, 15, '', 0],
  ['깍두기', 6.4, 1.2, 0.6, 3, 32, '', 0],
  ['생양파', 9.34, 1.1, 0.1, 4.24, 40, '개', 200],
  ['백제 파곰탕면 쌀국수', 80.21, 7.49, 0, 3.21, 358.29, '개', 93.5],
  ['풀무원 그릭 설탕무첨가 플레인', 6, 6.8, 2.2, 4, 71, '컵', 90],
  ['풀무원 그릭 플레인', 10.6, 6.3, 2.1, 7.1, 87, '컵', 90],
  ['풀무원 그릭시그니처 설탕무첨가 플레인', 6.0, 7.33, 3.33, 3.33, 83.33, '컵', 150],
  ['풀무원 그릭시그니처 딸기블루베리', 10.67, 6.27, 2.53, 7.33, 90.0, '컵', 150],
  ['파리바게뜨 단백질듬뿍 치킨에그샐러드', 4.88, 7.32, 4.88, 0.98, 92.68, '팩', 205],
  ['파리바게뜨 저당 할라피뇨&랜치 드레싱', 5.5, 0.75, 22.25, 2.0, 225.0, '팩', 40],
  ['해물순두부덮밥', 17.7, 5.8, 3.0, 0.5, 124, '그릇', 450],
  ['미역국', 1.2, 2.4, 1.5, 0.3, 28, '그릇', 400],
  ['계란말이', 3, 12.5, 14.5, 1.5, 192, '접시', 80],
  ['실곤약야채무침', 6, 0.8, 1, 3, 35, '접시', 100],
  ['셀렉스 프로핏 모카초콜릿', 3.6, 8, 0.28, 0, 40, '팩', 250, 1],
  ['삼치조림', 6, 16, 6, 3.5, 145, '토막', 80],
  ['파리바게뜨 초코츄러스', 33, 3, 15, 15, 280, '개', 60, 2],
  ['육개장', 2, 4.5, 1.6, 0.6, 40, '그릇', 600, 1],
  ['보쌈', 1, 18, 22, 0.5, 275, '개', 20],
  ['치즈케이크', 25, 6, 22, 20, 320, '조각', 100],
  ['감자탕', 5, 7, 4, 1, 85, '그릇', 700],
  ['고기완자전', 12, 12, 15, 2, 230, '개', 25],
  ['버섯볶음', 6, 3, 3, 2, 60, '접시', 100],
  ['돈까스(돈가스)', 16, 17, 16, 1.5, 280, '개', 150],
  ['계란후라이', 0.4, 6.3, 7, 0.2, 90, '개', 46, 2, ['계란프라이', '달걀후라이', '계란 후라이']],
  ['귤', 9.9, 0.7, 0.1, 9, 39, '개', 80, 0, ['감귤']],
  ['김밥', 26, 4.5, 3, 2, 150, '조각', 25, 0, ['꼬마김밥']],
  ['단백질 쉐이크', 2.4, 22.5, 1.5, 1.2, 114, '잔', 1, 2, ['프로틴 쉐이크', '단백질쉐이크', '프로틴쉐이크']],
  ['CJ 더건강한 닭가슴살 소시지', 4, 16, 10, 3, 170, '개', 120, 0, ['더건강한 닭가슴살 소세지', '더 건강한 닭가슴살 소세지', '닭가슴살 소세지', '닭가슴살 소시지']],
  ['마라샹궈', 8, 8, 12, 2, 170, '그릇', 200, 0, null],
  ['샤인머스캣', 17, 0.6, 0.2, 16, 70, '알', 12, 0, ['샤인머스켓']],
  ['엽기떡볶이', 31.9, 4.25, 3.17, 8, 168, '인분', 200, 0, ['엽떡']],
  ['제육불고기 삼각김밥', 33, 6, 4, 3, 190, '개', 110, 2, ['제육불고기 삼각김밤', '삼각김밥', '삼각김밤']],
  ['크라운 초코하임', 56, 6, 30, 27.5, 500, '개', 16, 0, ['초코하임']],
  ['파프리카', 6, 1, 0.3, 4.2, 31, '개', 150, 0, null],
  ['해태 포도봉봉', 13.45, 0, 0, 12.61, 53.78, '캔', 238, 1, ['포도봉봉']],
  ['제크 초코(가나 초코샌드)', 62, 6, 25, 25, 505, '개', 8, 0, ['제크 초코', '제크 초코 과자', '제크초코', '가나 초코샌드']],
  ['팥 붕어빵', 52, 5.5, 6.4, 15.38, 287, '개', 50, 0, ['붕어빵', '단팥 붕어빵']],
  ['슈크림 붕어빵', 47, 6, 7.6, 12.31, 280, '개', 50, 0, ['슈크림붕어빵']],
  ['프로티원 단백질 쉐이크 곡물맛', 15, 20, 1.8, 1, 134, '포', 40, 2, ['프로티원 곡물맛', '프로티원 단백질쉐이크 곡물맛', '프로티원 쉐이크 곡물맛']],
  ['남양 아몬드데이 오리지널', 2.63, 0.53, 1.37, 2.37, 23.68, '팩', 190, 1, ['아몬드데이 오리지널', '아몬드데이']],
  ['메가MGC커피 엠지씨네 컵어묵탕', 55, 21, 4, 6, 339, '컵', 525, 2, ['엠지씨네 컵어묵탕', '컵어묵탕', '메가커피 컵어묵탕']],
  ['BBQ 황금올리브치킨 순살', 13.9, 21.39, 18.9, 0.78, 311.14, '마리', 720, 0, ['황금올리브치킨 순살', 'BBQ 황금올리브치킨 순살 후라이드', '황금올리브 순살']],
  ['프로티원 단백질 쉐이크 딸기맛', 16, 20, 1.1, 2, 123, '포', 40, 2, ['프로티원 딸기맛', '프로티원 딸기맛 단백질 쉐이크']],
  ['매일 소화가 잘되는 우유 오리지널', 3.16, 3.16, 3.42, 1.47, 56.32, '팩', 190, 1, ['소화가 잘되는 우유', '소화가잘되는우유']],
  ['써브웨이 잠봉 샌드위치 15cm', 44, 19, 13, 7, 376, '개', 1, 2, ['써브웨이 잠봉', '잠봉 샌드위치', '써브웨이 잠봉 샌드위치']],
  ['써브웨이 오믈렛 추가', 1, 5, 4.5, 0.5, 65, '개', 1, 2, ['오믈렛 추가', '오믈렛']],
  ['써브웨이 스위트어니언 소스', 9, 0, 0.3, 8, 40, '줄', 1, 2, ['스위트어니언', '스위트 어니언']],
  ['올리브오일', 0, 0, 100, 0, 884, '스푼', 10, 0, ['엑스트라버진 올리브오일']],
  ['시금치나물', 6, 3.5, 4, 1.5, 67, '접시', 45, 0, ['시금치']],
  ['콩나물무침', 4.5, 3.5, 3.5, 1, 62.5, '접시', 40, 0, ['콩나물']],
  ['양념 깻잎', 8, 3, 4.5, 3, 80, '장', 3, 0, ['깻잎', '깻잎무침', '깻잎김치']],
  ['딸기 생크림 컵케이크', 34, 4, 28, 26, 400, '컵', 1, 2, ['딸기 컵케이크', '생크림 컵케이크']],
  ['플랫화이트', 7, 5, 4.5, 7, 90, '잔', 1, 2, ['플랫 화이트']],
  ['흑설탕', 100, 0, 0, 100, 380, '개', 4, 0, ['흑설탕 스틱']],
  ['마라탕', 54, 60, 48, 8, 900, '그릇', 1, 2, ['마라탕 건더기']],
  ['꿔바로우', 32.9, 10, 11.4, 11.4, 271, '조각', 35, 0, ['꿔바로우 소스 포함', '찹쌀탕수육']],
  ['배스킨라빈스 엄마는 외계인', 33, 5, 16, 25, 296, '스쿱', 115, 2, ['엄마는 외계인', '배스킨라빈스 엄마는 외계인 싱글레귤러']],
  ['채소김밥', 6.5, 1, 0.8, 0.7, 35, '조각', 1, 2, ['콩밥 채소김밥', '흑미 채소김밥', '야채김밥']],
  ['의성마늘 프랑크 매콤땡초', 6, 8, 15.5, 2, 195, '개', 65, 2, ['의성마늘 프랑크', '매콤땡초 프랑크']],
  ['프로티원 단백질 쉐이크 흑임자맛', 14, 20, 2.7, 1, 133, '포', 40, 2, ['프로티원 흑임자맛']],
  ['매일유업 아몬드브리즈 오리지널', 2.84, 0.63, 1.21, 2.68, 23.68, '팩', 190, 1, ['아몬드브리즈 오리지널', '아몬드브리즈']],
  ['오리온 오뜨 치즈', 12, 2, 6, 7, 110, '개', 24, 2, ['오뜨 치즈', '오뜨']],
  ['오뚜기 컵누들 로제맛', 39, 1, 0.6, 7, 165, '컵', 49.8, 2, ['컵누들 로제', '컵누들 로제맛']],
  ['갈비(양념구이)', 10, 17, 13, 8, 230, '인분', 200, 0, ['갈비', '돼지갈비', '양념갈비']],
  ['살코기 참치', 0, 25, 1, 0, 116, '캔', 150, 0, ['참치 살코기', '살코기참치', '참치']],
  ['닥터유 듀얼바이오틱스 왕꿈틀이 미니', 8, 0.5, 0, 6, 35, '봉', 10.5, 2, ['왕꿈틀이 미니', '듀얼바이오틱스 왕꿈틀이', '오리온 듀얼바이오틱스 왕꿈틀이 미니', '오리온 듀얼바이오틱스 왕꿈틀이 미니 낱봉']]
].map((r, i) => FOOD_ROW(r, 'fp' + i));
const packMissing = () => FOOD_PACK.filter(f => !officialFoods().some(x => nrm(x.name) === nrm(f.name)));
ACT.foodPackAdd = function () {
  const add = packMissing(); if (!add.length) return;
  ensureFoods(); add.forEach(f => S.foods.push({ ...f, id: uid('fd'), v2: true }));
  save(); render(); toast(`음식 ${add.length}개를 성분표에 넣었어요.`);
};
const _vFoodsPack = vFoods;
vFoods = function () {
  const h = _vFoodsPack(), miss = ui.role === 'admin' ? packMissing() : [];
  if (!miss.length) return h;
  const box = `<div class="packbox"><div><b>추가 음식 모음 ${miss.length}개</b><small>${miss.map(f => esc(f.name)).join(' · ')}</small><small>참고용 값이에요. 제품이 바뀌었을 수 있으니 포장의 영양표시를 확인해 주세요. 누르면 센터 성분표에 저장돼요.</small></div><button class="btn primary" data-act="foodPackAdd">한 번에 넣기</button></div>`;
  return h.replace('<div class="filters">', box + '<div class="filters">');
};
