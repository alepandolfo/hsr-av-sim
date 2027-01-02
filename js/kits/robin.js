// Character kit: Robin • Summeretto (Wind / Remembrance, ID 1512).
// Sources: robin_sections.txt (Skill/Talent/Technique/Memosprite descriptions),
// robin_final_utf8.txt (description_params) and robin.html (stats/traces).
// Stage 3A scope: registration helpers, effective Max HP, Songbirds timeline/summon,
// Basic ATK, Skill, Technique and the Songbirds' Chirrup Quartet attack.
// Stage 3B scope: Vibes, Groove, A2/A4/A6, Drummie/Paddie, Fever/Zone/countdown.
// Stage 3C scope: Ultimate/Special Guest and Eidolons E1-E6.
// Stage 3D scope: complete log/breakdown integration and kit close-out.
// Stage 4 scope: Light Cones (Rise and Sing, To Evernight's Stars,
// Memory's Curtain Never Falls, The Story's Next Page).
// Light Cone unconditional stats (Max HP%, SPD%) are already in the menu inputs.
// Stage 5 scope: reference menu build in CHARACTER_LIBRARY (default LC The Story's Next Page S1);
// factory default team unchanged.
// Model notes (single enemy, no enemy attacks/CC/HP bars):
// - CC dispel/immunity (Talent) and Taunt have no effect in the sim.
// - E1 "enemy with highest HP" = the single simulated enemy; True DMG is credited to Songbirds.
// - Special Guest target = first ally slot excluding Robin; solo Robin has no valid target.
// - Special Guest blocks action advances it would grant to any target other than itself.
// - E6 stored second Ultimate charge exists only while in Fever (Energy clamped to 140 on exit).
Object.assign(Simulator.prototype, {
  robinEidolon() {
    return this.configs.Robin?.eidolon || 0;
  },

  robinHasEidolon(n) {
    return this.robinEidolon() >= n;
  },

  robinMaxVibes() {
    const rb = this.configs.Robin?.robin_buffs || {};
    let max = rb.max_vibes ?? 50;
    if (this.robinHasEidolon(2)) max += rb.e2_max_vibes_bonus ?? 20;
    return max;
  },

  // Rise and Sing (LC): battle start advance + "New Melody" (2 turns, all allies SPD).
  applyRobinStartEffects() {
    const data = this.configs.Robin;
    const actor = this.characters.Robin;
    if (!data || !actor) return;
    if (data.lc_start_adv_pct) {
      this.advance(actor, data.lc_start_adv_pct, 0);
      if (!actor.pendingTurnStartDetails) actor.pendingTurnStartDetails = {};
      actor.pendingTurnStartDetails.lc_start_adv_pct = data.lc_start_adv_pct;
    }
    if (data.lc_new_melody_turns) {
      this.robinNewMelodyTurns = data.lc_new_melody_turns;
      if (!actor.pendingTurnStartDetails) actor.pendingTurnStartDetails = {};
      actor.pendingTurnStartDetails.lc_new_melody_turns = data.lc_new_melody_turns;
      actor.pendingTurnStartDetails.lc_team_spd_pct = data.lc_team_spd_pct || 0;
    }
  },

  robinNewMelodyTeamSpdPct() {
    if (!this.configs.Robin || (this.robinNewMelodyTurns || 0) <= 0) return 0;
    return this.configs.Robin.lc_team_spd_pct || 0;
  },

  robinOnTurnStart(actor) {
    if (!this.configs.Robin || !actor || actor.name !== 'Robin') return;
    if ((this.robinLcStoryHealTurns || 0) > 0) this.robinLcStoryHealPending = true;
  },

  robinOnTurnEnd(actor) {
    if (!this.configs.Robin || !actor || actor.name !== 'Robin') return;
    // Rise and Sing "New Melody": 2 of Robin's turns (battle start counts turn 1).
    if ((this.robinNewMelodyTurns || 0) > 0) {
      this.robinNewMelodyTurns--;
      if (this.robinNewMelodyTurns <= 0) {
        this.robinNewMelodyTurns = 0;
        this.refreshGearSpdBuffs();
      }
    }
    // The Story's Next Page: Outgoing Healing buff lasts 1 turn of the wearer.
    if ((this.robinLcStoryHealTurns || 0) > 0) {
      if (this.robinLcStoryHealPending) {
        this.robinLcStoryHealTurns--;
        if (this.robinLcStoryHealTurns <= 0) this.robinLcStoryHealTurns = 0;
      }
      this.robinLcStoryHealPending = false;
    }
  },

  robinLcOutgoingHealingPct(actorName) {
    if (!this.configs.Robin || (this.robinLcStoryHealTurns || 0) <= 0) return 0;
    if (actorName !== 'Robin' && actorName !== 'Songbirds') return 0;
    return this.configs.Robin.lc_memo_outgoing_heal_pct || 0;
  },

  robinApplyMemoryCurtainSkill(actor, details) {
    const data = this.configs.Robin;
    if (!data || !(data.lc_skill_team_dmg_pct > 0)) return;
    const pct = data.lc_skill_team_dmg_pct;
    const dur = data.lc_skill_team_dmg_turns || 3;
    for (const name of this.characterOrder) {
      this.pushDmgBuff(name, 'lc_memory_curtain', pct, dur);
    }
    if (this.characters.Songbirds) this.pushDmgBuff('Songbirds', 'lc_memory_curtain', pct, dur);
    if (details) details.lc_memory_curtain = `+${pct}% (${dur}t)`;
  },

  // E6: while in Fever, Robin can store 2 Ultimates (effective Energy cap 280).
  robinEnergyMax() {
    const data = this.configs.Robin;
    if (!data) return 0;
    const rb = data.robin_buffs || {};
    const base = data.energy_max || data.abilities?.ult?.energy_cost || 140;
    const charges = this.robinHasEidolon(6) && this.robinFeverActive ? (rb.e6_ult_charges ?? 2) : 1;
    return base * Math.max(1, charges);
  },

  // amount: Vibes gained; details: action details object; source: label;
  // sourceActorName: ally target that caused the gain (for A2), null for battle-start sources.
  // fromAbility: true when an ally ability caused the gain (E2 first-ability bonus).
  robinGainVibes(amount, details, source, sourceActorName, fromAbility) {
    if (!this.configs.Robin || !(amount > 0)) return 0;
    const rb = this.configs.Robin.robin_buffs || {};
    let e2Bonus = 0;
    if (fromAbility && this.robinHasEidolon(2) && !this.robinE2TriggeredThisTurn && this.robinVibes < this.robinMaxVibes()) {
      e2Bonus = rb.e2_vibes_bonus ?? 2;
      this.robinE2TriggeredThisTurn = true;
    }
    const total = amount + e2Bonus;
    const before = this.robinVibes;
    this.robinVibes = Math.min(before + total, this.robinMaxVibes());
    const gained = this.robinVibes - before;
    if (details) {
      // Aggregate multiple Vibes gains inside the same action (e.g. Skill 6 + heal 1).
      if (details.vibes_before === undefined) details.vibes_before = before;
      details.vibes_gained = (details.vibes_gained || 0) + gained;
      details.vibes = this.robinVibes;
      if (source) details.vibes_source = source;
      if (e2Bonus) details.robin_e2_bonus = e2Bonus;
    }
    this.robinRefreshSongbirdsSpd();
    if (details && this.robinHasEidolon(4) && this.songbirdsSummoned && this.robinFeverActive) {
      details.robin_e4_spd_pct = Math.round(this.robinE4SongbirdsSpdPct() * 100) / 100;
      details.robin_songbirds_spd = Math.round(this.songbirdsSpd * 10) / 10;
    }
    if (gained > 0) this.robinAfterVibesGain(gained, details, source, sourceActorName);
    return gained;
  },

  // Copy Robin-specific event fields produced after an action was logged into the log entry.
  // sameSource: target is a pre-trigger copy of source (overwrite Vibes instead of merging two events).
  mergeRobinLogDetails(target, source, sameSource) {
    if (!target || !source) return;
    const generic = ['vibes_before', 'vibes_gained', 'vibes', 'vibes_source', 'special_guest_advance_blocked'];
    for (const key of Object.keys(source)) {
      if (key === 'vibes_before' || key === 'vibes_gained' || key === 'vibes' || key === 'vibes_source') continue;
      if (key.startsWith('robin_') || generic.includes(key)) target[key] = source[key];
    }
    if (source.vibes_before !== undefined) {
      if (sameSource) {
        target.vibes_before = source.vibes_before;
        target.vibes_gained = source.vibes_gained;
        target.vibes = source.vibes;
      } else {
        const tGained = target.vibes_gained || 0;
        if (target.vibes_before === undefined) target.vibes_before = source.vibes_before;
        target.vibes_gained = tGained + (source.vibes_gained || 0);
        target.vibes = source.vibes;
      }
      if (source.vibes_source) target.vibes_source = source.vibes_source;
    }
  },

  robinAfterVibesGain(gained, details, source, sourceActorName) {
    const buffs = this.configs.Robin.robin_buffs || {};
    // A4 Improvised Blues: first time Robin gains Vibes during any target's turn,
    // consume 1 Groove for a fixed 3 Energy (no ERR).
    if (this.robinTurnContext && !this.robinFirstVibesThisTurn) {
      this.robinFirstVibesThisTurn = true;
      if (this.robinGroove > 0 && this.characters.Robin) {
        this.robinGroove -= 1;
        const energy = this.gainEnergy(this.characters.Robin, buffs.a4_energy ?? 3, true);
        if (details) {
          details.robin_groove_consumed = 1;
          details.robin_groove = this.robinGroove;
          details.robin_a4_energy = Math.round(energy * 10) / 10;
        }
      }
    }
    // A2 Deviated Chords: the ally target that caused the Vibes gain receives ATK or CD.
    if (sourceActorName && this.characters[sourceActorName] && this.configs[sourceActorName]) {
      this.robinApplyA2(sourceActorName, details);
    }
    // Talent: Drummie (>=6) / Paddie (>=12) join while Bessie is on the field -> Fever.
    this.robinCheckSongbirdsMembers(details);
  },

  robinApplyA2(targetName, details) {
    const target = this.characters[targetName];
    if (!target) return;
    const buffs = this.configs.Robin.robin_buffs || {};
    const dur = buffs.a2_duration ?? 2;
    const targetAtk = this.getEffectiveAtk(targetName);
    const robinAtk = this.getEffectiveAtk('Robin');
    if (target.atkBuffs) target.atkBuffs = target.atkBuffs.filter(b => b.id !== 'robin_a2');
    if (target.cdBuffs) target.cdBuffs = target.cdBuffs.filter(b => b.id !== 'robin_a2');
    const label = 'Robin • Summeretto · A2 Deviated Chords';
    if (targetAtk > robinAtk) {
      const pctHp = (buffs.a2_atk_hp_pct ?? 16) + this.robinVibes * (buffs.a2_atk_hp_per_vibes_pct ?? 0.4);
      const flat = pctHp / 100 * this.getRobinEffectiveMaxHp();
      this.pushAtkBuff(targetName, 'robin_a2', 0, dur, flat, label);
      if (details) {
        details.robin_a2_target = targetName;
        details.robin_a2_type = 'atk';
        details.robin_a2_value = Math.round(flat * 10) / 10;
      }
    } else {
      const cd = (buffs.a2_cd_pct ?? 40) + this.robinVibes * (buffs.a2_cd_per_vibes_pct ?? 1.5);
      this.pushCdBuff(targetName, 'robin_a2', cd, dur, label);
      if (details) {
        details.robin_a2_target = targetName;
        details.robin_a2_type = 'cd';
        details.robin_a2_value = Math.round(cd * 100) / 100;
      }
    }
  },

  // A4: Robin or Songbirds receiving healing/Shield from teammates grants 12 Groove (cap 12);
  // Talent: the first ally healing/Shield event in any target's turn grants 1 Vibes.
  robinOnAllyHealOrShield(provider, details, kind) {
    if (!this.configs.Robin || !this.characters.Robin) return;
    const providerName = provider && provider.name;
    const buffs = this.configs.Robin.robin_buffs || {};
    if (providerName && providerName !== 'Robin') {
      const before = this.robinGroove;
      const cap = buffs.a4_groove_cap ?? 12;
      this.robinGroove = Math.min(before + (buffs.a4_groove_gain ?? 12), cap);
      if (details) {
        details.robin_groove_gained = this.robinGroove - before;
        details.robin_groove = this.robinGroove;
      }
    }
    if (!this.robinHealShieldVibesUsedThisTurn) {
      this.robinHealShieldVibesUsedThisTurn = true;
      this.robinGainVibes(buffs.talent_vibes_per_heal_shield ?? 1, details, kind || 'heal', providerName || null, true);
    }
  },

  robinOnAllyAttack(actor, details, source) {
    if (!this.configs.Robin || !this.characters.Robin) return;
    const actorName = actor && actor.name;
    if (!actorName) return;
    // Only actual attacks grant Vibes (non-damaging Skills still emit the generic
    // ally-attack hook in the engine and must not count; same for non-damaging Ults).
    const alwaysAttack = source === 'basic' || source === 'elation_skill' || source === 'mblade_followup'
      || source === 'assist' || source === 'songbirds_attack' || source === 'ica_attack' || source === 'souldragon_attack';
    const offensive = alwaysAttack
      || (source === 'ult' ? !!this.lastUltDealtDamage : !!(details && details.damage !== undefined));
    if (!offensive) return;
    const rb = this.configs.Robin.robin_buffs || {};
    let amt = rb.talent_vibes_per_attack ?? 1;
    // Special Guest: the guest or their summon attacks grant Robin 2 additional Vibes.
    const guestOwner = this.robinSpecialGuestOwnerName(actorName);
    if (guestOwner && this.robinSpecialGuestActiveFor(guestOwner)) {
      const guestVibes = rb.ult_vibes ?? 2;
      amt += guestVibes;
      if (details) details.robin_special_guest_vibes = guestVibes;
    }
    this.robinGainVibes(amt, details, source || 'ally_attack', actorName, true);
    if (source === 'ult') this.robinLastUltAttackDetails = details;
  },

  robinSpecialGuestOwnerName(name) {
    if (!name) return null;
    if (name === 'Ica') return 'Hyacine';
    if (name === 'Souldragon') return 'DanHengPermansorTerrae';
    if (name === 'Songbirds') return 'Robin';
    return name;
  },

  robinSpecialGuestActiveFor(name) {
    if (!this.configs.Robin || !name) return false;
    if (this.robinSpecialGuestTarget !== name) return false;
    if (this.robinSpecialGuestTurnsLeft > 0) return true;
    const actor = this.characters[name];
    return !!(actor && actor._robinSpecialGuestExpire);
  },

  // Special Guest cannot make other friendly targets gain action advance.
  robinAdvanceBlocked(sourceName, targetName) {
    if (!this.configs.Robin || !sourceName || !targetName) return false;
    const srcOwner = this.robinSpecialGuestOwnerName(sourceName);
    if (!srcOwner) return false;
    if (!this.robinSpecialGuestActiveFor(srcOwner)) return false;
    // Only advances on the Special Guest character itself are allowed from them.
    return targetName !== srcOwner;
  },

  robinE4SongbirdsSpdPct() {
    if (!this.robinHasEidolon(4) || !this.robinFeverActive || !this.songbirdsSummoned) return 0;
    const rb = this.configs.Robin.robin_buffs || {};
    return (rb.e4_spd_pct ?? 20) + this.robinVibes * (rb.e4_spd_per_vibes_pct ?? 0.5);
  },

  robinRefreshSongbirdsSpd() {
    if (!this.characters.Songbirds) return;
    const sb = this.characters.Songbirds;
    if (!this.songbirdsSummoned || !(this.songbirdsBaseSpd > 0)) {
      this.songbirdsSpd = 0;
      sb.baseSpd = this.songbirdsBaseSpd;
      sb.spd = 0;
      return;
    }
    const pct = this.getGearTeamSpdPct('Songbirds') + this.robinE4SongbirdsSpdPct();
    this.songbirdsSpd = this.songbirdsBaseSpd * (1 + pct / 100);
    sb.baseSpd = this.songbirdsBaseSpd;
    sb.spd = this.songbirdsSpd;
  },

  robinZoneDefIgnorePct() {
    const rb = this.configs.Robin?.robin_buffs || {};
    const base = this.robinHasEidolon(3)
      ? (rb.talent_def_ignore_lvl12_pct ?? 16)
      : (rb.fever_zone_def_ignore_pct ?? 15);
    return base + this.robinVibes * (rb.fever_zone_def_ignore_per_vibes_pct ?? 0.5);
  },

  robinFeverDmgPct() {
    const rb = this.configs.Robin?.robin_buffs || {};
    if (this.robinHasEidolon(3)) {
      return (rb.fever_dmg_lvl7_pct ?? 66) + this.robinVibes * (rb.fever_dmg_per_vibes_lvl7_pct ?? 2.2);
    }
    return (rb.fever_dmg_pct ?? 60) + this.robinVibes * (rb.fever_dmg_per_vibes_pct ?? 2.0);
  },

  robinFeverVulnPct() {
    const rb = this.configs.Robin?.robin_buffs || {};
    const table = this.robinHasEidolon(3)
      ? (Array.isArray(rb.fever_vuln_members_lvl7_pct) ? rb.fever_vuln_members_lvl7_pct : [8.8, 13.2, 17.6])
      : (Array.isArray(rb.fever_vuln_members_pct) ? rb.fever_vuln_members_pct : [8, 12, 16]);
    const idx = Math.min(Math.max((this.songbirdsMembers || 1) - 1, 0), table.length - 1);
    return table[idx] ?? 0;
  },

  robinSongbirdsSkillMult() {
    const rb = this.configs.Robin?.robin_buffs || {};
    let mult = this.robinHasEidolon(5)
      ? (rb.songbirds_skill_lvl7_mult ?? 1.65)
      : (rb.songbirds_skill_mult ?? 1.5);
    if (this.robinHasEidolon(6)) {
      mult *= 1 + (rb.e6_skill_mult_increase_pct ?? 100) / 100;
    }
    return mult;
  },

  robinUltEnergyPct() {
    const rb = this.configs.Robin?.robin_buffs || {};
    return this.robinHasEidolon(5)
      ? (rb.ult_energy_lvl12_pct ?? 21.6)
      : (rb.ult_energy_pct ?? 20);
  },

  robinBasicMult() {
    const data = this.configs.Robin;
    if (!data) return 0;
    const basic = data.abilities?.basic || {};
    return this.robinHasEidolon(5)
      ? (basic.lvl7_mult ?? basic.mult ?? 0.5)
      : (basic.mult ?? 0.5);
  },

  // E1 Stray Bird of Summer: tally 100% of non-True DMG dealt by allies while Songbirds are on field.
  robinOnAllyDamage(actorName, dmg, opts) {
    if (!this.configs.Robin || !this.characters.Robin) return;
    if (!this.robinHasEidolon(1) || !this.songbirdsSummoned) return;
    if (opts && opts.isTrueDmg) return;
    if (!(dmg > 0)) return;
    const rb = this.configs.Robin.robin_buffs || {};
    this.robinE1Tally += dmg * (rb.e1_tally_pct ?? 1.0);
  },

  robinCheckSongbirdsMembers(details) {
    if (!this.configs.Robin || !this.characters.Robin) return;
    if (!this.songbirdsSummoned || this.robinFeverActive) return;
    const buffs = this.configs.Robin.robin_buffs || {};
    const drummie = buffs.drummie_vibes ?? 6;
    const paddie = buffs.paddie_vibes ?? 12;
    const startMembers = this.songbirdsMembers || 0;
    if ((this.songbirdsMembers || 1) < 2 && this.robinVibes >= drummie) {
      this.songbirdsMembers = 2; // Drummie
      if (details) details.robin_drummie = true;
    }
    if ((this.songbirdsMembers || 0) < 3 && this.robinVibes >= paddie) {
      this.songbirdsMembers = 3; // Paddie
      if (details) details.robin_paddie = true;
    }
    if (details && startMembers !== this.songbirdsMembers) {
      details.robin_members_before = startMembers;
      details.robin_members_after = this.songbirdsMembers;
    }
    if (this.songbirdsMembers >= 3) this.robinEnterFever(details);
  },

  robinEnterFever(details) {
    if (!this.configs.Robin || !this.characters.Robin || this.robinFeverActive) return;
    const buffs = this.configs.Robin.robin_buffs || {};
    const robin = this.characters.Robin;
    this.robinFeverActive = true;
    // Fever countdown: own timeline entry (SPD 140), independent from Mortenax countdown.
    this.robinCountdownActive = true;
    this.robinCountdownSpd = buffs.fever_countdown_spd ?? 140;
    this.robinCountdownActionPoints = 0;
    // Robin does not enter her turn until Fever ends.
    robin.actionPoints = 0;
    // E4: on entering Fever, immediately gains 12 Vibes; Songbirds SPD = (20% + Vibes×0.5%).
    if (this.robinHasEidolon(4)) {
      const beforeV = this.robinVibes;
      this.robinGainVibes(buffs.e4_vibes ?? 12, details, 'e4_fever');
      if (details) details.robin_e4_vibes = this.robinVibes - beforeV;
    }
    // E6: first Fever entry in battle regenerates fixed 140 Energy.
    if (this.robinHasEidolon(6) && !this.robinE6FeverFirstDone) {
      this.robinE6FeverFirstDone = true;
      const beforeE = robin.energy;
      this.gainEnergy(robin, buffs.e6_fever_energy ?? 140, true);
      if (details) details.robin_e6_energy = Math.round((robin.energy - beforeE) * 10) / 10;
    }
    this.robinRefreshSongbirdsSpd();
    if (details) {
      details.robin_fever = true;
      details.robin_fever_vibes = this.robinVibes;
      details.robin_countdown_spd = this.robinCountdownSpd;
      details.robin_zone_def_ignore = Math.round(this.robinZoneDefIgnorePct() * 100) / 100;
      if (this.robinHasEidolon(4)) {
        details.robin_e4_spd_pct = Math.round(this.robinE4SongbirdsSpdPct() * 100) / 100;
        details.robin_songbirds_spd = Math.round(this.songbirdsSpd * 10) / 10;
      }
    }
  },

  nextAvOfRobinCountdown() {
    if (!this.robinCountdownActive || !this.robinCountdownSpd) return 0;
    return Math.round((this.globalAv + (BASE_ACTION_POINTS - this.robinCountdownActionPoints) / this.robinCountdownSpd) * 10) / 10;
  },

  processRobinFeverCountdownTurn(cycle) {
    if (!this.configs.Robin || !this.robinCountdownActive) return;
    const buffs = this.configs.Robin.robin_buffs || {};
    const robin = this.characters.Robin;
    let e6Regen = 0;
    // E6: when the Fever countdown's turn starts, regenerates fixed 140 Energy.
    if (this.robinHasEidolon(6)) {
      const beforeE = robin.energy;
      this.gainEnergy(robin, buffs.e6_fever_energy ?? 140, true);
      e6Regen = Math.round((robin.energy - beforeE) * 10) / 10;
    }
    const before = this.robinVibes;
    const deductPct = buffs.fever_countdown_deduct_pct ?? 0.5;
    const minDeduct = buffs.fever_countdown_min_deduct ?? 12;
    const deduct = Math.max(minDeduct, Math.ceil(before * deductPct));
    const after = Math.max(0, before - deduct);
    this.robinVibes = after;
    this.robinRefreshSongbirdsSpd();
    this.robinCountdownActionPoints = 0;
    const details = {
      fever_countdown: true,
      vibes_before: before,
      vibes_deducted: deduct,
      vibes: after,
    };
    if (after <= 0) {
      // Fever ends: Songbirds disappear, Robin advances 50% and returns to the timeline.
      this.robinFeverActive = false;
      this.robinCountdownActive = false;
      this.robinCountdownSpd = 0;
      this.robinCountdownActionPoints = 0;
      this.songbirdsSummoned = false;
      this.songbirdsMembers = 0;
      this.songbirdsBaseSpd = 0;
      this.songbirdsSpd = 0;
      this.songbirdsActionPoints = 0;
      if (this.characters.Songbirds) {
        const sb = this.characters.Songbirds;
        sb.baseSpd = 0;
        sb.spd = 0;
        sb.actionPoints = 0;
        // The memosprite disappears: its temporary buffs do not carry to the next summon.
        sb.atkBuffs = [];
        sb.dmgBuffs = [];
        sb.cdBuffs = [];
      }
      this.refreshGearSpdBuffs();
      // Full Fever cycle reset.
      this.robinVibes = 0;
      this.robinGroove = 0;
      this.robinE1Tally = 0;
      this.robinFirstVibesThisTurn = false;
      this.robinHealShieldVibesUsedThisTurn = false;
      this.robinE2TriggeredThisTurn = false;
      // E6 stored second Ultimate charge only exists while in Fever.
      if (this.robinHasEidolon(6)) {
        robin.energy = Math.min(robin.energy, this.configs.Robin.energy_max || 140);
      }
      // To Evernight's Stars (LC): when the memosprite disappears, recover Energy (ERR applies).
      const lcDisappearEnergy = this.configs.Robin.lc_memo_disappear_energy || 0;
      if (lcDisappearEnergy > 0) {
        const beforeLcEnergy = robin.energy;
        this.gainEnergy(robin, lcDisappearEnergy, false);
        const lcGained = Math.round((robin.energy - beforeLcEnergy) * 10) / 10;
        if (lcGained > 0) details.lc_energy = lcGained;
      }
      const advPct = buffs.songbirds_disappear_adv_pct ?? 50;
      robin.actionPoints = 0;
      this.advance(robin, advPct);
      details.robin_songbirds_disappeared = true;
      details.robin_fever_ended = true;
      details.robin_action_advance_pct = advPct;
      details.robin_next_av = this.nextAvOf('Robin');
    }
    if (this.robinHasEidolon(6)) {
      details.robin_e6_energy = e6Regen;
    }
    this.pushLog({
      globalAv: Math.round(this.globalAv * 10) / 10,
      cycle,
      character: 'Fever Countdown',
      action: 'countdown',
      sp: this.skillPoints,
      nextAv: this.robinCountdownActive ? this.nextAvOfRobinCountdown() : 0,
      details,
    });
    this.resetDebuffBudget();
  },

  // Ultimate "Ascend That Rhapsody in Blue": target = first ally slot excluding Robin.
  robinUltTarget() {
    return this.characterOrder.find(n => n !== 'Robin') || null;
  },

  robinUlt(actor, details) {
    const rb = this.configs.Robin.robin_buffs || {};
    const targetName = this.robinUltTarget();
    if (!targetName) {
      details.robin_ult_target = 'none';
      return;
    }
    const target = this.characters[targetName];
    const targetData = this.configs[targetName];
    const advPct = rb.ult_advance_pct ?? 100;
    this.advance(target, advPct, undefined, 'Robin');
    const energyPct = this.robinUltEnergyPct();
    let energyGiven = 0;
    if (targetData && targetData.energy_max) {
      const before = target.energy;
      this.gainEnergy(target, targetData.energy_max * energyPct / 100, true);
      energyGiven = Math.round((target.energy - before) * 10) / 10;
    }
    // Rise and Sing (LC): after wearer uses Ultimate, recovers 1 Skill Point for allies.
    const lcSpGain = this.configs.Robin.lc_ult_sp_gain || 0;
    if (lcSpGain > 0) {
      const spApplied = this.addSp(lcSpGain);
      if (spApplied > 0) details.lc_sp_gain = spApplied;
    }
    const dur = rb.ult_duration ?? 2;
    this.robinSpecialGuestTarget = targetName;
    this.robinSpecialGuestTurnsLeft = dur;
    if (this.characters[targetName]) this.characters[targetName]._robinSpecialGuestExpire = false;
    this.triggerGearHook('onAllyAbility', actor, targetName, details);
    details.robin_ult_target = targetName;
    details.robin_ult_advance = advPct;
    details.robin_ult_energy_pct = energyPct;
    details.robin_ult_energy_given = energyGiven;
    details.robin_special_guest_target = targetName;
    details.robin_special_guest = dur;
  },

  // Effective Max HP of Robin = menu HP * (1 + conditional Max HP% from gear, e.g. World-Remaking 4pc).
  getRobinEffectiveMaxHp() {
    const data = this.configs.Robin;
    if (!data) return 0;
    return data.hp * (1 + this.getMaxHpPct('Robin') / 100);
  },

  // Summer Songbirds Max HP = 70% of Robin's effective Max HP (the 4pc HP% is already included once).
  getSongbirdsMaxHp() {
    const data = this.configs.Robin;
    if (!data) return 0;
    const pct = data.robin_buffs?.songbirds_hp_pct ?? 70;
    return this.getRobinEffectiveMaxHp() * pct / 100;
  },

  nextAvOfSongbirds() {
    if (!this.songbirdsSummoned || !this.songbirdsSpd) return 0;
    return Math.round((this.globalAv + (BASE_ACTION_POINTS - this.songbirdsActionPoints) / this.songbirdsSpd) * 10) / 10;
  },

  robinSkill(actor, details) {
    const data = this.configs.Robin;
    const buffs = data.robin_buffs;
    if (!this.songbirdsSummoned) {
      this.robinSummonSongbirds(actor, details);
    } else {
      // Already on the field: restore Songbirds' HP (100%, Lv.12 110% with E3) and gain 6 Vibes.
      const healPct = this.robinHasEidolon(3)
        ? (buffs.skill_heal_lvl12_pct ?? 1.1)
        : (buffs.skill_heal_pct ?? 1.0);
      const heal = this.getSongbirdsMaxHp() * healPct * (1 + this.getOutgoingHealingPct('Robin') / 100);
      details.songbirds_heal = Math.round(heal);
      details.songbirds_heal_pct = Math.round(healPct * 1000) / 10;
      this.robinGainVibes(buffs.skill_vibes ?? 6, details, 'skill_heal', 'Robin', true);
      const lcOh = this.robinLcOutgoingHealingPct('Robin');
      if (lcOh) details.lc_outgoing_heal_pct = lcOh;
      this.notifyHeal(actor, details);
    }
    // Memory's Curtain Never Falls (LC): after wearer uses Skill, all allies DMG +X% (3 turns).
    this.robinApplyMemoryCurtainSkill(actor, details);
  },

  robinSummonSongbirds(actor, details) {
    const data = this.configs.Robin;
    const buffs = data.robin_buffs;
    const basePct = buffs.songbirds_base_spd_pct ?? 180;
    this.songbirdsSummoned = true;
    this.songbirdsMembers = 1; // Bessie
    this.songbirdsActionPoints = 0;
    // Initial SPD = 180% of Robin's current SPD at summon time; Amphoreus is applied afterwards
    // by refreshGearSpdBuffs (while the memosprite is on the field).
    this.songbirdsBaseSpd = actor.spd * basePct / 100;
    // Near the Sea's Heartbeat: regenerates 20 Energy for Robin when the Songbirds get summoned
    // (affected by Robin's ERR).
    const gained = this.gainEnergy(actor, buffs.near_sea_heartbeat_energy ?? 20, false);
    this.refreshGearSpdBuffs();
    details.songbirds_summoned = true;
    details.songbirds_members = this.songbirdsMembers;
    details.songbirds_base_spd = Math.round(this.songbirdsBaseSpd * 10) / 10;
    details.songbirds_spd = Math.round(this.songbirdsSpd * 10) / 10;
    details.near_sea_heartbeat_energy = Math.round(gained * 10) / 10;
    // If Vibes were already >= 6/12 (e.g. Technique), Drummie/Paddie join immediately.
    this.robinCheckSongbirdsMembers(details);
    details.songbirds_members = this.songbirdsMembers;
  },

  processSongbirdsTurn(cycle) {
    if (!this.songbirdsSummoned || !this.characters.Robin) {
      this.songbirdsActionPoints = 0;
      return;
    }
    const robin = this.characters.Robin;
    const songbirds = this.characters.Songbirds;
    const data = this.configs.Robin;
    const buffs = data.robin_buffs;
    this.songbirdsActionPoints = 0;
    this.resetDebuffBudget();
    this.tickTempBuffs(songbirds);
    const details = { source: 'Songbirds', members: this.songbirdsMembers || 1 };
    // To Evernight's Stars (LC): memosprite ability grants Noctis (active from this hit onward).
    if (!this.robinLcNoctisActive && (data.lc_noctis_def_ignore_pct || data.lc_wearer_memo_dmg_pct)) {
      this.robinLcNoctisActive = true;
      details.lc_noctis = true;
    }
    // Memosprite Skill Chirrup Quartet: 150% of Songbirds Max HP (165% at E5; ×2 at E6).
    const mult = this.robinSongbirdsSkillMult();
    const dmg = this.baseDamage(songbirds, mult, { sundaySummonOf: 'Robin' });
    details.mult_pct = Math.round(mult * 1000) / 10;
    details.damage = Math.round(dmg);
    this.recordDamage('Songbirds', dmg, cycle);
    // Chirrup Quartet regenerates 20 Energy for Robin (affected by Robin's ERR).
    const gained = this.gainEnergy(robin, buffs.songbirds_skill_energy ?? 20, false);
    details.robin_energy_gained = Math.round(gained * 10) / 10;
    details.robin_energy = Math.round(robin.energy * 10) / 10;
    // E1 Stray Bird of Summer: True DMG = (11% + Vibes×0.1%) of the tally, then clear 50%.
    let totalDmg = dmg;
    if (this.robinHasEidolon(1) && this.songbirdsSummoned) {
      const rb = this.configs.Robin.robin_buffs || {};
      const tallyBefore = this.robinE1Tally;
      const truePct = ((rb.e1_true_pct ?? 11) + this.robinVibes * (rb.e1_true_per_vibes_pct ?? 0.1)) / 100;
      const trueDmg = tallyBefore * truePct;
      if (trueDmg > 0) {
        const tallyAfter = tallyBefore * (1 - (rb.e1_tally_clear_pct ?? 0.5));
        this.robinE1Tally = tallyAfter;
        this.recordDamage('Songbirds', trueDmg, cycle, { isTrueDmg: true });
        totalDmg += trueDmg;
        details.chirrup_damage = Math.round(dmg);
        details.true_damage = Math.round(trueDmg);
        details.e1_pct = Math.round(truePct * 100 * 100) / 100;
        details.e1_tally_before = Math.round(tallyBefore);
        details.e1_tally_after = Math.round(tallyAfter);
        this.captureDamageInstance({
          type: 'True', actorName: 'Songbirds', statType: 'E1 Tally',
          menuStat: tallyBefore, effectiveStat: tallyBefore,
          statSources: [['Summer Songbirds E1 tally (100% non-True ally DMG)', tallyBefore]],
          atkMul: 1, atkMulSources: [], mult: truePct, base: trueDmg,
          dmgBonus: 0, dmgBonusSources: [], critMul: 1, cr: 0, cd: 0, crSources: [], cdSources: [], crFixed: true,
          defRed: 0, defMul: 1, defRedSources: [], res: 0, resMul: 1, resSources: [], vuln: 0, vulnMul: 1, vulnSources: [],
          abyssMul: 1, finalMul: 1, e1TallyBefore: tallyBefore, e1TallyAfter: tallyAfter,
          damage: trueDmg, state: this.captureSnapshot('Songbirds', {}),
        });
      }
    }
    // The Story's Next Page (LC): after memosprite attacks, +Outgoing Healing for wearer & memosprite (1 turn).
    if ((data.lc_memo_outgoing_heal_pct || 0) > 0) {
      this.robinLcStoryHealTurns = data.lc_memo_outgoing_heal_turns ?? 1;
      this.robinLcStoryHealPending = false;
      details.lc_outgoing_heal_pct = data.lc_memo_outgoing_heal_pct;
    }
    details.damage = Math.round(totalDmg);
    const entry = this.pushLog({
      globalAv: Math.round(this.globalAv * 10) / 10,
      cycle,
      character: 'Songbirds',
      action: 'songbirds_attack',
      sp: this.skillPoints,
      nextAv: this.nextAvOfSongbirds(),
      details: { ...details },
    });
    this.triggerAllyAttack(songbirds, details, 0, 'songbirds_attack');
    // Attack-triggered Vibes/A2/member/Fever changes happen after damage: merge them into the log row.
    this.mergeRobinLogDetails(entry.details, details, true);
    entry.nextAv = this.nextAvOfSongbirds();
  },

  applyRobinTechniqueStartEffects() {
    const actor = this.characters.Robin;
    const data = this.configs.Robin;
    if (!actor || !data?.technique_used) return;
    const buffs = data.robin_buffs;
    const details = { technique: 'we_are_the_melody' };
    const pct = buffs.technique_dmg_pct ?? 30;
    const dur = buffs.technique_duration ?? 2;
    const adv = buffs.technique_advance_pct ?? 20;
    // Advances action by 20% (Robin only), gains 6 Vibes, +30% DMG to all allies for 2 turns.
    this.advance(actor, adv);
    this.robinGainVibes(buffs.technique_vibes ?? 6, details, 'technique');
    for (const name of this.characterOrder) {
      this.pushDmgBuff(name, 'robin_technique', pct, dur);
    }
    if (this.characters.Songbirds) this.pushDmgBuff('Songbirds', 'robin_technique', pct, dur);
    details.technique_advance = adv;
    details.technique_dmg = `+${pct}% (${dur}t)`;
    this.pushLog({
      globalAv: 0, cycle: 0, character: 'Robin', action: 'technique',
      sp: this.skillPoints, nextAv: this.nextAvOf('Robin'), details,
    });
  },
});
