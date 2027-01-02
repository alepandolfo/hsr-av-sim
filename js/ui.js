const SLOT_COUNT = 4;
const SLOT_COLORS = ['#6ea8fe', '#34d399', '#fbbf24', '#f472b6'];
const STORAGE_KEYS = { builds: 'hsr_av_builds', defaultTeam: 'hsr_av_default_team', characterBuilds: 'hsr_av_character_builds', savedTeams: 'hsr_av_saved_teams' };
const SLOT_FIELDS = ['char','hp','atk','def','spd','cr','cd','breakeffect','healboost','dmgbonus','ehr','err','effectres','eidolon','ultprio','lc','s','relic','ornament','energypct','sdstart','himekoenemies'];
const slotsContainer = document.getElementById('slots');

function buildSlotIndexMap() {
  const map = {};
  for (let i=0; i<SLOT_COUNT; i++) {
    const name = document.getElementById(`char-${i}`)?.value;
    if (name && map[name] === undefined) map[name] = i;
  }
  return map;
}

function findMemosprite(name) {
  if (MEMOSPRITES[name]) return { key: name, ...MEMOSPRITES[name] };
  for (const [key, entry] of Object.entries(MEMOSPRITES)) {
    if (entry.label === name) return { key, ...entry };
  }
  return null;
}

function isMemospriteVisible(sim, name) {
  const memo = findMemosprite(name);
  return !memo || !!sim.characters[memo.owner];
}

function slotClassForCharacter(name, slotMap) {
  if (slotMap[name] !== undefined) return `row-slot-${slotMap[name]}`;
  const memo = findMemosprite(name);
  if (memo && slotMap[memo.owner] !== undefined) {
    return `row-slot-${slotMap[memo.owner]}`;
  }
  if (name === 'Infinite Fury' && slotMap.MortenaxBlade !== undefined) {
    return `row-slot-${slotMap.MortenaxBlade}`;
  }
  if (name === 'Aventurine Elation Skill' && slotMap.AventurineWaveflair !== undefined) {
    return `row-slot-${slotMap.AventurineWaveflair}`;
  }
  if (name === 'Enemy') return 'row-enemy';
  return '';
}

function buildSlots() {
  for (let i=0; i<SLOT_COUNT; i++) {
    const div = document.createElement('div');
    div.className = `slot slot-${i}`;
    div.dataset.slot = i;
    div.innerHTML = `
      <div class="slot-head">
        <h3><span class="slot-dot" style="background:${SLOT_COLORS[i]}"></span>Slot ${i+1}</h3>
        <button type="button" class="secondary slot-save-btn" id="save-build-btn-${i}" onclick="saveCharacterBuild(${i})" title="Save build" aria-label="Save build">&#128190;</button>
      </div>
      <div class="char-picker-field">
        <span class="field-label">Character</span>
        <input type="hidden" id="char-${i}">
        <button type="button" class="char-picker-btn is-empty" id="char-btn-${i}" onclick="openCharModal(${i})">
          <span class="char-picker-name">— none —</span>
        </button>
      </div>
      <div class="row">
        <label>HP<input type="number" id="hp-${i}" step="1" min="0"></label>
        <label>ATK<input type="number" id="atk-${i}" step="1" min="0"></label>
      </div>
      <div class="row">
        <label>DEF<input type="number" id="def-${i}" step="1" min="0"></label>
        <label>SPD<input type="number" id="spd-${i}" step="0.1" min="0"></label>
      </div>
      <div class="row">
        <label>CRIT Rate %<input type="number" id="cr-${i}" step="0.1" min="0"></label>
        <label>CRIT DMG %<input type="number" id="cd-${i}" step="0.1" min="0"></label>
      </div>
      <div class="row">
        <label>Break Effect %<input type="number" id="breakeffect-${i}" step="0.1" min="0"></label>
        <label>EHR %<input type="number" id="ehr-${i}" step="0.1" min="0"></label>
      </div>
      <div class="row">
        <div id="err-wrap-${i}">
          <label>ERR %<input type="number" id="err-${i}" step="0.1" min="0" value="100"></label>
        </div>
        <label>Effect RES %<input type="number" id="effectres-${i}" step="0.1" min="0" max="100"></label>
      </div>
      <div class="row">
        <label>Healing Boost %<input type="number" id="healboost-${i}" step="0.1" min="0"></label>
        <label>DMG Bonus %<input type="number" id="dmgbonus-${i}" step="0.1" min="0"></label>
      </div>
      <div class="row">
        <div class="eidolon-cell">
          <label>Eidolon<input type="number" id="eidolon-${i}" min="0" max="6" value="0"></label>
          <div id="ex-wrap-${i}" class="hidden">
            <label class="checkbox-label" title="Affinitive Eidolon (EX)"><input type="checkbox" id="ex-${i}" checked>EX</label>
          </div>
        </div>
        <label>Ult Priority<input type="number" id="ultprio-${i}" min="0" value="0"></label>
      </div>
      <div class="row">
        <label>Light Cone<select id="lc-${i}" onchange="onLcChange(${i})"></select></label>
        <label>Superimposition<select id="s-${i}"></select></label>
      </div>
      <div class="row">
        <div class="char-picker-field">
          <span class="field-label">Relic</span>
          <input type="hidden" id="relic-${i}">
          <button type="button" class="char-picker-btn set-picker-btn" id="relic-btn-${i}" onclick="openSetModal('relic', ${i})"></button>
        </div>
        <div class="char-picker-field">
          <span class="field-label">Ornament</span>
          <input type="hidden" id="ornament-${i}">
          <button type="button" class="char-picker-btn set-picker-btn" id="ornament-btn-${i}" onclick="openSetModal('ornament', ${i})"></button>
        </div>
      </div>
      <div class="row">
        <div id="energypct-wrap-${i}">
          <label>Energy Start %<input type="number" id="energypct-${i}" step="0.01" min="0" max="1"></label>
        </div>
        <div id="sdstart-wrap-${i}" class="hidden">
          <label>SD Start<input type="number" id="sdstart-${i}" min="0"></label>
        </div>
      </div>
      <div id="technique-wrap-${i}" class="hidden">
        <label class="checkbox-label tech-toggle"><span>Technique Used</span><input type="checkbox" id="technique-${i}"></label>
      </div>
      <div id="exclusive-sep-${i}" class="slot-sep hidden"></div>
      <div id="ashveil-e1-wrap-${i}" class="hidden">
        <label class="checkbox-label" title="Ashveil E1: if enabled, enemies at <=50% HP take 36% increased DMG (otherwise 24%)."><input type="checkbox" id="ashveil-e1-lowhp-${i}">E1: enemy &lt;= 50% HP (36%)</label>
      </div>
      <div id="himeko-enemies-wrap-${i}" class="hidden">
        <label title="Decimation Charge: enemies hit by each damaging ally action (default 3).">Himeko Decimation Enemies<input type="number" id="himekoenemies-${i}" min="1" step="1" value="3"></label>
      </div>
    `;
    slotsContainer.appendChild(div);
  }
  slotsContainer.addEventListener('input', onSlotInput);
  slotsContainer.addEventListener('change', onSlotInput);
}

function onSlotInput(e) {
  const slotEl = e.target.closest('.slot');
  if (slotEl) {
    const i = Number(slotEl.dataset.slot);
    updateAshveilE1Visibility(i);
    updateSlotSavedIndicator(i);
  }
}

function updateAshveilE1Visibility(i) {
  const wrap = document.getElementById(`ashveil-e1-wrap-${i}`);
  if (!wrap) return;
  const isAshveilE1 = document.getElementById(`char-${i}`).value === 'Ashveil'
    && (parseInt(document.getElementById(`eidolon-${i}`).value, 10) || 0) >= 1;
  wrap.classList.toggle('hidden', !isAshveilE1);
  updateExclusiveSeparator(i);
}

function updateExclusiveSeparator(i) {
  const sep = document.getElementById(`exclusive-sep-${i}`);
  if (!sep) return;
  const anyVisible = ['ashveil-e1-wrap', 'himeko-enemies-wrap']
    .some(id => !document.getElementById(`${id}-${i}`).classList.contains('hidden'));
  sep.classList.toggle('hidden', !anyVisible);
}

function onCharacterChange(i) {
  const name = document.getElementById(`char-${i}`).value;
  updateCharPickerButton(i);
  const lcSelect = document.getElementById(`lc-${i}`);
  lcSelect.innerHTML = '';
  const sSelect = document.getElementById(`s-${i}`);
  sSelect.innerHTML = '';
  sSelect.disabled = true;
  const techWrap = document.getElementById(`technique-wrap-${i}`);
  techWrap.classList.add('hidden');
  const exWrap = document.getElementById(`ex-wrap-${i}`);
  exWrap.classList.add('hidden');
  const sdWrap = document.getElementById(`sdstart-wrap-${i}`);
  sdWrap.classList.add('hidden');
  const errWrap = document.getElementById(`err-wrap-${i}`);
  errWrap.classList.add('hidden');
  const errInput = document.getElementById(`err-${i}`);
  errInput.disabled = false;
  const energyWrap = document.getElementById(`energypct-wrap-${i}`);
  energyWrap.classList.add('hidden');
  const himekoEnemiesWrap = document.getElementById(`himeko-enemies-wrap-${i}`);
  himekoEnemiesWrap.classList.add('hidden');
  document.getElementById(`himekoenemies-${i}`).value = 3;
  document.getElementById(`ashveil-e1-lowhp-${i}`).checked = false;
  document.getElementById(`eidolon-${i}`).value = 0;
  document.getElementById(`ultprio-${i}`).value = 0;
  if (!name) return;
  const data = CHARACTER_LIBRARY[name];
  document.getElementById(`spd-${i}`).value = data.spd;
  document.getElementById(`atk-${i}`).value = data.atk || 0;
  document.getElementById(`hp-${i}`).value = data.hp || 0;
  document.getElementById(`def-${i}`).value = data.def || 0;
  document.getElementById(`cr-${i}`).value = data.cr;
  document.getElementById(`cd-${i}`).value = data.cd;
  document.getElementById(`breakeffect-${i}`).value = data.break_effect || 0;
  document.getElementById(`healboost-${i}`).value = data.healing_boost || 0;
  document.getElementById(`dmgbonus-${i}`).value = data.dmg_bonus || 0;
  document.getElementById(`ehr-${i}`).value = data.ehr ?? 0;
  document.getElementById(`effectres-${i}`).value = data.effect_res ?? 0;
  if (data.energy_max) {
    errWrap.classList.remove('hidden');
    energyWrap.classList.remove('hidden');
  }
  if (name === 'HimekoNova') {
    himekoEnemiesWrap.classList.remove('hidden');
    document.getElementById(`himekoenemies-${i}`).value = data.himeko_enemies ?? 3;
  }
  document.getElementById(`err-${i}`).value = Math.round((1 + (data.err || 0)) * 1000) / 10;
  document.getElementById(`energypct-${i}`).value = data.energy_start_pct ?? '';
  if (name === 'Acheron') {
    errWrap.classList.remove('hidden');
    errInput.disabled = true;
    sdWrap.classList.remove('hidden');
    document.getElementById(`sdstart-${i}`).value = data.slashed_dream_start ?? '';
  } else {
    document.getElementById(`sdstart-${i}`).value = '';
  }
  const techCb = document.getElementById(`technique-${i}`);
  if (TECHNIQUE_CAPABLE.includes(name)) {
    techWrap.classList.remove('hidden');
    techCb.checked = !!data.technique_used;
  } else {
    techCb.checked = false;
  }
  const exCb = document.getElementById(`ex-${i}`);
  if (EX_CAPABLE.includes(name)) {
    exWrap.classList.remove('hidden');
    exCb.checked = data.ex_enabled !== false;
  } else {
    exCb.checked = false;
  }
  updateAshveilE1Visibility(i);
  const opts = CHARACTER_OPTIONS[name]?.lc_options || [{name:'Default'}];
  lcSelect.innerHTML = opts.map((o,idx)=>`<option value="${idx}">${o.name}</option>`).join('');
  lcSelect.value = String(data.default_lc ?? 0);
  onLcChange(i);
  document.getElementById(`ornament-${i}`).value = data.default_ornament || 'None';
  document.getElementById(`relic-${i}`).value = data.default_relic || 'None';
  updateSetPickerButton(i, 'ornament');
  updateSetPickerButton(i, 'relic');
}

