// Character kit: huohuo
// Post-4.2 "Novaflare" values (gachabase / Prydwen). Model notes:
// - No enemy turns -> nobody is <=50% HP (talent secondary heal inactive) and
//   "lowest HP% ally" targets are mapped to the 1st lineup slot (same target as Lushaka).
// - Ult Energy restore is fixed (no ERR). A2 battle-start +30 Energy is modeled via
//   energy_start_pct. A6 +1 Energy per talent trigger IS affected by ERR.
// - E2 (anti-knockdown) and E4 (heal scaling on missing HP) are no-ops: no deaths, full HP.
Object.assign(Simulator.prototype, {
  applyHuohuoStartEffects() {
    if (!this.characters.Huohuo) return;
    const buffs = this.configs.Huohuo.huohuo_buffs;
    // A2 Fearful to Act: Divine Provision for 2 turns at battle start.
    this.huohuoGainDivineProvision(buffs.dp_start_duration || 2, null);
  },

  updateHuohuoE1Spd() {
    const should = !!(this.characters.Huohuo && this.huohuoEidolon >= 1 && this.huohuoDpActive);
    if (should === this.huohuoE1SpdActive) return;
    this.huohuoE1SpdActive = should;
    for (const name of this.characterOrder) {
      this.recomputeActorSpd(this.characters[name]);
    }
  },

  huohuoGainDivineProvision(duration, details) {
    if (!this.characters.Huohuo) return;
    const buffs = this.configs.Huohuo.huohuo_buffs;
    const dur = duration || (this.huohuoEidolon >= 1 ? (buffs.dp_duration_e1 || 4) : (buffs.dp_duration || 3));
    const wasActive = this.huohuoDpActive;
    this.huohuoDpActive = true;
    this.huohuoDpTurnsLeft = dur;
    this.huohuoDpTriggersUsed = 0; // trigger budget resets on (re)gain
    if (details) details.divine_provision = dur;
    if (!wasActive) this.updateHuohuoE1Spd();
  },

  huohuoHealingMultiplier() {
    const data = this.configs.Huohuo;
    let mult = 1 + (data.healing_boost || 0) / 100;
    // E1: Huohuo's Outgoing Healing +20% while Divine Provision is active.
    if (this.huohuoEidolon >= 1 && this.huohuoDpActive) {
      mult += (data.huohuo_buffs.e1_outgoing_healing || 20) / 100;
    }
    mult += this.getOutgoingHealingPct('Huohuo') / 100;
    return mult;
  },

  huohuoSkill(actor, details) {
    const data = this.configs.Huohuo;
    const buffs = data.huohuo_buffs;
    const mult = this.huohuoHealingMultiplier();
    const first = this.characterOrder[0];
    const heal = (data.hp * buffs.skill_main_pct / 100 + buffs.skill_main_flat) * mult;
    const adj = (data.hp * buffs.skill_adj_pct / 100 + buffs.skill_adj_flat) * mult;
    details.heal = Math.round(heal);
    details.heal_adj = Math.round(adj);
    // Sacerdos 4pc: Skill targets one ally (main target = 1st slot in sim).
    this.triggerGearHook('onAllyAbility', actor, first, details);
    // E6: healed target gains DMG% for 2 turns (main target = 1st slot in sim).
    if (this.huohuoEidolon >= 6) {
      this.pushDmgBuff(first, 'huohuo_e6', buffs.e6_dmg_bonus_pct, buffs.e6_duration);
      details.e6_dmg_buff = true;
    }
    this.notifyHeal(actor, details);
    // Skill also (re)gains Divine Provision (post-4.2).
    this.huohuoGainDivineProvision(undefined, details);
  },

  huohuoTalentHeal(target, details) {
    const data = this.configs.Huohuo;
    const buffs = data.huohuo_buffs;
    const maxTriggers = buffs.talent_max_triggers || 6;
    if (this.huohuoDpTriggersUsed >= maxTriggers) return false;
    const mult = this.huohuoHealingMultiplier();
    const heal = (data.hp * buffs.talent_heal_pct / 100 + buffs.talent_heal_flat) * mult;
    const first = this.characterOrder[0];
    details.heal = Math.round(heal);
    if (first !== target.name) details.heal_lowest = Math.round(heal);
    this.huohuoDpTriggersUsed++;
    details.dp_triggers = this.huohuoDpTriggersUsed;
    // A6: +1 Energy to Huohuo per trigger, affected by her ERR.
    this.gainEnergy(this.characters.Huohuo, buffs.a6_talent_energy || 1, false);
    // E6: each healed target gains DMG% for 2 turns.
    if (this.huohuoEidolon >= 6) {
      this.pushDmgBuff(target.name, 'huohuo_e6', buffs.e6_dmg_bonus_pct, buffs.e6_duration);
      if (first !== target.name) {
        this.pushDmgBuff(first, 'huohuo_e6', buffs.e6_dmg_bonus_pct, buffs.e6_duration);
      }
      details.e6_dmg_buff = true;
    }
    this.notifyHeal(this.characters.Huohuo, details);
    return true;
  },

  huohuoTurnStartTrigger(actor) {
    if (!this.huohuoDpActive) return;
    const buffs = this.configs.Huohuo.huohuo_buffs;
    if (this.huohuoDpTriggersUsed >= (buffs.talent_max_triggers || 6)) return;
    if (!actor.pendingTurnStartDetails) actor.pendingTurnStartDetails = {};
    this.huohuoTalentHeal(actor, actor.pendingTurnStartDetails);
  },

  huohuoUlt(actor, details) {
    const data = this.configs.Huohuo;
    const buffs = data.huohuo_buffs;
    const restorePct = buffs.ult_restore_pct;
    const atkPct = buffs.ult_atk_pct;
    const threshold = buffs.a4_energy_threshold || 160;
    let a4Applied = false;
    for (const name of this.characterOrder) {
      if (name === 'Huohuo') continue; // Ultimate excludes Huohuo herself
      const allyData = this.configs[name];
      if (!allyData) continue;
      // Energy restore only for allies that use Energy (Acheron does not);
      // the ATK buff applies to every other ally regardless.
      if (allyData.energy_max) {
        this.gainEnergy(this.characters[name], allyData.energy_max * restorePct / 100, true);
      }
      let pct = atkPct;
      if (allyData.energy_max >= threshold) {
        pct += buffs.a4_atk_bonus_pct || 24;
        a4Applied = true;
      }
      this.pushAtkBuff(name, 'huohuo_ult', pct, buffs.ult_atk_turns || 2);
    }
    details.huohuo_team_energy = restorePct;
    details.huohuo_atk_buff = `ATK +${atkPct}%${a4Applied ? ` (+${buffs.a4_atk_bonus_pct}% A4)` : ''}`;
    // Ultimate also (re)gains Divine Provision (post-4.2).
    this.huohuoGainDivineProvision(undefined, details);
  },

  huohuoAllyUltProcs(actor, details) {
    const data = this.configs.Huohuo;
    const buffs = data.huohuo_buffs;
    // Night of Fright: on ANY ally's Ultimate, heal the lowest-HP ally (1st slot)
    // and stack ATK on them (refreshes the stack buff duration).
    const nofHealPct = data.lc_heal_on_ally_ult_pct || 0;
    if (nofHealPct > 0) {
      const first = this.characterOrder[0];
      const mult = this.huohuoHealingMultiplier();
      const heal = this.configs[first].hp * nofHealPct / 100 * mult;
      this.huohuoNofStacks = Math.min(this.huohuoNofStacks + 1, data.lc_max_stacks || 5);
      const per = data.lc_atk_per_stack || 0;
      this.pushAtkBuff(first, 'nof', Math.round(this.huohuoNofStacks * per * 100) / 100, 2);
      details.nof_atk = Math.round(this.huohuoNofStacks * per * 10) / 10;
      details.nof_heal = Math.round(heal);
      this.notifyHeal(this.characters.Huohuo, details);
    }
    // Divine Provision trigger on an ally's Ultimate. Huohuo's own Ultimate re-gains
    // Divine Provision instead (handled in huohuoUlt), so it does not consume a trigger.
    if (actor.name !== 'Huohuo' && this.huohuoDpActive &&
        this.huohuoDpTriggersUsed < (buffs.talent_max_triggers || 6)) {
      this.huohuoTalentHeal(actor, details);
    }
  },
});
