// Damage breakdown capture + per-action inspection modal.
// Captures exact per-instance calculation factors and active effects during the
// simulation. Read-only instrumentation: no damage or log values are changed.

const BREAKDOWN_ATK_BUFF_LABELS = {
  lushaka: 'Lushaka 2pc',
  welt_a6: 'Welt · A6 Punishment',
  huohuo_ult: 'Huohuo · Ult / A4',
  nof: 'Night of Fright (LC)',
  ashveil_e4: 'Ashveil · E4',
  dhpt_a2: 'Dan Heng • Permansor Terrae · A2',
  sparkle_a6: 'Sparkle · A6 Nocturne',
  sparkle_e1: 'Sparkle · E1 (Cipher)',
  robin_a2: 'Robin • Summeretto · A2 Deviated Chords',
};
const BREAKDOWN_CD_BUFF_LABELS = {
  robin_a2: 'Robin • Summeretto · A2 Deviated Chords',
};
const BREAKDOWN_DMG_BUFF_LABELS = {
  welt_a2: 'Welt · A2 Retribution',
  huohuo_e6: 'Huohuo · E6',
  dhpt_journey: 'Journey, Forever Peaceful (LC)',
  dhpt_redoubt: 'Though Worlds Apart · Redoubt',
  himeko_semaphore: 'Himeko • Nova · Semaphore',
  robin_technique: 'Robin • Summeretto · Technique',
  lc_memory_curtain: "Memory's Curtain Never Falls (LC)",
};

function bdEsc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function bdNum(n, digits) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return Number(n).toLocaleString('en-US', { maximumFractionDigits: digits === undefined ? 2 : digits });
}

function bdPct(v, digits) {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  return `${v >= 0 ? '+' : '−'}${bdNum(Math.abs(v), digits === undefined ? 1 : digits)}%`;
}

function bdSources(pairs, kind) {
  if (!pairs || !pairs.length) return '<span class="bd-muted">none</span>';
  return '<ul class="bd-sources">' + pairs.map(([label, value]) =>
    `<li><span>${bdEsc(label)}</span><span class="bd-val">${kind === 'mult' ? '×' + bdNum(value, 4) : (kind === 'flat' ? '+' + bdNum(value, 1) : bdPct(value))}</span></li>`
  ).join('') + '</ul>';
}