function charBadgesHtml(data) {
  if (!data) return '';
  const el = data.element || '';
  const pa = data.path || '';
  return `<span class="char-badges">` +
    (el ? `<span class="badge badge-el el-${el.toLowerCase()}">${el}</span>` : '') +
    (pa ? `<span class="badge badge-path">${pa}</span>` : '') +
    `</span>`;
}

function updateCharPickerButton(i) {
  const name = document.getElementById(`char-${i}`)?.value;
  const btn = document.getElementById(`char-btn-${i}`);
  if (!btn) return;
  const data = name ? CHARACTER_LIBRARY[name] : null;
  if (!data) {
    btn.classList.add('is-empty');
    btn.innerHTML = `<span class="char-picker-name">— none —</span>`;
  } else {
    btn.classList.remove('is-empty');
    btn.innerHTML = `<span class="char-picker-name">${data.display_name || name}</span>${charBadgesHtml(data)}`;
  }
}

let charModalSlot = null;
const charModalFilters = { search: '', elements: new Set(), paths: new Set() };

function ensureCharModal() {
  if (document.getElementById('char-modal-overlay')) return;
  const overlay = document.createElement('div');
  overlay.id = 'char-modal-overlay';
  overlay.className = 'modal-overlay hidden';
  overlay.innerHTML = `
    <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="char-modal-title">
      <div class="modal-header">
        <h3 id="char-modal-title">Select Character</h3>
        <button type="button" class="modal-close" onclick="closeCharModal()" title="Close (Esc)">&times;</button>
      </div>
      <div class="modal-filters">
        <input type="text" id="char-modal-search" placeholder="Search by name..." oninput="onCharModalSearch(this.value)">
        <div class="filter-group">
          <div class="filter-group-label">Element</div>
          <div class="filter-buttons" id="char-modal-elements"></div>
        </div>
        <div class="filter-group">
          <div class="filter-group-label">Path</div>
          <div class="filter-buttons" id="char-modal-paths"></div>
        </div>
        <div class="filter-actions">
          <button type="button" class="secondary filter-reset-btn" onclick="resetCharModalFilters()">Reset filters</button>
          <button type="button" class="secondary filter-reset-btn" onclick="selectCharFromModal('')">&mdash; none &mdash; (Clear slot)</button>
        </div>
      </div>
      <div class="char-modal-grid" id="char-modal-grid"></div>
    </div>
  `;
  overlay.addEventListener('mousedown', (e) => {
    if (e.target === overlay) closeCharModal();
  });
  document.body.appendChild(overlay);

  document.getElementById('char-modal-elements').innerHTML = ELEMENT_OPTIONS.map(el =>
    `<button type="button" class="filter-btn secondary" data-value="${el}" onclick="toggleCharModalFilter('elements', this.dataset.value)"><span class="el-dot el-dot-${el.toLowerCase()}"></span>${el}</button>`
  ).join('');
  document.getElementById('char-modal-paths').innerHTML = PATH_OPTIONS.map(pa =>
    `<button type="button" class="filter-btn secondary" data-value="${pa}" onclick="toggleCharModalFilter('paths', this.dataset.value)">${pa}</button>`
  ).join('');

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && charModalSlot !== null) closeCharModal();
  });
}

function openCharModal(i) {
  ensureCharModal();
  charModalSlot = i;
  document.getElementById('char-modal-title').textContent = `Select Character — Slot ${i + 1}`;
  document.getElementById('char-modal-overlay').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  resetCharModalFilters();
  document.getElementById('char-modal-search').focus();
}

function closeCharModal() {
  charModalSlot = null;
  document.getElementById('char-modal-overlay')?.classList.add('hidden');
  document.body.style.overflow = '';
}

function onCharModalSearch(value) {
  charModalFilters.search = value;
  renderCharModalGrid();
}

function toggleCharModalFilter(group, value) {
  const set = charModalFilters[group];
  if (!set) return;
  if (set.has(value)) set.delete(value);
  else set.add(value);
  const containerId = group === 'elements' ? 'char-modal-elements' : 'char-modal-paths';
  document.querySelectorAll(`#${containerId} .filter-btn`).forEach(btn => {
    btn.classList.toggle('active', set.has(btn.dataset.value));
  });
  renderCharModalGrid();
}

function resetCharModalFilters() {
  charModalFilters.search = '';
  charModalFilters.elements.clear();
  charModalFilters.paths.clear();
  const searchInput = document.getElementById('char-modal-search');
  if (searchInput) searchInput.value = '';
  document.querySelectorAll('#char-modal-elements .filter-btn, #char-modal-paths .filter-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  renderCharModalGrid();
}

function getFilteredCharacters() {
  const q = charModalFilters.search.trim().toLowerCase();
  const slotOrderByChar = {};
  for (let i=0; i<SLOT_COUNT; i++) {
    const name = document.getElementById(`char-${i}`).value;
    if (name) slotOrderByChar[name] = i;
  }
  return Object.entries(CHARACTER_LIBRARY).filter(([key, data]) => {
    if (charModalFilters.elements.size && !charModalFilters.elements.has(data.element)) return false;
    if (charModalFilters.paths.size && !charModalFilters.paths.has(data.path)) return false;
    if (q) {
      const disp = (data.display_name || key).toLowerCase();
      if (!disp.includes(q) && !key.toLowerCase().includes(q)) return false;
    }
    return true;
  }).sort(([ka, a], [kb, b]) => {
    const sa = slotOrderByChar[ka] !== undefined ? slotOrderByChar[ka] : Infinity;
    const sb = slotOrderByChar[kb] !== undefined ? slotOrderByChar[kb] : Infinity;
    if (sa !== sb) return sa - sb;
    return (a.display_name || ka).localeCompare(b.display_name || kb);
  });
}

function renderCharModalGrid() {
  const grid = document.getElementById('char-modal-grid');
  if (!grid) return;
  const currentName = charModalSlot !== null ? document.getElementById(`char-${charModalSlot}`).value : '';
  const otherSlotByChar = {};
  for (let j=0; j<SLOT_COUNT; j++) {
    if (j === charModalSlot) continue;
    const val = document.getElementById(`char-${j}`).value;
    if (val) otherSlotByChar[val] = j;
  }
  const entries = getFilteredCharacters();
  if (!entries.length) {
    grid.innerHTML = '<div class="empty-hint char-modal-empty">No characters match the filters.</div>';
    return;
  }
  grid.innerHTML = entries.map(([key, data]) => {
    const selected = key === currentName ? ' selected' : '';
    const otherSlot = otherSlotByChar[key];
    const inOtherSlot = otherSlot !== undefined ? ' in-other-slot' : '';
    const hint = otherSlot !== undefined ? `<span class="char-card-hint">Slot ${otherSlot + 1}</span>` : '';
    const hlSlot = key === currentName ? charModalSlot : otherSlot;
    const hlStyle = hlSlot !== null && hlSlot !== undefined ? ` style="--slot-color:${SLOT_COLORS[hlSlot]}"` : '';
    return `<button type="button" class="char-card${selected}${inOtherSlot}"${hlStyle} onclick="selectCharFromModal('${key}')">
      <span class="char-card-head">
        <span class="char-card-name">${data.display_name || key}</span>
        ${hint}
      </span>
      ${charBadgesHtml(data)}
    </button>`;
  }).join('');
}

function selectCharFromModal(name) {
  if (charModalSlot === null) return;
  const i = charModalSlot;
  if (name) {
    for (let j=0; j<SLOT_COUNT; j++) {
      if (j !== i && document.getElementById(`char-${j}`).value === name) {
        const slotI = collectSlotState(i);
        const slotJ = collectSlotState(j);
        applySlotState(i, slotJ);
        applySlotState(j, slotI);
        closeCharModal();
        refreshSlotSavedIndicators();
        return;
      }
    }
  }
  document.getElementById(`char-${i}`).value = name;
  closeCharModal();
  onCharacterChange(i);
  applyCharacterBuild(i, name);
  updateSlotSavedIndicator(i);
}

function getSetCollection(kind) {
  return kind === 'relic' ? RELIC_SETS : ORNAMENT_SETS;
}

function updateSetPickerButton(i, kind) {
  const sets = getSetCollection(kind);
  const val = document.getElementById(`${kind}-${i}`)?.value;
  const btn = document.getElementById(`${kind}-btn-${i}`);
  if (!btn) return;
  const label = sets[val]?.name || val || 'None';
  btn.innerHTML = `<span class="set-picker-name">${label}</span>`;
}

const setModal = { kind: null, slot: null, search: '' };

function ensureSetModal() {
  if (document.getElementById('set-modal-overlay')) return;
  const overlay = document.createElement('div');
  overlay.id = 'set-modal-overlay';
  overlay.className = 'modal-overlay hidden';
  overlay.innerHTML = `
    <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="set-modal-title">
      <div class="modal-header">
        <h3 id="set-modal-title">Select Set</h3>
        <button type="button" class="modal-close" onclick="closeSetModal()" title="Close (Esc)">&times;</button>
      </div>
      <div class="modal-filters">
        <input type="text" id="set-modal-search" placeholder="Search by name..." oninput="onSetModalSearch(this.value)">
      </div>
      <div class="set-modal-grid" id="set-modal-grid"></div>
    </div>
  `;
  overlay.addEventListener('mousedown', (e) => {
    if (e.target === overlay) closeSetModal();
  });
  document.body.appendChild(overlay);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && setModal.slot !== null) closeSetModal();
  });
}

function openSetModal(kind, i) {
  ensureSetModal();
  setModal.kind = kind;
  setModal.slot = i;
  setModal.search = '';
  const title = kind === 'relic' ? 'Relic Set' : 'Ornament Set';
  document.getElementById('set-modal-title').textContent = `Select ${title} — Slot ${i + 1}`;
  document.getElementById('set-modal-search').value = '';
  document.getElementById('set-modal-overlay').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  renderSetModalGrid();
  document.getElementById('set-modal-search').focus();
}

function closeSetModal() {
  setModal.kind = null;
  setModal.slot = null;
  document.getElementById('set-modal-overlay')?.classList.add('hidden');
  document.body.style.overflow = '';
}

function onSetModalSearch(value) {
  setModal.search = value;
  renderSetModalGrid();
}

function renderSetModalGrid() {
  const grid = document.getElementById('set-modal-grid');
  if (!grid || setModal.slot === null) return;
  const sets = getSetCollection(setModal.kind);
  const q = setModal.search.trim().toLowerCase();
  const currentVal = document.getElementById(`${setModal.kind}-${setModal.slot}`).value;
  const entries = Object.entries(sets).filter(([, s]) => s.name.toLowerCase().includes(q));
  if (!entries.length) {
    grid.innerHTML = '<div class="empty-hint char-modal-empty">No sets match the search.</div>';
    return;
  }
  grid.innerHTML = entries.map(([id, s]) => {
    const selected = id === currentVal ? ' selected' : '';
    return `<button type="button" class="set-card${selected}" onclick="selectSetFromModal('${id}')">
      <span class="set-card-name">${s.name}</span>
      <span class="set-card-desc">${s.description || ''}</span>
    </button>`;
  }).join('');
}

function selectSetFromModal(id) {
  if (setModal.slot === null) return;
  const { kind, slot } = setModal;
  document.getElementById(`${kind}-${slot}`).value = id;
  closeSetModal();
  updateSetPickerButton(slot, kind);
}

function onLcChange(i) {
  const name = document.getElementById(`char-${i}`)?.value;
  const lcIdx = parseInt(document.getElementById(`lc-${i}`).value) || 0;
  const sSelect = document.getElementById(`s-${i}`);
  const lcOpt = CHARACTER_OPTIONS[name]?.lc_options?.[lcIdx];
  if (!lcOpt || lcOpt.no_superimposition || !lcOpt.superimposition) {
    sSelect.innerHTML = '<option value="1">—</option>';
    sSelect.value = '1';
    sSelect.disabled = true;
    return;
  }
  sSelect.innerHTML = lcOpt.superimposition.map((_, idx)=>`<option value="${idx+1}">S${idx+1}</option>`).join('');
  sSelect.value = String(lcOpt.default_superimposition || 1);
  sSelect.disabled = false;
}

