// Character kit: acheron
Object.assign(Simulator.prototype, {
  acheronAbyssMultiplier() {
    const data = this.configs.Acheron;
    if (!data) return 1;
    const others = this.acheronOtherNihility || 0;
    if (others >= 2) return data.a4_other_nihility_2 || 1.60;
    if (others === 1) {
      return this.acheronE2Enabled
        ? (data.a4_other_nihility_2 || 1.60)
        : (data.a4_other_nihility_1 || 1.15);
    }
    return this.acheronE2Enabled ? (data.a4_other_nihility_1 || 1.15) : 1.0;
  },

  acheronE6UltDmgOpts() {
    // E6: Basic ATK / Skill are considered Ultimate DMG, but are not "using Ultimate" (Blade E2).
    return this.acheronE6Enabled ? { isUltDmg: true, isUltAttack: false, ultDmgBonus: true } : undefined;
  },

  gainSlashedDream(acheron,amount,details,tag) {
    const maxSd = this.configs.Acheron?.slashed_dream_max || 9;
    const maxQa = this.configs.Acheron?.quadrivalent_ascendance_max || 3;
    for (let k=0;k<amount;k++) {
      const sd=acheron.stacks.slashed_dream||0;
      const qa=acheron.stacks.quadrivalent_ascendance||0;
      if (sd<maxSd) acheron.stacks.slashed_dream=sd+1;
      else if (qa<maxQa) acheron.stacks.quadrivalent_ascendance=qa+1;
      else break;
    }
    details[`sd_${tag}`]=acheron.stacks.slashed_dream;
    if (acheron.stacks.quadrivalent_ascendance) details[`qa_${tag}`]=acheron.stacks.quadrivalent_ascendance;
  },

  applyDebuff(sourceName,details) {
    const acheron=this.characters.Acheron;
    if (!acheron) return;
    if (acheron.sdGainedFromDebuffThisAction) { details[`sd_capped_${sourceName}`]=true; return; }
    acheron.sdGainedFromDebuffThisAction=true;
    this.gainSlashedDream(acheron,1,details,`debuff_${sourceName}`);
    acheron.stacks.crimson_knot = Math.min((acheron.stacks.crimson_knot||0) + 1, 9);
    details[`ck_debuff_${sourceName}`] = acheron.stacks.crimson_knot;
  },

  tryAcheronEX(triggerLabel, depth) {
    if (!this.acheronEXEnabled) return;
    this.exQueue.push({ triggerLabel, depth });
  },

  flushExQueue() {
    if (this.flushingEx) return;
    this.flushingEx = true;
    try {
      while (this.exQueue.length > 0) {
        const item = this.exQueue.shift();
        const acheron = this.characters.Acheron;
        if (!acheron || !this.acheronEXEnabled) continue;
        if (acheron.acheronFollowupUsedThisTurn) continue;
        if ((acheron.stacks.crimson_knot || 0) <= 0) continue;

        acheron.acheronFollowupUsedThisTurn = true;
        this.notifyFollowup(acheron);
        this.resetDebuffBudget();
        const ex1Details = { acheron_ex1: true, triggered_by: item.triggerLabel };
        const ex1Data = this.configs.Acheron.ex1_followup;
        this.gainSlashedDream(acheron, ex1Data.slashed_dream_gain ?? 1, ex1Details, 'ex1_base');
        acheron.stacks.crimson_knot = Math.min((acheron.stacks.crimson_knot||0) + (ex1Data.crimson_knot_gain ?? 1), 9);
        ex1Details.ck_ex1_base = acheron.stacks.crimson_knot;
        const lcGain = this.configs.Acheron.lc_slashed_dream_on_followup || 0;
        if (lcGain) {
          this.gainSlashedDream(acheron, lcGain, ex1Details, 'lc_followup');
          acheron.stacks.crimson_knot = Math.min((acheron.stacks.crimson_knot||0) + lcGain, 9);
          ex1Details.ck_lc_followup = acheron.stacks.crimson_knot;
        }

        // Acheron EX counts as Ultimate DMG (and is already a Follow-Up ATK).
        let ex1Dmg = this.baseDamage(acheron, ex1Data.mult_main, {dmgBonus:(this.configs.Acheron.lc_ult_dmg_bonus||0)/100, isFollowup:true, isUltDmg:true});
        for (let b=0; b<ex1Data.bounces; b++) {
          ex1Dmg += this.baseDamage(acheron, ex1Data.mult_bounce, {dmgBonus:(this.configs.Acheron.lc_ult_dmg_bonus||0)/100, isFollowup:true, isUltDmg:true});
        }
        ex1Details.damage = Math.round(ex1Dmg);
        this.recordDamage('Acheron', ex1Dmg, this.cycleAt(this.globalAv));

        this.pushLog({
          globalAv: Math.round(this.globalAv*10)/10,
          cycle: this.cycleAt(this.globalAv),
          character: 'Acheron',
          action: 'ex1_followup',
          sp: this.skillPoints,
          nextAv: this.nextAvOf('Acheron'),
          details: ex1Details,
        });
        this.resetDebuffBudget();

        if (this.characters.MortenaxBlade && this.zoneActive) {
          this.mortenaxChargeGain(acheron, ex1Details, item.depth+1, 'acheron_ex1_attack');
        }
      }
    } finally {
      this.flushingEx = false;
    }
  }
});
