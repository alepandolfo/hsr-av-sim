class Simulator {
  constructor(configs, enemy, ahaBaseSpd) {
    this.characters = {};
    this.characterOrder = [];
    this.skillPoints = SP_START;
    this.globalAv = 0;
    this.log = [];
    this.zoneActive = false;
    this.configs = {};
    this.damageByCharacter = {};
    this.damageByCharacter.Ica = {cycle0:0, cycle1:0, cycle2:0, total:0, under300:0};
    this.damageByCharacter.Souldragon = {cycle0:0, cycle1:0, cycle2:0, total:0, under300:0};
    this.damageByCharacter.Songbirds = {cycle0:0, cycle1:0, cycle2:0, total:0, under300:0};
    this.tameStacks = 0;

    this.ashveilBaitActive = false;
    this.ashveilBaitDefShred = 0;
    this.ashveilA6Active = false;
    this.ashveilE1Enabled = false;
    this.ashveilE1LowHp = false;
    this.ashveilE1Vuln = 0;
    this.ashveilE2Enabled = false;
    this.ashveilE4Enabled = false;
    this.ashveilE6Enabled = false;
    this.ashveilGluttonyGained = 0;

    this.acheronThunderCoreStacks = 0;
    this.acheronThunderCoreTurnsLeft = 0;
    this.acheronUltResShredActive = false;
    this.acheronEidolon = 0;
    this.acheronE2Enabled = false;
    this.acheronE3Enabled = false;
    this.acheronE4Enabled = false;
    this.acheronE5Enabled = false;
    this.acheronE6Enabled = false;
    this.acheronOtherNihility = 0;
    this.acheronEXEnabled = false;

    this.bladeBalefireBindActive = false;
    this.bladeBalefireBindTurnsLeft = 0;
    this.bladeBalefireDefShred = 0;
    this.bladeBalefireVuln = 0;
    this.bladeZoneResShred = 0;

    this.weltEidolon = 0;
    this.weltWeightlessActive = false;
    this.weltWeightlessTurnsLeft = 0;
    this.weltWeightlessDelaysThisTurn = 0;
    this.weltSlowActive = false;
    this.weltSlowTurnsLeft = 0;
    this.weltImprisonActive = false;
    this.weltImprisonTurnsLeft = 0;
    this.weltEnsnareActive = false;
    this.weltEnsnareTurnsLeft = 0;
    this.bladeE1Enabled = false;
    this.bladeE2Enabled = false;
    this.bladeE3Enabled = false;
    this.bladeE4Enabled = false;
    this.bladeE5Enabled = false;
    this.bladeE6Enabled = false;
    this.bladeChargeMax = 9;
    this.bladeHasOtherNihility = false;
    this.bladeE6TriggeredThisTurn = false;

    this.buffStack = [];
    this.lastUltDealtDamage = false;
    this.followupQueue = [];
    this.exQueue = [];
    this.flushingEx = false;
    this.ultDamageContext = 0;
    this.skillDamageContext = 0;
    this.himekoState = null;

    this.countdownActive = false;
    this.countdownActionPoints = 0;
    this.countdownSpd = 0;

    this.icaTally = 0;
    this.hyacineHealingBoost = 1.0;
    this.icaTalentStacks = 0;
    this.icaTalentTurnsLeft = 0;
    this.afterRain = false;
    this.afterRainTurnsLeft = 0;
    this.teamHpBuffTurnsLeft = 0;
    this.teamHpBuffApplied = false;
    this.hyacineSpdBuffApplied = false;
    this.hyacineEidolon = 0;
    this.e1HpBuffApplied = false;
    this.lcHpConsumedTotal = 0;
    this.enemyDmgTakenDebuff = 0;
    this.enemyDmgTakenDebuffTurnsLeft = 0;
    this.hyacineTechniqueBuffTurnsLeft = 0;
    this.hyacineTechniqueBuffApplied = false;

    this.huohuoEidolon = 0;
    this.huohuoDpActive = false;
    this.huohuoDpTurnsLeft = 0;
    this.huohuoDpTriggersUsed = 0;
    this.huohuoE1SpdActive = false;
    this.huohuoNofStacks = 0;
    this.huohuoHorrorStruckActive = false;
    this.huohuoHorrorStruckTurnsLeft = 0;
    this.huohuoHorrorStruckAtkShredPct = 0;

    this.dhptPresent = false;
    this.dhptEidolon = 0;
    this.dhptBondmate = null;
    this.dhptE1TurnsLeft = 0;
    this.souldragonSummoned = false;
    this.souldragonBaseSpd = 165;
    this.souldragonSpd = 165;
    this.souldragonActionPoints = 0;
    this.souldragonEnhancedActions = 0;

    this.robinVibes = 0;
    this.robinGroove = 0;
    this.robinFeverActive = false;
    this.robinCountdownActive = false;
    this.robinCountdownActionPoints = 0;
    this.robinCountdownSpd = 0;
    this.robinTurnContext = false;
    this.robinFirstVibesThisTurn = false;
    this.robinHealShieldVibesUsedThisTurn = false;
    this.robinE2TriggeredThisTurn = false;
    this.robinE1Tally = 0;
    this.robinSpecialGuestTarget = null;
    this.robinSpecialGuestTurnsLeft = 0;
    this.robinE6FeverFirstDone = false;
    this.robinLastUltAttackDetails = null;
    this.robinNewMelodyTurns = 0;
    this.robinLcNoctisActive = false;
    this.robinLcStoryHealTurns = 0;
    this.robinLcStoryHealPending = false;
    this.songbirdsSummoned = false;
    this.songbirdsMembers = 0;
    this.songbirdsBaseSpd = 0;
    this.songbirdsSpd = 0;
    this.songbirdsActionPoints = 0;

    this.sparklePresent = false;
    this.sparkleEidolon = 0;
    this.sparkleE2Enabled = false;
    this.sparkleE4Enabled = false;
    this.sparkleE5Enabled = false;
    this.sparkleE6Enabled = false;
    this.sparkleFigmentStacks = 0;
    this.sparkleFigmentTurnsLeft = 0;
    this.sparkleFigmentTickPending = false;
    this.sparkleSpRecord = 0;
    this.sparkleFreeSkill = false;
    this.sparkleSpSpentThisTurn = 0;
    this.sparkleE1SpdActive = false;
    this.sparkleE1SpdTurnsLeft = 0;
    this.sparkleE1SpdTickPending = false;
    this.sparkleLastCdTarget = null;

    this.sundayPresent = false;
    this.sundayEidolon = 0;
    this.sundayE1Enabled = false;
    this.sundayE2Enabled = false;
    this.sundayE4Enabled = false;
    this.sundayE6Enabled = false;
    this.sundayBeatifiedTarget = null;
    this.sundayBeatifiedTurnsLeft = 0;
    this.sundayBeatifiedCdValue = 0;
    this.sundayLcNextAllyArmed = false;
    this.sundayLcNextAllyTarget = null;
    this.sundayTechniqueApplied = false;
    this.sundayUltUses = 0;
    this.sundayE2FirstUltDone = false;

    this.aventurinePresent = false;
    this.aventurineFervor = 0;
    this.aventurinePunchline = 0;
    this.aventurineCertifiedBanger = 0;
    this.aventurineElation = 0;
    this.aventurineElationLcStacks = 0;
    this.aventurinePendingAllIn = false;
    this.aventurineA6CdTurnsLeft = 0;
    this.aventurineSpdBuffTurnsLeft = 0;
    this.aventurineSpdBuffActive = false;
    this.aventurineInsideAhaInstant = false;

    this.ahaInstantActive = false;
    this.ahaInstantActionPoints = 0;
    this.ahaInstantSpd = 0;
    this.ahaInstantBaseSpd = ahaBaseSpd || 80;
    this.ahaInstantSpdBonus = 0;

    this.enemyDef = enemy.def;
    this.enemyRes = enemy.res;
    this.enemyLevel = enemy.level;
    this.enemyToughness = enemy.toughness;
    // Enemy turns are flag-only (no attacks): enemy SPD schedules the opponent
    // turn markers on the timeline; timed debuffs tick down on those turns.
    // enemy.spd is the BASE SPD; effective SPD = base x level multiplier.
    const rawEnemySpd = (enemy.spd === undefined || enemy.spd === null || enemy.spd === '') ? NaN : Number(enemy.spd);
    this.enemyBaseSpd = Number.isFinite(rawEnemySpd) ? Math.max(0, rawEnemySpd) : DEFAULT_ENEMY_SPD;
    this.enemySpd = this.enemyBaseSpd * enemySpdLevelMultiplier(this.enemyLevel);
    this.enemyActionPoints = 0;
    this.enemyTurnCount = 0;
    this.enemyDelaySinceLastTurnPct = 0;

    this.turnAvs = {};
    this.advancesByCharacter = {};

    this.pathCounts = {};
    this.nihilityCount = 0;
    this.elationCount = 0;
    for (const {name, data} of configs) {
      const path = data.path || CHARACTER_LIBRARY[name]?.path;
      if (path) this.pathCounts[path] = (this.pathCounts[path] || 0) + 1;
      if (NIHILITY_CHARACTERS.includes(name)) this.nihilityCount++;
      if (ELATION_CHARACTERS.includes(name)) this.elationCount++;
    }
    this.aventurineSoleElation = (this.elationCount === 1);

    for (const {name, data} of configs) {
      this.configs[name] = data;
      if (name === 'Hyacine') this.hyacineEidolon = data.eidolon || 0;
      if (name === 'Ashveil') {
        // Official passive: if no Bait exists on field, auto-inflicts Bait on lowest-HP enemy.
        const eid = data.eidolon || 0;
        this.ashveilBaitActive = true;
        this.ashveilBaitDefShred = (data.bait_def_shred || 0) / 100;
        this.ashveilA6Active = true;
        this.ashveilE1Enabled = eid >= 1;
        this.ashveilE1LowHp = !!data.ashveil_e1_low_hp;
        this.ashveilE1Vuln = this.ashveilE1Enabled
          ? ((this.ashveilE1LowHp ? (data.e1_dmg_taken_low_hp_pct || 36) : (data.e1_dmg_taken_pct || 24)) / 100)
          : 0;
        this.ashveilE2Enabled = eid >= 2;
        this.ashveilE4Enabled = eid >= 4;
        this.ashveilE6Enabled = eid >= 6;
        this.ashveilGluttonyGained = 0;
        if (this.ashveilE2Enabled) data.gluttony_max = data.e2_gluttony_max || data.gluttony_max || 18;
      }
      if (name === 'Acheron') {
        const eid = data.eidolon || 0;
        this.acheronEidolon = eid;
        this.acheronE2Enabled = eid >= 2;
        this.acheronE3Enabled = eid >= 3;
        this.acheronE4Enabled = eid >= 4;
        this.acheronE5Enabled = eid >= 5;
        this.acheronE6Enabled = eid >= 6;
        this.acheronOtherNihility = Math.max(0, (this.pathCounts['Nihility'] || 0) - 1);
        this.acheronEXEnabled = data.ex_enabled !== false;
        if (this.acheronE3Enabled) {
          data.abilities.basic.mult = data.abilities.basic.lvl7_mult || 1.10;
          data.abilities.ult.rainblade_mult = data.abilities.ult.lvl12_rainblade_mult || 0.259;
          data.abilities.ult.stygian_mult = data.abilities.ult.lvl12_stygian_mult || 1.30;
        }
        if (this.acheronE5Enabled) {
          data.abilities.skill.mult = data.abilities.skill.lvl12_mult || 1.76;
          data.ult_res_shred = data.ult_res_shred_lvl12 || 22;
        }
      }
      if (name === 'MortenaxBlade') {
        const eidolon = data.eidolon || 0;
        this.bladeE1Enabled = eidolon >= 1;
        this.bladeE2Enabled = eidolon >= 2;
        this.bladeE3Enabled = eidolon >= 3;
        this.bladeE4Enabled = eidolon >= 4;
        this.bladeE5Enabled = eidolon >= 5;
        this.bladeE6Enabled = eidolon >= 6;
        this.bladeChargeMax = this.bladeE2Enabled ? 7 : (data.charge_max || 9);
        this.bladeHasOtherNihility = ((this.pathCounts['Nihility'] || 0) >= 2) || (this.nihilityCount >= 2);
        if (this.bladeE3Enabled) {
          data.balefire_bind_def_shred = data.lvl12_balefire_bind_def_shred || 32;
          data.balefire_bind_vuln_pct = data.lvl12_balefire_bind_vuln_pct || 54;
          data.infinite_fury_cd = data.lvl12_infinite_fury_cd || 66;
          data.talent.energy_refund = data.talent.lvl12_energy_refund || 27;
          data.abilities.ult.enhanced_mult = data.abilities.ult.lvl12_enhanced_mult || 3.78;
        }
        if (this.bladeE5Enabled) {
          data.abilities.basic.mult = data.abilities.basic.lvl7_mult || 0.55;
          data.abilities.basic.enhanced_mult = data.abilities.basic.lvl7_enhanced_mult || 1.10;
          data.abilities.skill.mult = data.abilities.skill.lvl12_mult || 0.79;
          data.abilities.skill.mult_bounce = data.abilities.skill.lvl12_mult_bounce || 0.264;
        }
        if (this.bladeE6Enabled) {
          data.abilities.ult.enhanced_mult =
            (data.abilities.ult.enhanced_mult || 3.50) * ((data.e6_tenax_mult_pct || 150) / 100);
        }
        this.bladeBalefireDefShred = (data.balefire_bind_def_shred || 30) / 100;
        this.bladeBalefireVuln = (data.balefire_bind_vuln_pct || 50) / 100;
        this.bladeZoneResShred = this.bladeE1Enabled ? ((data.e1_zone_res_shred || 20) / 100) : 0;
      }
      if (name === 'AventurineWaveflair') this.aventurinePresent = true;
      if (name === 'Welt') this.weltEidolon = data.eidolon || 0;
      if (name === 'DanHengPermansorTerrae') {
        this.dhptPresent = true;
        this.dhptEidolon = data.eidolon || 0;
        this.souldragonBaseSpd = data.souldragon_spd || 165;
        this.souldragonSpd = this.souldragonBaseSpd;
      }
      if (name === 'Sparkle') {
        const eid = data.eidolon || 0;
        this.sparklePresent = true;
        this.sparkleEidolon = eid;
        this.sparkleE2Enabled = eid >= 2;
        this.sparkleE4Enabled = eid >= 4;
        this.sparkleE5Enabled = eid >= 5;
        this.sparkleE6Enabled = eid >= 6;
        const sb = data.sparkle_buffs;
        if (eid >= 3) {
          data.abilities.basic.mult = data.abilities.basic.lvl7_mult || 1.10;
          sb.skill_cd_share_pct = sb.lvl12_skill_cd_share_pct || 26.4;
          sb.skill_cd_flat_pct = sb.lvl12_skill_cd_flat_pct || 48.6;
        }
        if (eid >= 5) {
          sb.cipher_bonus_per_stack_pct = sb.lvl12_cipher_bonus_per_stack_pct || 6.48;
          sb.figment_per_stack_pct = sb.lvl12_figment_per_stack_pct || 4.4;
        }
      }
      if (name === 'Sunday') {
        const eid = data.eidolon || 0;
        this.sundayPresent = true;
        this.sundayEidolon = eid;
        this.sundayE1Enabled = eid >= 1;
        this.sundayE2Enabled = eid >= 2;
        this.sundayE4Enabled = eid >= 4;
        this.sundayE6Enabled = eid >= 6;
        const sb = data.sunday_buffs;
        if (eid >= 3) {
          data.abilities.basic.mult = data.abilities.basic.lvl7_mult || 1.10;
          sb.ult_cd_share_pct = sb.lvl12_ult_cd_share_pct || 33.6;
          sb.ult_cd_flat_pct = sb.lvl12_ult_cd_flat_pct || 12.8;
        }
        if (eid >= 5) {
          sb.skill_dmg_pct = sb.lvl12_skill_dmg_pct || 33;
          sb.skill_summon_bonus_pct = sb.lvl12_skill_summon_bonus_pct || 55;
          sb.talent_cr_pct = sb.lvl12_talent_cr_pct || 22;
        }
      }
      if (name === 'Huohuo') {
        const eid = data.eidolon || 0;
        this.huohuoEidolon = eid;
        const hb = data.huohuo_buffs;
        if (eid >= 3) {
          hb.ult_restore_pct = hb.e3_ult_restore_pct;
          hb.ult_atk_pct = hb.e3_ult_atk_pct;
          hb.talent_heal_pct = hb.e3_talent_pct;
          hb.talent_heal_flat = hb.e3_talent_flat;
        }
        if (eid >= 5) {
          hb.skill_main_pct = hb.e5_skill_main_pct;
          hb.skill_main_flat = hb.e5_skill_main_flat;
          hb.skill_adj_pct = hb.e5_skill_adj_pct;
          hb.skill_adj_flat = hb.e5_skill_adj_flat;
          data.abilities.basic.mult = data.abilities.basic.lvl7_mult || 0.55;
        }
      }

      if (name === 'HimekoNova') {
        const eid = data.eidolon || 0;
        const hb = data.himeko_buffs || {};
        this.himekoState = {
          e1: eid >= 1, e2: eid >= 2, e3: eid >= 3, e4: eid >= 4, e5: eid >= 5, e6: eid >= 6,
          assistCap: eid >= 2 ? (hb.e2_uses_cap ?? 2) : (hb.assist_uses_cap ?? 1),
          assistUses: 1,
          semaphoreTurns: 0,
          sailStacks: 0,
          sailTurnsLeft: 0,
          protocol: null,
          freeLaunchCount: 0,
          freeLaunchLimit: eid >= 1 ? (hb.e1_free_launch_limit ?? 3) : (hb.base_free_launch_limit ?? 2),
          verdictCount: 0,
          verdictRequired: eid >= 1 ? (hb.e1_verdict_ult_count ?? 1) : (hb.verdict_ult_count ?? 2),
          decimationCharge: 0,
          decimationRequired: eid >= 1 ? (hb.e1_decimation_charge_required ?? 6) : (hb.decimation_charge_required ?? 9),
          enemies: Math.max(1, Math.floor(Number(data.himeko_enemies) || 3)),
          e6AssistBuff: false,
          resolvingProtocol: false,
        };
      }

      const state = {
        name, baseSpd:data.spd, spd:data.spd,
        actionPoints:0,
        energy:(data.energy_max||0)*(data.energy_start_pct||0),
        stacks:{}, actionCount:0,
        icaSummoned:false, icaFirstSummon:true,
        acheronFollowupUsedThisTurn:false,
        sdGainedFromDebuffThisAction:false,
        pendingTurnStartDetails:null,
        actionsByCycle:{0:0,1:0,2:0},
        actionsUnder300:0,
        warriorGoddessTurnsLeft:0,
        convergingStarsTurnsLeft:0,
        punklordeCd1Active:false,
        punklordeCd2Active:false,
        atkBuffs:[],
        dmgBuffs:[],
        cdBuffs:[],
        huohuoRotIdx:0,
        sparkleCd:null,
        sparkleCipherTurnsLeft:0,
        sparkleCipherTickPending:false,
      };
      for (const key of Object.keys(data)) {
        if (key.endsWith('_start')) state.stacks[key.replace('_start','')] = data[key];
      }
      this.characters[name] = state;
      this.characterOrder.push(name);
      this.damageByCharacter[name] = {cycle0:0, cycle1:0, cycle2:0, total:0, under300:0};
      this.turnAvs[name] = [];
      this.advancesByCharacter[name] = [];
    }

    // Summer Songbirds (Robin's memosprite): dynamic config/state kept OUT of characterOrder
    // and character loops; its stats derive from Robin (70% Max HP, inherited CR/CD).
    if (this.configs.Robin) {
      const sim = this;
      const robinData = this.configs.Robin;
      this.configs.Songbirds = {
        display_name: 'Summer Songbirds',
        path: robinData.path,
        get hp() { return sim.getSongbirdsMaxHp(); },
        get atk() { return robinData.atk || 0; },
        get def() { return robinData.def || 0; },
        get cr() { return robinData.cr || 0; },
        get cd() { return robinData.cd || 0; },
        get dmg_bonus() { return 0; },
        get break_effect() { return 0; },
        get ehr() { return 0; },
        get effect_res() { return 0; },
      };
      this.characters.Songbirds = {
        name: 'Songbirds', baseSpd: 0, spd: 0, actionPoints: 0,
        energy: 0, energy_max: 0, err: 0,
        stacks: {}, actionCount: 0,
        actionsByCycle: {0:0,1:0,2:0}, actionsUnder300: 0,
        atkBuffs: [], dmgBuffs: [], cdBuffs: [],
      };
      this.turnAvs.Songbirds = [];
      this.advancesByCharacter.Songbirds = [];
    }
  }

  gainEnergy(actor, amount, isFixed = false) {
    const data = this.configs[actor.name];
    if (!data || !data.energy_max || amount <= 0) return 0;
    const err = isFixed ? 0 : (data.err || 0);
    const gained = amount * (1 + err);
    const maxEnergy = (actor.name === 'Robin' && typeof this.robinEnergyMax === 'function')
      ? this.robinEnergyMax()
      : data.energy_max;
    actor.energy = Math.min(actor.energy + gained, maxEnergy);
    return gained;
  }

  getSpMax() {
    let max = SP_MAX;
    if (this.sparklePresent) {
      const sb = this.configs.Sparkle.sparkle_buffs || {};
      max += sb.max_sp_bonus ?? 2;
      if (this.sparkleE4Enabled) max += sb.e4_max_sp_bonus ?? 1;
    }
    return max;
  }

  addSp(delta, opts) {
    const before = this.skillPoints;
    this.skillPoints = Math.min(this.getSpMax(), Math.max(SP_MIN, before + delta));
    const applied = this.skillPoints - before;
    if (delta < 0 && this.sparklePresent && applied < 0) {
      const actorName = opts && opts.actor;
      this.onSparkleSpConsumed(actorName, -applied);
    }
    return applied;
  }

  getRelic(name) {
    const id = this.configs[name]?.relic;
    return (id && RELIC_SETS[id]) ? RELIC_SETS[id] : RELIC_SETS.None;
  }

  getOrnament(name) {
    const id = this.configs[name]?.ornament;
    return (id && ORNAMENT_SETS[id]) ? ORNAMENT_SETS[id] : ORNAMENT_SETS.None;
  }

  getOutgoingHealingPct(actorName) {
    let pct = 0;
    const relic = this.getRelic(actorName);
    if (relic && typeof relic.getOutgoingHealingPct === 'function') pct += relic.getOutgoingHealingPct(this, actorName);
    const ornament = this.getOrnament(actorName);
    if (ornament && typeof ornament.getOutgoingHealingPct === 'function') pct += ornament.getOutgoingHealingPct(this, actorName);
    if (typeof this.robinLcOutgoingHealingPct === 'function') pct += this.robinLcOutgoingHealingPct(actorName);
    return pct;
  }

  // Conditional Max HP% from gear (e.g. World-Remaking Deliverer 4pc).
  getMaxHpPct(actorName, sources) {
    let pct = 0;
    const relic = this.getRelic(actorName);
    if (relic && typeof relic.getMaxHpPct === 'function') {
      const v = relic.getMaxHpPct(this, actorName) || 0;
      if (v) { pct += v; if (sources) sources.push([relic.name, v]); }
    }
    const ornament = this.getOrnament(actorName);
    if (ornament && typeof ornament.getMaxHpPct === 'function') {
      const v = ornament.getMaxHpPct(this, actorName) || 0;
      if (v) { pct += v; if (sources) sources.push([ornament.name, v]); }
    }
    return pct;
  }

  // Team-wide DMG% granted by a wearer's gear (e.g. World-Remaking Deliverer 4pc).
  getGearTeamDmgBonusPct(attackerName, trace) {
    let pct = 0;
    for (const name of this.characterOrder) {
      const relic = this.getRelic(name);
      if (relic && typeof relic.getTeamDmgBonusPct === 'function') {
        const v = relic.getTeamDmgBonusPct(this, name, attackerName) || 0;
        if (v) { pct += v; if (trace) trace.push([relic.name, v]); }
      }
      const ornament = this.getOrnament(name);
      if (ornament && typeof ornament.getTeamDmgBonusPct === 'function') {
        const v = ornament.getTeamDmgBonusPct(this, name, attackerName) || 0;
        if (v) { pct += v; if (trace) trace.push([ornament.name, v]); }
      }
    }
    return pct;
  }

  // Whether the character's own summoned memosprite is currently on the field.
  wearerMemospriteOnField(actorName) {
    if (actorName === 'Hyacine') return !!(this.characters.Hyacine && this.characters.Hyacine.icaSummoned);
    if (actorName === 'DanHengPermansorTerrae') return !!(this.dhptPresent && this.souldragonSummoned);
    if (actorName === 'Robin') return !!(this.characters.Robin && this.songbirdsSummoned);
    return false;
  }

  // Team-wide SPD% granted by a wearer's gear (e.g. Amphoreus 2pc).
  // Effects sharing the same gear name do not stack.
  getGearTeamSpdPct(targetName) {
    let pct = 0;
    const seen = new Set();
    for (const name of this.characterOrder) {
      const relic = this.getRelic(name);
      if (relic && typeof relic.getTeamSpdPct === 'function' && !seen.has(relic.name)) {
        const v = relic.getTeamSpdPct(this, name, targetName) || 0;
        if (v) { pct += v; seen.add(relic.name); }
      }
      const ornament = this.getOrnament(name);
      if (ornament && typeof ornament.getTeamSpdPct === 'function' && !seen.has(ornament.name)) {
        const v = ornament.getTeamSpdPct(this, name, targetName) || 0;
        if (v) { pct += v; seen.add(ornament.name); }
      }
    }
    return pct;
  }

  // Recompute ally and summon/memosprite SPD when a memosprite enters/leaves the field.
  refreshGearSpdBuffs() {
    for (const name of this.characterOrder) {
      this.recomputeActorSpd(this.characters[name]);
    }
    const lcTeamSpd = (this.configs.Robin && typeof this.robinNewMelodyTeamSpdPct === 'function')
      ? this.robinNewMelodyTeamSpdPct() : 0;
    if (this.dhptPresent) {
      this.souldragonSpd = this.souldragonBaseSpd * (1 + (this.getGearTeamSpdPct('Souldragon') + lcTeamSpd) / 100);
    }
    if (this.characters.Songbirds) {
      if (this.songbirdsSummoned && this.songbirdsBaseSpd > 0) {
        const e4Pct = (this.configs.Robin && typeof this.robinE4SongbirdsSpdPct === 'function')
          ? this.robinE4SongbirdsSpdPct() : 0;
        // Songbirds base SPD is a snapshot of Robin's SPD at summon, so all-allies SPD
        // buffs active on Robin at summon (e.g. Rise and Sing New Melody) are already included.
        this.songbirdsSpd = this.songbirdsBaseSpd * (1 + (this.getGearTeamSpdPct('Songbirds') + e4Pct) / 100);
      }
      this.characters.Songbirds.baseSpd = this.songbirdsBaseSpd;
      this.characters.Songbirds.spd = this.songbirdsSpd;
    }
  }

  triggerGearHook(hookName, actor, ...args) {
    const relic = this.getRelic(actor.name);
    if (relic && typeof relic[hookName] === 'function') {
      relic[hookName](this, actor, ...args);
    }
    const ornament = this.getOrnament(actor.name);
    if (ornament && typeof ornament[hookName] === 'function') {
      ornament[hookName](this, actor, ...args);
    }
  }

  // Sacerdos' Relived Ordeal 4pc: per-target state (any wearer's Skill/Ult on one ally).
  sacerdosGetState(actor) {
    if (!actor) return null;
    if (!actor.sacerdos) actor.sacerdos = { stacks: 0, turns: 0, pending: false };
    return actor.sacerdos;
  }

  applySacerdos4pc(wearer, targetName, details) {
    const target = this.characters[targetName];
    if (!target) return;
    const st = this.sacerdosGetState(target);
    const current = st.turns > 0 ? st.stacks : 0;
    st.stacks = Math.min(current + 1, SACERDOS_MAX_STACKS);
    st.turns = SACERDOS_DURATION;
    st.pending = false;
    if (details) details.sacerdos_cd = `+${SACERDOS_CD_PER_STACK_PCT}% ×${st.stacks} (${SACERDOS_DURATION}t)`;
  }

  sacerdosOnTurnStart(actor) {
    const st = actor && actor.sacerdos;
    if (st && st.turns > 0) st.pending = true;
  }

  sacerdosOnTurnEnd(actor) {
    const st = actor && actor.sacerdos;
    if (!st) return;
    if (st.turns > 0 && st.pending) {
      st.turns--;
      if (st.turns <= 0) { st.turns = 0; st.stacks = 0; }
    }
    st.pending = false;
  }

  getTeamPunchline() {
    return this.aventurinePresent ? (this.aventurinePunchline || 0) : 0;
  }

  getElation(actorName, trace) {
    let elation = 0;
    if (actorName === 'AventurineWaveflair' && this.aventurinePresent) {
      const val = this.aventurineElation || 0;
      elation += val;
      if (trace && val) trace.push(['Aventurine · A2/A4/LC', val]);
    }
    const ornament = this.getOrnament(actorName);
    if (ornament && typeof ornament.getElationBonus === 'function') {
      const val = ornament.getElationBonus(this, actorName);
      elation += val;
      if (trace && val) trace.push([ornament.name, val]);
    }
    const relic = this.getRelic(actorName);
    if (relic && typeof relic.getElationBonus === 'function') {
      const val = relic.getElationBonus(this, actorName);
      elation += val;
      if (trace && val) trace.push([relic.name, val]);
    }
    return elation;
  }

  checkPunklordeForActor(actor) {
    if (!actor) return;
    const elation = this.getElation(actor.name);
    if (!actor.punklordeCd1Active && elation >= 40) actor.punklordeCd1Active = true;
    if (!actor.punklordeCd2Active && elation >= 80) actor.punklordeCd2Active = true;
  }

  hasAnyWarriorGoddessActive() {
    for (const name of this.characterOrder) {
      if ((this.characters[name]?.warriorGoddessTurnsLeft || 0) > 0) return true;
    }
    return false;
  }

  recomputeActorSpd(actor) {
    let pct = 0;
    if ((actor.warriorGoddessTurnsLeft || 0) > 0) pct += 0.06;
    if (actor.name === 'AventurineWaveflair' && this.aventurineSpdBuffActive) {
      pct += (this.configs.AventurineWaveflair?.abilities?.ult?.spd_buff_pct || 30) / 100;
    }
    if (this.huohuoE1SpdActive) {
      pct += ((this.configs.Huohuo?.huohuo_buffs?.e1_spd_pct) || 12) / 100;
    }
    if (actor.name === 'Sparkle' && this.sparkleE1SpdActive) {
      pct += ((this.configs.Sparkle?.sparkle_buffs?.e1_spd_pct) || 15) / 100;
    }
    const gearSpd = this.getGearTeamSpdPct(actor.name);
    if (gearSpd) pct += gearSpd / 100;
    if (this.configs.Robin && typeof this.robinNewMelodyTeamSpdPct === 'function') {
      const lcSpd = this.robinNewMelodyTeamSpdPct();
      if (lcSpd) pct += lcSpd / 100;
    }
    actor.spd = actor.baseSpd * (1 + pct);
    if (ELATION_CHARACTERS.includes(actor.name)) this.updateAhaInstantSpd();
  }

  // Enemy SPD = base x level multiplier x (1 + sum of enemy SPD% modifiers).
  // Action points are kept unchanged, so the remaining AV is prorated (HSR rule).
  recomputeEnemySpd() {
    const base = this.enemyBaseSpd * enemySpdLevelMultiplier(this.enemyLevel);
    const welt = this.configs.Welt || {};
    let pct = 0;
    if (this.weltSlowActive) pct -= (welt.slow_spd_shred_pct ?? 10) / 100;
    if (this.weltImprisonActive) pct -= (welt.imprison_spd_shred_pct ?? 10) / 100;
    if (this.weltWeightlessActive) pct -= (welt.weightless_spd_shred_pct ?? 5) / 100;
    this.enemySpd = base * Math.max(0, 1 + pct);
  }

  // Action delay: 1% delay = 100 action points (percent of the unit's full turn).
  delayEnemyAction(pct) {
    if (!(pct > 0)) return 0;
    const deduct = pct * ACTION_POINT_PER_PERCENT;
    this.enemyActionPoints -= deduct;
    this.enemyDelaySinceLastTurnPct += pct;
    return deduct;
  }

  notifyHeal(actor, details) {
    if (this.robinOnAllyHealOrShield) this.robinOnAllyHealOrShield(actor, details, 'heal');
    this.triggerGearHook('onHeal', actor, details);
  }

  notifyShield(actor, details) {
    if (this.robinOnAllyHealOrShield) this.robinOnAllyHealOrShield(actor, details, 'shield');
    if (actor) this.triggerGearHook('onShield', actor, details);
  }

  notifyFollowup(actor) {
    this.triggerGearHook('onFollowup', actor);
  }

  cycleAt(av) {
    if (av<=150) return 0;
    if (av<=250) return 1;
    if (av<=350) return 2;
    return 3 + Math.floor((av-350)/100);
  }

  punchlineMultiplier(p) {
    const P = Math.max(0, p || 0);
    return 1 + (5 * P) / (P + 240);
  }

  computeAhaInstantSpd() {
    if (this.elationCount === 0) return 0;
    const elationSpds = [];
    for (const name of this.characterOrder) {
      if (ELATION_CHARACTERS.includes(name)) {
        elationSpds.push(this.characters[name].spd);
      }
    }
    elationSpds.sort((a,b) => b - a);
    let spd = this.ahaInstantBaseSpd + this.ahaInstantSpdBonus;
    const divisors = [5, 10, 20, 40];
    for (let i=0; i<elationSpds.length && i<divisors.length; i++) {
      spd += elationSpds[i] / divisors[i];
    }
    return spd;
  }

  updateAhaInstantSpd() {
    if (!this.ahaInstantActive) return;
    this.ahaInstantSpd = this.computeAhaInstantSpd();
  }

  getNextActor() {
    let best=null, bestAv=Infinity;
    for (const name of this.characterOrder) {
      if (name === 'Robin' && this.robinFeverActive) continue; // off-timeline during Fever
      const c=this.characters[name];
      const av=(BASE_ACTION_POINTS-c.actionPoints)/c.spd;
      if (av<bestAv) { bestAv=av; best=name; }
    }
    if (this.countdownActive) {
      if (this.countdownActionPoints > BASE_ACTION_POINTS) {
        this.countdownActionPoints = BASE_ACTION_POINTS;
      }
      const cdAv = (BASE_ACTION_POINTS - this.countdownActionPoints) / this.countdownSpd;
      if (cdAv < bestAv) { bestAv = cdAv; best = '__COUNTDOWN__'; }
    }
    if (this.ahaInstantActive && this.ahaInstantSpd > 0) {
      if (this.ahaInstantActionPoints > BASE_ACTION_POINTS) {
        this.ahaInstantActionPoints = BASE_ACTION_POINTS;
      }
      const aiAv = (BASE_ACTION_POINTS - this.ahaInstantActionPoints) / this.ahaInstantSpd;
      if (aiAv < bestAv) { bestAv = aiAv; best = '__AHA_INSTANT__'; }
    }
    if (this.dhptPresent && this.souldragonSummoned) {
      if (this.souldragonActionPoints > BASE_ACTION_POINTS) {
        this.souldragonActionPoints = BASE_ACTION_POINTS;
      }
      const sdAv = (BASE_ACTION_POINTS - this.souldragonActionPoints) / this.souldragonSpd;
      if (sdAv < bestAv) { bestAv = sdAv; best = '__SOULDRAGON__'; }
    }
    if (this.characters.Songbirds && this.songbirdsSummoned && this.songbirdsSpd > 0) {
      if (this.songbirdsActionPoints > BASE_ACTION_POINTS) {
        this.songbirdsActionPoints = BASE_ACTION_POINTS;
      }
      const sbAv = (BASE_ACTION_POINTS - this.songbirdsActionPoints) / this.songbirdsSpd;
      if (sbAv < bestAv) { bestAv = sbAv; best = '__SONGBIRDS__'; }
    }
    if (this.robinCountdownActive && this.robinCountdownSpd > 0) {
      if (this.robinCountdownActionPoints > BASE_ACTION_POINTS) {
        this.robinCountdownActionPoints = BASE_ACTION_POINTS;
      }
      const rfAv = (BASE_ACTION_POINTS - this.robinCountdownActionPoints) / this.robinCountdownSpd;
      if (rfAv < bestAv) { bestAv = rfAv; best = '__ROBIN_FEVER__'; }
    }
    // Enemy turn flag: tie-breaks go to player-side units (strict <).
    if (this.enemySpd > 0) {
      if (this.enemyActionPoints > BASE_ACTION_POINTS) {
        this.enemyActionPoints = BASE_ACTION_POINTS;
      }
      const enemyAv = (BASE_ACTION_POINTS - this.enemyActionPoints) / this.enemySpd;
      if (enemyAv < bestAv) { bestAv = enemyAv; best = '__ENEMY__'; }
    }
    return best;
  }

  advanceTime(targetAv) {
    const delta=targetAv-this.globalAv;
    if (delta<=0) return;
    for (const name of this.characterOrder) {
      if (name === 'Robin' && this.robinFeverActive) continue;
      const c=this.characters[name];
      c.actionPoints += c.spd*delta;
    }
    if (this.countdownActive) {
      this.countdownActionPoints += this.countdownSpd*delta;
    }
    if (this.robinCountdownActive) {
      this.robinCountdownActionPoints += this.robinCountdownSpd*delta;
    }
    if (this.ahaInstantActive) {
      this.ahaInstantActionPoints += this.ahaInstantSpd*delta;
    }
    if (this.dhptPresent && this.souldragonSummoned) {
      this.souldragonActionPoints += this.souldragonSpd*delta;
    }
    if (this.characters.Songbirds && this.songbirdsSummoned && this.songbirdsSpd > 0) {
      this.songbirdsActionPoints += this.songbirdsSpd*delta;
    }
    if (this.enemySpd > 0) {
      this.enemyActionPoints += this.enemySpd*delta;
    }
    this.globalAv=targetAv;
  }

  nextAvOf(name) {
    if (name === 'Songbirds') return this.nextAvOfSongbirds();
    const c=this.characters[name];
    return Math.round((this.globalAv+(BASE_ACTION_POINTS-c.actionPoints)/c.spd)*10)/10;
  }

  resetDebuffBudget() {
    const acheron=this.characters.Acheron;
    if (acheron) acheron.sdGainedFromDebuffThisAction=false;
  }

  applyTechniqueStartEffects() {
    // Acheron: 200% ATK generic AoE hit + activates Quadrivalent Ascendance
    if (this.characters.Acheron && this.configs.Acheron.technique_used) {
      const actor = this.characters.Acheron;
      const details = { technique: 'quadrivalent_ascendance', generic_dmg: true };
      const dmg = this.baseDamage(actor, 2.0, { techniqueHit: true });
      details.damage = Math.round(dmg);
      this.recordDamage('Acheron', dmg, 0);
      const qaMax = this.configs.Acheron.quadrivalent_ascendance_max || 3;
      actor.stacks.quadrivalent_ascendance = Math.min((actor.stacks.quadrivalent_ascendance || 0) + 1, qaMax);
      details.technique_stacks = actor.stacks.quadrivalent_ascendance;
      this.pushLog({
        globalAv: 0, cycle: 0, character: 'Acheron', action: 'technique',
        sp: this.skillPoints, nextAv: this.nextAvOf('Acheron'), details,
      });
    }

    // Ashveil: 100% ATK AoE hit + 1 Charge, fires as ally attack
    if (this.characters.Ashveil && this.configs.Ashveil.technique_used) {
      const actor = this.characters.Ashveil;
      const details = { technique: 'devour_o_loathsome_hand' };
      const dmg = this.baseDamage(actor, 1.0, { techniqueHit: true });
      details.damage = Math.round(dmg);
      this.recordDamage('Ashveil', dmg, 0);
      actor.stacks.charge = Math.min((actor.stacks.charge||0) + 1, this.configs.Ashveil.charge_max);
      details.charge_after = actor.stacks.charge;
      this.pushLog({
        globalAv: 0, cycle: 0, character: 'Ashveil', action: 'technique',
        sp: this.skillPoints, nextAv: this.nextAvOf('Ashveil'), details,
      });
      this.triggerAllyAttack(actor, details, 0, 'technique');
      this.flushFollowupQueue();
      this.flushExQueue();
    }

    // Mortenax Blade: defensive only — no damage effect in sim
    if (this.characters.MortenaxBlade && this.configs.MortenaxBlade.technique_used) {
      this.pushLog({
        globalAv: 0, cycle: 0, character: 'MortenaxBlade', action: 'technique',
        sp: this.skillPoints, nextAv: this.nextAvOf('MortenaxBlade'),
        details: { technique: 'blades_reach_spares_none', note: 'defensive only; no damage effect' },
      });
    }

    // Hyacine: +20% Max HP for 2 turns (heal does not add to Ica tally)
    if (this.characters.Hyacine && this.configs.Hyacine.technique_used) {
      const details = { technique: 'day_so_right_life_so_fine' };
      this.applyHyacineTechniqueBuff(details);
      this.pushLog({
        globalAv: 0, cycle: 0, character: 'Hyacine', action: 'technique',
        sp: this.skillPoints, nextAv: this.nextAvOf('Hyacine'), details,
      });
    }

    // Aventurine • Waveflair: grants initial Certified Banger (20) at battle start
    if (this.characters.AventurineWaveflair && this.configs.AventurineWaveflair.technique_used) {
      this.pushLog({
        globalAv: 0, cycle: 0, character: 'AventurineWaveflair', action: 'technique',
        sp: this.skillPoints, nextAv: this.nextAvOf('AventurineWaveflair'),
        details: { certified_banger: this.aventurineCertifiedBanger },
      });
    }

    // Huohuo: Horror-Struck (-25% enemy ATK, 2 turns) — the enemy never attacks in the sim,
    // so the debuff is tracked and logged (applied at battle start, expires on enemy turns).
    if (this.characters.Huohuo && this.configs.Huohuo.technique_used) {
      const buffs = this.configs.Huohuo.huohuo_buffs || {};
      const pct = buffs.technique_atk_shred_pct ?? 25;
      this.huohuoHorrorStruckActive = true;
      this.huohuoHorrorStruckTurnsLeft = buffs.technique_duration || 2;
      this.huohuoHorrorStruckAtkShredPct = pct;
      this.pushLog({
        globalAv: 0, cycle: 0, character: 'Huohuo', action: 'technique',
        sp: this.skillPoints, nextAv: this.nextAvOf('Huohuo'),
        details: { technique: 'fiend_impeachment_of_evil', horror_struck: `ATK -${pct}% (${this.huohuoHorrorStruckTurnsLeft}t)` },
      });
    }

    // Welt: Gravitational Imprisonment — Imprison 1 turn on entering combat (no damage in sim):
    // action delayed 20% and SPD -10%.
    if (this.characters.Welt && this.configs.Welt.technique_used) {
      const details = { technique: 'gravitational_imprisonment' };
      this.weltApplyImprison(this.configs.Welt.technique_imprison_delay_pct ?? 20, details);
      this.applyDebuff('Welt_technique', details);
      this.pushLog({
        globalAv: 0, cycle: 0, character: 'Welt', action: 'technique',
        sp: this.skillPoints, nextAv: this.nextAvOf('Welt'), details,
      });
    }

    // Dan Heng • Permansor Terrae: Earthrend — Bondmate + free Skill at battle start
    if (this.characters.DanHengPermansorTerrae && this.configs.DanHengPermansorTerrae.technique_used) {
      const actor = this.characters.DanHengPermansorTerrae;
      const data = this.configs.DanHengPermansorTerrae;
      const details = { technique: 'earthrend', free_skill: true };
      this.dhptDesignateBondmate(actor, details);
      this.dhptSummonSouldragon(actor, details);
      this.dhptApplyA2(actor, details);
      this.gainEnergy(actor, data.abilities.skill.energy_gain || 30, false);
      details.energy = Math.round(actor.energy * 10) / 10;
      this.pushLog({
        globalAv: 0, cycle: 0, character: 'DanHengPermansorTerrae', action: 'technique',
        sp: this.skillPoints, nextAv: this.nextAvOf('DanHengPermansorTerrae'), details,
      });
    }

    // Sparkle: Unreliable Narrator — +3 SP for the team and +20 Energy (x ERR) for Sparkle.
    if (this.characters.Sparkle && this.configs.Sparkle.technique_used) {
      const actor = this.characters.Sparkle;
      const buffs = this.configs.Sparkle.sparkle_buffs;
      const details = { technique: 'unreliable_narrator' };
      this.addSp(buffs.technique_sp || 3);
      details.sp_after = this.skillPoints;
      this.gainEnergy(actor, buffs.technique_energy || 20, false);
      details.energy = Math.round(actor.energy * 10) / 10;
      this.pushLog({
        globalAv: 0, cycle: 0, character: 'Sparkle', action: 'technique',
        sp: this.skillPoints, nextAv: this.nextAvOf('Sparkle'), details,
      });
    }

    // Sunday: The Glorious Mysteries — first ally-target ability grants +50% DMG for 2 turns.
    if (this.characters.Sunday && this.configs.Sunday.technique_used) {
      this.pushLog({
        globalAv: 0, cycle: 0, character: 'Sunday', action: 'technique',
        sp: this.skillPoints, nextAv: this.nextAvOf('Sunday'),
        details: { technique: 'the_glorious_mysteries', note: 'first ally-target ability: +50% DMG (2t)' },
      });
    }

    // Himeko • Nova: uses Skill 1 time at battle start (no damage, no SP cost).
    if (this.characters.HimekoNova && this.configs.HimekoNova.technique_used) {
      const actor = this.characters.HimekoNova;
      const data = this.configs.HimekoNova;
      const details = { technique: 'upraise_the_vanward_cresset', note: 'Skill at battle start (no damage / no SP cost)' };
      this.himekoApplySkill(actor, details);
      const gained = this.gainEnergy(actor, data.abilities.skill.energy_gain || 30, false);
      details.himeko_technique_energy = Math.round(gained * 10) / 10;
      details.energy = Math.round(actor.energy * 10) / 10;
      this.himekoAnnotateDetails(details, actor, 'technique');
      this.pushLog({
        globalAv: 0, cycle: 0, character: 'HimekoNova', action: 'technique',
        sp: this.skillPoints, nextAv: this.nextAvOf('HimekoNova'), details,
      });
      this.himekoResolveProtocolTriggers();
    }

    // Robin • Summeretto: We Are the Melody — +20% AV (self), +6 Vibes, +30% ally DMG (2t).
    if (this.characters.Robin && this.configs.Robin.technique_used) {
      this.applyRobinTechniqueStartEffects();
    }
  }

  run() {
    this.applyHyacineSpdBuff();
    this.applyAventurineStartBuffs();
    this.applyHuohuoStartEffects();
    this.applyWeltStartEffects();
    this.applyDhptStartEffects();
    this.applySparkleStartEffects();
    this.applySundayStartEffects();
    this.applyHimekoStartEffects();
    if (this.characters.Robin && typeof this.applyRobinStartEffects === 'function') {
      this.applyRobinStartEffects();
    }
    this.refreshGearSpdBuffs();
    for (const name of this.characterOrder) {
      this.triggerGearHook('onBattleStart', this.characters[name]);
    }
    this.applyTechniqueStartEffects();
    this.checkUltimates();
    while (this.globalAv < MAX_AV) {
      const actorName=this.getNextActor();
      if (!actorName) break;
      let next;
      if (actorName === '__COUNTDOWN__') {
        const avToNext = Math.max(0, (BASE_ACTION_POINTS - this.countdownActionPoints) / this.countdownSpd);
        next = this.globalAv + avToNext;
      } else if (actorName === '__AHA_INSTANT__') {
        const avToNext = Math.max(0, (BASE_ACTION_POINTS - this.ahaInstantActionPoints) / this.ahaInstantSpd);
        next = this.globalAv + avToNext;
      } else if (actorName === '__SOULDRAGON__') {
        const avToNext = Math.max(0, (BASE_ACTION_POINTS - this.souldragonActionPoints) / this.souldragonSpd);
        next = this.globalAv + avToNext;
      } else if (actorName === '__SONGBIRDS__') {
        const avToNext = Math.max(0, (BASE_ACTION_POINTS - this.songbirdsActionPoints) / this.songbirdsSpd);
        next = this.globalAv + avToNext;
      } else if (actorName === '__ROBIN_FEVER__') {
        const avToNext = Math.max(0, (BASE_ACTION_POINTS - this.robinCountdownActionPoints) / this.robinCountdownSpd);
        next = this.globalAv + avToNext;
      } else if (actorName === '__ENEMY__') {
        const avToNext = Math.max(0, (BASE_ACTION_POINTS - this.enemyActionPoints) / this.enemySpd);
        next = this.globalAv + avToNext;
      } else {
        const actor=this.characters[actorName];
        next = this.globalAv + (BASE_ACTION_POINTS - actor.actionPoints) / actor.spd;
      }
      if (next > MAX_AV) break;
      this.advanceTime(next);
      // New turn of any target: reset per-turn Robin Vibes/Groove/E2 flags.
      if (this.configs.Robin) {
        this.robinTurnContext = true;
        this.robinFirstVibesThisTurn = false;
        this.robinHealShieldVibesUsedThisTurn = false;
        this.robinE2TriggeredThisTurn = false;
      }
      if (actorName === '__COUNTDOWN__') {
        this.processCountdownTurn(this.cycleAt(this.globalAv));
      } else if (actorName === '__AHA_INSTANT__') {
        this.processAhaInstantTurn(this.cycleAt(this.globalAv));
        if (this.configs.Robin) {
          this.checkUltimates();
          this.flushFollowupQueue();
          this.flushExQueue();
        }
      } else if (actorName === '__SOULDRAGON__') {
        this.processSouldragonTurn(this.cycleAt(this.globalAv));
        if (this.configs.Robin) {
          this.checkUltimates();
          this.flushFollowupQueue();
          this.flushExQueue();
        }
      } else if (actorName === '__SONGBIRDS__') {
        this.processSongbirdsTurn(this.cycleAt(this.globalAv));
        if (this.configs.Robin) {
          this.checkUltimates();
          this.flushFollowupQueue();
          this.flushExQueue();
        }
      } else if (actorName === '__ROBIN_FEVER__') {
        this.processRobinFeverCountdownTurn(this.cycleAt(this.globalAv));
        if (this.configs.Robin) {
          this.checkUltimates();
          this.flushFollowupQueue();
          this.flushExQueue();
        }
      } else if (actorName === '__ENEMY__') {
        this.processEnemyTurn(this.cycleAt(this.globalAv));
      } else {
        this.processTurn(this.characters[actorName]);
      }
      if (this.configs.Robin) this.robinTurnContext = false;
    }
  }

  // Opponent turn flag: the enemy never attacks, deals damage or changes SP.
  // It resets its action points, logs a turn marker and ticks down the debuffs
  // applied to it (HSR rule: statuses on the active unit decrement when its turn ends).
  processEnemyTurn(cycle) {
    const av = Math.round(this.globalAv * 10) / 10;
    this.enemyActionPoints = 0;
    this.enemyTurnCount += 1;
    const delayedPct = this.enemyDelaySinceLastTurnPct;
    this.enemyDelaySinceLastTurnPct = 0;
    const expired = this.tickEnemyDebuffs();
    const remaining = this.enemyDebuffsRemaining();
    this.pushLog({
      globalAv: av,
      cycle,
      character: 'Enemy',
      action: 'enemy_turn',
      sp: this.skillPoints,
      nextAv: Math.round((this.globalAv + BASE_ACTION_POINTS / this.enemySpd) * 10) / 10,
      details: {
        event: 'enemy_turn',
        enemy_spd: Math.round(this.enemySpd * 10) / 10,
        enemy_base_spd: Math.round(this.enemyBaseSpd * 10) / 10,
        spd_mult: enemySpdLevelMultiplier(this.enemyLevel),
        delayed_pct: delayedPct || undefined,
        debuffs_expired: expired.length ? expired : undefined,
        debuffs_remaining: Object.keys(remaining).length ? remaining : undefined,
      },
    });
    this.resetDebuffBudget();
  }

  // Ticks every timed debuff on the enemy at the end of its turn.
  // Weightless' 8-per-turn action-delay counter also resets here.
  tickEnemyDebuffs() {
    const expired = [];
    this.weltWeightlessDelaysThisTurn = 0;
    if (this.enemyDmgTakenDebuffTurnsLeft > 0) {
      this.enemyDmgTakenDebuffTurnsLeft--;
      if (this.enemyDmgTakenDebuffTurnsLeft <= 0) {
        this.enemyDmgTakenDebuffTurnsLeft = 0;
        this.enemyDmgTakenDebuff = 0;
        expired.push('Hyacine LC DMG Taken');
      }
    }
    let spdChanged = false;
    if (this.weltSlowActive) {
      this.weltSlowTurnsLeft--;
      if (this.weltSlowTurnsLeft <= 0) {
        this.weltSlowActive = false;
        this.weltSlowTurnsLeft = 0;
        spdChanged = true;
        expired.push('Slow');
      }
    }
    if (this.weltImprisonActive) {
      this.weltImprisonTurnsLeft--;
      if (this.weltImprisonTurnsLeft <= 0) {
        this.weltImprisonActive = false;
        this.weltImprisonTurnsLeft = 0;
        spdChanged = true;
        expired.push('Imprison');
      }
    }
    if (this.weltWeightlessActive) {
      this.weltWeightlessTurnsLeft--;
      if (this.weltWeightlessTurnsLeft <= 0) {
        this.weltWeightlessActive = false;
        this.weltWeightlessTurnsLeft = 0;
        spdChanged = true;
        expired.push('Weightless');
      }
    }
    if (this.weltEnsnareActive) {
      this.weltEnsnareTurnsLeft--;
      if (this.weltEnsnareTurnsLeft <= 0) {
        this.weltEnsnareActive = false;
        this.weltEnsnareTurnsLeft = 0;
        expired.push('Ensnare');
      }
    }
    if (this.bladeBalefireBindActive) {
      this.bladeBalefireBindTurnsLeft--;
      if (this.bladeBalefireBindTurnsLeft <= 0) {
        this.bladeBalefireBindActive = false;
        this.bladeBalefireBindTurnsLeft = 0;
        expired.push('Balefire Bind');
      }
    }
    if (this.huohuoHorrorStruckActive) {
      this.huohuoHorrorStruckTurnsLeft--;
      if (this.huohuoHorrorStruckTurnsLeft <= 0) {
        this.huohuoHorrorStruckActive = false;
        this.huohuoHorrorStruckTurnsLeft = 0;
        expired.push('Horror-Struck (-25% ATK)');
      }
    }
    if (spdChanged) this.recomputeEnemySpd();
    return expired;
  }

  enemyDebuffsRemaining() {
    const out = {};
    if (this.enemyDmgTakenDebuffTurnsLeft > 0) out['Hyacine LC'] = this.enemyDmgTakenDebuffTurnsLeft;
    if (this.weltSlowActive) out['Slow'] = this.weltSlowTurnsLeft;
    if (this.weltImprisonActive) out['Imprison'] = this.weltImprisonTurnsLeft;
    if (this.weltWeightlessActive) out['Weightless'] = this.weltWeightlessTurnsLeft;
    if (this.weltEnsnareActive) out['Ensnare'] = this.weltEnsnareTurnsLeft;
    if (this.bladeBalefireBindActive) out['Balefire Bind'] = this.bladeBalefireBindTurnsLeft;
    if (this.huohuoHorrorStruckActive) out['Horror-Struck'] = this.huohuoHorrorStruckTurnsLeft;
    return out;
  }

  processTurn(actor) {
    const cycle=this.cycleAt(this.globalAv);
    const isHimekoExtraTurn = !!actor.himekoExtraTurn;

    if (this.turnAvs[actor.name]) {
      this.turnAvs[actor.name].push(Math.round(this.globalAv*10)/10);
    }

    this.sparkleSpSpentThisTurn = 0;
    if (this.sparklePresent) this.sparkleOnTurnStart(actor);
    if (this.sundayPresent) this.sundayOnTurnStart(actor);
    this.sacerdosOnTurnStart(actor);

    // Robin • Summeretto Special Guest: duration -1 at the start of the holder's turn;
    // remains active during the turn it reaches 0 and expires at the end of that turn.
    if (this.configs.Robin && this.robinSpecialGuestTarget === actor.name && this.robinSpecialGuestTurnsLeft > 0) {
      this.robinSpecialGuestTurnsLeft--;
      if (this.robinSpecialGuestTurnsLeft <= 0) actor._robinSpecialGuestExpire = true;
    }
    if (this.configs.Robin && typeof this.robinOnTurnStart === 'function') this.robinOnTurnStart(actor);

    if (actor.name==='Acheron') {
      actor.acheronFollowupUsedThisTurn = false;
      if (this.acheronThunderCoreTurnsLeft > 0) {
        this.acheronThunderCoreTurnsLeft--;
        if (this.acheronThunderCoreTurnsLeft <= 0) this.acheronThunderCoreStacks = 0;
      }
      if (this.acheronE2Enabled) {
        // E2: turn start +1 Slashed Dream and +1 Crimson Knot on the enemy with the most stacks.
        const e2Details = { e2_turn_start: true };
        const gainSd = this.configs.Acheron.e2_slashed_dream_gain ?? 1;
        const gainCk = this.configs.Acheron.e2_crimson_knot_gain ?? 1;
        this.gainSlashedDream(actor, gainSd, e2Details, 'e2_turn');
        actor.stacks.crimson_knot = Math.min((actor.stacks.crimson_knot || 0) + gainCk, 9);
        e2Details.ck_e2_turn = actor.stacks.crimson_knot;
        actor.pendingTurnStartDetails = e2Details;
        this.checkUltimates();
      }
    }

    if (actor.name==='HimekoNova' && this.himekoIsPresent()) this.himekoOnTurnStart(actor);

    this.triggerGearHook('onTurnStart', actor);

    if (actor.name==='Hyacine') {
      if (this.afterRain && this.afterRainTurnsLeft > 0) {
        this.afterRainTurnsLeft--;
        if (this.afterRainTurnsLeft <= 0) {
          this.afterRain = false;
          this.removeE1HpBuff();
        }
      }
      if (this.teamHpBuffTurnsLeft > 0) {
        this.teamHpBuffTurnsLeft--;
        if (this.teamHpBuffTurnsLeft <= 0) this.removeTeamHpBuff();
      }
      if (this.hyacineTechniqueBuffTurnsLeft > 0) {
        this.hyacineTechniqueBuffTurnsLeft--;
        if (this.hyacineTechniqueBuffTurnsLeft <= 0) this.removeHyacineTechniqueBuff();
      }
      if (this.icaTalentTurnsLeft > 0) {
        this.icaTalentTurnsLeft--;
        if (this.icaTalentTurnsLeft <= 0) this.icaTalentStacks = 0;
      }
    }

    if (actor.name==='AventurineWaveflair') {
      if (this.aventurineSpdBuffTurnsLeft > 0) {
        this.aventurineSpdBuffTurnsLeft--;
        if (this.aventurineSpdBuffTurnsLeft <= 0 && this.aventurineSpdBuffActive) {
          this.aventurineSpdBuffActive = false;
          this.recomputeActorSpd(actor);
        }
      }
      if (this.aventurineA6CdTurnsLeft > 0) {
        this.aventurineA6CdTurnsLeft--;
      }
    }

    // Huohuo: Divine Provision duration ticks at the start of HER turn only.
    if (actor.name==='Huohuo' && this.huohuoDpActive && this.huohuoDpTurnsLeft > 0) {
      this.huohuoDpTurnsLeft--;
      if (this.huohuoDpTurnsLeft <= 0) {
        this.huohuoDpActive = false;
        this.updateHuohuoE1Spd();
      }
    }

    // Dan Heng • Permansor Terrae E1 RES PEN ticks at the start of the Bondmate's turn.
    if (this.dhptPresent && actor.name === this.dhptBondmate && this.dhptE1TurnsLeft > 0) {
      this.dhptE1TurnsLeft--;
    }

    // Temporary ATK%/DMG% buffs tick at the start of the target's turn.
    this.tickTempBuffs(actor);

    // Huohuo Talent: at the start of an ally's turn (incl. herself), heal if Divine Provision is up.
    if (this.characters.Huohuo) this.huohuoTurnStartTrigger(actor);

    const action=this.decideAction(actor);
    this.resetDebuffBudget();
    const logEntry=this.executeAction(actor, action, cycle);
    actor.actionPoints=0;
    actor.actionCount+=1;
    if (cycle in actor.actionsByCycle) actor.actionsByCycle[cycle]+=1;
    if (this.globalAv<=300) actor.actionsUnder300+=1;
    logEntry.nextAv=this.nextAvOf(actor.name);
    // Himeko • Nova A4 / E2: an ally that used Assist Skill takes an immediate extra turn.
    if (actor.himekoPendingExtraTurn) {
      actor.himekoPendingExtraTurn = false;
      actor.himekoExtraTurn = true;
      this.advance(actor, 100);
    }
    // E6: charge trigger becomes available again after any target's turn ends.
    this.bladeE6TriggeredThisTurn = false;
    // Himeko • Nova: free Assists from Companion Protocol thresholds fire as soon
    // as the action that reached them has resolved, before the Ultimate check.
    if (this.himekoState) this.himekoResolveProtocolTriggers();
    this.checkUltimates();
    this.flushFollowupQueue();
    this.flushExQueue();
    // Sparkle buff durations tick at the end of the affected unit's turn; SP bank refills.
    if (this.sparklePresent) this.sparkleOnTurnEnd(actor);
    if (this.sundayPresent) this.sundayOnTurnEnd(actor);
    this.sacerdosOnTurnEnd(actor);
    if (this.configs.Robin && typeof this.robinOnTurnEnd === 'function') this.robinOnTurnEnd(actor);
    // Clear Special Guest after the holder's last active turn (unless recast this turn).
    if (actor._robinSpecialGuestExpire) {
      actor._robinSpecialGuestExpire = false;
      if (this.robinSpecialGuestTarget === actor.name && this.robinSpecialGuestTurnsLeft <= 0) {
        this.robinSpecialGuestTarget = null;
        this.robinSpecialGuestTurnsLeft = 0;
      }
    }
    // Clear the extra-turn marker only after the extra turn itself has ended.
    if (isHimekoExtraTurn) actor.himekoExtraTurn = false;
  }

  decideAction(actor) {
    if (actor.name==='HimekoNova') {
      if (actor.himekoExtraTurn) return 'basic';
      if (this.himekoState && this.himekoState.semaphoreTurns > 0) return 'assist';
      if (this.skillPoints >= 1) return 'skill';
      return 'basic';
    }
    // Himeko • Nova Assist pool: Trailblaze Companions use it whenever a use is
    // available; at E2 any ally does (non-Companions then get the extra turn too).
    if (this.himekoState && !actor.himekoExtraTurn && this.himekoState.assistUses > 0 &&
        (this.himekoState.e2 || TRAILBLAZE_COMPANIONS.includes(actor.name))) {
      return 'assist';
    }
    if (actor.name==='Sparkle') {
      // Skill whenever SP is available or A4 free Skill is armed; Basic only at 0 SP.
      if (this.skillPoints >= 1 || this.sparkleFreeSkill) return 'skill';
      return 'basic';
    }
    if (actor.name==='MortenaxBlade') {
      // Official kit: Skill costs 0 SP and is only usable inside Infinite Fury Zone.
      return this.zoneActive ? 'skill' : 'basic';
    }
    if (actor.name==='Huohuo') {
      // SP-positive rotation: Skill > Basic > Basic (Skill every 3rd turn).
      const idx = actor.huohuoRotIdx || 0;
      if (idx % 3 === 0 && this.skillPoints >= 1) return 'skill';
      return 'basic';
    }
    // Any SP-consuming Skill requires at least 1 SP.
    if (this.skillPoints >= 1) return 'skill';
    return 'basic';
  }

  computeDefResVuln(actorName, opts, trace) {
    opts = opts || {};
    let defRed = 0;
    if (this.ashveilBaitActive) {
      defRed += this.ashveilBaitDefShred;
      if (trace) trace.defRedSources.push(['Ashveil · Bait', this.ashveilBaitDefShred * 100]);
    }
    if (this.bladeBalefireBindActive) {
      defRed += this.bladeBalefireDefShred;
      if (trace) trace.defRedSources.push(['MortenaxBlade · Balefire Bind', this.bladeBalefireDefShred * 100]);
    }
    if (this.weltWeightlessActive) {
      const p = (this.configs.Welt?.weightless_def_shred_pct || 40) / 100;
      defRed += p;
      if (trace) trace.defRedSources.push(['Welt · Weightless', p * 100]);
    }
    if (this.weltEnsnareActive) {
      const p = (this.configs.Welt?.lc_ensnare_def_shred_pct || 0) / 100;
      defRed += p;
      if (trace) trace.defRedSources.push(['Pearls of Sweat · Ensnare', p * 100]);
    }
    if (this.dhptPresent && this.dhptEidolon >= 6 && actorName === this.dhptBondmate) {
      const p = (this.configs.DanHengPermansorTerrae?.dhpt_buffs?.e6_bondmate_def_ignore_pct || 0) / 100;
      defRed += p;
      if (trace && p) trace.defRedSources.push(['Dan Heng • Permansor Terrae · E6', p * 100]);
    }
    if (this.sparklePresent && this.sparkleE2Enabled && this.sparkleFigmentStacks > 0) {
      const per = (this.configs.Sparkle?.sparkle_buffs?.e2_def_shred_per_stack_pct || 10) / 100;
      const p = Math.min(this.sparkleFigmentStacks * per, 0.30);
      defRed += p;
      if (trace && p) trace.defRedSources.push([`Sparkle · E2 (${this.sparkleFigmentStacks} Figment)`, p * 100]);
    }
    const relic = this.getRelic(actorName);
    if (relic && typeof relic.getDefIgnore === 'function') {
      const pct = relic.getDefIgnore(this, actorName, opts);
      defRed += pct / 100;
      if (trace && pct) trace.defRedSources.push([relic.name, pct]);
    }
    const ornament = this.getOrnament(actorName);
    if (ornament && typeof ornament.getDefIgnore === 'function') {
      const pct = ornament.getDefIgnore(this, actorName, opts);
      defRed += pct / 100;
      if (trace && pct) trace.defRedSources.push([ornament.name, pct]);
    }
    // Himeko • Nova LC "A Star That Lights the Night": wearer ignores 32-48% DEF when dealing DMG.
    if (actorName === 'HimekoNova') {
      const lcIgnore = this.configs.HimekoNova?.lc_def_ignore_pct || 0;
      if (lcIgnore > 0) {
        defRed += lcIgnore / 100;
        if (trace) trace.defRedSources.push(['A Star That Lights the Night (DEF ignore)', lcIgnore]);
      }
    }
    // Sunday E1: Skill target ignores 16% DEF (their summon ignores 40%).
    if (this.sundayPresent) {
      const sunDef = this.sundayDefIgnore(actorName, opts);
      if (sunDef.pct > 0) {
        defRed += sunDef.pct / 100;
        if (trace) trace.defRedSources.push([sunDef.label, sunDef.pct]);
      }
    }
    // Robin • Summeretto: Fever Zone — allies ignore (15% + Vibes × 0.5%; 16% base at E3) DEF.
    if (this.robinFeverActive && this.configs.Robin) {
      const pct = (typeof this.robinZoneDefIgnorePct === 'function')
        ? this.robinZoneDefIgnorePct()
        : ((this.configs.Robin.robin_buffs?.fever_zone_def_ignore_pct ?? 15)
          + this.robinVibes * (this.configs.Robin.robin_buffs?.fever_zone_def_ignore_per_vibes_pct ?? 0.5));
      defRed += pct / 100;
      if (trace) trace.defRedSources.push([`Robin • Summeretto · Zone (Vibes ${this.robinVibes})`, pct]);
    }
    // To Evernight's Stars (LC · Noctis): all ally memosprites ignore X% DEF.
    if (this.configs.Robin && this.robinLcNoctisActive && (this.configs.Robin.lc_noctis_def_ignore_pct || 0) > 0) {
      const isMemoDmg = actorName === 'Ica' || actorName === 'Songbirds' || !!opts.sundaySummonOf;
      if (isMemoDmg) {
        const pct = this.configs.Robin.lc_noctis_def_ignore_pct;
        defRed += pct / 100;
        if (trace) trace.defRedSources.push(["To Evernight's Stars · Noctis (LC)", pct]);
      }
    }
    defRed = Math.min(defRed, 1.0);
    const defMul = this.defMultiplier(defRed);

    let res = this.enemyRes;
    if (this.zoneActive && this.bladeE1Enabled) {
      res -= this.bladeZoneResShred;
      if (trace) trace.resSources.push(['MortenaxBlade · E1 Zone', -this.bladeZoneResShred * 100]);
    }
    if (this.ashveilBaitActive && this.ashveilE6Enabled) {
      const p = (this.configs.Ashveil?.e6_res_shred_pct || 20) / 100;
      res -= p;
      if (trace) trace.resSources.push(['Ashveil · E6 (Bait active)', -p * 100]);
    }
    if (this.weltWeightlessActive && this.weltEidolon >= 4) {
      const p = (this.configs.Welt?.e4_res_shred_pct || 30) / 100;
      res -= p;
      if (trace) trace.resSources.push(['Welt · E4 Weightless', -p * 100]);
    }
    if (this.acheronUltResShredActive) {
      const p = (this.configs.Acheron?.ult_res_shred || 20) / 100;
      res -= p;
      if (trace) trace.resSources.push(['Acheron · Ult RES Shred', -p * 100]);
    }
    if (actorName === 'Acheron' && this.acheronE6Enabled && opts.isUltDmg) {
      const p = (this.configs.Acheron?.e6_ult_res_pen_pct || 20) / 100;
      res -= p;
      if (trace) trace.resSources.push(['Acheron · E6 Ult RES Pen', -p * 100]);
    }
    // Himeko • Nova Talent: 20% All-Type RES PEN (self). E4: also 20% for all allies and +10% extra for Himeko.
    // E6: +20% Fire RES PEN for Himeko (all of her damage is Fire).
    if (this.himekoIsPresent()) {
      const hs = this.himekoState;
      const hb = this.configs.HimekoNova.himeko_buffs || {};
      const basePen = hb.talent_res_pen_pct ?? 20;
      if (actorName === 'HimekoNova') {
        let selfPen = basePen;
        let label = 'Himeko • Nova · Talent RES PEN';
        if (hs.e4) { selfPen += hb.e4_self_extra_res_pen_pct ?? 10; label += ' + E4'; }
        if (hs.e6) { selfPen += hb.e6_fire_res_pen_pct ?? 20; label += ' + E6 Fire'; }
        res -= selfPen / 100;
        if (trace) trace.resSources.push([label, -selfPen]);
      } else if (hs.e4) {
        res -= basePen / 100;
        if (trace) trace.resSources.push(['Himeko • Nova · E4 team RES PEN', -basePen]);
      }
    }
    if (this.dhptPresent && this.dhptEidolon >= 1 && this.dhptE1TurnsLeft > 0
        && actorName === this.dhptBondmate) {
      const p = (this.configs.DanHengPermansorTerrae?.dhpt_buffs?.e1_bondmate_res_pen_pct || 0) / 100;
      res -= p;
      if (trace && p) trace.resSources.push(['Dan Heng • Permansor Terrae · E1', -p * 100]);
    }
    // Sparkle A6 Nocturne: holder of Dreamdiver's CRIT DMG buff gains +10% All-Type RES PEN.
    if (this.sparklePresent) {
      const allyActor = this.characters[actorName];
      if (allyActor && allyActor.sparkleCd && allyActor.sparkleCd.turnsLeft > 0) {
        const p = (this.configs.Sparkle?.sparkle_buffs?.a6_res_pen_pct || 10) / 100;
        res -= p;
        if (trace && p) trace.resSources.push(['Sparkle · A6 Nocturne (Dreamdiver holder)', -p * 100]);
      }
    }
    // Robin • Summeretto E2: Ally targets' All-Type RES PEN +18%.
    if (this.configs.Robin && typeof this.robinHasEidolon === 'function' && this.robinHasEidolon(2)) {
      const pct = this.configs.Robin.robin_buffs?.e2_res_pen_pct ?? 18;
      res -= pct / 100;
      if (trace) trace.resSources.push(['Robin • Summeretto · E2 All-Type RES PEN', -pct]);
    }
    const resMul = this.resMultiplier(res);

    let vuln = 0;
    if (this.enemyDmgTakenDebuff) {
      vuln += this.enemyDmgTakenDebuff;
      if (trace) trace.vulnSources.push(['Hyacine · LC DMG Taken', this.enemyDmgTakenDebuff * 100]);
    }
    if (this.bladeBalefireBindActive) {
      vuln += this.bladeBalefireVuln;
      if (trace) trace.vulnSources.push(['MortenaxBlade · Balefire Bind', this.bladeBalefireVuln * 100]);
    }
    if (this.ashveilE1Enabled && this.ashveilE1Vuln > 0) {
      vuln += this.ashveilE1Vuln;
      const label = this.ashveilE1LowHp ? 'Ashveil · E1 (enemy <= 50% HP)' : 'Ashveil · E1';
      if (trace) trace.vulnSources.push([label, this.ashveilE1Vuln * 100]);
    }
    if (this.acheronE4Enabled && opts.isUltDmg) {
      const p = (this.configs.Acheron?.e4_ult_vuln_pct || 8) / 100;
      vuln += p;
      if (trace) trace.vulnSources.push(['Acheron · E4 Ult Vulnerability', p * 100]);
    }
    if (this.dhptPresent && this.dhptEidolon >= 6 && this.dhptBondmate) {
      const p = (this.configs.DanHengPermansorTerrae?.dhpt_buffs?.e6_enemy_dmg_taken_pct || 0) / 100;
      vuln += p;
      if (trace && p) trace.vulnSources.push(['Dan Heng • Permansor Terrae · E6', p * 100]);
    }
    // Sparkle Talent Figment: +4% DMG taken per stack (+6% more per stack if attacker has Cipher).
    if (this.sparklePresent && this.sparkleFigmentStacks > 0) {
      const sb = this.configs.Sparkle?.sparkle_buffs || {};
      const allyActor = this.characters[actorName];
      const hasCipher = !!(allyActor && allyActor.sparkleCipherTurnsLeft > 0);
      const per = (sb.figment_per_stack_pct || 4) + (hasCipher ? (sb.cipher_bonus_per_stack_pct || 6) : 0);
      const p = this.sparkleFigmentStacks * per / 100;
      vuln += p;
      if (trace) trace.vulnSources.push([`Sparkle · Figment ×${this.sparkleFigmentStacks}${hasCipher ? ' (Cipher)' : ''}`, p * 100]);
    }
    // Robin • Summeretto: Summer Songbirds on field — enemies take +8/12/16% DMG
    // by member count (Bessie/Drummie/Paddie). Applies to all DMG types except True DMG.
    if (this.characters.Robin && this.songbirdsSummoned && !opts.isTrueDmg) {
      const rb = this.configs.Robin.robin_buffs || {};
      const table = this.robinHasEidolon(3)
        ? (Array.isArray(rb.fever_vuln_members_lvl7_pct) ? rb.fever_vuln_members_lvl7_pct : [8.8, 13.2, 17.6])
        : (Array.isArray(rb.fever_vuln_members_pct) ? rb.fever_vuln_members_pct : [8, 12, 16]);
      const idx = Math.min(Math.max((this.songbirdsMembers || 1) - 1, 0), table.length - 1);
      const p = (table[idx] ?? 0) / 100;
      if (p > 0) {
        vuln += p;
        if (trace) trace.vulnSources.push([`Robin • Summeretto · Songbirds (${this.songbirdsMembers || 1}/3)`, p * 100]);
      }
    }
    const vulnMul = 1 + vuln;

    if (trace) {
      trace.defRed = defRed; trace.defMul = defMul;
      trace.res = res; trace.resMul = resMul;
      trace.vuln = vuln; trace.vulnMul = vulnMul;
    }
    return { defMul, resMul, vulnMul };
  }

  defMultiplier(defRed) {
    const attacker = 200 + 80 * 10;
    const defender = (200 + this.enemyLevel * 10) * (1 - defRed);
    return attacker / (attacker + defender);
  }

  resMultiplier(res) { return 1 - res; }

  hasSlowedOrDefReducedEnemy() {
    // Boundless Choreo: enemy must be Slowed or have reduced DEF.
    // Sim sources of enemy DEF reduction: Ashveil Bait, Mortenax Blade Balefire Bind,
    // Welt Weightless (-40% DEF) and Pearls of Sweat Ensnare (-15% DEF); Welt's Skill Slow.
    return (this.ashveilBaitActive && this.ashveilBaitDefShred > 0)
      || (this.bladeBalefireBindActive && this.bladeBalefireDefShred > 0)
      || this.weltSlowActive
      || this.weltWeightlessActive
      || this.weltEnsnareActive
      || (this.sparklePresent && this.sparkleE2Enabled && this.sparkleFigmentStacks > 0);
  }

  critExpected(cr, cd) {
    const crCapped = Math.min(Math.max(cr, 0), 100);
    return 1 + (crCapped / 100) * (cd / 100);
  }

  computeSharedCrit(actorName, opts, trace) {
    const data = this.configs[actorName];
    let cd = data.cd || 0;
    let cr = data.cr || 0;
    if (trace) {
      if (cr) trace.crSources.push(['Out-of-combat CR', cr]);
      if (cd) trace.cdSources.push(['Out-of-combat CD', cd]);
    }

    // Unconditional LC stats (cd_bonus, cr_bonus, spd_pct) are already reflected on the
    // out-of-combat character menu, so they are NOT added again in combat calculations.
    if (opts.cdBonus) {
      cd += opts.cdBonus;
      if (trace) trace.cdSources.push(['Hit / LC CD bonus', opts.cdBonus]);
    }
    if (this.tameStacks > 0) {
      const val = this.tameStacks * (this.configs.Ashveil?.lc_tame_cd_per_stack || 0);
      cd += val;
      if (trace) trace.cdSources.push([`Ashveil · Tame (${this.tameStacks})`, val]);
    }
    if (this.hasAnyWarriorGoddessActive()) {
      cd += 15;
      if (trace) trace.cdSources.push(['Warrior Goddess 4pc (team)', 15]);
    }
    if (this.dhptPresent && this.configs.DanHengPermansorTerrae?.relic === 'SelfEnshrouded4pc') {
      cd += 15;
      if (trace) trace.cdSources.push(['Self-Enshrouded Recluse 4pc (team)', 15]);
    }

    const relic = this.getRelic(actorName);
    if (relic && typeof relic.getCritRate === 'function') {
      const val = relic.getCritRate(this, actorName, opts);
      cr += val;
      if (trace && val) trace.crSources.push([relic.name, val]);
    }
    if (relic && typeof relic.getCritDmg === 'function') {
      const val = relic.getCritDmg(this, actorName, opts);
      cd += val;
      if (trace && val) trace.cdSources.push([relic.name, val]);
    }
    const ornament = this.getOrnament(actorName);
    if (ornament && typeof ornament.getCritRate === 'function') {
      const val = ornament.getCritRate(this, actorName, opts);
      cr += val;
      if (trace && val) trace.crSources.push([ornament.name, val]);
    }
    if (ornament && typeof ornament.getCritDmg === 'function') {
      const val = ornament.getCritDmg(this, actorName, opts);
      cd += val;
      if (trace && val) trace.cdSources.push([ornament.name, val]);
    }

    // Himeko • Nova: Talent self CD +80%; Companion Protocol: Decimation +100% CD
    // to all allies and +100% more CD for Skill DMG (Assist counts as Skill).
    if (this.himekoIsPresent()) {
      const hs = this.himekoState;
      const hb = this.configs.HimekoNova.himeko_buffs || {};
      if (actorName === 'HimekoNova') {
        const tcd = hb.talent_cd_pct ?? 80;
        cd += tcd;
        if (trace) trace.cdSources.push(['Himeko • Nova · Talent', tcd]);
      }
      if (hs.protocol === 'decimation') {
        const dcd = hb.decimation_ally_cd_pct ?? 100;
        cd += dcd;
        if (trace) trace.cdSources.push(['Companion Protocol: Decimation (all allies)', dcd]);
        if (opts && opts.isSkillDmg) {
          const scd = hb.decimation_skill_cd_pct ?? 100;
          cd += scd;
          if (trace) trace.cdSources.push(['Companion Protocol: Decimation (Skill DMG)', scd]);
        }
      }
    }

    // Sacerdos' Relived Ordeal 4pc (any wearer): +18% CD per stack on the buffed ally
    // (and their summon; opts.sundaySummonOf carries the owner for summon damage).
    const sacOwner = (opts.sundaySummonOf && opts.sundaySummonOf !== actorName) ? opts.sundaySummonOf : actorName;
    const sacState = this.characters[sacOwner]?.sacerdos;
    if (sacState && sacState.turns > 0 && sacState.stacks > 0) {
      const val = sacState.stacks * SACERDOS_CD_PER_STACK_PCT;
      cd += val;
      if (trace) trace.cdSources.push([`Sacerdos' Relived Ordeal 4pc ×${sacState.stacks}${sacOwner !== actorName ? ` (${sacOwner})` : ''}`, val]);
    }

    if (this.ashveilA6Active && this.configs.Ashveil) {
      const teamCd = this.configs.Ashveil.a6_team_cd || 0;
      cd += teamCd;
      if (trace && teamCd) trace.cdSources.push(['Ashveil · A6 (team)', teamCd]);
      if (opts.isFollowup) {
        const fuaCd = this.configs.Ashveil.a6_followup_cd || 0;
        cd += fuaCd;
        if (trace && fuaCd) trace.cdSources.push(['Ashveil · A6 (FUA)', fuaCd]);
      }
    }

    if (this.aventurinePresent) {
      const avData = this.configs.AventurineWaveflair;
      if (actorName === 'AventurineWaveflair') {
        const selfCd = avData.a6_self_cd || 0;
        cd += selfCd;
        if (trace && selfCd) trace.cdSources.push(['Aventurine · A6 (self)', selfCd]);
      }
      // Official A6: +48% CD to ALL allies for 3 turns.
      if (this.aventurineA6CdTurnsLeft > 0) {
        const teamCd = avData.a6_team_cd || 0;
        cd += teamCd;
        if (trace && teamCd) trace.cdSources.push([`Aventurine · A6 (team, ${this.aventurineA6CdTurnsLeft}t)`, teamCd]);
      }
    }

    // Sparkle Dreamdiver: CRIT DMG buff snapshotted from Sparkle's CD at cast time.
    if (this.sparklePresent) {
      const cdTarget = this.characters[actorName];
      if (cdTarget && cdTarget.sparkleCd && cdTarget.sparkleCd.turnsLeft > 0) {
        const val = cdTarget.sparkleCd.value;
        cd += val;
        if (trace) trace.cdSources.push([`Sparkle · Dreamdiver (${cdTarget.sparkleCd.turnsLeft}t)`, val]);
      }
    }

    if (actorName === 'MortenaxBlade' && this.zoneActive) {
      const zCr = data.infinite_fury_cr || 20;
      const zCd = data.infinite_fury_cd || 60;
      cr += zCr;
      cd += zCd;
      if (trace) { trace.crSources.push(['MortenaxBlade · Infinite Fury Zone', zCr]); trace.cdSources.push(['MortenaxBlade · Infinite Fury Zone', zCd]); }
    }
    // Per-character temporary CRIT DMG buffs (e.g. Robin • Summeretto A2).
    const cdActor = this.characters[actorName];
    if (cdActor && cdActor.cdBuffs && cdActor.cdBuffs.length) {
      for (const b of cdActor.cdBuffs) {
        cd += b.pct;
        if (trace) trace.cdSources.push([b.label || b.id, b.pct]);
      }
    }
    // Robin • Summeretto A6 "Rebuilt Harmony": +50% CR for Robin and Songbirds.
    if (this.configs.Robin && (actorName === 'Robin' || actorName === 'Songbirds')) {
      const a6Cr = this.configs.Robin.robin_buffs?.a6_cr_pct ?? 50;
      cr += a6Cr;
      if (trace) trace.crSources.push(['Robin • Summeretto · A6 Rebuilt Harmony', a6Cr]);
    }
    if (actorName === 'Acheron') {
      if ((data.eidolon || 0) >= 1) {
        const e1Cr = data.e1_cr_vs_debuffed || 18;
        cr += e1Cr;
        if (trace) trace.crSources.push(['Acheron · E1 vs debuffed', e1Cr]);
      }
      if (data.lc_cd_vs_slowed_or_def_reduced && this.hasSlowedOrDefReducedEnemy()) {
        cd += data.lc_cd_vs_slowed_or_def_reduced;
        if (trace) trace.cdSources.push(['Boundless Choreo · slowed/DEF-reduced', data.lc_cd_vs_slowed_or_def_reduced]);
      }
    }
    // Sunday: Talent CR, The Beatified CD (snapshot), E6 excess CR -> CD.
    if (this.sundayPresent) {
      const sunCrit = this.sundayCritAdjust(actorName, opts);
      for (const b of sunCrit.cr) {
        cr += b.value;
        if (trace) trace.crSources.push([b.label, b.value]);
      }
      for (const b of sunCrit.cd) {
        cd += b.value;
        if (trace) trace.cdSources.push([b.label, b.value]);
      }
      if (this.sundayE6Enabled) {
        const e6Owner = opts.sundaySummonOf || actorName;
        const st = this.characters[e6Owner]?.sunday;
        if (st && st.talentTurns > 0 && st.talentStacks > 0 && cr > 100) {
          const excess = cr - 100;
          const per = this.configs.Sunday.sunday_buffs.e6_excess_cr_to_cd_pct ?? 2;
          const val = Math.round(excess * per * 100) / 100;
          cd += val;
          if (trace) trace.cdSources.push([`Sunday · E6 excess CR (${Math.round(excess * 10) / 10}% × ${per})`, val]);
        }
      }
    }
    if (actorName === 'Hyacine') {
      cr = 100;
      if (trace) trace.crFixed = true;
    }

    const critMul = this.critExpected(cr, cd);
    if (trace) { trace.cr = cr; trace.cd = cd; trace.critMul = critMul; }
    return critMul;
  }

  elationDamage(actor, mult, punchlineCount, opts) {
    opts = Object.assign({}, opts, { isElationDmg: true });
    const trace = this.createDamageTrace();
    const elationPct = this.getElation(actor.name, trace.elation);
    const punchlineMul = this.punchlineMultiplier(punchlineCount);
    const merrymakeMul = 1.0;
    const critMul = this.computeSharedCrit(actor.name, opts, trace);
    const { defMul, resMul, vulnMul } = this.computeDefResVuln(actor.name, opts, trace);

    const dmg = ELATION_BASE_DMG_LV80 * mult * (1 + elationPct / 100) * punchlineMul * merrymakeMul * critMul * defMul * resMul * vulnMul;
    this.captureDamageInstance({
      type: 'Elation',
      actorName: actor.name,
      statType: 'Elation Base',
      menuStat: ELATION_BASE_DMG_LV80,
      effectiveStat: ELATION_BASE_DMG_LV80,
      statSources: [],
      atkMul: 1,
      atkMulSources: [],
      mult,
      base: ELATION_BASE_DMG_LV80 * mult,
      elationPct,
      elationSources: trace.elation,
      punchlineCount,
      punchlineMul,
      merrymakeMul,
      dmgBonus: 0,
      dmgBonusSources: [],
      critMul, cr: trace.cr, cd: trace.cd, crSources: trace.crSources, cdSources: trace.cdSources, crFixed: trace.crFixed,
      defRed: trace.defRed, defMul, defRedSources: trace.defRedSources,
      res: trace.res, resMul, resSources: trace.resSources,
      vuln: trace.vuln, vulnMul, vulnSources: trace.vulnSources,
      abyssMul: 1,
      damage: dmg,
      state: this.captureSnapshot(actor.name, opts),
    });
    return dmg;
  }

  getBladeZoneAllyDmgBonusPct(actorName, opts) {
    if (!this.zoneActive || !this.characters.MortenaxBlade) return 0;
    const data = this.configs.MortenaxBlade;
    let pct = data.a6_zone_ally_dmg_pct || 0;
    if (this.bladeE4Enabled) pct += (data.e4_extra_ally_dmg_pct || 0);
    return pct;
  }

  baseDamage(actor, mult, opts) {
    const data = this.configs[actor.name];
    opts = opts || {};
    const isUltDmg = opts.isUltDmg !== undefined ? !!opts.isUltDmg : (this.ultDamageContext > 0);
    const isUltAttack = opts.isUltAttack !== undefined ? !!opts.isUltAttack : (this.ultDamageContext > 0);
    const isFollowup = !!opts.isFollowup || (isUltAttack && this.bladeE2Enabled);
    const isSkillDmg = opts.isSkillDmg !== undefined ? !!opts.isSkillDmg : ((this.skillDamageContext || 0) > 0);
    if (isUltDmg !== !!opts.isUltDmg || isUltAttack !== !!opts.isUltAttack || isFollowup !== !!opts.isFollowup || isSkillDmg !== !!opts.isSkillDmg) {
      opts = Object.assign({}, opts, { isUltDmg, isUltAttack, isFollowup, isSkillDmg });
    }
    const trace = this.createDamageTrace();
    let base;
    let statType, menuStat, effectiveStat, statSources = [], atkMul = 1, atkMulSources = [];
    if (actor.name === 'MortenaxBlade' || actor.name === 'Hyacine' || actor.name === 'Huohuo'
        || actor.name === 'Robin' || actor.name === 'Songbirds') {
      const hpSources = [];
      // Songbirds' Max HP is 70% of Robin's effective Max HP (Robin's gear HP% already included once).
      const hpBonusPct = actor.name === 'Songbirds' ? 0 : this.getMaxHpPct(actor.name, hpSources);
      const effectiveHp = data.hp * (1 + hpBonusPct / 100);
      base = effectiveHp * mult;
      statType = 'HP'; menuStat = data.hp; effectiveStat = effectiveHp;
      if (actor.name === 'Songbirds') {
        statSources = [['Songbirds Max HP (70% of Robin effective Max HP)', data.hp]];
        const robinHpSources = [];
        this.getMaxHpPct('Robin', robinHpSources);
        for (const [label, pct] of robinHpSources) statSources.push([`Robin · ${label} (included)`, pct]);
      } else {
        statSources = [['Current HP (incl. active HP buffs)', data.hp]];
        if (hpSources.length) statSources = statSources.concat(hpSources);
      }
    } else {
      const relic = this.getRelic(actor.name);
      if (relic && typeof relic.getAtkMultiplier === 'function') {
        const m = relic.getAtkMultiplier(this, actor.name);
        atkMul *= m;
        if (m !== 1) atkMulSources.push([relic.name, m]);
      }
      const ornament = this.getOrnament(actor.name);
      if (ornament && typeof ornament.getAtkMultiplier === 'function') {
        const m = ornament.getAtkMultiplier(this, actor.name);
        atkMul *= m;
        if (m !== 1) atkMulSources.push([ornament.name, m]);
      }
      const atkPct = this.getAtkBonusPct(actor.name);
      const atkFlat = this.getAtkFlatBonus(actor.name);
      const atkFlatSources = this.getAtkFlatSources(actor.name);
      // Additive ATK% buffs (Huohuo Ult/A4, Night of Fright, Lushaka) and flat ATK (Robin A2).
      base = (data.atk * (1 + atkPct / 100) * atkMul + atkFlat) * mult;
      statType = 'ATK'; menuStat = data.atk;
      effectiveStat = data.atk * (1 + atkPct / 100) * atkMul + atkFlat;
      statSources = this.getAtkBonusSources(actor.name);
      if (atkMulSources.length) statSources = statSources.concat(atkMulSources.map(([label, m]) => [label, (m - 1) * 100]));
      trace.atkFlat = atkFlat;
      trace.atkFlatSources = atkFlatSources;
    }

    let dmgBonus = (data.dmg_bonus || 0) / 100;
    if (data.dmg_bonus) trace.dmgBonus.push(['Out-of-combat DMG Bonus', data.dmg_bonus]);
    dmgBonus += this.getDmgBonusPct(actor.name) / 100;
    for (const b of this.getDmgBonusSources(actor.name)) trace.dmgBonus.push(b);
    if (opts.dmgBonus) { dmgBonus += opts.dmgBonus; trace.dmgBonus.push(['Hit / LC DMG Bonus', opts.dmgBonus * 100]); }
    if (data.lc_dmg_bonus) { dmgBonus += data.lc_dmg_bonus / 100; trace.dmgBonus.push(['Light Cone DMG Bonus', data.lc_dmg_bonus]); }
    if (opts.ultDmgBonus && data.lc_ult_dmg_bonus) { dmgBonus += data.lc_ult_dmg_bonus / 100; trace.dmgBonus.push(['Light Cone Ult DMG Bonus', data.lc_ult_dmg_bonus]); }
    if (this.sundayPresent) {
      const sundayPct = this.getSundayDmgBonusPct(actor.name, opts, trace);
      if (sundayPct) dmgBonus += sundayPct / 100;
    }
    if (actor.name === 'Acheron' && data.lc_vs_debuffed_dmg_bonus) {
      dmgBonus += data.lc_vs_debuffed_dmg_bonus / 100;
      trace.dmgBonus.push(['Acheron · LC vs debuffed', data.lc_vs_debuffed_dmg_bonus]);
    }
    if (actor.name === 'Ashveil' && this.ashveilE6Enabled) {
      const maxStacks = data.e6_max_stacks || 30;
      const stacks = Math.min(this.ashveilGluttonyGained || 0, maxStacks);
      const pct = stacks * (data.e6_dmg_per_gluttony_pct || 4);
      if (pct > 0) {
        dmgBonus += pct / 100;
        trace.dmgBonus.push([`Ashveil · E6 Gluttony gained (${stacks}/${maxStacks})`, pct]);
      }
    }
    if (actor.name === 'Acheron' && this.acheronThunderCoreStacks > 0) {
      const tc = this.acheronThunderCoreStacks * (data.thunder_core_dmg_per_stack || 30);
      dmgBonus += tc / 100;
      trace.dmgBonus.push([`Acheron · Thunder Core (${this.acheronThunderCoreStacks})`, tc]);
    }
    if (opts.isFollowup && this.bladeE2Enabled && this.configs.MortenaxBlade) {
      const e2 = this.configs.MortenaxBlade.e2_fua_dmg_bonus || 75;
      dmgBonus += e2 / 100;
      trace.dmgBonus.push(['MortenaxBlade · E2 FUA DMG', e2]);
    }
    // Relic / ornament conditional DMG% hooks (e.g. As Navigator Isee Sees It 4pc).
    const dmgRelic = this.getRelic(actor.name);
    if (dmgRelic && typeof dmgRelic.getDmgBonusPct === 'function') {
      const pct = dmgRelic.getDmgBonusPct(this, actor.name, opts);
      if (pct) {
        dmgBonus += pct / 100;
        const stacks = actor.stacks.navigator_4pc || 0;
        trace.dmgBonus.push([`${dmgRelic.name}${stacks ? ` ×${stacks}` : ''}`, pct]);
      }
    }
    const dmgOrnament = this.getOrnament(actor.name);
    if (dmgOrnament && typeof dmgOrnament.getDmgBonusPct === 'function') {
      const pct = dmgOrnament.getDmgBonusPct(this, actor.name, opts);
      if (pct) {
        dmgBonus += pct / 100;
        trace.dmgBonus.push([dmgOrnament.name, pct]);
      }
    }
    // Gear on any ally that grants team-wide DMG% (e.g. World-Remaking Deliverer 4pc).
    const gearTeamDmg = this.getGearTeamDmgBonusPct(actor.name, trace.dmgBonus);
    if (gearTeamDmg) dmgBonus += gearTeamDmg / 100;
    // Himeko • Nova: Companion Protocols, E6, LC Sail DMG bonuses.
    if (this.himekoState) {
      for (const [label, pct] of this.himekoDmgBonusPct(actor.name, opts)) {
        dmgBonus += pct / 100;
        trace.dmgBonus.push([label, pct]);
      }
    }
    if (this.zoneActive && this.characters.MortenaxBlade) {
      const bladeData = this.configs.MortenaxBlade;
      const zoneDmg = this.getBladeZoneAllyDmgBonusPct(actor.name, opts);
      dmgBonus += zoneDmg / 100;
      if (zoneDmg) trace.dmgBonus.push(['MortenaxBlade · Zone ally DMG', zoneDmg]);
      if (isUltDmg && this.bladeHasOtherNihility) {
        const pct = bladeData.a6_other_nihility_ult_dmg_pct || 0;
        dmgBonus += pct / 100;
        if (pct) trace.dmgBonus.push(['MortenaxBlade · A6 Ult w/ other Nihility', pct]);
      }
      if (actor.name === 'MortenaxBlade' && !this.bladeHasOtherNihility) {
        const pct = bladeData.a6_no_other_nihility_self_dmg_pct || 0;
        dmgBonus += pct / 100;
        if (pct) trace.dmgBonus.push(['MortenaxBlade · A6 self (no other Nihility)', pct]);
      }
    }
    // Robin • Summeretto: Fever — Robin and Songbirds DMG + (60% + Vibes × 2.0%; 66% / 2.2% at E3).
    if (this.robinFeverActive && this.configs.Robin && (actor.name === 'Robin' || actor.name === 'Songbirds')) {
      const rb = this.configs.Robin.robin_buffs || {};
      const pct = (typeof this.robinFeverDmgPct === 'function')
        ? this.robinFeverDmgPct()
        : ((rb.fever_dmg_pct ?? 60) + this.robinVibes * (rb.fever_dmg_per_vibes_pct ?? 2.0));
      dmgBonus += pct / 100;
      trace.dmgBonus.push([`Robin • Summeretto · Fever (Vibes ${this.robinVibes})`, pct]);
    }
    // To Evernight's Stars (LC · Noctis): wearer and their memosprite deal +X% DMG.
    if (this.configs.Robin && this.robinLcNoctisActive
        && (this.configs.Robin.lc_wearer_memo_dmg_pct || 0) > 0
        && (actor.name === 'Robin' || actor.name === 'Songbirds')) {
      const pct = this.configs.Robin.lc_wearer_memo_dmg_pct;
      dmgBonus += pct / 100;
      trace.dmgBonus.push(["To Evernight's Stars · Noctis (LC)", pct]);
    }

    const critMul = this.computeSharedCrit(actor.name, opts, trace);
    const { defMul, resMul, vulnMul } = this.computeDefResVuln(actor.name, opts, trace);
    const abyssMul = (actor.name === 'Acheron' && !opts.techniqueHit) ? this.acheronAbyssMultiplier() : 1;
    const finalMul = opts.finalMul || 1;

    const dmg = base * (1 + dmgBonus) * critMul * defMul * resMul * vulnMul * abyssMul * finalMul;
    this.captureDamageInstance({
      type: 'Standard',
      actorName: actor.name,
      statType,
      menuStat,
      effectiveStat,
      statSources,
      atkMul,
      atkMulSources,
      mult,
      base,
      atkFlat: trace.atkFlat || 0,
      atkFlatSources: trace.atkFlatSources || [],
      dmgBonus: dmgBonus * 100,
      dmgBonusSources: trace.dmgBonus,
      critMul, cr: trace.cr, cd: trace.cd, crSources: trace.crSources, cdSources: trace.cdSources, crFixed: trace.crFixed,
      defRed: trace.defRed, defMul, defRedSources: trace.defRedSources,
      res: trace.res, resMul, resSources: trace.resSources,
      vuln: trace.vuln, vulnMul, vulnSources: trace.vulnSources,
      abyssMul,
      finalMul,
      damage: dmg,
      state: this.captureSnapshot(actor.name, opts),
    });
    return dmg;
  }

  recordDamage(actorName, dmg, cycle, opts) {
    if (!this.damageByCharacter[actorName]) return;
    const bucket = Math.min(cycle, 2);
    this.damageByCharacter[actorName].total += dmg;
    if (bucket === 0) this.damageByCharacter[actorName].cycle0 += dmg;
    else if (bucket === 1) this.damageByCharacter[actorName].cycle1 += dmg;
    else this.damageByCharacter[actorName].cycle2 += dmg;
    if (this.globalAv<=300) this.damageByCharacter[actorName].under300 += dmg;
    // Robin • Summeretto E1 tally (non-True DMG dealt by allies while Songbirds are on field).
    if (this.robinOnAllyDamage) this.robinOnAllyDamage(actorName, dmg, opts || {});
  }

  executeAction(actor, action, cycle) {
    const data=this.configs[actor.name];
    const details={};
    if (actor.pendingTurnStartDetails) {
      Object.assign(details, actor.pendingTurnStartDetails);
      actor.pendingTurnStartDetails = null;
    }
    let dmg=0;
    const isAssist = action==='assist';

    if (isAssist) {
      // Himeko • Nova Assist Skill: launched by Himeko (free, no use spent) or used
      // by an ally (spends 1 shared use). Damage uses Himeko's stats and is credited to her.
      dmg = this.himekoAssistAction(actor, details, cycle);
      if (actor.name !== 'HimekoNova') this.triggerGearHook('onSkill', actor, details);
    } else if (action==='skill') {
      this.skillDamageContext = (this.skillDamageContext || 0) + 1;
      let spGain = data.abilities.skill?.sp_gain ?? -1;
      if (actor.name==='Ashveil' && this.ashveilBaitActive) {
        // Official kit: Skill on an already-marked Bait target recovers 1 SP (net 0).
        spGain = 0;
        details.bait_sp_refund = 1;
      }
      if (actor.name==='Sparkle' && this.sparkleFreeSkill) {
        // A4 Artificial Flower: next Skill consumes no SP.
        spGain = 0;
        this.sparkleFreeSkill = false;
        details.sparkle_a4_free = true;
      }
      this.addSp(spGain, { actor: actor.name });

      if (actor.name==='Acheron') {
        this.gainSlashedDream(actor, 1, details, 'skill');
        actor.stacks.crimson_knot = Math.min((actor.stacks.crimson_knot||0) + 1, 9);
        details.slashed_dream = actor.stacks.slashed_dream;
        details.crimson_knot = actor.stacks.crimson_knot;
        const lcGain=data.lc_slashed_dream_on_skill||0;
        if (lcGain) {
          this.gainSlashedDream(actor,lcGain,details,'lc_skill');
          actor.stacks.crimson_knot = Math.min((actor.stacks.crimson_knot||0) + lcGain, 9);
          details.ck_lc_skill = actor.stacks.crimson_knot;
        }
        dmg=this.baseDamage(actor, data.abilities.skill.mult, this.acheronE6UltDmgOpts());
      } else if (actor.name==='Ashveil') {
        // A2: gains 1 Gluttony when using Skill (live kit: Skill does not grant Charge).
        this.ashveilGainGluttony(actor, (data.a2_skill_gluttony ?? data.abilities.skill.gluttony_gain ?? 1), details, 'skill');
        details.gluttony = actor.stacks.gluttony;
        this.applyDebuff('Ashveil',details);
        const mult = data.abilities.skill.mult + (this.ashveilBaitActive ? (data.abilities.skill.bait_bonus_mult || 1.0) : 0);
        this.ashveilBaitActive = true;
        dmg=this.baseDamage(actor, mult);
      } else if (actor.name==='Hyacine') {
        this.hyacineSummonIca(actor,details);
        this.addHealingToTally('skill', details);
        this.notifyHeal(actor, details);
      } else if (actor.name==='Huohuo') {
        this.huohuoSkill(actor, details);
      } else if (actor.name==='MortenaxBlade') {
        details.blade_hp_cost_pct = (details.blade_hp_cost_pct || 0) + (data.skill_hp_cost_pct || 10);
        let d=this.baseDamage(actor, data.abilities.skill.mult);
        for (let b=0;b<data.abilities.skill.bounces;b++) d+=this.baseDamage(actor,data.abilities.skill.mult_bounce);
        dmg=d;
      } else if (actor.name==='AventurineWaveflair') {
        dmg = this.baseDamage(actor, data.abilities.skill.mult);
        if (this.aventurineCertifiedBanger > 0) {
          const cbDmg = this.elationDamage(actor, data.certified_banger_skill_elation_mult, this.aventurineCertifiedBanger, {});
          dmg += cbDmg;
          details.cb_elation_dmg = Math.round(cbDmg);
        }
      } else if (actor.name==='Welt') {
        dmg = this.weltAttack(actor, 'skill', details);
      } else if (actor.name==='DanHengPermansorTerrae') {
        this.dhptOnSkill(actor, details);
      } else if (actor.name==='Sparkle') {
        this.sparkleSkill(actor, details);
      } else if (actor.name==='Sunday') {
        this.sundaySkill(actor, details);
      } else if (actor.name==='HimekoNova') {
        this.himekoApplySkill(actor, details);
      } else if (actor.name==='Robin') {
        this.robinSkill(actor, details);
      }
      if (actor.name !== 'HimekoNova') this.triggerGearHook('onSkill', actor, details);
      this.skillDamageContext -= 1;
    } else {
      const spGain=data.abilities.basic?.sp_gain ?? 1;
      this.addSp(spGain);
      if (actor.name==='Acheron') {
        const lcGain=data.lc_slashed_dream_on_basic||0;
        if (lcGain) {
          this.gainSlashedDream(actor,lcGain,details,'lc_basic');
          actor.stacks.crimson_knot = Math.min((actor.stacks.crimson_knot||0) + lcGain, 9);
          details.ck_lc_basic = actor.stacks.crimson_knot;
        }
        dmg=this.baseDamage(actor, data.abilities.basic.mult, this.acheronE6UltDmgOpts());
      }
      else if (actor.name==='Ashveil') dmg=this.baseDamage(actor, data.abilities.basic.mult);
      else if (actor.name==='MortenaxBlade') dmg=this.baseDamage(actor, data.abilities.basic.mult);
      else if (actor.name==='Hyacine') dmg=this.baseDamage(actor, data.abilities.basic.mult);
      else if (actor.name==='AventurineWaveflair') dmg=this.baseDamage(actor, data.abilities.basic.mult);
      else if (actor.name==='Huohuo') dmg=this.baseDamage(actor, data.abilities.basic.mult);
      else if (actor.name==='Welt') dmg=this.weltAttack(actor, 'basic', details);
      else if (actor.name==='DanHengPermansorTerrae') dmg=this.baseDamage(actor, data.abilities.basic.mult);
      else if (actor.name==='Sparkle') {
        dmg=this.baseDamage(actor, data.abilities.basic.mult);
        // A2 Almanac: Basic ATK additionally regenerates 10 Energy (affected by ERR).
        const a2 = data.sparkle_buffs?.a2_basic_energy || 0;
        if (a2) {
          const gained = this.gainEnergy(actor, a2, false);
          details.sparkle_a2_energy = Math.round(gained * 10) / 10;
        }
      }
      else if (actor.name==='Sunday') dmg=this.baseDamage(actor, data.abilities.basic.mult);
      else if (actor.name==='HimekoNova') dmg=this.baseDamage(actor, data.abilities.basic.mult);
      else if (actor.name==='Robin') dmg=this.baseDamage(actor, this.robinBasicMult ? this.robinBasicMult() : data.abilities.basic.mult);
      this.triggerGearHook('onBasic', actor, details);
    }

    if (actor.name==='Huohuo') actor.huohuoRotIdx = (actor.huohuoRotIdx || 0) + 1;

    // Assist Skill has its own energy handling inside himekoAssistAction.
    const gain=isAssist ? 0 : (data.abilities[action]?.energy_gain||0);
    if (gain) this.gainEnergy(actor, gain, false);
    const lcEnergy=isAssist ? 0 : (data.lc_energy_on_attack||0);
    if (lcEnergy && (action==='basic'||action==='skill')) {
      details.lc_energy = Math.round(this.gainEnergy(actor, lcEnergy, false) * 10) / 10;
    }
    details.energy=Math.round(actor.energy*10)/10;
    if (dmg>0) {
      details.damage=Math.round(dmg);
      if (!isAssist) this.recordDamage(actor.name, dmg, cycle);
      // Companion Protocol: Decimation — 1 Charge per enemy hit by a damaging ally action.
      if (this.himekoState && this.himekoState.protocol === 'decimation') this.himekoAddDecimationCharge(details);
    }
    if (this.himekoState && (actor.name==='HimekoNova' || isAssist)) {
      this.himekoAnnotateDetails(details, actor, action);
    } else if (this.himekoState && dmg>0 && this.himekoState.protocol === 'decimation') {
      this.himekoAnnotateDetails(details, actor, action, { brief: true });
    }
    if (actor.name==='Acheron' && this.acheronE6Enabled && dmg>0 && !isAssist) details.counted_as_ult_dmg = true;

    if (actor.name==='Hyacine' && data.lc_hp_consume_pct && (action==='basic'||action==='skill')) {
      this.consumeTeamHp(data.lc_hp_consume_pct, details);
    }

    if (actor.name==='AventurineWaveflair') {
      const ab = data.abilities[action];
      if (ab && ab.fervor_gain) {
        this.aventurineGainPunchline(ab.punchline_gain || 0);
        details.fervor = this.aventurineFervor;
        details.punchline = this.aventurinePunchline;
        details.certified_banger = this.aventurineCertifiedBanger;
      }
    }

    const entry={globalAv:Math.round(this.globalAv*10)/10, cycle, character:actor.name, action,
      sp:this.skillPoints, nextAv:0, details:{...details}};
    this.pushLog(entry);
    this.resetDebuffBudget();

    if (actor.name==='MortenaxBlade' && action==='skill') {
      const e6Info = {};
      this.bladeTriggerE6Charge('skill', e6Info);
      if (e6Info.e6_charge) {
        entry.details.e6_charge = true;
        entry.details.e6_source = 'skill';
        if (e6Info.mblade_charge !== undefined) {
          entry.details.mblade_charge = e6Info.mblade_charge;
          entry.details.mblade_charge_max = e6Info.mblade_charge_max;
        }
      }
    }

    this.triggerAllyAttack(actor, details, 0, action);
    if (this.configs.Robin) {
      this.mergeRobinLogDetails(entry.details, details, true);
      if (entry.details.robin_a4_energy !== undefined && actor.name === 'Robin') {
        entry.details.energy = Math.round(actor.energy * 10) / 10;
      }
    }

    if (actor.name==='AventurineWaveflair') {
      const ab = data.abilities[action];
      if (ab && ab.fervor_gain) {
        this.aventurineGainFervor(ab.fervor_gain, action);
      }
    }

    if (actor.name==='Hyacine') {
      this.hyacineIcaAttack(actor, cycle, action);
    }

    this.flushExQueue();
    return entry;
  }

  applyWarriorGoddess(actor, details) {
    const data=this.configs[actor.name];
    if (!data.has_warrior_goddess) return;
    if (!actor.warriorGoddessActive) {
      actor.spd=actor.baseSpd*1.06;
      actor.warriorGoddessActive=true;
      details.warrior_goddess_spd=`spd→${Math.round(actor.spd*10)/10}`;
    }
    if (!this.warriorGoddessCdActive) {
      this.warriorGoddessCdActive=true;
      details.warrior_goddess_cd='+15% CD (team)';
    }
  }

  pushHpBuff(name, pct, flat, details) {
    for (const n of this.characterOrder) {
      const d=this.configs[n];
      d.hp = d.hp * (1 + pct/100) + flat;
    }
    this.buffStack.push({name, pct, flat});
    if (details) details[name] = `+${pct}% +${flat}`;
  }

  popHpBuff(name) {
    for (let i=this.buffStack.length-1; i>=0; i--) {
      if (this.buffStack[i].name === name) {
        const {pct, flat} = this.buffStack[i];
        this.buffStack.splice(i,1);
        for (const n of this.characterOrder) {
          const d=this.configs[n];
          d.hp = (d.hp - flat) / (1 + pct/100);
        }
        return;
      }
    }
  }

  // Per-character temporary ATK%/DMG% buffs (Huohuo Ult/A4, Night of Fright, Lushaka, E6).
  // turnsLeft === null -> permanent (Lushaka). Ticked at the start of the target's turn.
  // flat: additive flat ATK (e.g. Robin A2).
  pushAtkBuff(name, id, pct, turnsLeft, flat, label) {
    const actor = this.characters[name];
    if (!actor) return;
    const list = actor.atkBuffs;
    const existing = list.find(b => b.id === id);
    if (existing) {
      existing.pct = pct;
      existing.turnsLeft = turnsLeft;
      existing.flat = flat || 0;
      if (label !== undefined) existing.label = label;
    } else {
      const buff = {id, pct, turnsLeft, flat: flat || 0};
      if (label !== undefined) buff.label = label;
      list.push(buff);
    }
  }

  getAtkBonusPct(name) {
    const actor = this.characters[name];
    if (!actor) return 0;
    let pct = 0;
    for (const b of actor.atkBuffs) pct += b.pct || 0;
    return pct;
  }

  getAtkFlatBonus(name) {
    const actor = this.characters[name];
    if (!actor) return 0;
    let flat = 0;
    for (const b of actor.atkBuffs) flat += b.flat || 0;
    return flat;
  }

  getAtkFlatSources(name) {
    const actor = this.characters[name];
    if (!actor) return [];
    const out = [];
    for (const b of actor.atkBuffs) {
      if (b.flat) out.push([b.label || b.id, b.flat]);
    }
    return out;
  }

  getEffectiveAtk(name) {
    const data = this.configs[name];
    const actor = this.characters[name];
    if (!data || !actor) return 0;
    let atkMul = 1;
    const relic = this.getRelic(name);
    if (relic && typeof relic.getAtkMultiplier === 'function') atkMul *= relic.getAtkMultiplier(this, name);
    const ornament = this.getOrnament(name);
    if (ornament && typeof ornament.getAtkMultiplier === 'function') atkMul *= ornament.getAtkMultiplier(this, name);
    return data.atk * (1 + this.getAtkBonusPct(name) / 100) * atkMul + this.getAtkFlatBonus(name);
  }

  pushCdBuff(name, id, pct, turnsLeft, label) {
    const actor = this.characters[name];
    if (!actor) return;
    if (!actor.cdBuffs) actor.cdBuffs = [];
    const list = actor.cdBuffs;
    const existing = list.find(b => b.id === id);
    if (existing) {
      existing.pct = pct;
      existing.turnsLeft = turnsLeft;
      if (label !== undefined) existing.label = label;
    } else {
      const buff = {id, pct, turnsLeft};
      if (label !== undefined) buff.label = label;
      list.push(buff);
    }
  }

  pushDmgBuff(name, id, pct, turnsLeft) {
    const actor = this.characters[name];
    if (!actor) return;
    const list = actor.dmgBuffs;
    const existing = list.find(b => b.id === id);
    if (existing) {
      existing.pct = pct;
      existing.turnsLeft = turnsLeft;
    } else {
      list.push({id, pct, turnsLeft});
    }
  }

  getDmgBonusPct(name) {
    const actor = this.characters[name];
    if (!actor) return 0;
    let pct = 0;
    for (const b of actor.dmgBuffs) pct += b.pct;
    return pct;
  }

  tickTempBuffs(actor) {
    for (const key of ['atkBuffs', 'dmgBuffs', 'cdBuffs']) {
      const list = actor[key];
      if (!list || !list.length) continue;
      let expired = false;
      for (const b of list) {
        if (b.turnsLeft === null || b.turnsLeft === undefined) continue;
        b.turnsLeft--;
        if (b.turnsLeft <= 0) expired = true;
      }
      if (expired) {
        const nofExpired = key === 'atkBuffs' && list.some(b => b.id === 'nof' && b.turnsLeft !== null && b.turnsLeft <= 0);
        actor[key] = list.filter(b => b.turnsLeft === null || b.turnsLeft === undefined || b.turnsLeft > 0);
        if (nofExpired) this.huohuoNofStacks = 0;
      }
    }
  }

  checkUltimates() {
    while (true) {
      const ready=[];
      this.characterOrder.forEach((name,idx)=>{
        const actor=this.characters[name]; const data=this.configs[name];
        if (name==='Acheron') {
          if ((actor.stacks.slashed_dream||0) >= data.slashed_dream_max) ready.push({name,prio:data.ult_priority||0,idx});
        } else if (name==='Robin') {
          const ultCost = data.abilities.ult.energy_cost || 0;
          const hasTarget = this.characterOrder.some(n => n !== 'Robin');
          if (hasTarget && actor.energy >= ultCost) ready.push({name,prio:data.ult_priority||0,idx});
        } else {
          if (actor.energy >= data.abilities.ult.energy_cost) ready.push({name,prio:data.ult_priority||0,idx});
        }
      });
      if (!ready.length) break;
      ready.sort((a,b)=>(b.prio-a.prio)||(a.idx-b.idx));
      this.executeUlt(this.characters[ready[0].name]);
    }
  }

  executeUlt(actor) {
    const data=this.configs[actor.name];
    const cycle=this.cycleAt(this.globalAv);
    const details={};
    if (actor.pendingTurnStartDetails) {
      Object.assign(details, actor.pendingTurnStartDetails);
      actor.pendingTurnStartDetails = null;
    }
    this.resetDebuffBudget();
    let dmg=0;
    // Any damage computed inside executeUlt is Ultimate DMG. Coupled with
    // bladeE2/bladeHasOtherNihility, this generically tags/boosts ultimates of
    // current and future characters without per-kit changes.
    this.ultDamageContext++;

    if (actor.name==='Acheron') {
      this.acheronUltResShredActive = true;

      const qaStacks = actor.stacks.quadrivalent_ascendance || 0;
      actor.stacks.slashed_dream = 0;
      details.slashed_dream_reset=true;
      this.triggerGearHook('onUlt', actor, details);

      const ultDmgBonus = (data.lc_ult_dmg_bonus||0)/100;

      if (this.acheronThunderCoreStacks < data.thunder_core_max_stacks) {
        this.acheronThunderCoreStacks = Math.min(
          this.acheronThunderCoreStacks + 1,
          data.thunder_core_max_stacks
        );
      }
      this.acheronThunderCoreTurnsLeft = data.thunder_core_duration;
      details.thunder_core_stacks = this.acheronThunderCoreStacks;

      let d=0;
      const rainbladeMult = data.abilities.ult.rainblade_mult || 0.24;
      for (let h=0;h<3;h++) d+=this.baseDamage(actor,rainbladeMult,{dmgBonus:ultDmgBonus});
      details.rainblade_hits = 3;

      d += this.baseDamage(actor, data.abilities.ult.stygian_mult || 1.20, {dmgBonus:ultDmgBonus});
      details.stygian_resurge_hit = true;

      const knotStacks = actor.stacks.crimson_knot || 0;
      const perKnot = data.ult_atk_dmg_per_knot || 15;
      const cap = data.ult_atk_dmg_cap || 60;
      const knotsUsed = Math.min(knotStacks, Math.ceil(cap / perKnot));
      const knotAtkDmgPct = Math.min(knotsUsed * perKnot, cap);
      actor.stacks.crimson_knot = 0;
      details.crimson_knot_consumed = knotStacks;
      details.crimson_knot_atk_dmg_pct = knotAtkDmgPct;

      const srHits = data.stygian_resurge_bounces || 6;
      const srMult = data.stygian_resurge_mult || 0.25;
      for (let h=0;h<srHits;h++) d+=this.baseDamage(actor, srMult, {dmgBonus:ultDmgBonus});
      details.stygian_resurge_hits = srHits;

      if (knotAtkDmgPct > 0) {
        const knotBonus = this.baseDamage(actor, knotAtkDmgPct/100, {dmgBonus:ultDmgBonus});
        d += knotBonus;
        details.crimson_knot_bonus_dmg = Math.round(knotBonus);
      }

      dmg=d;
      this.acheronUltResShredActive = false;

      // Red Oni: Quadrivalent Ascendance stacks convert into Slashed Dream and Crimson Knot after the Ultimate.
      if (qaStacks > 0) {
        actor.stacks.quadrivalent_ascendance = 0;
        actor.stacks.slashed_dream = Math.min(qaStacks, data.slashed_dream_max || 9);
        actor.stacks.crimson_knot = Math.min(qaStacks, 9);
        details.qa_converted = qaStacks;
      }
      details.slashed_dream_after_ult = actor.stacks.slashed_dream || 0;
      if (actor.stacks.crimson_knot) details.crimson_knot_after_ult = actor.stacks.crimson_knot;
    } else {
      actor.energy-=data.abilities.ult.energy_cost;
      const ultGain = data.abilities.ult.energy_gain || 0;
      if (ultGain) this.gainEnergy(actor, ultGain, false);
      details.energy_after=Math.round(actor.energy*10)/10;

      this.triggerGearHook('onUlt', actor, details);
      if (actor.name==='Ashveil') {
        actor.stacks.charge=Math.min((actor.stacks.charge||0)+3,data.charge_max);
        this.ashveilBaitActive = true;
        details.charge_after=actor.stacks.charge;
        this.applyDebuff('Ashveil',details);
        // A2: gains 2 Gluttony when using Ultimate.
        this.ashveilGainGluttony(actor, (data.a2_ult_gluttony ?? 2), details, 'ult');
        details.gluttony_after_gain = actor.stacks.gluttony;
        // E4: when Ashveil uses Ultimate, ATK +40% for 3 turns.
        if (this.ashveilE4Enabled) {
          this.pushAtkBuff(actor.name, 'ashveil_e4', (data.e4_atk_pct || 40), (data.e4_duration || 3));
          details.e4_atk_buff = `+${data.e4_atk_pct || 40}% (${data.e4_duration || 3}t)`;
        }

        // Ult deals 400% ATK to Bait, then launches 1 enhanced Talent FUA (no Charge cost).
        const ultHitDmg = this.baseDamage(actor, data.abilities.ult.mult);
        details.ult_hit_damage = Math.round(ultHitDmg);
        const fu = this.ashveilTalentFollowup(actor, {}, 0, 'ult', { enhanced: true, consumeCharge: false });
        if (fu && fu.damage) {
          details.enhanced_followup_damage = fu.damage;
          details.gluttony_consumed = fu.gluttony_consumed || 0;
          details.extra_ult_hits = fu.extra_fua_hits || 0;
          details.gluttony_refund = fu.gluttony_refund || 0;
          details.gluttony_after = fu.gluttony_after;
        } else {
          // Fallback (should not happen when Bait is active): preserve old Gluttony-consume behavior.
          let extraHits = 0;
          let extraDmg = 0;
          while ((actor.stacks.gluttony || 0) >= 4) {
            actor.stacks.gluttony -= 4;
            extraDmg += this.baseDamage(actor, 2.0, { isFollowup: true });
            extraHits++;
          }
          details.gluttony_consumed = extraHits * 4;
          details.extra_ult_hits = extraHits;
          details.gluttony_after = actor.stacks.gluttony;
          details.fallback_extra_fua_damage = Math.round(extraDmg);
          details.ult_total_damage = Math.round(ultHitDmg + extraDmg);
        }
        // Ult log records only the Ult hit; enhanced FUA is logged/recorded separately.
        dmg = ultHitDmg;
      }
      if (actor.name==='MortenaxBlade') {
        if (!this.zoneActive) {
          this.zoneActive = true;
          this.applyBalefireBind();
          details.zone_activated = true;
          details.balefire_bind = `-${Math.round(this.bladeBalefireDefShred*100)}% DEF / +${Math.round(this.bladeBalefireVuln*100)}% vuln`;
          // HP is consumed to deploy the Zone, before it becomes active -> no E6 Charge.
          this.bladeConsumeHp(data.ult_hp_cost_pct || 20, details, 'ult_deploy', false);
          this.applyDebuff('MortenaxBlade',details);
          this.activateCountdown();
          details.countdown_started = true;
        } else {
          this.applyBalefireBind();
          dmg = this.baseDamage(actor, data.abilities.ult.enhanced_mult || 3.50);
          details.ult_form = 'tenax_per_ignem';
        }
      }
      if (actor.name==='AventurineWaveflair') {
        dmg = this.baseDamage(actor, data.abilities.ult.mult);
        if (this.aventurineCertifiedBanger > 0) {
          const cbDmg = this.elationDamage(actor, data.certified_banger_ult_elation_mult, this.aventurineCertifiedBanger, {});
          dmg += cbDmg;
          details.cb_elation_dmg = Math.round(cbDmg);
        }
        if (!this.aventurineSpdBuffActive) {
          this.aventurineSpdBuffActive = true;
          this.recomputeActorSpd(actor);
        }
        this.aventurineSpdBuffTurnsLeft = data.abilities.ult.spd_buff_turns;
        details.spd_after_ult = Math.round(actor.spd*10)/10;
      }
      if (actor.name==='Welt') {
        dmg = this.weltUlt(actor, details);
      }
      if (actor.name==='Huohuo') {
        this.huohuoUlt(actor, details);
      }
      if (actor.name==='DanHengPermansorTerrae') {
        dmg = this.dhptUlt(actor, details);
      }
      if (actor.name==='Sparkle') {
        this.sparkleUlt(actor, details);
      }
      if (actor.name==='Sunday') {
        this.sundayUlt(actor, details);
      }
      if (actor.name==='Hyacine') {
        this.hyacineSummonIca(actor,details);
        this.afterRain = true;
        this.afterRainTurnsLeft = this.configs.Hyacine.hyacine_buffs.ult_duration;
        details.after_rain = true;
        this.addHealingToTally('ult', details);
        this.applyHyacineUltHpBuff(details);
        this.applyHyacineE1HpBuff(details);
        this.notifyHeal(actor, details);
      }
      if (actor.name==='HimekoNova') {
        dmg = this.himekoUlt(actor, details);
      }
      if (actor.name==='Robin') {
        this.robinUlt(actor, details);
      }
    }

    // Huohuo: Night of Fright proc + Divine Provision trigger on any ally's Ultimate.
    if (this.characters.Huohuo) this.huohuoAllyUltProcs(actor, details);

    this.ultDamageContext = Math.max(0, this.ultDamageContext - 1);

    // Gear hooks that run after the Ultimate's damage has been dealt.
    this.triggerGearHook('onUltAfterDamage', actor, details);

    // Himeko • Nova: Verdict counts ally Ultimates; Decimation gains Charge from damaging Ultimates.
    if (this.himekoIsPresent()) this.himekoOnUltEnd(actor, dmg, details);

    actor.actionCount+=1;
    if (cycle in actor.actionsByCycle) actor.actionsByCycle[cycle]+=1;
    if (this.globalAv<=300) actor.actionsUnder300+=1;
    if (dmg>0) { details.damage=Math.round(dmg); this.recordDamage(actor.name,dmg,cycle); }
    // E2: damaging ally Ultimates count as Follow-Up ATK (generic for all characters).
    if (dmg > 0 && this.bladeE2Enabled && this.characters.MortenaxBlade) {
      details.counted_as_fua = true;
      this.notifyFollowup(actor);
    }

    if (actor.name==='Hyacine' && data.lc_hp_consume_pct) {
      this.consumeTeamHp(data.lc_hp_consume_pct, details);
    }

    if (actor.name==='AventurineWaveflair') {
      this.aventurineGainPunchline(data.abilities.ult.punchline_gain || 0);
      details.fervor = this.aventurineFervor;
      details.punchline = this.aventurinePunchline;
      details.certified_banger = this.aventurineCertifiedBanger;
    }

    const ultLogEntry = this.pushLog({globalAv:Math.round(this.globalAv*10)/10,cycle,character:actor.name,action:'ult',
      sp:this.skillPoints,nextAv:this.nextAvOf(actor.name),details:{...details}});
    this.resetDebuffBudget();

    if (actor.name==='AventurineWaveflair') {
      this.aventurineGainFervor(data.abilities.ult.fervor_gain, 'ult');
    }

    if (actor.name==='Hyacine') {
      this.hyacineIcaAttack(actor, cycle, 'ult');
    }

    this.lastUltDealtDamage = dmg > 0;
    this.robinLastUltAttackDetails = null;
    this.triggerAllyAttack(actor, {}, 0, 'ult');
    this.flushFollowupQueue();
    this.flushExQueue();
    if (this.configs.Robin && this.robinLastUltAttackDetails) {
      this.mergeRobinLogDetails(ultLogEntry.details, this.robinLastUltAttackDetails);
      this.robinLastUltAttackDetails = null;
    }
    if (this.himekoState) this.himekoResolveProtocolTriggers();
  }

  triggerAllyAttack(actor, details, depth, source) {
    if (depth > FOLLOWUP_DEPTH_CAP) return;
    if (source === 'ult') {
      this.followupQueue.push({ actorName: actor.name, details: {...details}, depth, source });
      return;
    }
    this.fireAllyAttack(actor, details, depth, source);
  }

  flushFollowupQueue() {
    while (this.followupQueue.length > 0) {
      const item = this.followupQueue.shift();
      const actor = this.characters[item.actorName];
      if (!actor) continue;
      this.fireAllyAttack(actor, item.details, item.depth, item.source);
    }
  }

  fireAllyAttack(actor, details, depth, source) {
    if (this.hyacineEidolon >= 1 && this.afterRain) {
      const buffs=this.configs.Hyacine.hyacine_buffs;
      const heal = this.configs.Hyacine.hp * buffs.e1_heal_on_attack_pct/100 * this.getHyacineHealingMultiplier();
      this.icaTally += heal;
      details.e1_heal_added = Math.round(heal);
      // Hyacine E1 heal counts as teammate healing for Robin's A4/Talent.
      if (this.robinOnAllyHealOrShield) this.robinOnAllyHealOrShield(this.characters.Hyacine, details, 'heal');
    }
    if (this.zoneActive && this.characters.MortenaxBlade) {
      // Talent "All Karma Comes Due": re-inflicts/refreshes Balefire Bind (2 turns).
      this.applyBalefireBind();
    }
    // Welt Weightless: each ally attack on the enemy delays its action (4%, up to 8 per enemy turn).
    if (this.weltWeightlessActive) this.weltWeightlessOnAllyAttack();
    this.aventurineAllyAttackTrigger(actor, {...details}, depth, source);
    if (this.characters.Ashveil) this.ashveilBaitTrigger(actor, {...details}, depth, source);
    if (this.characters.MortenaxBlade && this.zoneActive) this.mortenaxChargeGain(actor, {...details}, depth, source);
    if (this.dhptPresent && actor.name === this.dhptBondmate) this.dhptOnBondmateAttack(details, source);
    // Robin • Summeretto Talent: an ally target's attack grants 1 Vibes.
    if (this.robinOnAllyAttack) this.robinOnAllyAttack(actor, details, source, depth);
    if (actor.name !== 'Acheron') {
      this.tryAcheronEX('ally attack: ' + actor.name + ' ' + source, depth);
    }
    this.flushExQueue();
  }

  advance(actor, pct, avOverride, sourceName) {
    if (!actor) return 0;
    const src = sourceName || actor.name;
    // Special Guest cannot make other friendly targets gain action advance.
    if (this.configs.Robin && typeof this.robinAdvanceBlocked === 'function'
        && this.robinAdvanceBlocked(src, actor.name)) {
      return 0;
    }
    const before = actor.actionPoints;
    actor.actionPoints = Math.min(actor.actionPoints + pct * ACTION_POINT_PER_PERCENT, BASE_ACTION_POINTS);
    const applied = actor.actionPoints - before;
    const av = avOverride !== undefined ? avOverride : this.globalAv;
    if (applied > 0 && this.advancesByCharacter[actor.name]) {
      this.advancesByCharacter[actor.name].push({ av, pts: applied });
    }
    return applied;
  }

}