function collectSlotState(i) {
  const slot = {};
  for (const field of SLOT_FIELDS) slot[field] = document.getElementById(`${field}-${i}`).value;
  slot.ex = document.getElementById(`ex-${i}`).checked;
  slot.technique = document.getElementById(`technique-${i}`).checked;
  slot.ashveilE1LowHp = document.getElementById(`ashveil-e1-lowhp-${i}`).checked;
  return slot;
}

function collectAllState() {
  const slots = [];
  for (let i=0; i<SLOT_COUNT; i++) slots.push(collectSlotState(i));
  return {
    slots,
    enemy: {
      def: document.getElementById('enemy-def').value,
      res: document.getElementById('enemy-res').value,
      level: document.getElementById('enemy-level').value,
      toughness: document.getElementById('enemy-toughness').value,
      spd: document.getElementById('enemy-spd').value,
    },
    ahaBaseSpd: document.getElementById('aha-base-spd').value,
  };
}

function applySlotState(i, s) {
  const name = typeof s.char === 'string' && CHARACTER_LIBRARY[s.char] ? s.char : '';
  document.getElementById(`char-${i}`).value = name;
  onCharacterChange(i);
  for (const field of SLOT_FIELDS) {
    if (field === 'char' || s[field] === undefined || s[field] === null) continue;
    document.getElementById(`${field}-${i}`).value = (field === 'ehr' && s[field] === '') ? 0 : s[field];
  }
  // onLcChange resets the superimposition select, so restore s afterwards
  const sEl = document.getElementById(`s-${i}`);
  if (s.s !== undefined && s.s !== null) {
    sEl.value = s.s;
    if (sEl.value === '' && sEl.options.length) sEl.value = sEl.options[0].value;
  }
  if (s.ex !== undefined) document.getElementById(`ex-${i}`).checked = !!s.ex;
  if (s.technique !== undefined) document.getElementById(`technique-${i}`).checked = !!s.technique;
  if (s.ashveilE1LowHp !== undefined) document.getElementById(`ashveil-e1-lowhp-${i}`).checked = !!s.ashveilE1LowHp;
  updateAshveilE1Visibility(i);
  updateSetPickerButton(i, 'relic');
  updateSetPickerButton(i, 'ornament');
}

function applyState(state) {
  if (!state || !Array.isArray(state.slots)) return false;
  const seen = new Set();
  for (let i=0; i<SLOT_COUNT; i++) {
    const s = state.slots[i] || {};
    let slotState = s;
    if (s.char && CHARACTER_LIBRARY[s.char]) {
      if (seen.has(s.char)) {
        slotState = Object.assign({}, s, { char: '' });
      } else {
        seen.add(s.char);
      }
    }
    applySlotState(i, slotState);
  }
  if (state.enemy) {
    for (const field of ['def','res','level','toughness','spd']) {
      if (state.enemy[field] !== undefined && state.enemy[field] !== null) {
        document.getElementById(`enemy-${field}`).value = state.enemy[field];
      }
    }
    updateEnemySpdEffective();
  }
  if (state.ahaBaseSpd !== undefined && state.ahaBaseSpd !== null) {
    const ahaEl = document.getElementById('aha-base-spd');
    ahaEl.value = state.ahaBaseSpd;
    if (ahaEl.value === '' && ahaEl.options.length) ahaEl.value = ahaEl.options[0].value;
  }
  refreshSlotSavedIndicators();
  return true;
}

function readStoredState(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && Array.isArray(parsed.slots) ? parsed : null;
  } catch (e) {
    console.warn('Failed to read saved state:', key, e);
    return null;
  }
}

function writeStoredState(key, state) {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    return true;
  } catch (e) {
    alert('Could not save: ' + e.message);
    return false;
  }
}

function readCharacterBuilds() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.characterBuilds);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (e) {
    console.warn('Failed to read character builds:', e);
    return {};
  }
}

function mergeCharacterBuilds(slots) {
  const builds = readCharacterBuilds();
  let changed = false;
  for (const slot of slots) {
    if (!slot.char || !CHARACTER_LIBRARY[slot.char]) continue;
    builds[slot.char] = slot;
    changed = true;
  }
  if (!changed) return true;
  try {
    localStorage.setItem(STORAGE_KEYS.characterBuilds, JSON.stringify(builds));
    return true;
  } catch (e) {
    alert('Could not save character builds: ' + e.message);
    return false;
  }
}

function applyCharacterBuild(i, name) {
  const saved = name ? readCharacterBuilds()[name] : null;
  if (!saved || typeof saved !== 'object') return;
  applySlotState(i, Object.assign({}, saved, { char: name }));
}

function slotMatchesBuild(current, saved) {
  for (const field of SLOT_FIELDS) {
    if (String(current[field] ?? '') !== String(saved[field] ?? '')) return false;
  }
  return String(!!current.ex) === String(!!saved.ex)
      && String(!!current.technique) === String(!!saved.technique)
      && String(!!current.ashveilE1LowHp) === String(!!saved.ashveilE1LowHp);
}

function updateSlotSavedIndicator(i, builds) {
  const btn = document.getElementById(`save-build-btn-${i}`);
  if (!btn) return;
  const name = document.getElementById(`char-${i}`).value;
  const map = builds || readCharacterBuilds();
  const saved = name ? map[name] : null;
  const equal = !!saved && typeof saved === 'object' && slotMatchesBuild(collectSlotState(i), saved);
  const label = equal ? 'Build saved' : 'Save build';
  btn.title = label;
  btn.setAttribute('aria-label', label);
  btn.classList.toggle('saved', equal);
}

function refreshSlotSavedIndicators(builds) {
  const map = builds || readCharacterBuilds();
  for (let i=0; i<SLOT_COUNT; i++) updateSlotSavedIndicator(i, map);
}

function saveCharacterBuild(i) {
  const slot = collectSlotState(i);
  if (!slot.char) { alert('Select a character first.'); return; }
  if (!mergeCharacterBuilds([slot])) return;
  updateSlotSavedIndicator(i, readCharacterBuilds());
  alert(`Build saved for ${CHARACTER_LIBRARY[slot.char]?.display_name || slot.char}.`);
}

function saveBuilds() {
  const state = collectAllState();
  if (!writeStoredState(STORAGE_KEYS.builds, state)) return;
  if (!mergeCharacterBuilds(state.slots)) return;
  refreshSlotSavedIndicators();
  alert('Builds saved.');
}

function saveDefaultTeam() {
  if (writeStoredState(STORAGE_KEYS.defaultTeam, collectAllState())) alert('Default team saved.');
}

function loadDefault() {
  applyState(readStoredState(STORAGE_KEYS.defaultTeam) || DEFAULT_STATE);
}

function restoreFactoryDefault() {
  try {
    localStorage.removeItem(STORAGE_KEYS.defaultTeam);
  } catch (e) {
    console.warn('Failed to clear saved default team:', e);
  }
  applyState(DEFAULT_STATE);
  alert('Factory default team restored.');
}

const INITIAL_SAVED_TEAMS = [
  ['Acheron', 'Ashveil', 'MortenaxBlade', 'Hyacine'],
  ['AventurineWaveflair', 'Ashveil', 'MortenaxBlade', 'Hyacine'],
  ['HimekoNova', 'Sunday', 'DanHengPermansorTerrae', 'Sparkle'],
];

function readSavedTeams() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.savedTeams);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(t => t && Array.isArray(t.slots));
  } catch (e) {
    console.warn('Failed to read saved teams:', e);
    return [];
  }
}

function writeSavedTeams(teams) {
  try {
    localStorage.setItem(STORAGE_KEYS.savedTeams, JSON.stringify(teams));
    return true;
  } catch (e) {
    alert('Could not save teams: ' + e.message);
    return false;
  }
}

function buildTeamStateFromCharacters(chars) {
  const builds = readCharacterBuilds();
  const slots = [];
  for (let i=0; i<SLOT_COUNT; i++) {
    const char = typeof chars[i] === 'string' && CHARACTER_LIBRARY[chars[i]] ? chars[i] : '';
    const saved = char && builds[char] && typeof builds[char] === 'object' ? builds[char] : null;
    applySlotState(i, saved ? Object.assign({}, saved, { char }) : { char });
    slots.push(collectSlotState(i));
  }
  return {
    slots,
    enemy: Object.assign({}, DEFAULT_STATE.enemy),
    ahaBaseSpd: DEFAULT_STATE.ahaBaseSpd,
  };
}

function initSavedTeams() {
  let raw;
  try {
    raw = localStorage.getItem(STORAGE_KEYS.savedTeams);
  } catch (e) {
    console.warn('Failed to read saved teams:', e);
    return;
  }
  if (raw !== null) return;
  writeSavedTeams(INITIAL_SAVED_TEAMS.map(buildTeamStateFromCharacters));
}

function savedTeamLabel(team) {
  const names = (team.slots || [])
    .map(s => s && s.char && CHARACTER_LIBRARY[s.char] ? (CHARACTER_LIBRARY[s.char].display_name || s.char) : '')
    .filter(Boolean);
  return names.length ? names.join(' · ') : '(empty team)';
}

function renderSavedTeamsMenu() {
  const menu = document.getElementById('saved-teams-menu');
  if (!menu) return;
  const teams = readSavedTeams() || [];
  let html = '';
  if (teams.length) {
    html += '<div class="saved-teams-list">';
    teams.forEach((team, idx) => {
      html += `<div class="saved-team-item">
        <button type="button" class="secondary saved-team-load" role="menuitem" onclick="event.stopPropagation(); loadSavedTeam(${idx})" title="Load team">${savedTeamLabel(team)}</button>
        <button type="button" class="secondary saved-team-icon-btn saved-team-refresh" onclick="event.stopPropagation(); updateSavedTeam(${idx})" title="Replace with current team" aria-label="Replace with current team">&#8635;</button>
        <button type="button" class="secondary saved-team-icon-btn saved-team-delete" onclick="event.stopPropagation(); deleteSavedTeam(${idx})" title="Delete saved team" aria-label="Delete saved team">&#128465;</button>
      </div>`;
    });
    html += '</div>';
  } else {
    html += '<div class="saved-teams-empty">No saved teams.</div>';
  }
  html += '<button type="button" class="secondary saved-team-add" onclick="event.stopPropagation(); addSavedTeam()">+ Add new team</button>';
  menu.innerHTML = html;
}

function loadSavedTeam(idx) {
  const teams = readSavedTeams() || [];
  const team = teams[idx];
  if (!team) return;
  applyState(team);
  closeSavedTeamsMenu();
  switchTab('builds');
}

function updateSavedTeam(idx) {
  const teams = readSavedTeams() || [];
  const team = teams[idx];
  if (!team) return;
  if (!confirm(`Replace "${savedTeamLabel(team)}" with the current team?`)) return;
  teams[idx] = collectAllState();
  if (!writeSavedTeams(teams)) return;
  renderSavedTeamsMenu();
}

function deleteSavedTeam(idx) {
  const teams = readSavedTeams() || [];
  const team = teams[idx];
  if (!team) return;
  if (!confirm(`Delete saved team "${savedTeamLabel(team)}"?`)) return;
  teams.splice(idx, 1);
  if (!writeSavedTeams(teams)) return;
  renderSavedTeamsMenu();
}

function addSavedTeam() {
  const teams = readSavedTeams() || [];
  teams.push(collectAllState());
  if (!writeSavedTeams(teams)) return;
  renderSavedTeamsMenu();
}