Object.assign(Simulator.prototype, {
  createDamageTrace() {
    return {
      crSources: [], cdSources: [], defRedSources: [], resSources: [], vulnSources: [],
      elation: [], dmgBonus: [], cr: 0, cd: 0, defRed: 0, res: 0, vuln: 0,
      crMul: 1, defMul: 1, resMul: 1, vulnMul: 1, crFixed: false,
    };
  },

  getAtkBonusSources(name) {
    const actor = this.characters[name];
    if (!actor) return [];
    return actor.atkBuffs.filter(b => b.pct).map(b => [BREAKDOWN_ATK_BUFF_LABELS[b.id] || b.label || b.id, b.pct]);
  },

  getDmgBonusSources(name) {
    const actor = this.characters[name];
    if (!actor) return [];
    return actor.dmgBuffs.map(b => [BREAKDOWN_DMG_BUFF_LABELS[b.id] || b.id, b.pct]);
  },

  captureDamageInstance(inst) {
    if (!this.pendingDamage) this.pendingDamage = [];
    this.pendingDamage.push(inst);
  },

  captureActorStats(actorName, opts) {
    const data = this.configs[actorName];
    const actor = this.characters[actorName];
    if (!data) return null;
    const critTrace = this.createDamageTrace();
    const defTrace = this.createDamageTrace();
    this.computeSharedCrit(actorName, opts || {}, critTrace);
    this.computeDefResVuln(actorName, opts || {}, defTrace);
    const isHpScaler = ['MortenaxBlade', 'Hyacine', 'Huohuo', 'Robin', 'Songbirds'].includes(actorName);
    const hpBonusPct = this.getMaxHpPct(actorName);
    const atkSources = this.getAtkBonusSources(actorName);
    const atkPct = atkSources.reduce((s, b) => s + b[1], 0);
    const atkFlat = actor ? this.getAtkFlatBonus(actorName) : 0;
    let atkMul = 1;
    const relic = this.getRelic(actorName);
    if (relic && typeof relic.getAtkMultiplier === 'function') atkMul *= relic.getAtkMultiplier(this, actorName);
    const ornament = this.getOrnament(actorName);
    if (ornament && typeof ornament.getAtkMultiplier === 'function') atkMul *= ornament.getAtkMultiplier(this, actorName);
    return {
      name: actorName,
      atk: data.atk,
      effectiveAtk: data.atk * (1 + atkPct / 100) * atkMul + atkFlat,
      atkPct,
      atkFlat,
      atkMul,
      hp: data.hp,
      hpBonusPct,
      effectiveHp: data.hp * (1 + hpBonusPct / 100),
      def: data.def,
      spd: actor ? actor.spd : data.spd,
      baseSpd: actor ? actor.baseSpd : data.spd,
      cr: critTrace.cr,
      cd: critTrace.cd,
      crFixed: !!critTrace.crFixed,
      critMul: critTrace.critMul,
      dmgBonus: (data.dmg_bonus || 0) + this.getDmgBonusPct(actorName),
      elation: this.getElation(actorName),
      err: (1 + (data.err || 0)) * 100,
      ehr: data.ehr || 0,
      effectRes: data.effect_res || 0,
      breakEffect: data.break_effect || 0,
      healingBoost: (data.healing_boost || 0) + this.getOutgoingHealingPct(actorName),
      energy: actor ? Math.round(actor.energy * 10) / 10 : 0,
      energyMax: data.energy_max || 0,
      isHpScaler,
      effectiveDefRed: defTrace.defRed * 100,
      effectiveRes: defTrace.res * 100,
      effectiveVuln: defTrace.vuln * 100,
    };
  },

  captureActiveEffects(actorName, opts) {
    opts = opts || {};
    const list = [];
    const add = (target, category, name, detail, turns, stacks) => {
      list.push({ target, category, name, detail, turns: turns ?? null, stacks: stacks ?? null });
    };
    const pctShort = v => `${Math.round(v * 100)}%`;
    const hy = this.configs.Hyacine?.hyacine_buffs;
    const av = this.configs.AventurineWaveflair;
    const hh = this.configs.Huohuo?.huohuo_buffs;
    const ash = this.configs.Ashveil;
    const mb = this.configs.MortenaxBlade;
    const ach = this.configs.Acheron;
    const welt = this.configs.Welt;
    const spk = this.configs.Sparkle?.sparkle_buffs;
    const sun = this.configs.Sunday?.sunday_buffs;

    // Enemy debuffs / status
    if (this.ashveilBaitActive) add('Enemy', 'Debuff', 'Bait', `-${pctShort(this.ashveilBaitDefShred)} DEF`, null, null);
    if (this.bladeBalefireBindActive) add('Enemy', 'Debuff', 'Balefire Bind', `-${pctShort(this.bladeBalefireDefShred)} DEF / +${pctShort(this.bladeBalefireVuln)} DMG taken`, this.bladeBalefireBindTurnsLeft, null);
    if (this.weltWeightlessActive) {
      add('Enemy', 'Debuff', 'Weightless', `-${welt?.weightless_def_shred_pct ?? 40}% DEF / -${welt?.weightless_spd_shred_pct ?? 5}% SPD${this.weltEidolon >= 4 ? ` / -${welt?.e4_res_shred_pct ?? 30}% RES` : ''}`, this.weltWeightlessTurnsLeft, null);
    }
    if (this.weltSlowActive) add('Enemy', 'Debuff', 'Slow', `-${welt?.slow_spd_shred_pct ?? 10}% SPD; gates Welt Talent / A2 / Boundless Choreo`, this.weltSlowTurnsLeft, null);
    if (this.weltImprisonActive) add('Enemy', 'Debuff', 'Imprison', `-${welt?.imprison_spd_shred_pct ?? 10}% SPD / action delayed`, this.weltImprisonTurnsLeft, null);
    if (this.weltEnsnareActive) add('Enemy', 'Debuff', 'Pearls of Sweat · Ensnare', `-${welt?.lc_ensnare_def_shred_pct ?? 0}% DEF`, this.weltEnsnareTurnsLeft, null);
    if (this.acheronUltResShredActive) add('Enemy', 'Debuff', 'Acheron · Ult RES Shred', `-${ach?.ult_res_shred ?? 20}% RES`, null, null);
    if (this.enemyDmgTakenDebuff > 0) add('Enemy', 'Debuff', 'Hyacine · LC DMG Taken', `+${pctShort(this.enemyDmgTakenDebuff)} DMG taken`, this.enemyDmgTakenDebuffTurnsLeft, null);
    if (this.huohuoHorrorStruckActive) add('Enemy', 'Debuff', 'Huohuo · Horror-Struck', `-${this.huohuoHorrorStruckAtkShredPct ?? 25}% ATK (no effect: enemy never attacks)`, this.huohuoHorrorStruckTurnsLeft, null);
    if (this.ashveilE1Enabled && this.ashveilE1Vuln > 0) add('Enemy', 'Debuff', this.ashveilE1LowHp ? 'Ashveil · E1 (enemy <= 50% HP)' : 'Ashveil · E1', `+${pctShort(this.ashveilE1Vuln)} DMG taken (all enemies)`, null, null);
    if (this.ashveilBaitActive && this.ashveilE6Enabled) add('Enemy', 'Debuff', 'Ashveil · E6 (Bait active)', `-${ash?.e6_res_shred_pct ?? 20}% All-Type RES`, null, null);
    if (this.zoneActive && this.bladeE1Enabled && this.bladeZoneResShred > 0) {
      add('Enemy', 'Debuff', 'MortenaxBlade · E1 Zone RES Shred', `-${pctShort(this.bladeZoneResShred)} RES`, null, null);
    }
    if (this.acheronE4Enabled && opts.isUltDmg) add('Enemy', 'Debuff', 'Acheron · E4 Ult Vulnerability', `+${ach?.e4_ult_vuln_pct ?? 8}% DMG taken`, null, null);
    if (this.countdownActive) add('Enemy', 'Status', 'Infinite Fury Countdown', `SPD ${this.countdownSpd}`, null, null);
    if (this.sparklePresent && this.sparkleFigmentStacks > 0 && spk) {
      const basePer = spk.figment_per_stack_pct || 4;
      const cipherPer = spk.cipher_bonus_per_stack_pct || 6;
      let detail = `+${basePer}% DMG taken per stack (${this.sparkleFigmentStacks}/${spk.figment_max_stacks || 3}); +${cipherPer}% more per stack vs Cipher attackers`;
      if (this.sparkleE2Enabled) detail += `; -${(this.sparkleFigmentStacks * (spk.e2_def_shred_per_stack_pct || 10))}% DEF`;
      add('Enemy', 'Debuff', 'Sparkle · Figment', detail, this.sparkleFigmentTurnsLeft, this.sparkleFigmentStacks);
    }

    // Team-wide / global buffs
    if (this.ashveilA6Active && ash) {
      add('Team', 'Buff', 'Ashveil · A6', `+${ash.a6_team_cd || 0}% team CD${opts.isFollowup && ash.a6_followup_cd ? `, +${ash.a6_followup_cd}% FUA CD` : ''}`, null, null);
    }
    if (this.tameStacks > 0) add('Team', 'Buff', 'Ashveil · Tame', `+${this.tameStacks * (ash?.lc_tame_cd_per_stack || 0)}% CD`, null, this.tameStacks);
    if (this.ashveilE6Enabled && ash) {
      const maxStacks = ash.e6_max_stacks || 30;
      const stacks = Math.min(this.ashveilGluttonyGained || 0, maxStacks);
      const pct = stacks * (ash.e6_dmg_per_gluttony_pct || 4);
      add('Ashveil', 'Buff', 'Ashveil · E6 Gluttony gained', `+${pct}% DMG (${stacks}/${maxStacks} stacks gained)`, null, stacks);
    }
    if (this.zoneActive && this.characters.MortenaxBlade && mb) {
      let detail = `+${mb.a6_zone_ally_dmg_pct || 0}% ally DMG`;
      if (this.bladeE4Enabled) detail += ` (+${mb.e4_extra_ally_dmg_pct || 0}% E4)`;
      if (this.bladeHasOtherNihility) detail += `, +${mb.a6_other_nihility_ult_dmg_pct || 0}% Ult w/ other Nihility`;
      add('Team', 'Buff', 'MortenaxBlade · Infinite Fury Zone', detail, null, null);
      add('MortenaxBlade', 'Buff', 'Infinite Fury Zone (self)', `+${mb.infinite_fury_cr || 20}% CR / +${mb.infinite_fury_cd || 60}% CD`, null, null);
      if (!this.bladeHasOtherNihility) add('MortenaxBlade', 'Buff', 'MortenaxBlade · A6 self', `+${mb.a6_no_other_nihility_self_dmg_pct || 0}% DMG`, null, null);
    }
    if (this.afterRain) add('Team', 'Buff', 'Hyacine · After Rain', 'Ica attacks enabled; E1 heal on ally attack', this.afterRainTurnsLeft, null);
    for (const b of (this.buffStack || [])) {
      add('Team', 'HP Buff', b.name, `+${b.pct}% +${b.flat} HP`, null, null);
    }
    if (this.teamHpBuffApplied && hy) add('Team', 'Buff', 'Hyacine · Ult Team HP', `+${hy.ult_team_hp_pct}% +${hy.ult_team_hp_flat} HP`, this.teamHpBuffTurnsLeft, null);
    if (this.e1HpBuffApplied && hy) add('Team', 'Buff', 'Hyacine · E1 Team HP', `+${hy.e1_hp_pct}% HP`, null, null);
    if (this.hyacineTechniqueBuffApplied && hy) add('Team', 'Buff', 'Hyacine · Technique HP', `+${hy.technique_hp_pct}% HP`, this.hyacineTechniqueBuffTurnsLeft, null);
    if (this.huohuoDpActive && hh) add('Team', 'Buff', 'Huohuo · Divine Provision', `Talent heal (${this.huohuoDpTriggersUsed}/${hh.talent_max_triggers || 6} triggers)`, this.huohuoDpTurnsLeft, null);
    if (this.huohuoE1SpdActive && hh) add('Team', 'Buff', 'Huohuo · E1 SPD', `+${hh.e1_spd_pct || 12}% SPD`, null, null);
    if (this.aventurineA6CdTurnsLeft > 0 && av) add('Team', 'Buff', 'Aventurine · A6 CD', `+${av.a6_team_cd || 0}% team CD`, this.aventurineA6CdTurnsLeft, null);
    if (this.hasAnyWarriorGoddessActive()) add('Team', 'Relic', 'Warrior Goddess 4pc · Gentle Rain', '+15% team CD', null, null);
    const dhpt = this.configs.DanHengPermansorTerrae;
    if (this.dhptPresent && dhpt) {
      const db = dhpt.dhpt_buffs;
      add('Team', 'Status', 'Shield uptime (assumed)', 'Self-Enshrouded 4pc / Journey effects active', null, null);
      if (dhpt.relic === 'SelfEnshrouded4pc') {
        add('Team', 'Relic', 'Self-Enshrouded Recluse 4pc', '+15% team CD (shielded)', null, null);
      }
      if (dhpt.lc_shield_dmg_bonus) {
        add('Team', 'Buff', 'Journey, Forever Peaceful (LC)', `+${dhpt.lc_shield_dmg_bonus}% team DMG (shielded)`, null, null);
      }
      if (this.dhptEidolon >= 6) {
        add('Enemy', 'Debuff', 'Dan Heng • Permansor Terrae · E6', `+${db.e6_enemy_dmg_taken_pct}% DMG taken while Bondmate active`, null, null);
      }
      if (this.dhptE1TurnsLeft > 0 && this.dhptEidolon >= 1) {
        add(this.dhptBondmate, 'Buff', 'Dan Heng • Permansor Terrae · E1', `+${db.e1_bondmate_res_pen_pct}% All-Type RES PEN`, this.dhptE1TurnsLeft, null);
      }
      if (this.souldragonSummoned) {
        add('Souldragon', 'Status', 'Souldragon', `SPD ${bdNum(this.souldragonSpd, 1)}${this.souldragonEnhancedActions > 0 ? `, Enhanced ×${this.souldragonEnhancedActions}` : ''}`, null, this.souldragonEnhancedActions || null);
      }
    }
    if (this.configs.Robin) {
      const rb = this.configs.Robin.robin_buffs || {};
      const eid = this.configs.Robin.eidolon || 0;
      add('Robin', 'Status', 'Vibes', `${this.robinVibes}/${this.robinMaxVibes()}`, null, this.robinVibes || null);
      if (this.robinGroove > 0) add('Robin', 'Status', 'Groove (A4)', `${this.robinGroove}/${rb.a4_groove_cap ?? 12}`, null, this.robinGroove);
      add('Robin', 'Buff', 'A6 Rebuilt Harmony', `+${rb.a6_cr_pct ?? 50}% CR (Robin & Songbirds)`, null, null);
      if (eid >= 2) add('Team', 'Buff', 'Robin • Summeretto · E2 A Heart of Still Water', `+${rb.e2_res_pen_pct ?? 18}% All-Type RES PEN; max Vibes ${this.robinMaxVibes()}`, null, null);
      if (this.robinSpecialGuestTarget && this.robinSpecialGuestActiveFor(this.robinSpecialGuestTarget)) {
        const sgTurns = this.robinSpecialGuestTurnsLeft > 0 ? this.robinSpecialGuestTurnsLeft : null;
        const sgDetail = `Attacks/summon attacks grant Robin +${rb.ult_vibes ?? 2} Vibes; cannot advance other allies`
          + (this.robinSpecialGuestTurnsLeft <= 0 ? '; expires at end of this turn' : '');
        add(this.robinSpecialGuestTarget, 'Buff', 'Robin • Summeretto · Special Guest', sgDetail, sgTurns, null);
      }
      if (this.songbirdsSummoned) {
        const vulnPct = typeof this.robinFeverVulnPct === 'function'
          ? this.robinFeverVulnPct()
          : (() => { const t = Array.isArray(rb.fever_vuln_members_pct) ? rb.fever_vuln_members_pct : [8, 12, 16];
            return t[Math.min(Math.max((this.songbirdsMembers || 1) - 1, 0), t.length - 1)] ?? 0; })();
        const names = ['Bessie', 'Drummie', 'Paddie'].slice(0, this.songbirdsMembers || 1).join(', ');
        add('Songbirds', 'Status', 'Summer Songbirds', `On field (${this.songbirdsMembers || 1}/3: ${names}), SPD ${bdNum(this.songbirdsSpd, 1)}, next AV ${bdNum(this.nextAvOfSongbirds(), 1)}`, null, this.songbirdsMembers || 1);
        add('Enemy', 'Debuff', 'Robin • Summeretto · Songbirds', `+${bdNum(vulnPct, 1)}% DMG taken (${this.songbirdsMembers || 1}/3 members)`, null, this.songbirdsMembers || 1);
        if (eid >= 1) add('Songbirds', 'Status', 'E1 Stray Bird of Summer tally', `Non-True ally DMG tally ${bdNum(this.robinE1Tally, 0)}; True DMG = (${rb.e1_true_pct ?? 11}% + Vibes×${rb.e1_true_per_vibes_pct ?? 0.1}%)`, null, Math.round(this.robinE1Tally));
      }
      if (this.robinFeverActive) {
        const feverPct = typeof this.robinFeverDmgPct === 'function'
          ? this.robinFeverDmgPct()
          : ((rb.fever_dmg_pct ?? 60) + this.robinVibes * (rb.fever_dmg_per_vibes_pct ?? 2));
        const ignorePct = typeof this.robinZoneDefIgnorePct === 'function'
          ? this.robinZoneDefIgnorePct()
          : ((rb.fever_zone_def_ignore_pct ?? 15) + this.robinVibes * (rb.fever_zone_def_ignore_per_vibes_pct ?? 0.5));
        add('Team', 'Buff', 'Robin • Summeretto · Fever Zone', `Robin/Songbirds +${bdNum(feverPct, 1)}% DMG; all allies ignore ${bdNum(ignorePct, 1)}% DEF`, null, null);
        add('Robin', 'Status', 'Fever', 'Active; Robin off-timeline until Vibes reach 0', null, null);
      }
      if (this.robinCountdownActive) {
        add('Enemy', 'Status', 'Fever Countdown', `SPD ${bdNum(this.robinCountdownSpd, 1)}, next AV ${bdNum(this.nextAvOfRobinCountdown(), 1)}`, null, null);
      }
      if (eid >= 6 && this.robinFeverActive) {
        add('Robin', 'Status', 'E6 A Song Yet Unnamed', `Energy cap ${this.robinEnergyMax()}; fixed ${rb.e6_fever_energy ?? 140} Energy on countdown turns`, null, null);
      }
      if (eid >= 4 && this.songbirdsSummoned && this.robinFeverActive) {
        add('Songbirds', 'Buff', 'E4 Her Variation on the Theme', `SPD +${bdNum(typeof this.robinE4SongbirdsSpdPct === 'function' ? this.robinE4SongbirdsSpdPct() : 0, 1)}% (${rb.e4_spd_pct ?? 20}% + Vibes×${rb.e4_spd_per_vibes_pct ?? 0.5}%)`, null, null);
      }
      if (eid >= 3) add('Robin', 'Buff', 'E3 Echoes Left Along the Way', 'Skill Lv.+2, Talent Lv.+2, Memosprite Talent Lv.+1', null, null);
      if (eid >= 5) add('Robin', 'Buff', 'E5 To Chase the Dawn Anew', 'Ultimate Lv.+2, Basic ATK Lv.+1, Memosprite Skill Lv.+1', null, null);
      const lcData = this.configs.Robin;
      if ((lcData.lc_team_spd_pct || 0) > 0 || (lcData.lc_start_adv_pct || 0) > 0) {
        add('Robin', 'Light Cone', 'Rise and Sing (LC)',
          `Max HP +${lcData.lc_hp_pct || 0}% (already in menu stats); Ult +${lcData.lc_ult_sp_gain || 0} SP; start advance +${lcData.lc_start_adv_pct || 0}%; New Melody +${lcData.lc_team_spd_pct || 0}% team SPD`,
          null, null);
        if ((this.robinNewMelodyTurns || 0) > 0) {
          add('Team', 'Buff', 'Rise and Sing · New Melody (LC)', `+${lcData.lc_team_spd_pct || 0}% SPD`, this.robinNewMelodyTurns, null);
        }
      }
      if ((lcData.lc_noctis_def_ignore_pct || 0) > 0 || (lcData.lc_memo_disappear_energy || 0) > 0) {
        add('Robin', 'Light Cone', "To Evernight's Stars (LC)",
          `Max HP +${lcData.lc_hp_pct || 0}% (already in menu stats); memosprite ability grants Noctis; memosprite disappears → +${lcData.lc_memo_disappear_energy || 0} Energy`,
          null, null);
        if (this.robinLcNoctisActive) {
          add('Team', 'Buff', "To Evernight's Stars · Noctis (LC)",
            `Ally memosprites ignore ${lcData.lc_noctis_def_ignore_pct || 0}% DEF; Robin & Songbirds +${lcData.lc_wearer_memo_dmg_pct || 0}% DMG`,
            null, null);
        }
      }
      if ((lcData.lc_skill_team_dmg_pct || 0) > 0) {
        add('Robin', 'Light Cone', "Memory's Curtain Never Falls (LC)",
          `SPD +${lcData.lc_spd_pct || 0}% (already in menu stats); after Skill all allies +${lcData.lc_skill_team_dmg_pct || 0}% DMG (${lcData.lc_skill_team_dmg_turns || 3}t)`,
          null, null);
      }
      if ((lcData.lc_memo_outgoing_heal_pct || 0) > 0) {
        add('Robin', 'Light Cone', "The Story's Next Page (LC)",
          `Max HP +${lcData.lc_hp_pct || 0}% (already in menu stats); after memosprite attacks +${lcData.lc_memo_outgoing_heal_pct || 0}% Outgoing Healing for 1t (Robin & Songbirds)`,
          null, null);
        if ((this.robinLcStoryHealTurns || 0) > 0) {
          add('Robin', 'Buff', 'The Story\'s Next Page · Outgoing Healing (LC)',
            `+${lcData.lc_memo_outgoing_heal_pct || 0}% Outgoing Healing (Robin & Songbirds)`, this.robinLcStoryHealTurns, null);
        }
      }
    }
    if (this.sparklePresent && spk) {
      add('Team', 'Buff', 'Sparkle · A6 Nocturne', `+${spk.a6_team_atk_pct || 45}% ATK; +${spk.a6_res_pen_pct || 10}% All-Type RES PEN for Dreamdiver holder`, null, null);
    }
    if (this.sundayPresent && sun) {
      if (this.sundayBeatifiedTarget && this.sundayBeatifiedTurnsLeft > 0) {
        let detail = `+${bdNum(this.sundayBeatifiedCdValue, 1)}% CD (snapshot of Sunday CD; ally + summon)`;
        if (this.sundayE2Enabled) detail += `; E2 +${sun.e2_beatified_dmg_pct || 30}% DMG`;
        add(this.sundayBeatifiedTarget, 'Buff', 'Sunday · The Beatified', detail, this.sundayBeatifiedTurnsLeft, null);
      }
      const lcNextPct = this.configs.Sunday.lc_next_ally_dmg_pct || 0;
      if (this.sundayLcNextAllyTarget) {
        add(this.sundayLcNextAllyTarget, 'Buff', 'Heir · Next ally DMG (LC)', `+${lcNextPct}% DMG (this turn)`, 1, null);
      } else if (this.sundayLcNextAllyArmed && lcNextPct > 0) {
        add('Team', 'Buff', 'Heir · Next ally DMG (LC)', `Armed: +${lcNextPct}% DMG for next ally to act`, null, null);
      }
    }
    if (this.ahaInstantActive) add('Team', 'Status', 'Aha Instant', `SPD ${bdNum(this.ahaInstantSpd, 1)}`, null, null);
    if (this.bladeE2Enabled && this.zoneActive && opts.isFollowup && mb) {
      add('Team', 'Buff', 'MortenaxBlade · E2 FUA', `+${mb.e2_fua_dmg_bonus || 75}% FUA DMG`, null, null);
    }
    // Himeko • Nova: Companion Protocol state and per-cycle launch limit.
    const hk = this.configs.HimekoNova;
    const hs = this.himekoState;
    if (hs && hk) {
      const hb = hk.himeko_buffs || {};
      if (hs.protocol === 'verdict') {
        add('Team', 'Buff', 'Companion Protocol: Verdict', `Himeko +${hb.verdict_ally_dmg_pct ?? 100}% DMG and +${hb.verdict_ult_dmg_pct ?? 100}% additional Ult DMG; ally Ult counter ${hs.verdictCount}/${hs.verdictRequired}`, null, null);
      } else if (hs.protocol === 'decimation') {
        add('Team', 'Buff', 'Companion Protocol: Decimation', `All allies +${hb.decimation_ally_cd_pct ?? 100}% CD; +${hb.decimation_skill_cd_pct ?? 100}% more CD for Skill DMG (Assist = Skill); Charge ${hs.decimationCharge}/${hs.decimationRequired} (${hs.enemies} enemies/hit action)`, null, null);
      }
      add('Team', 'Status', 'Himeko • Nova · Free Assist launches', `${hs.freeLaunchCount}/${hs.freeLaunchLimit} this Ultimate cycle; Assist uses ${hs.assistUses}/${hs.assistCap}`, null, null);
    }

    // Per-character buffs, conditional passives and gear effects
    for (const name of this.characterOrder) {
      const actor = this.characters[name];
      const data = this.configs[name];
      if (!actor || !data) continue;
      const relic = this.getRelic(name);
      const ornament = this.getOrnament(name);

      if (actor.warriorGoddessTurnsLeft > 0) add(name, 'Relic', 'Warrior Goddess 4pc · Gentle Rain', '+6% wearer SPD', actor.warriorGoddessTurnsLeft, null);
      if (actor.worldRemakingActive) add(name, 'Relic', 'World-Remaking Deliverer 4pc', '+24% Max HP (wearer & memosprite); +15% DMG (all allies)', null, null);
      if (actor.convergingStarsTurnsLeft > 0) add(name, 'Relic', 'City of Converging Stars 2pc', '+24% ATK', actor.convergingStarsTurnsLeft, null);
      if (actor.punklordeCd1Active || actor.punklordeCd2Active) {
        const cd = (actor.punklordeCd1Active ? 20 : 0) + (actor.punklordeCd2Active ? 32 : 0);
        const stacks = (actor.punklordeCd1Active ? 1 : 0) + (actor.punklordeCd2Active ? 1 : 0);
        add(name, 'Relic', 'Punklorde Stage Zero 2pc', `+8% Elation, +${cd}% CD`, null, stacks);
      }
      if (relic === RELIC_SETS.EverGlorious4pc && opts.isElationDmg) {
        const ignore = relic.getDefIgnore(this, name, opts);
        add(name, 'Relic', 'Ever-Glorious Magical Girl 4pc', `${ignore}% DEF ignore (Elation DMG)`, null, Math.min(Math.floor(this.getTeamPunchline() / 5), 10));
      }
      if (ornament === ORNAMENT_SETS.Izumo2pc && (this.pathCounts[data.path] || 0) >= 2) {
        add(name, 'Relic', 'Izumo Gensei 2pc', '+12% CR (2+ allies share Path)', null, null);
      }
      if (ornament === ORNAMENT_SETS.GiantTree2pc) {
        const heal = ornament.getOutgoingHealingPct(this, name);
        if (heal > 0) add(name, 'Relic', 'Giant Tree 2pc', `+${heal}% Outgoing Healing`, null, null);
      }
      if (ornament === ORNAMENT_SETS.Amphoreus2pc && this.wearerMemospriteOnField(name)) {
        add(name, 'Relic', 'Amphoreus, The Eternal Land 2pc', '+8% SPD (all allies, incl. memosprites)', null, null);
      }
      const sac = actor.sacerdos;
      if (sac && sac.turns > 0 && sac.stacks > 0) {
        add(name, 'Relic', "Sacerdos' Relived Ordeal 4pc", `+${bdNum(sac.stacks * SACERDOS_CD_PER_STACK_PCT, 1)}% CD`, sac.turns, sac.stacks);
      }
      if (relic === RELIC_SETS.NavigatorSeesIt4pc) {
        const stacks = actor.stacks.navigator_4pc || 0;
        add(name, 'Relic', 'As Navigator Isee Sees It 4pc', `+${stacks * 18}% Skill / Ultimate DMG`, null, stacks);
      }
      if (ornament === ORNAMENT_SETS.FallenStarAnchorage2pc) {
        const cdBonus = ornament.getCritDmg(this, name);
        if (cdBonus > 0) add(name, 'Relic', 'Fallen Star Anchorage 2pc', `+${cdBonus}% CD (another Trailblaze Companion present)`, null, null);
      }

      for (const b of actor.atkBuffs) {
        const detail = `${b.pct ? `+${bdNum(b.pct, 1)}% ATK` : ''}${b.flat ? `${b.pct ? ' ' : ''}+${bdNum(b.flat, 1)} ATK` : ''}`;
        add(name, 'Buff', BREAKDOWN_ATK_BUFF_LABELS[b.id] || b.label || b.id, detail, b.turnsLeft, null);
      }
      for (const b of actor.dmgBuffs) {
        const turns = (b.id === 'himeko_semaphore' && this.himekoState) ? this.himekoState.semaphoreTurns : b.turnsLeft;
        add(name, 'Buff', BREAKDOWN_DMG_BUFF_LABELS[b.id] || b.id, `+${bdNum(b.pct, 1)}% DMG`, turns, null);
      }
      for (const b of (actor.cdBuffs || [])) add(name, 'Buff', BREAKDOWN_CD_BUFF_LABELS[b.id] || b.label || b.id, `+${bdNum(b.pct, 1)}% CD`, b.turnsLeft, null);

      if (name === 'HimekoNova' && hs && data.himeko_buffs) {
        const hb = data.himeko_buffs;
        let resPen = hb.talent_res_pen_pct ?? 20;
        if (hs.e4) resPen += hb.e4_self_extra_res_pen_pct ?? 10;
        if (hs.e6) resPen += hb.e6_fire_res_pen_pct ?? 20;
        add(name, 'Buff', 'Himeko • Nova · Talent', `+${resPen}% RES PEN (self); +${hb.talent_cd_pct ?? 80}% CD (self)`, null, null);
        if (hs.e4) add('Team', 'Buff', 'Himeko • Nova · E4', `+${hb.talent_res_pen_pct ?? 20}% All-Type RES PEN for all allies`, null, null);
        if (hs.e6) add(name, 'Buff', 'Himeko • Nova · E6', `Fire RES PEN +${hb.e6_fire_res_pen_pct ?? 20}%; Source Energy cap ${this.himekoSourceEnergyCap()}${hs.e6AssistBuff ? `; Assist DMG +${hb.e6_assist_dmg_pct ?? 75}%` : ''}`, null, null);
        if (hs.sailStacks > 0 && data.lc_sail_max_stacks) {
          let detail = `+${bdNum(hs.sailStacks * data.lc_sail_dmg_pct, 1)}% Assist Skill DMG`;
          if (hs.sailStacks >= data.lc_sail_max_stacks) detail += `; +${bdNum(hs.sailStacks * data.lc_sail_ult_dmg_pct, 1)}% Ultimate DMG`;
          add(name, 'Buff', 'A Star That Lights the Night · Sail', detail, hs.sailTurnsLeft, hs.sailStacks);
        }
        if (data.lc_def_ignore_pct) add(name, 'Buff', 'A Star That Lights the Night', `Ignores ${data.lc_def_ignore_pct}% DEF when dealing DMG; +${data.lc_assist_energy} Energy on Assist Skill`, null, null);
      }

      if (this.sparklePresent && actor.sparkleCipherTurnsLeft > 0) {
        const e1Note = this.sparkleEidolon >= 1 ? `; E1 +${spk?.e1_atk_pct || 40}% ATK` : '';
        add(name, 'Buff', 'Sparkle · Cipher', `Figment vuln bonus +${spk?.cipher_bonus_per_stack_pct || 6}% per stack${e1Note}`, actor.sparkleCipherTurnsLeft, null);
      }
      if (actor.sparkleCd && actor.sparkleCd.turnsLeft > 0) {
        add(name, 'Buff', 'Sparkle · Dreamdiver', `+${bdNum(actor.sparkleCd.value, 1)}% CD; +${spk?.a6_res_pen_pct || 10}% All-Type RES PEN`, actor.sparkleCd.turnsLeft, null);
      }
      if (name === 'Sparkle' && this.sparkleE1SpdActive) {
        add(name, 'Buff', 'Sparkle · E1 SPD', `+${spk?.e1_spd_pct || 15}% SPD`, this.sparkleE1SpdTurnsLeft, null);
      }
      if (this.sundayPresent && actor.sunday && sun) {
        const st = actor.sunday;
        if (st.skillTurns > 0) {
          add(name, 'Buff', 'Sunday · Skill DMG', `+${bdNum(st.skillDmgPct, 1)}% DMG (ally + summon)`, st.skillTurns, null);
        }
        if (st.talentTurns > 0 && st.talentStacks > 0) {
          add(name, 'Buff', 'Sunday · Talent CR', `+${bdNum(st.talentStacks * (sun.talent_cr_pct ?? 20), 1)}% CR`, st.talentTurns, st.talentStacks);
        }
        if (st.e1Turns > 0) {
          add(name, 'Buff', 'Sunday · E1 DEF ignore', `-${sun.e1_def_ignore_pct ?? 16}% DEF (summon -${sun.e1_summon_def_ignore_pct ?? 40}%)`, st.e1Turns, null);
        }
        if (st.techTurns > 0) {
          add(name, 'Buff', 'Sunday · Technique', `+${bdNum(st.techPct || (sun.technique_dmg_pct ?? 50), 1)}% DMG`, st.techTurns, null);
        }
      }

      if (name === 'AventurineWaveflair') {
        if (this.aventurineSpdBuffActive) add(name, 'Buff', 'Aventurine · Ult SPD', `+${data.abilities.ult.spd_buff_pct || 30}% SPD`, this.aventurineSpdBuffTurnsLeft, null);
        if (this.aventurineElation > 0) add(name, 'Buff', 'Aventurine · Elation', `+${bdNum(this.aventurineElation, 1)}% Elation`, null, this.aventurineElationLcStacks || null);
      }
      if (name === 'Hyacine') {
        if (this.hyacineSpdBuffApplied) add(name, 'Buff', 'Hyacine · A4 Healing Boost', `+${Math.round((this.hyacineHealingBoost - 1) * 100)}% Outgoing Healing`, null, null);
        if (this.icaTalentStacks > 0) add('Ica', 'Buff', 'Hyacine · Talent', `+${Math.round(this.icaTalentStacks * (data.hyacine_buffs?.talent_ica_dmg_per_stack || 0))}% Ica DMG`, this.icaTalentTurnsLeft, this.icaTalentStacks);
      }
      if (name === 'Acheron') {
        if (this.acheronThunderCoreStacks > 0) add(name, 'Buff', 'Acheron · Thunder Core', `+${this.acheronThunderCoreStacks * (data.thunder_core_dmg_per_stack || 30)}% DMG`, this.acheronThunderCoreTurnsLeft, this.acheronThunderCoreStacks);
        if ((data.eidolon || 0) >= 1) add(name, 'Buff', 'Acheron · E1', `+${data.e1_cr_vs_debuffed || 18}% CR vs debuffed`, null, null);
        if (this.acheronE4Enabled && opts.isUltDmg) add(name, 'Buff', 'Acheron · E4', 'Ult deals +8% DMG taken to enemy', null, null);
        if (this.acheronE6Enabled) add(name, 'Buff', 'Acheron · E6', 'Basic/Skill count as Ult DMG', null, null);
        if (data.lc_vs_debuffed_dmg_bonus) add(name, 'Buff', 'Acheron · LC vs debuffed', `+${data.lc_vs_debuffed_dmg_bonus}% DMG`, null, null);
        if (data.lc_cd_vs_slowed_or_def_reduced && this.hasSlowedOrDefReducedEnemy()) {
          add(name, 'Buff', 'Boundless Choreo (LC)', `+${data.lc_cd_vs_slowed_or_def_reduced}% CD vs slowed/DEF-reduced`, null, null);
        }
      }
    }
    if (this.characters.Songbirds) {
      for (const b of this.characters.Songbirds.dmgBuffs) {
        add('Songbirds', 'Buff', BREAKDOWN_DMG_BUFF_LABELS[b.id] || b.id, `+${bdNum(b.pct, 1)}% DMG`, b.turnsLeft, null);
      }
      for (const b of (this.characters.Songbirds.cdBuffs || [])) add('Songbirds', 'Buff', BREAKDOWN_CD_BUFF_LABELS[b.id] || b.label || b.id, `+${bdNum(b.pct, 1)}% CD`, b.turnsLeft, null);
    }
    return list;
  },

  captureResources() {
    const sp = this.skillPoints;
    const energy = {};
    const stacks = {};
    for (const name of this.characterOrder) {
      const actor = this.characters[name];
      if (!actor) continue;
      if (this.configs[name]?.energy_max) energy[name] = Math.round(actor.energy * 10) / 10;
      const active = {};
      for (const [k, v] of Object.entries(actor.stacks || {})) {
        if (v !== 0 && v !== null && v !== undefined) active[k] = v;
      }
      if (Object.keys(active).length) stacks[name] = active;
    }
    const av = this.aventurinePresent ? {
      fervor: this.aventurineFervor,
      punchline: this.aventurinePunchline,
      certifiedBanger: this.aventurineCertifiedBanger,
      elation: this.aventurineElation,
    } : null;
    const hs = this.himekoState;
    const himeko = hs ? {
      assistUses: hs.assistUses, assistCap: hs.assistCap,
      semaphoreTurns: hs.semaphoreTurns,
      protocol: hs.protocol,
      sailStacks: hs.sailStacks, sailTurnsLeft: hs.sailTurnsLeft,
      freeLaunchCount: hs.freeLaunchCount, freeLaunchLimit: hs.freeLaunchLimit,
      verdictCount: hs.verdictCount, verdictRequired: hs.verdictRequired,
      decimationCharge: hs.decimationCharge, decimationRequired: hs.decimationRequired,
      enemies: hs.enemies,
      sourceEnergy: this.characters.HimekoNova ? (this.characters.HimekoNova.stacks.source_energy || 0) : 0,
      sourceEnergyCap: this.himekoSourceEnergyCap(),
    } : null;
    const robin = this.configs.Robin ? {
      vibes: this.robinVibes,
      maxVibes: this.robinMaxVibes(),
      groove: this.robinGroove,
      feverActive: this.robinFeverActive,
      countdownActive: this.robinCountdownActive,
      countdownSpd: Math.round(this.robinCountdownSpd * 10) / 10,
      countdownNextAv: this.robinCountdownActive ? this.nextAvOfRobinCountdown() : null,
      songbirdsSummoned: this.songbirdsSummoned,
      members: this.songbirdsMembers || 0,
      songbirdsSpd: Math.round(this.songbirdsSpd * 10) / 10,
      songbirdsNextAv: this.songbirdsSummoned ? this.nextAvOfSongbirds() : null,
      worldRemakingActive: !!(this.characters.Robin && this.characters.Robin.worldRemakingActive),
      e1Tally: Math.round((this.robinE1Tally || 0) * 10) / 10,
      specialGuestTarget: this.robinSpecialGuestTarget || null,
      specialGuestTurns: this.robinSpecialGuestTurnsLeft || 0,
      energyMax: typeof this.robinEnergyMax === 'function' ? this.robinEnergyMax() : null,
      lcNewMelodyTurns: this.robinNewMelodyTurns || 0,
      lcNoctis: !!this.robinLcNoctisActive,
      lcStoryHealTurns: this.robinLcStoryHealTurns || 0,
    } : null;
    return { sp, spMax: this.getSpMax(), spRecord: this.sparklePresent ? this.sparkleSpRecord : undefined,
      energy, stacks, av, tameStacks: this.tameStacks, nofStacks: this.huohuoNofStacks, icaTally: Math.round(this.icaTally), himeko, robin };
  },

  captureSnapshot(actorName, opts) {
    const statActor = actorName === 'Ica' ? 'Hyacine'
      : (actorName === 'Souldragon' ? 'DanHengPermansorTerrae' : actorName);
    return {
      actorName: statActor || null,
      globalAv: Math.round(this.globalAv * 10) / 10,
      cycle: this.cycleAt(this.globalAv),
      enemy: { def: this.enemyDef, res: this.enemyRes * 100, level: this.enemyLevel, spd: this.enemySpd, baseSpd: this.enemyBaseSpd },
      stats: statActor ? this.captureActorStats(statActor, opts) : null,
      effects: this.captureActiveEffects(actorName, opts),
      resources: this.captureResources(),
    };
  },

  pushLog(entry) {
    if (entry.sp_max === undefined) entry.sp_max = this.getSpMax();
    const instances = this.pendingDamage || [];
    this.pendingDamage = [];
    const statActor = entry.character === 'Ica' ? 'Hyacine'
      : (entry.character === 'Souldragon' ? 'DanHengPermansorTerrae'
      : (this.characters[entry.character] ? entry.character : null));
    entry.breakdown = {
      instances,
      snapshot: instances.length ? instances[instances.length - 1].state : this.captureSnapshot(statActor, {}),
    };
    this.log.push(entry);
    return entry;
  },
});

