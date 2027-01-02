// Character kit: aventurine_waveflair
Object.assign(Simulator.prototype, {
  applyAventurineStartBuffs() {
    if (!this.aventurinePresent) return;
    const data = this.configs.AventurineWaveflair;
    let elation = 0;
    if (data.spd >= data.a2_spd_threshold) {
      const excess = Math.min(data.spd - data.a2_spd_threshold, data.a2_max_extra_spd);
      elation += data.a2_elation_pct + excess * data.a2_elation_per_extra_spd;
    }
    // Official A4: when paired with other Elation characters, +20% team +80% self Elation.
    if (!this.aventurineSoleElation) {
      elation += (data.a4_multi_team_elation || 20) + (data.a4_multi_self_elation || 80);
    }
    data.elation_base = elation;
    this.aventurineElation = elation;
    this.aventurineCertifiedBanger = data.technique_used ? (data.cheers_fixed_punchline || 20) : 0;
    this.checkPunklordeForActor(this.characters.AventurineWaveflair);
    this.ahaInstantActive = true;
    this.ahaInstantActionPoints = 0;
    this.ahaInstantSpdBonus = 0;
    this.updateAhaInstantSpd();
  },

  aventurineAddLcStack() {
    if (!this.aventurinePresent) return;
    const data = this.configs.AventurineWaveflair;
    if (!data.lc_elation_per_stack) return;
    if (this.aventurineElationLcStacks >= data.lc_elation_max_stacks) return;
    this.aventurineElationLcStacks++;
    this.aventurineElation += data.lc_elation_per_stack;
    this.checkPunklordeForActor(this.characters.AventurineWaveflair);
  },

  aventurineGainFervor(amount, source) {
    if (!this.aventurinePresent) return;
    const data = this.configs.AventurineWaveflair;
    const prevFervor = this.aventurineFervor;
    this.aventurineFervor = Math.min(this.aventurineFervor + amount, data.fervor_max);
    if (!this.aventurineInsideAhaInstant
        && prevFervor < data.fervor_trigger
        && this.aventurineFervor >= data.fervor_trigger) {
      this.aventurineFireNormalCheers(source);
    }
  },

  aventurineGainPunchline(amount) {
    if (!this.aventurinePresent) return;
    this.aventurinePunchline += amount;
  },

  aventurineFireNormalCheers(triggerSource) {
    if (!this.aventurinePresent) return;
    const data = this.configs.AventurineWaveflair;
    const actor = this.characters.AventurineWaveflair;
    if (!actor) return;
    const cycle = this.cycleAt(this.globalAv);
    const fervorAtFire = this.aventurineFervor;
    this.aventurinePendingAllIn = true;

    const es = data.elation_skill;
    let totalMult = es.aoe_mult + es.bounces * es.bounce_mult + fervorAtFire * es.per_fervor_mult;
    // Outside Aha Instant, Cheers! evaluates with a fixed 20 Punchline.
    const punchlineUsed = data.cheers_fixed_punchline || 20;
    const isFua = this.aventurineSoleElation;
    if (isFua) this.notifyFollowup(actor);

    const dmg = this.elationDamage(actor, totalMult, punchlineUsed, { isFollowup: isFua });
    const details = {
      trigger: 'cheers',
      fervor_at_fire: fervorAtFire,
      punchline_used: punchlineUsed,
      elation_pct: Math.round(this.getElation(actor.name)*10)/10,
      counted_as_fua: isFua || undefined,
      damage: Math.round(dmg),
      total_mult: Math.round(totalMult*1000)/10,
      pending_all_in: true,
    };
    this.recordDamage('AventurineWaveflair', dmg, cycle);
    this.pushLog({
      globalAv: Math.round(this.globalAv*10)/10,
      cycle,
      character: 'AventurineWaveflair',
      action: 'elation_skill',
      sp: this.skillPoints,
      nextAv: this.nextAvOf('AventurineWaveflair'),
      details,
    });
    this.aventurineAddLcStack();
    const atkDetails = {};
    this.triggerAllyAttack(actor, atkDetails, 0, 'elation_skill');
    if (this.configs.Robin) this.mergeRobinLogDetails(details, atkDetails);
  },

  aventurineFireAhaInstantElation() {
    if (!this.aventurinePresent) return;
    const data = this.configs.AventurineWaveflair;
    const actor = this.characters.AventurineWaveflair;
    if (!actor) return;
    const cycle = this.cycleAt(this.globalAv);
    const isAllIn = this.aventurinePendingAllIn;
    const actionName = isAllIn ? 'all_in' : 'cheers';
    const fervorAtFire = this.aventurineFervor;

    if (isAllIn) {
      this.aventurinePendingAllIn = false;
      this.aventurineFervor = 0;
    }

    const es = data.elation_skill;
    let totalMult = es.aoe_mult + es.bounces * es.bounce_mult + fervorAtFire * es.per_fervor_mult;
    // Inside Aha Instant, uses accumulated team Punchline.
    const punchlineUsed = this.aventurinePunchline;
    const isFua = this.aventurineSoleElation;
    if (isFua) this.notifyFollowup(actor);

    const dmg = this.elationDamage(actor, totalMult, punchlineUsed, { isFollowup: isFua });
    const details = {
      trigger: actionName,
      in_aha_instant: true,
      fervor_at_fire: fervorAtFire,
      fervor_consumed: isAllIn ? fervorAtFire : 0,
      punchline_used: punchlineUsed,
      elation_pct: Math.round(this.getElation(actor.name)*10)/10,
      counted_as_fua: isFua || undefined,
      damage: Math.round(dmg),
      total_mult: Math.round(totalMult*1000)/10,
    };
    this.recordDamage('AventurineWaveflair', dmg, cycle);
    this.pushLog({
      globalAv: Math.round(this.globalAv*10)/10,
      cycle,
      character: 'AventurineWaveflair',
      action: 'elation_skill',
      sp: this.skillPoints,
      nextAv: this.nextAvOf('AventurineWaveflair'),
      details,
    });
    this.aventurineAddLcStack();
    const atkDetails = {};
    this.triggerAllyAttack(actor, atkDetails, 0, 'elation_skill');
    if (this.configs.Robin) this.mergeRobinLogDetails(details, atkDetails);
  },

  aventurineAllyAttackTrigger(actor, details, depth, source) {
    if (!this.aventurinePresent) return;
    if (actor.name === 'AventurineWaveflair') return;
    const data = this.configs.AventurineWaveflair;

    // Official A6: teammate Basic/Skill/FUA/Ult grants +48% CD to ALL allies for 3 turns.
    if (['basic', 'skill', 'ult', 'followup', 'ex1_followup', 'enhanced_skill'].includes(source)) {
      this.aventurineA6CdTurnsLeft = data.a6_team_cd_duration;
    }

    // Official Talent: teammate attack grants +1 Fervor & +1 Punchline.
    this.aventurineGainPunchline(1);
    if (this.aventurineSoleElation) {
      // Official A4 (sole Elation): +2 Certified Banger, +1 Punchline, +25 Aha Instant SPD.
      this.aventurineCertifiedBanger += (data.a4_sole_certified_banger_gain || 2);
      this.aventurineGainPunchline(1);
      if (this.ahaInstantSpdBonus === 0) {
        this.ahaInstantSpdBonus = data.a4_sole_aha_spd_bonus || 25;
        this.updateAhaInstantSpd();
      }
    }
    this.aventurineGainFervor(1, source);
  },

  processAhaInstantTurn(cycle) {
    const spdAtFire = this.ahaInstantSpd;
    const avAtFire = Math.round(this.globalAv*10)/10;
    const details = {event: 'aha_instant_fired', aha_spd: Math.round(spdAtFire*10)/10, av: avAtFire};
    this.ahaInstantActionPoints = 0;
    // Reset A4 sole-Elation SPD bonus at the end of Aha Instant.
    this.ahaInstantSpdBonus = 0;
    this.updateAhaInstantSpd();
    const nextAhaAv = Math.round((this.globalAv + BASE_ACTION_POINTS/this.ahaInstantSpd)*10)/10;
    this.pushLog({
      globalAv: avAtFire,
      cycle,
      character: 'Aha Instant',
      action: 'aha_instant',
      sp: this.skillPoints,
      nextAv: nextAhaAv,
      details,
    });
    this.resetDebuffBudget();
    if (this.aventurinePresent) {
      this.aventurineInsideAhaInstant = true;
      this.aventurineFireAhaInstantElation();
      this.aventurineInsideAhaInstant = false;
    }
  }
});