function collectConfig() {
  const configs = [];
  for (let i=0; i<SLOT_COUNT; i++) {
    const name = document.getElementById(`char-${i}`).value;
    if (!name) continue;
    const base = CHARACTER_LIBRARY[name];
    const spd = parseFloat(document.getElementById(`spd-${i}`).value) || base.spd;
    const eidolon = parseInt(document.getElementById(`eidolon-${i}`).value) || 0;
    const ultPrio = parseInt(document.getElementById(`ultprio-${i}`).value) || 0;
    const lcIdx = parseInt(document.getElementById(`lc-${i}`).value) || 0;
    const sIdx = parseInt(document.getElementById(`s-${i}`).value) || 1;
    const relic = document.getElementById(`relic-${i}`).value;
    const ornament = document.getElementById(`ornament-${i}`).value;
    const ep = document.getElementById(`energypct-${i}`).value;
    const energyPct = ep === '' ? undefined : parseFloat(ep);
    const ss = document.getElementById(`sdstart-${i}`).value;
    const sdStart = ss === '' ? undefined : parseInt(ss);
    const atk = parseFloat(document.getElementById(`atk-${i}`).value) || 0;
    const hp = parseFloat(document.getElementById(`hp-${i}`).value) || 0;
    const def = parseFloat(document.getElementById(`def-${i}`).value) || 0;
    const cr = parseFloat(document.getElementById(`cr-${i}`).value) || 0;
    const cd = parseFloat(document.getElementById(`cd-${i}`).value) || 0;
    const dmgBonus = parseFloat(document.getElementById(`dmgbonus-${i}`).value) || 0;
    const healingBoost = parseFloat(document.getElementById(`healboost-${i}`).value) || 0;
    const breakEffect = parseFloat(document.getElementById(`breakeffect-${i}`).value) || 0;
    const rawErr = parseFloat(document.getElementById(`err-${i}`).value);
    const rawEhr = parseFloat(document.getElementById(`ehr-${i}`).value);
    const rawEffectRes = parseFloat(document.getElementById(`effectres-${i}`).value);

    const data = JSON.parse(JSON.stringify(base));
    data.spd = spd; data.ult_priority = ultPrio;
    data.atk = atk; data.hp = hp; data.def = def;
    data.cr = cr; data.cd = cd; data.dmg_bonus = dmgBonus;
    data.healing_boost = healingBoost;
    data.break_effect = breakEffect;
    data.err = isNaN(rawErr) ? (base.err || 0) : Math.max(0, rawErr / 100 - 1);
    data.ehr = isNaN(rawEhr) ? (base.ehr || 0) : rawEhr;
    data.effect_res = isNaN(rawEffectRes) ? (base.effect_res || 0) : rawEffectRes;
    if (energyPct !== undefined) data.energy_start_pct = energyPct;
    if (sdStart !== undefined) data.slashed_dream_start = sdStart;

    if (TECHNIQUE_CAPABLE.includes(name)) {
      data.technique_used = document.getElementById(`technique-${i}`).checked;
    } else {
      data.technique_used = false;
    }

    if (EX_CAPABLE.includes(name)) {
      data.ex_enabled = document.getElementById(`ex-${i}`).checked;
    } else {
      data.ex_enabled = false;
    }
    if (name === 'Ashveil') {
      data.ashveil_e1_low_hp = document.getElementById(`ashveil-e1-lowhp-${i}`).checked;
    } else {
      data.ashveil_e1_low_hp = false;
    }
    if (name === 'HimekoNova') {
      data.himeko_enemies = Math.max(1, parseInt(document.getElementById(`himekoenemies-${i}`).value, 10) || 3);
    }

    const lcOpts = CHARACTER_OPTIONS[name]?.lc_options;
    if (lcOpts && lcOpts[lcIdx]) {
      const lcOpt = lcOpts[lcIdx];
      const lcSup = lcOpt.superimposition;
      const lc = lcSup ? lcSup[Math.min(Math.max(sIdx, 1), lcSup.length) - 1] : lcOpt;
      if (lc.sd_on_basic!==undefined) data.lc_slashed_dream_on_basic=lc.sd_on_basic;
      if (lc.sd_on_skill!==undefined) data.lc_slashed_dream_on_skill=lc.sd_on_skill;
      if (lc.sd_on_followup!==undefined) data.lc_slashed_dream_on_followup=lc.sd_on_followup;
      if (lc.followup_applies_debuff!==undefined) data.lc_followup_applies_debuff=lc.followup_applies_debuff;
      if (lc.energy_on_attack!==undefined) data.lc_energy_on_attack=lc.energy_on_attack;
      if (lc.cd_bonus!==undefined) data.lc_cd_bonus=lc.cd_bonus;
      if (lc.lc_vs_debuffed_dmg_bonus!==undefined) data.lc_vs_debuffed_dmg_bonus=lc.lc_vs_debuffed_dmg_bonus;
      if (lc.dmg_bonus!==undefined) data.lc_dmg_bonus=lc.dmg_bonus;
      if (lc.ult_dmg_bonus!==undefined) data.lc_ult_dmg_bonus=lc.ult_dmg_bonus;
      if (lc.cd_vs_slowed_or_def_reduced!==undefined) data.lc_cd_vs_slowed_or_def_reduced=lc.cd_vs_slowed_or_def_reduced;
      if (lc.cr_bonus!==undefined) data.lc_cr_bonus=lc.cr_bonus;
      if (lc.followup_dmg_bonus!==undefined) data.lc_followup_dmg_bonus=lc.followup_dmg_bonus;
      if (lc.tame_cd_per_stack!==undefined) data.lc_tame_cd_per_stack=lc.tame_cd_per_stack;
      if (lc.spd_pct!==undefined) data.lc_spd_pct=lc.spd_pct;
      if (lc.hp_consume_pct!==undefined) data.lc_hp_consume_pct=lc.hp_consume_pct;
      if (lc.memosprite_extra_pct!==undefined) data.lc_memosprite_extra_pct=lc.memosprite_extra_pct;
      if (lc.enemy_dmg_taken_pct!==undefined) data.lc_enemy_dmg_taken_pct=lc.enemy_dmg_taken_pct;
      if (lc.enemy_dmg_taken_duration!==undefined) data.lc_enemy_dmg_taken_duration=lc.enemy_dmg_taken_duration;
      if (lc.applies_debuff!==undefined) data.lc_applies_debuff=lc.applies_debuff;
      if (lc.ensnare_chance!==undefined) data.lc_ensnare_chance=lc.ensnare_chance;
      if (lc.ensnare_def_shred_pct!==undefined) data.lc_ensnare_def_shred_pct=lc.ensnare_def_shred_pct;
      if (lc.elation_per_stack!==undefined) data.lc_elation_per_stack=lc.elation_per_stack;
      if (lc.elation_max_stacks!==undefined) data.lc_elation_max_stacks=lc.elation_max_stacks;
      if (lc.lc_heal_on_ally_ult_pct!==undefined) data.lc_heal_on_ally_ult_pct=lc.lc_heal_on_ally_ult_pct;
      if (lc.lc_atk_per_stack!==undefined) data.lc_atk_per_stack=lc.lc_atk_per_stack;
      if (lc.lc_max_stacks!==undefined) data.lc_max_stacks=lc.lc_max_stacks;
      if (lc.lc_shield_dmg_bonus!==undefined) data.lc_shield_dmg_bonus=lc.lc_shield_dmg_bonus;
      if (lc.lc_redoubt_dmg_pct!==undefined) data.lc_redoubt_dmg_pct=lc.lc_redoubt_dmg_pct;
      if (lc.lc_redoubt_summon_pct!==undefined) data.lc_redoubt_summon_pct=lc.lc_redoubt_summon_pct;
      if (lc.lc_heal_pct!==undefined) data.lc_heal_pct=lc.lc_heal_pct;
      if (lc.lc_heal_lowest_pct!==undefined) data.lc_heal_lowest_pct=lc.lc_heal_lowest_pct;
      if (lc.lc_duration!==undefined) data.lc_duration=lc.lc_duration;
      if (lc.lc_advance_on_ult_pct!==undefined) data.lc_advance_on_ult_pct=lc.lc_advance_on_ult_pct;
      if (lc.lc_err_pct!==undefined) data.lc_err_pct=lc.lc_err_pct;
      if (lc.lc_ult_sp_gain!==undefined) data.lc_ult_sp_gain=lc.lc_ult_sp_gain;
      if (lc.lc_ult_sp_interval!==undefined) data.lc_ult_sp_interval=lc.lc_ult_sp_interval;
      if (lc.lc_next_ally_dmg_pct!==undefined) data.lc_next_ally_dmg_pct=lc.lc_next_ally_dmg_pct;
      if (lc.lc_next_ally_duration!==undefined) data.lc_next_ally_duration=lc.lc_next_ally_duration;
      if (lc.lc_def_ignore_pct!==undefined) data.lc_def_ignore_pct=lc.lc_def_ignore_pct;
      if (lc.lc_assist_energy!==undefined) data.lc_assist_energy=lc.lc_assist_energy;
      if (lc.lc_sail_dmg_pct!==undefined) data.lc_sail_dmg_pct=lc.lc_sail_dmg_pct;
      if (lc.lc_sail_ult_dmg_pct!==undefined) data.lc_sail_ult_dmg_pct=lc.lc_sail_ult_dmg_pct;
      if (lc.lc_sail_max_stacks!==undefined) data.lc_sail_max_stacks=lc.lc_sail_max_stacks;
      if (lc.lc_sail_turns!==undefined) data.lc_sail_turns=lc.lc_sail_turns;
      if (lc.lc_hp_pct!==undefined) data.lc_hp_pct=lc.lc_hp_pct;
      if (lc.lc_ult_sp_gain!==undefined) data.lc_ult_sp_gain=lc.lc_ult_sp_gain;
      if (lc.lc_start_adv_pct!==undefined) data.lc_start_adv_pct=lc.lc_start_adv_pct;
      if (lc.lc_new_melody_turns!==undefined) data.lc_new_melody_turns=lc.lc_new_melody_turns;
      if (lc.lc_team_spd_pct!==undefined) data.lc_team_spd_pct=lc.lc_team_spd_pct;
      if (lc.lc_noctis_def_ignore_pct!==undefined) data.lc_noctis_def_ignore_pct=lc.lc_noctis_def_ignore_pct;
      if (lc.lc_wearer_memo_dmg_pct!==undefined) data.lc_wearer_memo_dmg_pct=lc.lc_wearer_memo_dmg_pct;
      if (lc.lc_memo_disappear_energy!==undefined) data.lc_memo_disappear_energy=lc.lc_memo_disappear_energy;
      if (lc.lc_skill_team_dmg_pct!==undefined) data.lc_skill_team_dmg_pct=lc.lc_skill_team_dmg_pct;
      if (lc.lc_skill_team_dmg_turns!==undefined) data.lc_skill_team_dmg_turns=lc.lc_skill_team_dmg_turns;
      if (lc.lc_memo_outgoing_heal_pct!==undefined) data.lc_memo_outgoing_heal_pct=lc.lc_memo_outgoing_heal_pct;
      if (lc.lc_memo_outgoing_heal_turns!==undefined) data.lc_memo_outgoing_heal_turns=lc.lc_memo_outgoing_heal_turns;
    }

    data.relic = relic;
    data.ornament = ornament;
    data.eidolon = eidolon;
    configs.push({name, data});
  }
  return configs;
}

function collectEnemy() {
  const rawSpd = parseFloat(document.getElementById('enemy-spd').value);
  return {
    def: parseFloat(document.getElementById('enemy-def').value) || 1000,
    res: (parseFloat(document.getElementById('enemy-res').value) || 0) / 100,
    level: parseInt(document.getElementById('enemy-level').value) || 95,
    toughness: parseInt(document.getElementById('enemy-toughness').value) || 360,
    spd: isNaN(rawSpd) ? DEFAULT_ENEMY_SPD : Math.max(0, rawSpd),
  };
}

// Enemy SPD input is BASE SPD; effective SPD = base x level multiplier.
function updateEnemySpdEffective() {
  const el = document.getElementById('enemy-spd-effective');
  if (!el) return;
  const rawSpd = parseFloat(document.getElementById('enemy-spd').value);
  const baseSpd = isNaN(rawSpd) ? DEFAULT_ENEMY_SPD : Math.max(0, rawSpd);
  const level = parseInt(document.getElementById('enemy-level').value, 10) || 95;
  const mult = enemySpdLevelMultiplier(level);
  const effective = Math.round(baseSpd * mult * 10) / 10;
  el.textContent = `Effective SPD: ${effective} (${baseSpd} × ${mult})`;
}

function collectAhaBaseSpd() {
  return parseInt(document.getElementById('aha-base-spd').value) || 80;
}

function actionTagClass(a){
  if(['ult','skill','basic'].includes(a)) return a;
  if(a==='ica_attack') return 'ica_attack';
  if(a==='souldragon_attack') return 'souldragon_attack';
  if(a==='songbirds_attack') return 'songbirds_attack';
  if(a==='countdown') return 'countdown';
  if(a==='elation_skill') return 'elation_skill';
  if(a==='aha_instant') return 'aha_instant';
  if(a==='technique') return 'technique';
  if(a==='assist') return 'assist';
  if(a==='enemy_turn') return 'enemy_turn';
  return 'followup';
}