// ---------- Inspection modal ----------

function ensureBreakdownModal() {
  if (document.getElementById('breakdown-modal-overlay')) return;
  const overlay = document.createElement('div');
  overlay.id = 'breakdown-modal-overlay';
  overlay.className = 'modal-overlay hidden';
  overlay.innerHTML = `
    <div class="modal-box breakdown-modal-box" role="dialog" aria-modal="true" aria-labelledby="breakdown-modal-title">
      <div class="modal-header">
        <h3 id="breakdown-modal-title">Action Breakdown</h3>
        <button type="button" class="modal-close" onclick="closeBreakdownModal()" title="Close (Esc)">&times;</button>
      </div>
      <div class="breakdown-modal-body" id="breakdown-modal-body"></div>
    </div>`;
  overlay.addEventListener('mousedown', (e) => {
    if (e.target === overlay) closeBreakdownModal();
  });
  document.body.appendChild(overlay);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !overlay.classList.contains('hidden')) closeBreakdownModal();
  });
}

function openBreakdownModal(index) {
  if (!lastSim || !lastSim.log[index]) return;
  ensureBreakdownModal();
  const entry = lastSim.log[index];
  document.getElementById('breakdown-modal-title').textContent =
    `Action Breakdown — AV ${entry.globalAv} · ${entry.character} · ${entry.action}`;
  document.getElementById('breakdown-modal-body').innerHTML = renderBreakdownContent(entry);
  document.getElementById('breakdown-modal-overlay').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  document.querySelector('#breakdown-modal-overlay .modal-close').focus();
}

