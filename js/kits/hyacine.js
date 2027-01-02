// Character kit: hyacine
Object.assign(Simulator.prototype, {
  applyHyacineSpdBuff() {
    const hy=this.characters.Hyacine;
    if (!hy) return;
    const buffs=this.configs.Hyacine.hyacine_buffs;
    if (hy.baseSpd >= buffs.spd_threshold) {
      this.configs.Hyacine.hp *= (1 + buffs.spd_hp_pct/100);
      const excess = Math.min(hy.baseSpd - buffs.spd_threshold, buffs.spd_heal_boost_cap);
      this.hyacineHealingBoost = 1 + excess * buffs.spd_heal_boost_per_spd/100;
      this.hyacineSpdBuffApplied = true;
    }
  },

  applyHyacineTechniqueBuff(details) {
    if (!this.characters.Hyacine) return;
    const data = this.configs.Hyacine;
    if (!data.technique_used) return;
    const buffs = data.hyacine_buffs;
    this.pushHpBuff('hyacine_technique', buffs.technique_hp_pct, 0, details);
    this.hyacineTechniqueBuffApplied = true;
    this.hyacineTechniqueBuffTurnsLeft = buffs.technique_duration;
    details.hyacine_technique_hp_buff = `+${buffs.technique_hp_pct}%`;
  },

  removeHyacineTechniqueBuff() {
    if (!this.hyacineTechniqueBuffApplied) return;
    this.popHpBuff('hyacine_technique');
    this.hyacineTechniqueBuffApplied = false;
  },

  getHyacineHealingMultiplier() {
    return this.hyacineHealingBoost + this.getOutgoingHealingPct('Hyacine') / 100
      + (this.configs.Hyacine.healing_boost || 0) / 100;
  },

  addHealingToTally(source, details) {
    const buffs=this.configs.Hyacine.hyacine_buffs;
    const hp=this.configs.Hyacine.hp;
    let healAllies=0, healIca=0;
    if (source==='skill') {
      healAllies = (hp*buffs.skill_heal_allies_pct/100 + buffs.skill_heal_allies_flat) * 4;
      healIca = hp*buffs.skill_heal_ica_pct/100 + buffs.skill_heal_ica_flat;
    } else if (source==='ult') {
      healAllies = (hp*buffs.ult_heal_allies_pct/100 + buffs.ult_heal_allies_flat) * 4;
      healIca = hp*buffs.ult_heal_ica_pct/100 + buffs.ult_heal_ica_flat;
    }
    const total = (healAllies + healIca) * this.getHyacineHealingMultiplier();
    this.icaTally += total;
    details.tally_added = Math.round(total);
    details.tally_total = Math.round(this.icaTally);
    this.icaTalentStacks = Math.min(this.icaTalentStacks + 1, buffs.talent_max_stacks);
    this.icaTalentTurnsLeft = buffs.talent_duration;
    details.ica_talent_stacks = this.icaTalentStacks;
  },

  consumeTeamHp(pct, details) {
    let consumed = 0;
    for (const name of this.characterOrder) {
      consumed += this.configs[name].hp * pct/100;
    }
    this.lcHpConsumedTotal += consumed;
    details.lc_hp_consumed = Math.round(consumed);
    // Blade E6: ally HP drain (Hyacine signature LC) counts as Blade consuming HP.
    if (this.characters.MortenaxBlade && this.zoneActive) {
      this.bladeTriggerE6Charge('lc_drain', details);
    }
  },

  hyacineIcaAttack(actor, cycle, source) {
    if (!this.afterRain) return;
    const data=this.configs.Hyacine;
    const buffs=data.hyacine_buffs;
    const details={source, tally_before:Math.round(this.icaTally)};

    const trace = this.createDamageTrace();
    const tallyBefore = this.icaTally;
    let dmgRaw = this.icaTally * buffs.ica_base_mult;
    const statSources = [[`Ica Tally × ${buffs.ica_base_mult}`, dmgRaw]];

    if (this.lcHpConsumedTotal > 0 && data.lc_memosprite_extra_pct) {
      const extra = this.lcHpConsumedTotal * (data.lc_memosprite_extra_pct / 100);
      dmgRaw += extra;
      statSources.push(['LC HP-consumed extra DMG', extra]);
      details.lc_extra_dmg = Math.round(extra);
      this.lcHpConsumedTotal = 0;
    }

    const talentBonus = this.icaTalentStacks * buffs.talent_ica_dmg_per_stack / 100;
    // Memosprites are ally targets: receive Blade A6 (and E4) Zone DMG bonus.
    const bladeAllyBonus = (this.getBladeZoneAllyDmgBonusPct ? this.getBladeZoneAllyDmgBonusPct('Ica', {}) : 0) / 100;
    // Sunday: Ica is Hyacine's summon -> receives Skill/Ult (Beatified) DMG bonuses when Hyacine is the target.
    const sundayBonusPct = this.sundayPresent
      ? (this.getSundayDmgBonusPct('Hyacine', { sundaySummonOf: 'Hyacine' }, trace) || 0)
      : 0;
    const sundayBonus = sundayBonusPct / 100;
    const critMul = this.computeSharedCrit('Hyacine', {}, trace);
    const { defMul, resMul, vulnMul } = this.computeDefResVuln('Ica', {}, trace);
    const dmg = dmgRaw * (1 + talentBonus + bladeAllyBonus + sundayBonus) * critMul * defMul * resMul * vulnMul;

    const dmgBonusSources = [];
    if (talentBonus) dmgBonusSources.push([`Hyacine · Talent (${this.icaTalentStacks} stacks)`, talentBonus * 100]);
    if (bladeAllyBonus) dmgBonusSources.push(['MortenaxBlade · Zone ally DMG', bladeAllyBonus * 100]);
    for (const s of trace.dmgBonus) dmgBonusSources.push(s);
    this.captureDamageInstance({
      type: 'Memosprite',
      actorName: 'Ica',
      statType: 'Ica Tally',
      menuStat: tallyBefore,
      effectiveStat: tallyBefore,
      statSources,
      atkMul: 1,
      atkMulSources: [],
      mult: buffs.ica_base_mult,
      base: dmgRaw,
      dmgBonus: (talentBonus + bladeAllyBonus + sundayBonus) * 100,
      dmgBonusSources,
      critMul, cr: trace.cr, cd: trace.cd, crSources: trace.crSources, cdSources: trace.cdSources, crFixed: trace.crFixed,
      defRed: trace.defRed, defMul, defRedSources: trace.defRedSources,
      res: trace.res, resMul, resSources: trace.resSources,
      vuln: trace.vuln, vulnMul, vulnSources: trace.vulnSources,
      abyssMul: 1,
      damage: dmg,
      state: this.captureSnapshot('Hyacine', {}),
    });

    this.icaTally *= (1 - buffs.tally_clear_pct/100);
    details.tally_after_clear = Math.round(this.icaTally);
    details.ica_talent_bonus = Math.round(talentBonus*100);
    details.damage = Math.round(dmg);

    this.recordDamage('Ica', dmg, cycle);
    // Robin • Summeretto: Ica's attack counts as an ally/memosprite attack (Talent + Special Guest).
    if (this.robinOnAllyAttack) this.robinOnAllyAttack({ name: 'Ica' }, details, 'ica_attack');

    if (data.lc_enemy_dmg_taken_pct) {
      this.enemyDmgTakenDebuff = data.lc_enemy_dmg_taken_pct/100;
      this.enemyDmgTakenDebuffTurnsLeft = data.lc_enemy_dmg_taken_duration;
      details.enemy_vuln_debuff = `+${data.lc_enemy_dmg_taken_pct}%`;
      this.resetDebuffBudget();
      this.applyDebuff('Ica_lc_debuff', details);
    }

    this.pushLog({
      globalAv: Math.round(this.globalAv*10)/10,
      cycle,
      character: 'Ica',
      action: 'ica_attack',
      sp: this.skillPoints,
      nextAv: this.nextAvOf(actor.name),
      details: {...details},
    });

    if (this.characters.MortenaxBlade && this.zoneActive) {
      this.mortenaxChargeGain(actor, details, 0, 'ica_attack');
    }
  },

  applyHyacineUltHpBuff(details) {
    if (this.teamHpBuffApplied) {
      this.teamHpBuffTurnsLeft = this.configs.Hyacine.hyacine_buffs.ult_duration;
      details.team_hp_buff_refreshed = true;
      return;
    }
    this.teamHpBuffApplied = true;
    const buffs=this.configs.Hyacine.hyacine_buffs;
    this.pushHpBuff('hyacine_ult', buffs.ult_team_hp_pct, buffs.ult_team_hp_flat, details);
    this.teamHpBuffTurnsLeft = buffs.ult_duration;
  },

  removeTeamHpBuff() {
    this.popHpBuff('hyacine_ult');
    this.teamHpBuffApplied = false;
  },

  applyHyacineE1HpBuff(details) {
    if (this.hyacineEidolon < 1) return;
    if (!this.afterRain) return;
    if (this.e1HpBuffApplied) return;
    const buffs=this.configs.Hyacine.hyacine_buffs;
    this.pushHpBuff('hyacine_e1', buffs.e1_hp_pct, 0, details);
    this.e1HpBuffApplied = true;
  },

  removeE1HpBuff() {
    if (!this.e1HpBuffApplied) return;
    this.popHpBuff('hyacine_e1');
    this.e1HpBuffApplied = false;
  },

  hyacineSummonIca(actor,details) {
    if (actor.name!=='Hyacine' || actor.icaSummoned) return;
    const data=this.configs.Hyacine.ica;
    let gain=data.summon_energy;
    if (actor.icaFirstSummon) { gain+=data.first_summon_bonus; actor.icaFirstSummon=false; }
    this.gainEnergy(actor, gain, false);
    actor.icaSummoned=true;
    this.refreshGearSpdBuffs();
    details.ica_summoned=true;
    details.hyacine_energy=Math.round(actor.energy*10)/10;
  }
});