function fmtNum(n) {
  return Math.round(n).toLocaleString();
}

function fmtDec(n, digits) {
  const m = Math.pow(10, digits === undefined ? 1 : digits);
  return (Math.round(n * m) / m).toLocaleString(undefined, { maximumFractionDigits: digits === undefined ? 1 : digits });
}

function formatDetails(e) {
  const d = e.details || {};
  const parts = [];

  if (e.action === 'countdown') {
    if (d.fever_countdown) {
      parts.push('<span class="d-hi">Fever countdown</span>');
      if (d.vibes_before !== undefined) parts.push(`Vibes ${d.vibes_before}→${d.vibes} (-${d.vibes_deducted})`);
      if (d.robin_e6_energy !== undefined) parts.push(`E6 +${d.robin_e6_energy} E`);
      if (d.lc_energy !== undefined) parts.push(`LC E +${fmtDec(d.lc_energy, 1)}`);
      if (d.robin_fever_ended) parts.push('Songbirds disappeared · Fever ended');
      if (d.robin_action_advance_pct) parts.push(`Robin action +${d.robin_action_advance_pct}%`);
      if (d.robin_next_av !== undefined) parts.push(`Next Robin AV ${d.robin_next_av}`);
      return parts.join('<span class="d-sep">·</span>');
    }
    parts.push('Countdown fired');
    if (d.zone_dispelled) parts.push('Zone dispelled');
    return parts.join('<span class="d-sep">·</span>');
  }
  if (e.action === 'aha_instant') {
    if (d.aha_spd !== undefined) parts.push(`SPD <span class="d-hi">${d.aha_spd}</span>`);
    return parts.join('<span class="d-sep">·</span>');
  }
  if (e.action === 'enemy_turn') {
    parts.push('Turn flag (no attack)');
    if (d.enemy_spd !== undefined) {
      const base = d.enemy_base_spd !== undefined
        ? ` (base ${d.enemy_base_spd}${d.spd_mult !== undefined ? ` ×${d.spd_mult}` : ''})`
        : '';
      parts.push(`SPD <span class="d-hi">${d.enemy_spd}</span>${base}`);
    }
    if (d.delayed_pct) parts.push(`Delayed +${Math.round(d.delayed_pct * 10) / 10}%`);
    if (d.debuffs_expired && d.debuffs_expired.length) parts.push(`Expired: ${d.debuffs_expired.join(', ')}`);
    if (d.debuffs_remaining) {
      const rem = Object.entries(d.debuffs_remaining).map(([k, v]) => `${k} ${v}t`).join(', ');
      if (rem) parts.push(`Left: ${rem}`);
    }
    return parts.join('<span class="d-sep">·</span>');
  }
  if (e.action === 'technique') {
    if (d.technique) parts.push(d.technique.replace(/_/g, ' '));
    if (d.charge_after !== undefined) parts.push(`Charge ${d.charge_after}`);
    if (d.hyacine_technique_hp_buff) parts.push(`Team HP ${d.hyacine_technique_hp_buff}`);
    if (d.certified_banger !== undefined) parts.push(`CB ${d.certified_banger}`);
    if (d.technique_stacks !== undefined) parts.push(`QA ${d.technique_stacks}/3`);
    if (d.bondmate) parts.push(`Bondmate ${d.bondmate}`);
    if (d.souldragon_summoned) parts.push('Summon Souldragon');
    if (d.sp_after !== undefined) parts.push(`SP → ${d.sp_after}`);
    if (d.himeko_assist_uses !== undefined) parts.push(`Assist ${d.himeko_assist_uses}/${d.himeko_assist_cap}`);
    if (d.himeko_semaphore !== undefined) parts.push(`Semaphore ${d.himeko_semaphore}t`);
    if (d.himeko_technique_energy !== undefined) parts.push(`Skill E +${d.himeko_technique_energy}`);
    if (d.vibes !== undefined) parts.push(`Vibes ${d.vibes_before !== undefined ? `${d.vibes_before}→` : ''}${d.vibes}`);
    if (d.technique_dmg) parts.push(`Ally DMG ${d.technique_dmg}`);
    if (d.energy !== undefined) parts.push(`E ${d.energy}`);
    if (d.imprison) parts.push('Imprison');
    if (d.enemy_action_delay) parts.push(`Delay ${d.enemy_action_delay}`);
    if (d.horror_struck) parts.push(`Horror-Struck ${d.horror_struck}`);
    if (d.note) parts.push(d.note);
    return parts.join('<span class="d-sep">·</span>');
  }

  // Trigger source
  if (d.triggered_by) {
    const src = String(d.triggered_by).replace(/^ally attack:\s*/i, '');
    parts.push(`via ${src}`);
  }
  if (e.action === 'ica_attack' && d.source) parts.push(`from ${d.source}`);
  if (e.action === 'songbirds_attack') {
    parts.push('<span class="d-hi">Chirrup Quartet</span>');
    if (d.members !== undefined) {
      let membersTxt = `Members ${d.members}/3`;
      if (d.robin_members_after !== undefined && d.robin_members_after !== d.members) membersTxt += ` → ${d.robin_members_after}/3`;
      parts.push(membersTxt);
    }
    if (d.mult_pct !== undefined) parts.push(`${d.mult_pct}% Max HP`);
    if (d.chirrup_damage !== undefined) parts.push(`Chirrup ${fmtNum(d.chirrup_damage)}`);
    if (d.true_damage !== undefined) parts.push(`<span class="d-hi">True DMG ${fmtNum(d.true_damage)}</span>`);
    if (d.e1_pct !== undefined) parts.push(`E1 ${d.e1_pct}% tally`);
    if (d.e1_tally_before !== undefined && d.e1_tally_after !== undefined) {
      parts.push(`E1 Tally ${fmtNum(d.e1_tally_before)} → ${fmtNum(d.e1_tally_after)}`);
    } else if (d.e1_tally_after !== undefined) {
      parts.push(`Tally → ${fmtNum(d.e1_tally_after)}`);
    }
    if (d.robin_energy_gained !== undefined) parts.push(`Robin E +${d.robin_energy_gained}`);
  }

  // Aventurine • Waveflair Elation tags
  if (e.action === 'elation_skill') {
    const label = d.trigger === 'all_in' ? 'All In!' : 'Cheers!';
    parts.push(`<span class="d-hi">${label}</span>${d.in_aha_instant ? ' (Aha)' : ''}`);
    if (d.counted_as_fua) parts.push('FUA');
    if (d.fervor_consumed) parts.push(`Fervor ${d.fervor_at_fire}→0`);
    else if (d.fervor_at_fire !== undefined) parts.push(`Fervor ${d.fervor_at_fire}`);
    if (d.punchline_used !== undefined) parts.push(`Punchline ${d.punchline_used}`);
    if (d.elation_pct !== undefined) parts.push(`Elation ${d.elation_pct}%`);
    if (d.total_mult !== undefined) parts.push(`Mult ${d.total_mult}%`);
  }

  // Acheron Ult & stacks (collapsed to final values to remove sd_*/ck_* redundancies)
  if (e.action === 'ult' && e.character === 'Acheron') {
    if (d.qa_converted) parts.push(`QA ${d.qa_converted}→SD/CK`);
    parts.push(`SD → ${d.slashed_dream_after_ult ?? 0}`);
    if (d.crimson_knot_consumed !== undefined) {
      const bonus = d.crimson_knot_bonus_dmg ? ` / +${fmtNum(d.crimson_knot_bonus_dmg)}` : '';
      parts.push(`CK -${d.crimson_knot_consumed} (+${d.crimson_knot_atk_dmg_pct || 0}%${bonus})`);
    }
    if (d.thunder_core_stacks !== undefined) parts.push(`TC ${d.thunder_core_stacks}/3`);
    if (d.crimson_knot_after_ult !== undefined) parts.push(`CK → ${d.crimson_knot_after_ult}`);
  }

  // Himeko • Nova
  if (d.himeko_protocol_activated) {
    const pName = d.himeko_protocol_activated === 'verdict' ? 'Verdict' : 'Decimation';
    parts.push(`<span class="d-hi">Protocol: ${pName}</span>`);
  } else if (d.himeko_protocol) {
    parts.push(`Protocol: ${d.himeko_protocol === 'verdict' ? 'Verdict' : 'Decimation'}`);
  }
  if (d.himeko_assist_type) {
    const assistLabel = d.free_assist ? 'Free Assist' : (d.himeko_assist_type === 'own' ? 'Own Assist' : 'Ally Assist');
    const bounces = d.himeko_bounces !== undefined ? ` + ${d.himeko_bounces}×${d.himeko_bounce_mult_pct}%` : '';
    parts.push(`<span class="d-hi">${assistLabel}</span> ${d.himeko_aoe_mult_pct}%${bounces}`);
  }
  if (d.himeko_uses_spent) parts.push(`Assist uses -${d.himeko_uses_spent}`);
  if (d.himeko_assist_uses !== undefined && (e.character === 'HimekoNova' || d.himeko_assist_type)) {
    parts.push(`Assist ${d.himeko_assist_uses}/${d.himeko_assist_cap}`);
  }
  if (d.himeko_ult_plan) {
    const mult = d.himeko_ult_plan_mult_pct !== undefined ? ` (${d.himeko_ult_plan_mult_pct}%)` : '';
    parts.push(`<span class="d-hi">Ult</span> ${d.himeko_ult_plan}${mult}`);
  }
  if (d.himeko_se_before_ult !== undefined) {
    parts.push(`SE ${d.himeko_se_before_ult} + A6 → ${d.himeko_se_after_a6 ?? 0}/${d.himeko_se_cap ?? 3}`);
  } else if (d.himeko_source_energy !== undefined && (d.himeko_assist_type || d.himeko_protocol || e.character === 'HimekoNova')) {
    parts.push(`SE ${d.himeko_source_energy}${d.himeko_source_energy_cap ? `/${d.himeko_source_energy_cap}` : ''}`);
  }
  if (d.himeko_semaphore !== undefined) parts.push(`Semaphore ${d.himeko_semaphore}t`);
  if (d.himeko_a2_energy !== undefined) parts.push(`A2 +${d.himeko_a2_energy} E`);
  if (d.himeko_sail !== undefined) parts.push(`Sail ${d.himeko_sail}/3`);
  if (d.himeko_lc_energy !== undefined) parts.push(`LC +${d.himeko_lc_energy} E`);
  if (d.himeko_assist_energy !== undefined && d.himeko_assist_type) parts.push(`Himeko E +${d.himeko_assist_energy}`);
  if (d.assist_ally_energy !== undefined) parts.push(`Ally E +${d.assist_ally_energy}`);
  if (d.himeko_e6_assist) parts.push('E6: +1 SE, Assist DMG +75%');
  if (d.himeko_final_mult !== undefined && d.himeko_final_mult !== 1) parts.push(`E2 ×${d.himeko_final_mult}`);
  if (d.himeko_verdict_count !== undefined) parts.push(`Verdict ${d.himeko_verdict_count}/${d.himeko_verdict_required}`);
  if (d.himeko_decimation_charge !== undefined) parts.push(`Decimation ${d.himeko_decimation_charge}/${d.himeko_decimation_required}`);
  if (d.himeko_free_launch !== undefined && d.himeko_protocol) parts.push(`Free ${d.himeko_free_launch}`);
  if (d.extra_turn) parts.push(`<span class="d-hi">Extra turn</span> (${d.extra_turn_from || 'A4'})`);

  // General Ult / Action markers
  if (d.e2_turn_start) parts.push('E2 +1 SD +1 CK');
  if (d.ult_form === 'tenax_per_ignem') parts.push('Tenax Per Ignem');
  if (d.counted_as_fua && e.action !== 'elation_skill') parts.push('FUA');
  if (d.counted_as_ult_dmg) parts.push('as Ult DMG');
  if (d.zone_activated) parts.push('<span class="d-hi">Zone ON</span>');
  if (d.balefire_bind) parts.push(`Balefire (${d.balefire_bind})`);
  if (d.countdown_started) parts.push('Countdown start');
  if (d.e1_countdown_delay) parts.push(`Delay -${d.e1_countdown_delay}`);
  if (d.eagle_advance) parts.push(`Eagle +${d.eagle_advance}%`);
  if (d.world_remaking) parts.push(`World-Remaking 4pc ${d.world_remaking}`);
  if (d.world_remaking_ended) parts.push('World-Remaking 4pc ended');
  if (d.songbirds_summoned) {
    parts.push(`Summon ${MEMOSPRITES.Songbirds.label} (Bessie)`);
    if (d.songbirds_spd !== undefined) parts.push(`SPD ${d.songbirds_spd}`);
    if (d.near_sea_heartbeat_energy !== undefined) parts.push(`Near the Sea's Heartbeat E +${d.near_sea_heartbeat_energy}`);
  }
  if (d.songbirds_heal !== undefined) {
    parts.push(`Heal Songbirds ${fmtNum(d.songbirds_heal)}${d.songbirds_heal_pct !== undefined ? ` (${d.songbirds_heal_pct}% Max HP)` : ''}`);
  }
  if (d.robin_drummie) parts.push('Drummie summoned');
  if (d.robin_paddie) parts.push('Paddie summoned');
  if (d.robin_fever) parts.push('<span class="d-hi">Fever</span>');
  if (d.robin_groove_gained) parts.push(`Groove +${d.robin_groove_gained}`);
  if (d.robin_groove_consumed) parts.push(`Groove -${d.robin_groove_consumed} → ${d.robin_groove}`);
  else if (d.robin_groove_gained && d.robin_groove !== undefined) parts.push(`Groove ${d.robin_groove}`);
  if (d.robin_a4_energy !== undefined) parts.push(`A4 +${d.robin_a4_energy} E`);
  if (d.robin_members_before !== undefined && d.robin_members_after !== undefined
      && d.robin_members_before !== d.robin_members_after && e.action !== 'songbirds_attack') {
    parts.push(`Songbirds members ${d.robin_members_before}/3 → ${d.robin_members_after}/3`);
  }
  if (d.robin_a2_target) {
    const a2Val = d.robin_a2_type === 'atk' ? `ATK +${fmtDec(d.robin_a2_value, 1)}` : `CD +${fmtDec(d.robin_a2_value, 2)}%`;
    parts.push(`A2 ${d.robin_a2_target} ${a2Val}`);
  }
  if (d.robin_special_guest_target) {
    parts.push(`<span class="d-hi">Special Guest → ${d.robin_special_guest_target}</span> (${d.robin_special_guest}t)`);
  }
  if (d.robin_ult_advance) parts.push(`Advance +${d.robin_ult_advance}%`);
  if (d.robin_ult_energy_given !== undefined) parts.push(`Ally E +${fmtDec(d.robin_ult_energy_given, 1)} (${d.robin_ult_energy_pct}% Max)`);
  if (d.robin_special_guest_vibes) parts.push(`Special Guest +${d.robin_special_guest_vibes} Vibes`);
  if (d.robin_e2_bonus) parts.push(`E2 +${d.robin_e2_bonus} Vibes`);
  if (d.robin_e4_vibes) parts.push(`E4 +${d.robin_e4_vibes} Vibes`);
  if (d.robin_e4_spd_pct !== undefined) {
    parts.push(`E4 SPD +${fmtDec(d.robin_e4_spd_pct, 2)}%${d.robin_songbirds_spd !== undefined ? ` (Songbirds ${fmtDec(d.robin_songbirds_spd, 1)})` : ''}`);
  }
  if (d.robin_e6_energy !== undefined) parts.push(`E6 +${fmtDec(d.robin_e6_energy, 1)} E`);
  if (d.lc_start_adv_pct) parts.push(`LC advance +${d.lc_start_adv_pct}%`);
  if (d.lc_new_melody_turns) parts.push(`New Melody ${d.lc_new_melody_turns}t (+${d.lc_team_spd_pct || 0}% team SPD)`);
  if (d.lc_sp_gain) parts.push(`LC SP +${d.lc_sp_gain}`);
  if (d.lc_memory_curtain) parts.push(`LC team DMG ${d.lc_memory_curtain}`);
  if (d.lc_outgoing_heal_pct) parts.push(`LC OH +${d.lc_outgoing_heal_pct}%`);
  if (d.lc_noctis) parts.push('<span class="d-hi">Noctis</span>');
  if (d.lc_energy !== undefined) parts.push(`LC E +${fmtDec(d.lc_energy, 1)}`);
  if (d.true_damage !== undefined && e.action !== 'songbirds_attack') parts.push(`True DMG ${fmtNum(d.true_damage)}`);
  if (d.special_guest_advance_blocked) parts.push('Special Guest: advance blocked');
  if (d.vibes_gained !== undefined && !(e.action === 'technique')) {
    parts.push(`Vibes ${d.vibes_before !== undefined ? `${d.vibes_before}→` : ''}${d.vibes} (+${d.vibes_gained})`);
  }
  if (d.bait_sp_refund) parts.push('SP +1 (Bait)');
  if (d.after_rain) parts.push('<span class="d-hi">After Rain</span>');
  if (d.ica_summoned) parts.push('Summon Ica');
  if (d.hyacine_ult) parts.push(`Team HP ${d.hyacine_ult}`);
  if (d.team_hp_buff_refreshed) parts.push('Team HP refresh');
  if (d.warrior_goddess_spd) parts.push(`WG ${d.warrior_goddess_spd.replace('spd→','SPD→')}`);
  if (d.warrior_goddess_cd) parts.push(`WG ${d.warrior_goddess_cd.replace(' (team)','')}`);
  if (d.spd_after_ult !== undefined) parts.push(`SPD→${d.spd_after_ult}`);
  if (d.cb_elation_dmg !== undefined) parts.push(`CB +${fmtNum(d.cb_elation_dmg)}`);

  // Ashveil resources
  if (d.gluttony_before !== undefined && d.gluttony_after !== undefined) {
    parts.push(`Gluttony ${d.gluttony_before}→${d.gluttony_after}`);
  } else if (d.gluttony !== undefined) {
    parts.push(`Gluttony ${d.gluttony}`);
  }
  if (d.gluttony_after_gain !== undefined) parts.push(`Gluttony +gain → ${d.gluttony_after_gain}`);
  if (d.gluttony_consumed) {
    parts.push(`Gluttony -${d.gluttony_consumed} (${d.extra_ult_hits || 0} extra)`);
  }
  if (d.gluttony_refund) parts.push(`Gluttony E2 refund +${d.gluttony_refund}`);
  if (d.enhanced_followup_damage !== undefined) parts.push(`Enhanced FUA +${fmtNum(d.enhanced_followup_damage)}`);
  if (d.e4_atk_buff) parts.push(`E4 ${d.e4_atk_buff}`);
  if (d.gluttony_gained_total !== undefined) parts.push(`Gluttony gained ${d.gluttony_gained_total}`);
  if (d.charge_after !== undefined) parts.push(`Charge ${d.charge_after}`);
  else if (d.charge !== undefined) parts.push(`Charge ${d.charge}`);
  if (d.tame !== undefined) parts.push(`Tame ${d.tame}`);

  // Mortenax Blade charge
  if (d.mblade_charge !== undefined) parts.push(`Blade ${d.mblade_charge}/${d.mblade_charge_max || 9}`);
  else if (e.action === 'enhanced_skill') parts.push('Charge → 0');
  if (d.blade_hp_cost_pct !== undefined) parts.push(`HP -${d.blade_hp_cost_pct}%`);
  if (d.e6_charge) parts.push('E6 +1 Charge');

  // Hyacine & Ica tally / debuffs
  if (d.tally_before !== undefined && d.tally_after_clear !== undefined) {
    parts.push(`Tally ${fmtNum(d.tally_before)}→${fmtNum(d.tally_after_clear)}`);
  } else if (d.tally_total !== undefined) {
    const added = d.tally_added !== undefined ? ` (+${fmtNum(d.tally_added)})` : '';
    parts.push(`Tally ${fmtNum(d.tally_total)}${added}`);
  }
  if (d.ica_talent_bonus !== undefined) parts.push(`Ica DMG +${d.ica_talent_bonus}%`);
  else if (d.ica_talent_stacks !== undefined) parts.push(`Ica ${d.ica_talent_stacks}/3`);
  if (d.lc_extra_dmg !== undefined) parts.push(`LC +${fmtNum(d.lc_extra_dmg)}`);
  if (d.enemy_vuln_debuff) parts.push(`Vuln ${d.enemy_vuln_debuff}`);
  if (d.lc_hp_consumed !== undefined) parts.push(`HP drain ${fmtNum(d.lc_hp_consumed)}`);
  if (d.e1_heal_added !== undefined) parts.push(`E1 heal +${fmtNum(d.e1_heal_added)}`);

  // Huohuo Divine Provision / heals / buffs
  if (d.divine_provision !== undefined) parts.push(`DP ${d.divine_provision}t`);
  if (d.dp_triggers !== undefined) parts.push(`DP ${d.dp_triggers}/6`);
  if (d.huohuo_team_energy !== undefined) parts.push(`Team E+${d.huohuo_team_energy}%`);
  if (d.huohuo_atk_buff) parts.push(d.huohuo_atk_buff);
  if (d.nof_atk !== undefined) parts.push(`NoF +${d.nof_atk}%`);
  if (d.nof_heal !== undefined) parts.push(`NoF heal ${fmtNum(d.nof_heal)}`);
  if (d.heal !== undefined) parts.push(`Heal ${fmtNum(d.heal)}${d.heal_lowest !== undefined ? `+${fmtNum(d.heal_lowest)}` : ''}`);
  if (d.heal_adj !== undefined) parts.push(`Adj ${fmtNum(d.heal_adj)}`);
  if (d.e6_dmg_buff) parts.push('E6 DMG +50%');

  // Dan Heng • Permansor Terrae / Souldragon
  if (d.bondmate) parts.push(`Bondmate ${d.bondmate}`);
  if (d.souldragon_summoned) parts.push('Summon Souldragon');
  if (d.start_adv) parts.push(`A4 +${d.start_adv}% AV`);
  if (d.a2_bondmate_atk !== undefined) parts.push(`A2 ATK +${fmtNum(d.a2_bondmate_atk)}`);
  if (d.shield_skill) parts.push(`Shield ${d.shield_skill}`);
  if (d.ult_shield) parts.push(`Shield ${d.ult_shield}`);
  if (d.enhanced_actions !== undefined) parts.push(`Souldragon ×${d.enhanced_actions}`);
  if (d.e2_souldragon_adv !== undefined) parts.push(`E2 SD +${d.e2_souldragon_adv}% AV`);
  if (d.e1_sp !== undefined) parts.push(`E1 SP +${d.e1_sp}`);
  if (d.e1_res_pen) parts.push(`E1 RES PEN ${d.e1_res_pen}`);
  if (d.e6_addl_dmg !== undefined) parts.push(`E6 +${fmtNum(d.e6_addl_dmg)}`);
  if (d.redoubt) parts.push(`Redoubt ${d.redoubt}`);
  if (d.lc_heal) parts.push(`LC heal ${d.lc_heal}`);
  if (d.a4_energy !== undefined) parts.push(`A4 +${d.a4_energy} E / SD +${d.a4_souldragon_adv || 0}% AV`);
  if (e.action === 'souldragon_attack') {
    if (d.souldragon_enhanced) parts.push('<span class="d-hi">Enhanced FUA</span>');
    if (d.fua_dhpt !== undefined) parts.push(`DHPT +${fmtNum(d.fua_dhpt)}`);
    if (d.fua_bondmate !== undefined) parts.push(`Bond +${fmtNum(d.fua_bondmate)}`);
    if (d.fua_a6 !== undefined) parts.push(`A6 +${fmtNum(d.fua_a6)}`);
    if (d.enhanced_actions_left !== undefined) parts.push(`Left ×${d.enhanced_actions_left}`);
    if (d.shield_talent) parts.push(`Shield ${d.shield_talent}`);
    if (d.shield_a6) parts.push(`A6 ${d.shield_a6}`);
    return parts.join('<span class="d-sep">·</span>');
  }

  // Welt debuffs / resources
  if (d.a6_atk_pct !== undefined) parts.push(`A6 ATK +${d.a6_atk_pct}%`);
  if (d.a2_start_energy) parts.push(`A2 +${d.a2_start_energy} E`);
  if (d.weightless) parts.push('<span class="d-hi">Weightless</span>');
  if (d.welt_slow) parts.push('Slow');
  else if (d.welt_slow_refreshed) parts.push('Slow refresh');
  if (d.imprison) parts.push('Imprison');
  if (d.enemy_action_delay) parts.push(`Delay ${d.enemy_action_delay}`);
  if (d.ensnare) parts.push('Ensnare');
  if (d.talent_procs !== undefined) parts.push(`Talent ×${d.talent_procs}`);
  if (d.a4_dmg !== undefined) parts.push(`A4 +${fmtNum(d.a4_dmg)}`);
  if (d.e1_instance) parts.push('E1 +60%');
  if (d.a2_stacks !== undefined) parts.push(`A2 ${d.a2_stacks}/10`);
  if (d.e2_energy !== undefined) parts.push(`E2 +${d.e2_energy} E`);

  // Sparkle (Novaflare)
  if (d.sparkle_target) parts.push(`Target ${d.sparkle_target}`);
  if (d.sparkle_cd_buff) parts.push(`CD ${d.sparkle_cd_buff}`);
  if (d.sparkle_advance) parts.push(`Adv +${d.sparkle_advance}%`);
  if (d.sparkle_a4_free) parts.push('A4 free Skill');
  if (d.sparkle_e6_spread) parts.push(`E6 spread ${d.sparkle_e6_spread}`);
  if (d.sparkle_e1_spd) parts.push(`E1 SPD ${d.sparkle_e1_spd}`);
  if (d.sparkle_a2_energy !== undefined) parts.push(`A2 +${d.sparkle_a2_energy} E`);
  if (d.sparkle_ult_sp !== undefined) parts.push(`SP +${d.sparkle_ult_sp}`);
  if (d.sparkle_overflow) parts.push(`Overflow +${d.sparkle_overflow} recorded`);
  if (d.sparkle_sp_record !== undefined) parts.push(`SP bank ${d.sparkle_sp_record}/10`);
  if (d.sparkle_cipher !== undefined) parts.push(`Cipher ${d.sparkle_cipher}t`);
  if (d.sparkle_lc_advance !== undefined) parts.push(`DDD +${d.sparkle_lc_advance}% AV`);

  // Sunday
  if (d.sunday_target) parts.push(`Target ${d.sunday_target}`);
  if (d.sunday_skill_dmg) parts.push(`Skill DMG ${d.sunday_skill_dmg}`);
  if (d.sunday_advance) parts.push(`Adv +${d.sunday_advance}%`);
  if (d.sunday_summon_advance) parts.push(`Summon Adv +${d.sunday_summon_advance}%`);
  if (d.sunday_sp_refund) parts.push(`SP +${d.sunday_sp_refund} (Beatified)`);
  if (d.sunday_talent_cr) parts.push(`Talent CR ${d.sunday_talent_cr}`);
  if (d.sunday_e1) parts.push(`E1 ${d.sunday_e1}`);
  if (d.sunday_technique) parts.push(`Technique DMG ${d.sunday_technique}`);
  if (d.sacerdos_cd) parts.push(`Sacerdos 4pc CD ${d.sacerdos_cd}`);
  if (d.sunday_lc_next_ally) parts.push(`Next ally DMG ${d.sunday_lc_next_ally}`);
  if (d.sunday_energy_given) parts.push(`Energy +${d.sunday_energy_given}`);
  if (d.sunday_beatified) parts.push(`<span class="d-hi">Beatified</span> ${d.sunday_beatified}`);
  if (d.sunday_e2_sp) parts.push(`E2 SP +${d.sunday_e2_sp}`);
  if (d.sunday_e2_dmg) parts.push(`E2 Beatified DMG ${d.sunday_e2_dmg}`);
  if (d.sunday_lc_sp) parts.push(`LC SP +${d.sunday_lc_sp}`);
  if (d.sunday_a4_energy !== undefined) parts.push(`A4 +${d.sunday_a4_energy} E`);
  if (d.sunday_e4_energy !== undefined) parts.push(`E4 +${d.sunday_e4_energy} E`);

  // Aventurine action resources
  if (e.action !== 'elation_skill') {
    if (d.fervor !== undefined) parts.push(`Fervor ${d.fervor}`);
    if (d.punchline !== undefined) parts.push(`Punchline ${d.punchline}`);
    if (d.certified_banger !== undefined) parts.push(`CB ${d.certified_banger}`);
  }

  // Collapsed Acheron SD / QA / CK final values across all sd_*/qa_*/ck_* keys
  const isAcheronUlt = e.action === 'ult' && e.character === 'Acheron';
  let finalSd = null, finalQa = null, finalCk = null;
  for (const [k, v] of Object.entries(d)) {
    if (v === undefined) continue;
    if (k === 'slashed_dream' || k.startsWith('sd_')) {
      if (k !== 'slashed_dream_reset' && k !== 'slashed_dream_after_ult') finalSd = v;
    } else if (k.startsWith('qa_')) {
      finalQa = v;
    } else if (k === 'crimson_knot' || k.startsWith('ck_')) {
      finalCk = v;
    }
  }
  if (!isAcheronUlt) {
    if (finalSd !== null) parts.push(`SD ${finalSd}${finalQa ? ` (QA ${finalQa}/3)` : ''}`);
    else if (finalQa !== null) parts.push(`QA ${finalQa}/3`);
    if (finalCk !== null) parts.push(`CK ${finalCk}`);
  }

  // Energy (hide for Acheron since she doesn't use Energy)
  if (e.character !== 'Acheron') {
    const eVal = d.energy_after !== undefined ? d.energy_after : d.energy;
    if (eVal !== undefined) {
      const lcNote = d.lc_energy ? ` (+${d.lc_energy} LC)` : '';
      parts.push(`E ${eVal}${lcNote}`);
    }
  }

  return parts.length ? parts.join('<span class="d-sep">·</span>') : '—';
}