function closeBreakdownModal() {
  document.getElementById('breakdown-modal-overlay')?.classList.add('hidden');
  document.body.style.overflow = '';
}

function bdStateKey(state) {
  if (!state) return '';
  return JSON.stringify([state.stats, state.enemy, state.effects, state.resources]);
}

function bdFormulaHtml(inst) {
  const parts = [];
  if (inst.type === 'True') {
    parts.push(`<div class="bd-formula-row"><strong>True DMG (E1)</strong><span>${bdNum(inst.effectiveStat)} tally × ${bdNum(inst.mult * 100, 2)}% = ${bdNum(inst.base)}</span></div>`);
    if (inst.statSources && inst.statSources.length) {
      parts.push(`<div class="bd-sub"><span class="bd-muted">Tally:</span>${bdSources(inst.statSources, 'flat')}</div>`);
    }
    parts.push(`<div class="bd-formula-row"><strong>True DMG ignores</strong><span>CRIT / DEF / RES / DMG% / Vulnerability; not an attack</span></div>`);
    parts.push(`<div class="bd-formula-row bd-total"><strong>Instance damage</strong><span>= ${bdNum(inst.damage)} (True DMG)</span></div>`);
    return parts.join('');
  }
  if (inst.type !== 'Elation') {
    parts.push(`<div class="bd-formula-row"><strong>${bdEsc(inst.statType)} base</strong><span>${bdNum(inst.effectiveStat)}` +
      (inst.menuStat !== undefined && Math.abs(inst.effectiveStat - inst.menuStat) > 0.001 ? ` (menu ${bdNum(inst.menuStat)})` : '') +
      (inst.atkMul !== 1 ? ` × ${bdNum(inst.atkMul, 4)} [set ATK mult]` : '') +
      ` × ${bdNum(inst.mult, 4)} [mult] = ${bdNum(inst.base)}</span></div>`);
    if (inst.statSources && inst.statSources.length) {
      const isRobinHp = inst.statType === 'HP' && (inst.actorName === 'Robin' || inst.actorName === 'Songbirds');
      if (isRobinHp) {
        parts.push(`<div class="bd-sub"><span class="bd-muted">Max HP / sources:</span>${bdSources(inst.statSources, 'flat')}</div>`);
      } else {
        parts.push(`<div class="bd-sub"><span class="bd-muted">${inst.statType}% / multipliers:</span>${bdSources(inst.statSources)}</div>`);
      }
    }
    if (inst.atkMulSources && inst.atkMulSources.length) {
      parts.push(`<div class="bd-sub"><span class="bd-muted">ATK multiplier:</span>${bdSources(inst.atkMulSources)}</div>`);
    }
    if (inst.atkFlat > 0) {
      parts.push(`<div class="bd-sub"><span class="bd-muted">Flat ATK:</span>${bdSources(inst.atkFlatSources, 'flat')}</div>`);
    }
  }
  if (inst.type === 'Elation') {
    parts.push(`<div class="bd-formula-row"><strong>Elation</strong><span>${ELATION_BASE_DMG_LV80} × ${bdNum(inst.mult, 4)} × (1 + ${bdNum(inst.elationPct, 1)}% / 100) × ${bdNum(inst.punchlineMul, 4)} [Punchline ${inst.punchlineCount}] × ${bdNum(inst.merrymakeMul, 2)} = ${bdNum(inst.base * (1 + inst.elationPct / 100) * inst.punchlineMul * inst.merrymakeMul)}</span></div>`);
    parts.push(`<div class="bd-sub"><span class="bd-muted">Elation sources:</span>${bdSources(inst.elationSources)}</div>`);
  }
  if (inst.type === 'Standard' || inst.type === 'Memosprite') {
    parts.push(`<div class="bd-formula-row"><strong>DMG Bonus</strong><span>× (1 + ${bdNum(inst.dmgBonus, 2)}%) = ×${bdNum(1 + inst.dmgBonus / 100, 4)}</span></div>`);
    parts.push(`<div class="bd-sub"><span class="bd-muted">Sources:</span>${bdSources(inst.dmgBonusSources)}</div>`);
  }
  parts.push(`<div class="bd-formula-row"><strong>Crit (expected)</strong><span>1 + ${bdNum(Math.min(Math.max(inst.cr, 0), 100), 1)}% × ${bdNum(inst.cd, 1)}% = ×${bdNum(inst.critMul, 4)}${inst.crFixed ? ' (fixed 100% CR)' : ''}</span></div>`);
  parts.push(`<div class="bd-sub"><span class="bd-muted">CR sources:</span>${bdSources(inst.crSources)}</div>`);
  parts.push(`<div class="bd-sub"><span class="bd-muted">CD sources:</span>${bdSources(inst.cdSources)}</div>`);
  parts.push(`<div class="bd-formula-row"><strong>Enemy DEF</strong><span>red ${bdNum(inst.defRed * 100, 1)}% → 1000 / (1000 + (200 + 10 × ${inst.state.enemy.level}) × ${bdNum(1 - inst.defRed, 4)}) = ×${bdNum(inst.defMul, 4)}</span></div>`);
  parts.push(`<div class="bd-sub"><span class="bd-muted">DEF reduction / ignore:</span>${bdSources(inst.defRedSources)}</div>`);
  parts.push(`<div class="bd-formula-row"><strong>Enemy RES</strong><span>${bdNum(inst.res * 100, 1)}% → ×${bdNum(inst.resMul, 4)}</span></div>`);
  parts.push(`<div class="bd-sub"><span class="bd-muted">RES sources (from ${bdNum(inst.state.enemy.res, 1)}%):</span>${bdSources(inst.resSources)}</div>`);
  parts.push(`<div class="bd-formula-row"><strong>Vulnerability</strong><span>×${bdNum(inst.vulnMul, 4)}</span></div>`);
  parts.push(`<div class="bd-sub"><span class="bd-muted">Sources:</span>${bdSources(inst.vulnSources)}</div>`);
  if (inst.abyssMul !== 1) {
    parts.push(`<div class="bd-formula-row"><strong>Acheron A4 Abyss</strong><span>×${bdNum(inst.abyssMul, 4)}</span></div>`);
  }
  if (inst.finalMul !== undefined && inst.finalMul !== 1) {
    parts.push(`<div class="bd-formula-row"><strong>Final multiplier (Himeko • Nova E2)</strong><span>×${bdNum(inst.finalMul, 2)}</span></div>`);
  }
  parts.push(`<div class="bd-formula-row bd-total"><strong>Instance damage</strong><span>= ${bdNum(inst.damage)} (CR-expected average)</span></div>`);
  return parts.join('');
}

