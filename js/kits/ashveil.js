// Character kit: ashveil
Object.assign(Simulator.prototype, {
  ashveilGluttonyCap() {
    const data = this.configs.Ashveil;
    if (!data) return 12;
    return this.ashveilE2Enabled ? (data.e2_gluttony_max || 18) : (data.gluttony_max || 12);
  },

  ashveilGainGluttony(ashveil, amount, details, tag) {
    const cap = this.ashveilGluttonyCap();
    const before = ashveil.stacks.gluttony || 0;
    const requested = Math.max(0, amount || 0);
    ashveil.stacks.gluttony = Math.min(before + requested, cap);
    const actual = ashveil.stacks.gluttony - before;
    // E6 tracks total Gluttony gained (including stacks later consumed).
    this.ashveilGluttonyGained = (this.ashveilGluttonyGained || 0) + actual;
    if (details && tag) {
      details[`gluttony_${tag}_before`] = before;
      details[`gluttony_${tag}_after`] = ashveil.stacks.gluttony;
      if (this.ashveilE6Enabled) details.gluttony_gained_total = this.ashveilGluttonyGained;
    }
    return actual;
  },

  ashveilTalentFollowup(actor, details, depth, source, opts) {
    opts = opts || {};
    const ashveil = this.characters.Ashveil;
    if (!ashveil || !this.ashveilBaitActive) return null;
    const data = this.configs.Ashveil;
    const talent = data.talent;
    const enhanced = !!opts.enhanced;
    const consumeCharge = opts.consumeCharge !== false;
    if (consumeCharge) {
      if ((ashveil.stacks.charge || 0) < (talent.charge_cost || 1)) return null;
      ashveil.stacks.charge -= (talent.charge_cost || 1);
    }

    // Official kit: the ally-triggered Bait Talent regenerates 8 fixed Energy (unaffected by ERR).
    // The enhanced FUA launched by Ultimate does not grant this Energy.
    let energyGained = 0;
    if (!enhanced) energyGained = this.gainEnergy(ashveil, talent.bait_energy, true);
    const cycle = this.cycleAt(this.globalAv);
    this.resetDebuffBudget();
    const fuDetails = Object.assign({
      triggered_by: actor.name,
      source: source || 'ally_attack',
      enhanced_followup: enhanced || undefined,
      energy: Math.round(ashveil.energy * 10) / 10,
      energy_gained: energyGained ? Math.round(energyGained * 10) / 10 : undefined,
      charge: ashveil.stacks.charge,
    }, details || {});

    if (data.lc_followup_applies_debuff) {
      this.applyDebuff('Ashveil_followup', fuDetails);
    }

    const a4DmgPct = (data.a4_fua_dmg_pct ?? 80) / 100;
    const a4PerGluttonyPct = (data.a4_fua_dmg_per_gluttony_pct ?? 10) / 100;
    const gluttonyBefore = ashveil.stacks.gluttony || 0;
    const gluttonyBonus = gluttonyBefore * a4PerGluttonyPct;
    const fuaDmgBonus = a4DmgPct + gluttonyBonus + ((data.lc_followup_dmg_bonus || 0) / 100);

    let dmg = this.baseDamage(ashveil, talent.mult, {
      dmgBonus: fuaDmgBonus,
      isFollowup: true,
    });
    let extraHits = 0;
    let gluttonyConsumed = 0;

    if (enhanced) {
      // Enhanced FUA (Ult): for every 4 Gluttony possessed, consume 4 to deal an extra 200% ATK hit.
      while ((ashveil.stacks.gluttony || 0) >= 4) {
        ashveil.stacks.gluttony -= 4;
        gluttonyConsumed += 4;
        extraHits++;
        dmg += this.baseDamage(ashveil, talent.mult, {
          dmgBonus: fuaDmgBonus,
          isFollowup: true,
        });
      }
      if (gluttonyConsumed > 0) {
        fuDetails.gluttony_consumed = gluttonyConsumed;
        fuDetails.extra_fua_hits = extraHits;
        if (this.ashveilE2Enabled) {
          const refund = Math.floor(gluttonyConsumed * ((data.e2_refund_pct || 35) / 100));
          if (refund > 0) {
            const beforeRefund = ashveil.stacks.gluttony || 0;
            ashveil.stacks.gluttony = Math.min(beforeRefund + refund, this.ashveilGluttonyCap());
            fuDetails.gluttony_refund = ashveil.stacks.gluttony - beforeRefund;
            fuDetails.gluttony_after_refund = ashveil.stacks.gluttony;
          }
        }
      }
    }

    fuDetails.damage = Math.round(dmg);
    fuDetails.gluttony_before = gluttonyBefore;
    fuDetails.a4_fua_dmg_bonus_pct = Math.round(fuaDmgBonus * 1000) / 10;
    this.recordDamage('Ashveil', dmg, cycle);
    this.notifyFollowup(ashveil);

    if (data.lc_followup_applies_debuff) {
      this.tameStacks = Math.min(this.tameStacks + 1, 2);
      fuDetails.tame = this.tameStacks;
    }

    // Only the ally-triggered Bait Talent FUA grants Gluttony afterwards (live kit).
    // The enhanced FUA launched by Ultimate does not.
    if (!enhanced) {
      const gain = talent.gluttony_gain || 0;
      if (gain > 0) this.ashveilGainGluttony(ashveil, gain, fuDetails, 'fua');
    }
    fuDetails.gluttony_after = ashveil.stacks.gluttony;

    this.pushLog({
      globalAv: Math.round(this.globalAv * 10) / 10,
      cycle,
      character: 'Ashveil',
      action: 'followup',
      sp: this.skillPoints,
      nextAv: this.nextAvOf('Ashveil'),
      details: fuDetails,
    });
    this.resetDebuffBudget();

    if (this.characters.MortenaxBlade && this.zoneActive) {
      this.mortenaxChargeGain(ashveil, fuDetails, depth + 1, enhanced ? 'ashveil_enhanced_followup' : 'ashveil_followup');
    }
    return fuDetails;
  },

  ashveilBaitTrigger(actor, details, depth, source) {
    if (actor.name === 'Ashveil') return;
    return this.ashveilTalentFollowup(actor, details, depth, source, { enhanced: false, consumeCharge: true });
  }
});