function renderActionTable(sim) {
  const slotMap = buildSlotIndexMap();
  let html='<div class="log-hint">Click any row to inspect the damage calculation, effective stats and active buffs.</div><table><thead><tr><th>AV</th><th>Cycle</th><th>Character</th><th>Action</th><th>SP</th><th>Next AV</th><th>Damage</th><th>Details</th></tr></thead><tbody>';
  sim.log.forEach((e, idx) => {
    const cls = slotClassForCharacter(e.character, slotMap);
    const dmg=e.details.damage!==undefined?`<span class="dmg">${e.details.damage.toLocaleString()}</span>`:'—';
    html+=`<tr class="log-row-inspect ${cls}" data-log-index="${idx}" tabindex="0" title="Click for breakdown"><td>${e.globalAv}</td><td>${e.cycle}</td><td class="char-name">${e.character}</td>
      <td><span class="tag ${actionTagClass(e.action)}">${e.action}</span></td>
      <td>${e.sp}${e.sp_max ? `/${e.sp_max}` : ''}</td><td>${e.nextAv}</td><td>${dmg}</td><td class="details">${formatDetails(e)}</td></tr>`;
  });
  html+='</tbody></table>';
  document.getElementById('actionTable').innerHTML=html;
}

function renderSummaryTable(sim) {
  const slotMap = buildSlotIndexMap();
  let html='<table><thead><tr><th>Character</th><th>Cycle 0</th><th>Cycle 1</th><th>Cycle 2</th><th>Total (350 AV)</th><th>Under 300 AV</th></tr></thead><tbody>';
  for (const name of sim.characterOrder) {
    const c=sim.characters[name];
    const cls = slotClassForCharacter(name, slotMap);
    html+=`<tr class="${cls}"><td class="char-name">${name}</td><td>${c.actionsByCycle[0]||0}</td><td>${c.actionsByCycle[1]||0}</td>
      <td>${c.actionsByCycle[2]||0}</td><td>${c.actionCount}</td><td>${c.actionsUnder300}</td></tr>`;
  }
  if (isMemospriteVisible(sim, 'Ica')) {
    const icaActions = sim.log.filter(e=>e.character==='Ica').length;
    html+=`<tr class="${slotClassForCharacter('Ica', slotMap)}"><td class="char-name">${MEMOSPRITES.Ica.label}</td><td colspan="4" class="details">${icaActions} ica_attack(s)</td><td>—</td></tr>`;
  }
  if (sim.souldragonSummoned && isMemospriteVisible(sim, 'Souldragon')) {
    const sdActions = sim.log.filter(e=>e.character==='Souldragon').length;
    const sdEnhanced = sim.log.filter(e=>e.character==='Souldragon' && e.details.souldragon_enhanced).length;
    html+=`<tr class="${slotClassForCharacter('Souldragon', slotMap)}"><td class="char-name">${MEMOSPRITES.Souldragon.label}</td><td colspan="4" class="details">${sdActions} action(s), ${sdEnhanced} enhanced FUA(s)</td><td>—</td></tr>`;
  }
  const sbActions = sim.log.filter(e=>e.character==='Songbirds').length;
  if ((sim.songbirdsSummoned || sbActions > 0) && isMemospriteVisible(sim, 'Songbirds')) {
    html+=`<tr class="${slotClassForCharacter('Songbirds', slotMap)}"><td class="char-name">${MEMOSPRITES.Songbirds.label}</td><td colspan="4" class="details">${sbActions} chirrup quartet(s)</td><td>—</td></tr>`;
  }
  const cdActions = sim.log.filter(e=>e.character==='Infinite Fury').length;
  if (cdActions > 0) {
    html+=`<tr class="${slotClassForCharacter('Infinite Fury', slotMap)}"><td class="char-name">Infinite Fury (countdown)</td><td colspan="4" class="details">${cdActions} countdown(s)</td><td>—</td></tr>`;
  }
  const rfActions = sim.log.filter(e=>e.character==='Fever Countdown').length;
  if (rfActions > 0) {
    html+=`<tr><td class="char-name">Fever Countdown</td><td colspan="4" class="details">${rfActions} countdown(s)</td><td>—</td></tr>`;
  }
  const enemyTurnActions = sim.log.filter(e=>e.character==='Enemy' && e.action==='enemy_turn').length;
  if (enemyTurnActions > 0) {
    html+=`<tr class="row-enemy"><td class="char-name">Enemy (turn flag)</td><td colspan="4" class="details">${enemyTurnActions} turn marker(s), no action</td><td>—</td></tr>`;
  }
  const aventActions = sim.log.filter(e=>e.character==='AventurineWaveflair' && e.action==='elation_skill').length;
  if (aventActions > 0) {
    html+=`<tr class="${slotClassForCharacter('Aventurine Elation Skill', slotMap)}"><td class="char-name">Aventurine Elation Skill</td><td colspan="4" class="details">${aventActions} elation_skill(s)</td><td>—</td></tr>`;
  }
  const ahaActions = sim.log.filter(e=>e.character==='Aha Instant').length;
  if (ahaActions > 0) {
    html+=`<tr><td>Aha Instant</td><td colspan="4" class="details">${ahaActions} trigger(s)</td><td>—</td></tr>`;
  }
  const techActions = sim.log.filter(e=>e.action==='technique').length;
  if (techActions > 0) {
    html+=`<tr><td>Technique Effects</td><td colspan="4" class="details">${techActions} technique effect(s)</td><td>—</td></tr>`;
  }
  html+='</tbody></table>';
  document.getElementById('summaryTable').innerHTML=html;
}