function bdStatsHtml(state) {
  const s = state.stats;
  if (!s) return '<div class="bd-empty">No character stats for this entry.</div>';
  const rows = [
    ['ATK', s.isHpScaler ? `${bdNum(s.atk)} (unused)` : `${bdNum(s.effectiveAtk)} (menu ${bdNum(s.atk)}, +${bdNum(s.atkPct, 1)}% ×${bdNum(s.atkMul, 2)}${s.atkFlat ? ` +${bdNum(s.atkFlat, 1)} flat` : ''})`],
    ['HP', s.effectiveHp !== undefined && Math.abs(s.effectiveHp - s.hp) > 0.001
      ? `${bdNum(s.effectiveHp)} (menu ${bdNum(s.hp)}${s.hpBonusPct ? `, +${bdNum(s.hpBonusPct, 1)}%` : ''})`
      : bdNum(s.hp)],
    ['DEF', bdNum(s.def)],
    ['SPD', `${bdNum(s.spd, 1)}${s.spd !== s.baseSpd ? ` (base ${bdNum(s.baseSpd, 1)})` : ''}`],
    ['CRIT Rate', `${bdNum(s.cr, 1)}%${s.crFixed ? ' (fixed)' : ''}`],
    ['CRIT DMG', `${bdNum(s.cd, 1)}%`],
    ['Crit Expected', `×${bdNum(s.critMul, 4)}`],
    ['DMG Bonus (menu + buffs)', `${bdNum(s.dmgBonus, 1)}%`],
    ['Elation', `${bdNum(s.elation, 1)}%`],
    ['ERR', `${bdNum(s.err, 1)}%`],
    ['EHR', `${bdNum(s.ehr || 0, 1)}%`],
    ['Effect RES', `${bdNum(s.effectRes || 0, 1)}%`],
    ['Break Effect', `${bdNum(s.breakEffect, 1)}%`],
    ['Outgoing Healing', `${bdNum(s.healingBoost, 1)}%`],
    ['Energy', s.energyMax ? `${bdNum(s.energy, 1)} / ${s.energyMax}` : '—'],
  ];
  let html = `<div class="bd-cols"><div><h4>${bdEsc(s.name)} — Effective Stats</h4><table class="bd-table">`;
  for (const [k, v] of rows) html += `<tr><th>${bdEsc(k)}</th><td>${v}</td></tr>`;
  html += '</table></div><div><h4>Enemy</h4><table class="bd-table">';
  html += `<tr><th>DEF</th><td>${bdNum(state.enemy.def)}</td></tr>`;
  html += `<tr><th>RES</th><td>${bdNum(state.enemy.res, 1)}% (after shred: ${bdNum(s.effectiveRes, 1)}%)</td></tr>`;
  html += `<tr><th>Level</th><td>${state.enemy.level}</td></tr>`;
  html += `<tr><th>SPD</th><td>${bdNum(state.enemy.spd, 1)}${state.enemy.baseSpd !== undefined ? ` (base ${bdNum(state.enemy.baseSpd, 1)} × ${enemySpdLevelMultiplier(state.enemy.level)})` : ''}</td></tr>`;
  html += `<tr><th>Effective DEF reduction</th><td>${bdNum(s.effectiveDefRed, 1)}%</td></tr>`;
  html += `<tr><th>Effective Vulnerability</th><td>+${bdNum(s.effectiveVuln, 1)}%</td></tr>`;
  html += '</table></div></div>';
  return html;
}

