// Character kit: mortenax_blade
Object.assign(Simulator.prototype, {
  activateCountdown() {
    if (!this.configs.MortenaxBlade) return;
    const cd = this.configs.MortenaxBlade;
    this.countdownActive = true;
    this.countdownSpd = cd.countdown_spd || 70;
    this.countdownActionPoints = 0;
  },

  delayCountdown(pct) {
    if (!this.countdownActive) return;
    // HSR rule: 1% action delay = deduct 100 action points
    const deductPoints = pct * ACTION_POINT_PER_PERCENT;
    this.countdownActionPoints -= deductPoints;
  },

  // Balefire Bind: applied by the Ultimate and re-applied by the Talent on every ally
  // attack while the Zone is active; lasts 2 turns on the enemy and is NOT removed
  // when the Zone is dispelled (it only expires on the enemy's turn).
  applyBalefireBind() {
    if (!this.configs.MortenaxBlade) return;
    this.bladeBalefireBindActive = true;
    this.bladeBalefireBindTurnsLeft = this.configs.MortenaxBlade.balefire_bind_duration || 2;
  },

  processCountdownTurn(cycle) {
    const details = {event: 'countdown_fired'};
    this.countdownActive = false;
    this.countdownActionPoints = 0;
    if (this.zoneActive) {
      this.zoneActive = false;
      details.zone_dispelled = true;
    }
    this.pushLog({
      globalAv: Math.round(this.globalAv*10)/10,
      cycle,
      character: 'Infinite Fury',
      action: 'countdown',
      sp: this.skillPoints,
      nextAv: 0,
      details,
    });
    this.resetDebuffBudget();
  },

  mortenaxChargeGain(actor,details,depth,source) {
    if (actor.name==='MortenaxBlade') return;
    const mblade=this.characters.MortenaxBlade;
    if (!mblade || !this.zoneActive) return;
    this.applyDebuff('Blade_field',details);
    this.bladeAddCharge(1, actor.name, details, depth, source);
  },

  bladeAddCharge(amount, triggerName, details, depth, source) {
    const mblade=this.characters.MortenaxBlade;
    if (!mblade || !this.zoneActive) return;
    const max = this.bladeChargeMax || this.configs.MortenaxBlade.charge_max || 9;
    mblade.stacks.charge=(mblade.stacks.charge||0)+amount;
    details.mblade_charge=mblade.stacks.charge;
    details.mblade_charge_max=max;
    if (mblade.stacks.charge>=max) {
      mblade.stacks.charge-=max;
      const lcEnergy=this.configs.MortenaxBlade.lc_energy_on_attack||0;
      const baseSkillEnergy = this.configs.MortenaxBlade.abilities.skill.energy_gain || 0;
      const refund = this.configs.MortenaxBlade.talent.energy_refund || 25;
      this.gainEnergy(mblade, refund + lcEnergy + baseSkillEnergy, false);
      const cycle=this.cycleAt(this.globalAv);
      this.resetDebuffBudget();
      const s = this.configs.MortenaxBlade.abilities.skill;
      let d=this.baseDamage(mblade, s.mult, {isFollowup:true});
      for (let b=0;b<s.bounces;b++) d+=this.baseDamage(mblade, s.mult_bounce, {isFollowup:true});
      const esDetails={triggered_by:triggerName, energy:Math.round(mblade.energy*10)/10,
        charge_reset:0, mblade_charge_max:max, lc_energy:lcEnergy||undefined, base_skill_energy:baseSkillEnergy,
        damage:Math.round(d)};
      if (this.bladeE1Enabled) {
        esDetails.e1_countdown_delay = `${this.configs.MortenaxBlade.e1_countdown_delay_pct}%`;
        this.delayCountdown(this.configs.MortenaxBlade.e1_countdown_delay_pct);
      }
      this.recordDamage('MortenaxBlade', d, cycle);
      this.notifyFollowup(mblade);
      this.pushLog({globalAv:Math.round(this.globalAv*10)/10,cycle,character:'MortenaxBlade',
        action:'enhanced_skill',sp:this.skillPoints,nextAv:this.nextAvOf('MortenaxBlade'),details:esDetails});
      this.resetDebuffBudget();
      // Extra Skill from Talent uses Skill's HP cost (and can feed E6 once per turn window).
      this.bladeConsumeHp(this.configs.MortenaxBlade.skill_hp_cost_pct || 10, esDetails, 'enhanced_skill');
      this.triggerAllyAttack(mblade,details,depth+1,'mblade_followup');
      if (this.configs.Robin && details) this.mergeRobinLogDetails(esDetails, details);
    }
  },

  bladeTriggerE6Charge(source, details) {
    const mblade=this.characters.MortenaxBlade;
    if (!mblade || !this.bladeE6Enabled || !this.zoneActive) return false;
    if (this.bladeE6TriggeredThisTurn) return false;
    this.bladeE6TriggeredThisTurn = true;
    const targetDetails = details || {};
    targetDetails.e6_charge = true;
    targetDetails.e6_source = source;
    this.bladeAddCharge(this.configs.MortenaxBlade.e6_charge_gain || 1, 'Blade E6', targetDetails, 0, 'e6');
    return true;
  },

  bladeConsumeHp(pct, details, source, triggerE6=true) {
    if (!details) details = {};
    if (pct > 0) details.blade_hp_cost_pct = (details.blade_hp_cost_pct || 0) + pct;
    if (triggerE6) this.bladeTriggerE6Charge(source, details);
  }
});