function computeTurnSpeedRows(sim) {
  const T1 = 150, T2 = 300, T3 = 350;

  const cycles = [
    { key: 'cycle0',   label: 'Cycle 0 (0-150 AV)',    avMin: 0,   avMax: T1,  inclusiveStart: true  },
    { key: 'cycle1',   label: 'Cycle 1 (150-250 AV)',  avMin: T1,  avMax: 250, inclusiveStart: false },
    { key: 'cycle2',   label: 'Cycle 2 (250-350 AV)',  avMin: 250, avMax: T3,  inclusiveStart: false },
    { key: 'under300', label: 'Under 300 AV (0-300)',  avMin: 0,   avMax: T2,  inclusiveStart: true  },
    { key: 'total350', label: 'Total 350 AV (0-350)',  avMin: 0,   avMax: T3,  inclusiveStart: true  },
  ];

  function inWindow(av, avMin, avMax, inclusiveStart) {
    return (inclusiveStart ? av >= avMin : av > avMin) && av <= avMax;
  }

  function turnsInBucket(name, avMin, avMax, inclusiveStart) {
    const avs = sim.turnAvs[name] || [];
    return avs.filter(av => inWindow(av, avMin, avMax, inclusiveStart));
  }

  function totalAdvancePointsUpTo(name, avMax) {
    const list = sim.advancesByCharacter[name] || [];
    let pts = 0;
    for (const a of list) {
      if (a.av <= avMax) pts += a.pts;
    }
    return pts;
  }

  function speedNeededForExtra(name, avMax) {
    const actor = sim.characters[name];
    if (!actor || avMax <= 0) return { spd: null, note: '—' };

    const allAvs = sim.turnAvs[name] || [];
    const totalTurns = allAvs.filter(av => av <= avMax).length;
    const totalAdvPts = totalAdvancePointsUpTo(name, avMax);
    const effectiveAP = (totalTurns + 1) * BASE_ACTION_POINTS - totalAdvPts;

    if (effectiveAP <= 0) {
      return { spd: 0, note: 'advance covers it' };
    }
    return {
      spd: effectiveAP / avMax,
      note: totalAdvPts > 0 ? `adv ${Math.round(totalAdvPts/100)}%` : ''
    };
  }

  const rows = [];
  for (const name of sim.characterOrder) {
    const actor = sim.characters[name];
    const row = { name, currentSpd: actor.spd, buckets: [] };
    for (const cyc of cycles) {
      const turnAvs = turnsInBucket(name, cyc.avMin, cyc.avMax, cyc.inclusiveStart);
      const spdInfo = speedNeededForExtra(name, cyc.avMax);
      row.buckets.push({
        key: cyc.key,
        label: cyc.label,
        turns: turnAvs.length,
        spdNeeded: spdInfo.spd,
        note: spdInfo.note,
      });
    }
    rows.push(row);
  }
  return rows;
}