function bdEffectsHtml(state) {
  const effects = state.effects || [];
  if (!effects.length) return '<div class="bd-empty">No active buffs, debuffs or set effects.</div>';
  let html = '<table class="bd-table bd-effects"><thead><tr><th>Target</th><th>Category</th><th>Effect</th><th>Detail</th><th>Turns</th><th>Stacks</th></tr></thead><tbody>';
  for (const e of effects) {
    html += `<tr><td>${bdEsc(e.target)}</td><td>${bdEsc(e.category)}</td><td>${bdEsc(e.name)}</td><td>${bdEsc(e.detail)}</td><td>${e.turns ?? '—'}</td><td>${e.stacks ?? '—'}</td></tr>`;
  }
  html += '</tbody></table>';
  return html;
}

function bdResourcesHtml(state) {
  const r = state.resources || {};
  const spTxt = `${r.sp ?? '—'}${r.spMax ? `/${r.spMax}` : ''}`;
  const bankTxt = r.spRecord !== undefined ? ` (bank ${r.spRecord}/10)` : '';
  const parts = [`SP ${spTxt}${bankTxt}`];
  if (r.energy) {
    for (const [name, val] of Object.entries(r.energy)) parts.push(`${name} E ${bdNum(val, 1)}`);
  }
  if (r.stacks) {
    for (const [name, st] of Object.entries(r.stacks)) {
      const txt = Object.entries(st).map(([k, v]) => `${k.replace(/_/g, ' ')} ${v}`).join(', ');
      if (txt) parts.push(`${name}: ${txt}`);
    }
  }
  if (r.av) parts.push(`Fervor ${r.av.fervor}, Punchline ${r.av.punchline}, CB ${r.av.certifiedBanger}, Elation ${bdNum(r.av.elation, 1)}%`);
  if (r.tameStacks) parts.push(`Tame ${r.tameStacks}`);
  if (r.nofStacks) parts.push(`Night of Fright ${r.nofStacks}`);
  if (r.icaTally) parts.push(`Ica Tally ${Math.round(r.icaTally).toLocaleString()}`);
  if (r.himeko) {
    const h = r.himeko;
    const hk = [`Assist ${h.assistUses}/${h.assistCap}`, `Semaphore ${h.semaphoreTurns}t`, `SE ${h.sourceEnergy}/${h.sourceEnergyCap}`, `Free assists ${h.freeLaunchCount}/${h.freeLaunchLimit}`];
    if (h.protocol === 'verdict') hk.push(`Verdict ${h.verdictCount}/${h.verdictRequired}`);
    else if (h.protocol === 'decimation') hk.push(`Decimation ${h.decimationCharge}/${h.decimationRequired} (${h.enemies} enemies/action)`);
    if (h.sailStacks > 0) hk.push(`Sail ${h.sailStacks} (${h.sailTurnsLeft}t)`);
    parts.push(`Himeko • Nova: ${hk.join(', ')}`);
  }
  if (r.robin) {
    const rb = r.robin;
    let rt = `Robin: Vibes ${rb.vibes}/${rb.maxVibes}`;
    if (rb.groove) rt += `, Groove ${rb.groove}`;
    if (rb.songbirdsSummoned) {
      const names = ['Bessie', 'Drummie', 'Paddie'].slice(0, rb.members || 1).join(', ');
      rt += `, Songbirds on field (${rb.members}/3: ${names}, SPD ${bdNum(rb.songbirdsSpd, 1)}, next AV ${bdNum(rb.songbirdsNextAv, 1)})`;
    } else {
      rt += ', Songbirds off field';
    }
    if (rb.feverActive) rt += ', Fever active';
    if (rb.countdownActive) rt += `, Fever countdown (SPD ${bdNum(rb.countdownSpd, 1)}, next AV ${bdNum(rb.countdownNextAv, 1)})`;
    if (rb.e1Tally) rt += `, E1 tally ${bdNum(rb.e1Tally, 1)}`;
    if (rb.specialGuestTarget) {
      const sgActive = typeof this.robinSpecialGuestActiveFor === 'function' && this.robinSpecialGuestActiveFor(rb.specialGuestTarget);
      if (sgActive) rt += `, Special Guest ${rb.specialGuestTarget} (${rb.specialGuestTurns > 0 ? `${rb.specialGuestTurns}t` : 'last turn'})`;
    }
    if (rb.energyMax && rb.energyMax > 140) rt += `, Energy cap ${bdNum(rb.energyMax, 0)}`;
    if (rb.lcNewMelodyTurns) rt += `, New Melody ${rb.lcNewMelodyTurns}t`;
    if (rb.lcNoctis) rt += ', Noctis';
    if (rb.lcStoryHealTurns) rt += `, LC Outgoing Healing ${rb.lcStoryHealTurns}t`;
    if (rb.worldRemakingActive) rt += ', World-Remaking 4pc active';
    parts.push(rt);
  }
  return `<div class="bd-resources"><strong>Resources at this instant:</strong> ${bdEsc(parts.join(' · '))}</div>`;
}

