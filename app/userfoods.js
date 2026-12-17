/* ===== 회원·트레이너가 직접 추가하는 음식 (fatsecret처럼) =====
   - 식단 쓰는 창에서 성분표에 없는 음식 옆 [+ 성분 추가] → 그 자리에서 입력 → 저장하면 식단 창으로 돌아와 다시 계산
   - 자료실 → 음식 [+ 음식 직접 추가]
   - 본인이 추가한 음식은 본인이 고치고 지울 수 있고, 관리자는 전부 + 센터 성분표로 옮기기 */
const ufOwner = () => (LIVE ? (typeof ME !== 'undefined' && ME.id) || '' : 'demo-' + ui.role);
const ufOwnerName = () => { if (ui.role === 'member') { const m = MB(ME_M); return m ? m.name : '회원'; } if (ui.role === 'trainer') { const t = T(ME_T); return t ? t.name + ' 트레이너' : '트레이너'; } return '관리자'; };
const UF_BLANK = name => ({ id: '', name: name || '', carb: '', protein: '', fat: '', sugar: '', kcal: '', unitName: '개', unitG: '', base: 'unit', _user: true });

ACT.ufAdd = function (el) {
  const name = (el.dataset.name || '').replace(/\s+[0-9.]+\s*[^\s]*$/, '').trim();
  const back = M && M.kind === 'meal' ? M : null;
  if (back) flushPending();
  openModal('foodEdit', { ...UF_BLANK(name), _back: back });
  setTimeout(() => { const i = $(name ? '#fec' : '#fen'); if (i) i.focus(); }, 60);
};
ACT.ufEdit = function (el) {
  const f = (S.userFoods || []).find(x => x.id === el.dataset.id); if (!f) return;
  if (ui.role !== 'admin' && f.by !== ufOwner()) { toast('본인이 추가한 음식만 고칠 수 있어요.'); return; }
  openModal('foodEdit', { ...f, carb: String(f.carb), protein: String(f.protein), fat: String(f.fat), sugar: String(num(f.sugar)), kcal: String(f.kcal), unitG: f.unitG ? String(f.unitG) : '', base: f.base || 'g', _user: true });
};
ACT.ufDel = function (el) {
  const f = (S.userFoods || []).find(x => x.id === el.dataset.id); if (!f) return;
  if (ui.role !== 'admin' && f.by !== ufOwner()) { toast('본인이 추가한 음식만 지울 수 있어요.'); return; }
  S.userFoods = S.userFoods.filter(x => x.id !== f.id); save(); render(); toast(`${f.name}을(를) 지웠어요.`);
};
ACT.ufPromote = function (el) {
  if (ui.role !== 'admin') return;
  const f = (S.userFoods || []).find(x => x.id === el.dataset.id); if (!f) return;
  ensureFoods();
  const { id, by, byName, user, _user, ...rest } = f;
  S.foods.push({ ...rest, id: uid('fd'), v2: true });
  S.userFoods = S.userFoods.filter(x => x.id !== f.id);
  save(); render(); toast(`${f.name}을(를) 센터 성분표로 옮겼어요.`);
};

// 음식 입력 창: 회원 추가용 문구로 바꾸고, 저장하면 회원 추가 음식으로
const _foodEditModal = MODALS.foodEdit;
MODALS.foodEdit = function () {
  const d = M.draft; let h = _foodEditModal();
  if (!d._user) return h;
  h = h.replace(d.id ? '음식 수정' : '음식 추가', d.id ? '추가한 음식 수정' : '음식 직접 추가')
    .replace('<button class="btn primary" data-act="foodSave">저장</button>', `<button class="btn primary" data-act="foodSave">${d._back ? '저장하고 식단으로' : '저장'}</button>`);
  const tip = `<p class="tip">포장지 <b>영양정보</b>를 보고 적어 주세요. 표가 <b>1개·1봉·1회 제공량</b> 기준이면 <b>1개 · 1그릇</b>을 고르고 그대로, <b>100g·100ml</b> 기준이면 그쪽을 골라 주세요. 추가한 음식은 센터 모든 사람의 식단 계산에 같이 쓰여요.</p>`;
  return h.replace('<label class="field">음식 이름', tip + '<label class="field">음식 이름');
};
const _foodSave = ACT.foodSave;
ACT.foodSave = function () {
  const d = M.draft; if (!d._user) return _foodSave();
  if (LIVE && typeof COLS !== 'undefined' && COLS.some(c => c.k === 'userFoods' && c.off)) { toast('아직 서버 준비가 안 됐어요. 관리자가 Supabase에서 user_foods SQL을 실행하면 저장할 수 있어요.'); return; }
  const name = (d.name || '').trim();
  if (!name) { toast('음식 이름을 입력해 주세요.'); return; }
  if (foodList().some(f => f.id !== d.id && nrm(f.name) === nrm(name))) { toast('같은 이름의 음식이 이미 성분표에 있어요. 검색해서 골라 주세요.'); return; }
  const c = num(d.carb), p = num(d.protein), fa = num(d.fat), unitName = (d.unitName || '').trim(), unitG = num(d.unitG);
  if (d.base === 'unit' && !unitName) { toast('1개·1그릇 기준이면 단위 이름(개, 봉, 그릇 등)을 적어 주세요.'); return; }
  if (d.base !== 'unit' && unitName && !unitG) { toast(d.base === 'ml' ? '단위를 쓰려면 1단위 용량(ml)도 적어 주세요.' : '단위를 쓰려면 1단위 무게(g)도 적어 주세요.'); return; }
  if (!(c || p || fa || num(d.kcal))) { toast('영양 성분을 하나 이상 적어 주세요.'); return; }
  const old = d.id && (S.userFoods || []).find(x => x.id === d.id);
  const item = { id: d.id || uid('uf'), name, carb: c, protein: p, fat: fa, sugar: num(d.sugar), kcal: String(d.kcal).trim() === '' ? Math.round(c * 4 + p * 4 + fa * 9) : num(d.kcal), unitName, unitG: unitName ? unitG : 0, base: d.base === 'unit' ? 'unit' : d.base === 'ml' ? 'ml' : 'g', by: old ? old.by : ufOwner(), byName: old ? old.byName : ufOwnerName() };
  S.userFoods = S.userFoods || [];
  const i = S.userFoods.findIndex(x => x.id === item.id); if (i >= 0) S.userFoods[i] = item; else S.userFoods.push(item);
  save();
  if (d._back) { M = d._back; renderModal(); if (typeof recalcMeal === 'function') recalcMeal(); toast(`${name}을(를) 추가하고 다시 계산했어요.`); return; }
  closeModal(); render(); toast(`${name}을(를) 성분표에 추가했어요.`);
};
// 식단에서 열었다면, 취소·닫기를 눌러도 식단 창으로 돌아가요
const _closeModalUF = closeModal;
closeModal = function () {
  if (M && M.kind === 'foodEdit' && M.draft && M.draft._back) { M = M.draft._back; renderModal(); return; }
  return _closeModalUF.apply(this, arguments);
};
// 식단 창: 음식 검색 아래에 '직접 추가' 링크
const _mealModalUF = MODALS.meal;
MODALS.meal = function () {
  return _mealModalUF().replace('<div id="foodsug" class="sug" hidden></div></div>', '<div id="foodsug" class="sug" hidden></div></div><p class="muted small ufhint">찾는 음식이 없나요? <button type="button" class="lnk" data-act="ufAdd" data-name="">+ 음식 직접 추가</button></p>');
};