function renderTurnSpeedTable(sim) {
  const slotMap = buildSlotIndexMap();
  const rows = computeTurnSpeedRows(sim);
  const cycles = rows[0]?.buckets.map(b => b.label) || [];

  let html = '<table><thead><tr><th>Character</th><th>Current SPD</th>';
  for (const c of cycles) html += `<th>${c}<br>Turns</th><th>SPD for +1</th>`;
  html += '</tr></thead><tbody>';

  for (const r of rows) {
    const cls = slotClassForCharacter(r.name, slotMap);
    html += `<tr class="${cls}"><td class="char-name">${r.name}</td><td>${Math.round(r.currentSpd*10)/10}</td>`;
    for (const b of r.buckets) {
      const spdText = b.spdNeeded === null ? '—' :
        (b.spdNeeded <= 0 ? '0 (adv)' : Math.ceil(b.spdNeeded*10)/10);
      const cls = b.spdNeeded === null ? '' :
        (b.spdNeeded <= r.currentSpd ? 'spd-need' : 'spd-impossible');
      html += `<td>${b.turns}</td><td class="${cls}">${spdText}</td>`;
    }
    html += '</tr>';
  }
  html += '</tbody></table>';

  html += '<div class="details" style="margin-top:6px">A <strong>turn</strong> is counted when the simulation\'s global AV reaches a player character\'s next scheduled AV (they act with basic/skill). ' +
    'Ultimates are off-timeline and follow-ups/EX/enhanced skills, technique, Ica, countdown and Aha Instant are not turns. ' +
    '"SPD for +1" = average effective SPD required across <code>[0, avMax]</code> for one additional total turn to land by the end of that window: ' +
    '<code>((totalTurns + 1) × 10000 - actualAdvancePts) / avMax</code>, accounting for Vonwacq and actual Eagle 4pc advances (clipped at 10000 AP). ' +
    'Blue = already achievable at current SPD; red = not.</div>';

  document.getElementById('turnSpeedTable').innerHTML = html;
}

function renderDamageTable(sim) {
  const slotMap = buildSlotIndexMap();
  let html='<table><thead><tr><th>Character</th><th>Cycle 0 Dmg</th><th>Cycle 1 Dmg</th><th>Cycle 2 Dmg</th><th>Total Dmg (350 AV)</th><th>Dmg Under 300 AV</th></tr></thead><tbody>';
  let grand={cycle0:0,cycle1:0,cycle2:0,total:0,under300:0};
  for (const name of sim.characterOrder) {
    const d=sim.damageByCharacter[name]||{cycle0:0,cycle1:0,cycle2:0,total:0,under300:0};
    const cls = slotClassForCharacter(name, slotMap);
    grand.cycle0+=d.cycle0; grand.cycle1+=d.cycle1; grand.cycle2+=d.cycle2; grand.total+=d.total; grand.under300+=d.under300;
    html+=`<tr class="${cls}"><td class="char-name">${name}</td><td class="dmg">${Math.round(d.cycle0).toLocaleString()}</td>
      <td class="dmg">${Math.round(d.cycle1).toLocaleString()}</td>
      <td class="dmg">${Math.round(d.cycle2).toLocaleString()}</td>
      <td class="dmg">${Math.round(d.total).toLocaleString()}</td>
      <td class="dmg">${Math.round(d.under300).toLocaleString()}</td></tr>`;
  }
  const ica=sim.damageByCharacter.Ica;
  if (ica && ica.total>0 && isMemospriteVisible(sim, 'Ica')) {
    grand.cycle0+=ica.cycle0; grand.cycle1+=ica.cycle1; grand.cycle2+=ica.cycle2; grand.total+=ica.total; grand.under300+=ica.under300;
    html+=`<tr class="${slotClassForCharacter('Ica', slotMap)}"><td class="char-name">${MEMOSPRITES.Ica.label}</td><td class="dmg">${Math.round(ica.cycle0).toLocaleString()}</td>
      <td class="dmg">${Math.round(ica.cycle1).toLocaleString()}</td>
      <td class="dmg">${Math.round(ica.cycle2).toLocaleString()}</td>
      <td class="dmg">${Math.round(ica.total).toLocaleString()}</td>
      <td class="dmg">${Math.round(ica.under300).toLocaleString()}</td></tr>`;
  }
  const sd = sim.damageByCharacter.Souldragon;
  if (sd && sd.total>0 && isMemospriteVisible(sim, 'Souldragon')) {
    grand.cycle0+=sd.cycle0; grand.cycle1+=sd.cycle1; grand.cycle2+=sd.cycle2; grand.total+=sd.total; grand.under300+=sd.under300;
    html+=`<tr class="${slotClassForCharacter('Souldragon', slotMap)}"><td class="char-name">${MEMOSPRITES.Souldragon.label}</td><td class="dmg">${Math.round(sd.cycle0).toLocaleString()}</td>
      <td class="dmg">${Math.round(sd.cycle1).toLocaleString()}</td>
      <td class="dmg">${Math.round(sd.cycle2).toLocaleString()}</td>
      <td class="dmg">${Math.round(sd.total).toLocaleString()}</td>
      <td class="dmg">${Math.round(sd.under300).toLocaleString()}</td></tr>`;
  }
  const sb = sim.damageByCharacter.Songbirds;
  if (sb && sb.total>0 && isMemospriteVisible(sim, 'Songbirds')) {
    grand.cycle0+=sb.cycle0; grand.cycle1+=sb.cycle1; grand.cycle2+=sb.cycle2; grand.total+=sb.total; grand.under300+=sb.under300;
    html+=`<tr class="${slotClassForCharacter('Songbirds', slotMap)}"><td class="char-name">${MEMOSPRITES.Songbirds.label}</td><td class="dmg">${Math.round(sb.cycle0).toLocaleString()}</td>
      <td class="dmg">${Math.round(sb.cycle1).toLocaleString()}</td>
      <td class="dmg">${Math.round(sb.cycle2).toLocaleString()}</td>
      <td class="dmg">${Math.round(sb.total).toLocaleString()}</td>
      <td class="dmg">${Math.round(sb.under300).toLocaleString()}</td></tr>`;
  }
  html+=`<tr style="border-top:2px solid var(--border)"><td><strong>Team Total</strong></td>
    <td class="dmg"><strong>${Math.round(grand.cycle0).toLocaleString()}</strong></td>
    <td class="dmg"><strong>${Math.round(grand.cycle1).toLocaleString()}</strong></td>
    <td class="dmg"><strong>${Math.round(grand.cycle2).toLocaleString()}</strong></td>
    <td class="dmg"><strong>${Math.round(grand.total).toLocaleString()}</strong></td>
    <td class="dmg"><strong>${Math.round(grand.under300).toLocaleString()}</strong></td></tr>`;
  html+='</tbody></table>';
  document.getElementById('damageTable').innerHTML=html;
}

let lastSim = null;
let currentTab = 'builds';

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  document.querySelectorAll('.tab-panel').forEach(panel => {
    panel.classList.toggle('active', panel.id === `tab-${tab}`);
  });
}

function setMenuOpen(menuId, btnId, open) {
  const menu = document.getElementById(menuId);
  const btn = document.getElementById(btnId);
  if (!menu || !btn) return;
  menu.classList.toggle('hidden', !open);
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
}

function toggleSettingsMenu() {
  const open = document.getElementById('settings-menu').classList.contains('hidden');
  closeSavedTeamsMenu();
  setMenuOpen('settings-menu', 'settings-menu-btn', open);
}

function closeSettingsMenu() {
  setMenuOpen('settings-menu', 'settings-menu-btn', false);
}

function toggleSavedTeamsMenu() {
  const open = document.getElementById('saved-teams-menu').classList.contains('hidden');
  closeSettingsMenu();
  setMenuOpen('saved-teams-menu', 'saved-teams-menu-btn', open);
  if (open) renderSavedTeamsMenu();
}

function closeSavedTeamsMenu() {
  setMenuOpen('saved-teams-menu', 'saved-teams-menu-btn', false);
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('.menu-wrap')) closeSettingsMenu();
  if (!e.target.closest('.team-menu-wrap')) closeSavedTeamsMenu();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeSettingsMenu();
    closeSavedTeamsMenu();
  }
});
document.getElementById('settings-menu').addEventListener('click', (e) => {
  if (e.target.closest('button')) closeSettingsMenu();
});

function updateTopbarLayout() {
  const topbar = document.querySelector('.topbar');
  const tabs = topbar.querySelector('.tabs');
  const actions = topbar.querySelector('.topbar-actions');
  topbar.classList.remove('stacked');
  const rowWidth = (container) => {
    const gap = parseFloat(getComputedStyle(container).columnGap) || 0;
    const items = [...container.children];
    return items.reduce((sum, el) => sum + el.getBoundingClientRect().width, 0) + gap * Math.max(0, items.length - 1);
  };
  const topbarGap = parseFloat(getComputedStyle(topbar).columnGap) || 0;
  topbar.classList.toggle('stacked', rowWidth(tabs) + topbarGap + rowWidth(actions) > topbar.clientWidth);
}
window.addEventListener('resize', updateTopbarLayout);
if (window.ResizeObserver) new ResizeObserver(updateTopbarLayout).observe(document.documentElement);

function calculate() {
  const configs=collectConfig();
  if (!configs.length) { alert('Select at least one character.'); return; }
  const enemy=collectEnemy();
  const ahaBaseSpd = collectAhaBaseSpd();
  const sim=new Simulator(configs, enemy, ahaBaseSpd);
  sim.run();
  lastSim=sim;
  renderActionTable(sim);
  renderSummaryTable(sim);
  renderTurnSpeedTable(sim);
  renderDamageTable(sim);
  if (currentTab === 'builds') switchTab('log');
}

const actionTableEl = document.getElementById('actionTable');
actionTableEl.addEventListener('click', (e) => {
  const row = e.target.closest('tr[data-log-index]');
  if (row) openBreakdownModal(Number(row.dataset.logIndex));
});
actionTableEl.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const row = e.target.closest('tr[data-log-index]');
  if (row) { e.preventDefault(); openBreakdownModal(Number(row.dataset.logIndex)); }
});

buildSlots();
initSavedTeams();
applyState(DEFAULT_STATE);
applyState(readStoredState(STORAGE_KEYS.defaultTeam));
applyState(readStoredState(STORAGE_KEYS.builds));
updateEnemySpdEffective();
updateTopbarLayout();