function bdStateBlock(state, label) {
  return `<div class="bd-state"><h4>${bdEsc(label)}</h4>${bdStatsHtml(state)}<h4>Active Buffs, Debuffs &amp; Set Effects</h4>${bdEffectsHtml(state)}${bdResourcesHtml(state)}</div>`;
}

function renderBreakdownContent(entry) {
  const bd = entry.breakdown || { instances: [], snapshot: null };
  const instances = bd.instances || [];
  const parts = [];
  const dmgText = entry.details.damage !== undefined ? `${bdNum(entry.details.damage, 0)}` : '—';
  parts.push(`<div class="bd-meta"><span><strong>AV</strong> ${entry.globalAv}</span><span><strong>Cycle</strong> ${entry.cycle}</span>
    <span><strong>Character</strong> ${bdEsc(entry.character)}</span><span><strong>Action</strong> <span class="tag ${actionTagClass(entry.action)}">${bdEsc(entry.action)}</span></span>
    <span><strong>SP</strong> ${entry.sp}${entry.sp_max ? `/${entry.sp_max}` : ''}</span><span><strong>Next AV</strong> ${entry.nextAv}</span>
    <span><strong>Damage</strong> <span class="dmg">${dmgText}</span></span></div>`);
  parts.push(`<div class="bd-details">${formatDetails(entry)}</div>`);

  // Group consecutive instances with identical effective state
  const stateGroups = [];
  for (let i = 0; i < instances.length; i++) {
    const key = bdStateKey(instances[i].state);
    const last = stateGroups[stateGroups.length - 1];
    if (last && last.key === key) last.end = i;
    else stateGroups.push({ key, start: i, end: i, state: instances[i].state });
  }

  parts.push('<h4>Damage Calculation</h4>');
  if (!instances.length) {
    parts.push('<div class="bd-empty">No damage instance in this action.</div>');
  } else {
    const total = instances.reduce((s, inst) => s + inst.damage, 0);
    parts.push('<table class="bd-table bd-instances"><thead><tr><th>#</th><th>Type</th><th>Mult</th><th>Damage</th><th>State</th></tr></thead><tbody>');
    instances.forEach((inst, i) => {
      const g = stateGroups.find(x => x.start <= i && i <= x.end);
      const multText = inst.type === 'True' ? `${bdNum(inst.mult * 100, 2)}%` : bdNum(inst.mult, 4);
      parts.push(`<tr><td>${i + 1}</td><td>${bdEsc(inst.type)} · ${bdEsc(inst.actorName)}</td><td>${multText}</td>
        <td class="dmg">${bdNum(inst.damage)}</td><td class="bd-muted">state #${stateGroups.indexOf(g) + 1}</td></tr>`);
    });
    parts.push(`</tbody><tfoot><tr><th colspan="3">Sum of instances → log damage</th><th class="dmg">${bdNum(total)} → ${bdNum(entry.details.damage ?? Math.round(total), 0)}</th><th></th></tr></tfoot></table>`);
    parts.push('<div class="bd-muted bd-note">Damage is the CR-expected average (1 + CR × CD), not an RNG roll. Expand an instance for the full factor breakdown and its exact state.</div>');
    instances.forEach((inst, i) => {
      const g = stateGroups.find(x => x.start <= i && i <= x.end);
      const stateNo = stateGroups.indexOf(g) + 1;
      parts.push(`<details class="bd-instance"${i < 1 ? ' open' : ''}><summary>#${i + 1} · ${bdEsc(inst.type)} · ${bdEsc(inst.actorName)} · mult ${bdNum(inst.mult, 4)} · <span class="dmg">${bdNum(inst.damage)}</span> <span class="bd-muted">(state #${stateNo})</span></summary>
        <div class="bd-instance-body">${bdFormulaHtml(inst)}</div></details>`);
    });
  }

  parts.push('<h4>Effective Stats, Buffs &amp; Debuffs</h4>');
  if (instances.length) {
    stateGroups.forEach((g, idx) => {
      const label = g.start === g.end
        ? `State #${idx + 1} — at instance #${g.start + 1}`
        : `State #${idx + 1} — instances #${g.start + 1}–#${g.end + 1}`;
      parts.push(bdStateBlock(g.state, label));
    });
  } else if (bd.snapshot) {
    parts.push(bdStateBlock(bd.snapshot, 'State at this action'));
  } else {
    parts.push('<div class="bd-empty">No state snapshot for this entry.</div>');
  }
  return parts.join('');
}
