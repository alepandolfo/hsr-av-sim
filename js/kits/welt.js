// Character kit: welt (post-4.2 "Novaflare")
// Model notes:
// - Enemy turns are flag-only markers: enemy debuffs tick down at the end of the
//   enemy's turn. Slow / Imprison / Weightless also modify enemy SPD (SPD% debuffs),
//   and Imprison (Ult 12%, Technique 20%) and Weightless attacks (4%, up to 8 per
//   enemy turn) delay the enemy's action. Weightless counts one trigger per ally
//   attack on the enemy (the sim treats each ally attack action as one hit).
// - Debuffs always land (no Effect RES / RNG): 75% Skill Slow, Pearls Ensnare chance.
// - Weightless is applied before the Ultimate's own damage (debuffs resolve before the
//   damage calculation), so E1 also triggers on the Ultimate that creates it.
// - Skill Slow is an on-hit effect applied after that hit's own damage, so the very
//   first Skill of a fight only triggers the Talent on hits 2-5 (4 instances).
// - Additional DMG instances (Talent / A4 / E1) never re-trigger the Talent.
// - A2 stacks once per Welt attack while Weightless is up, before that action's damage.
// - E3/E5 only raise skill levels; the stored multipliers are already the Lv.10/12
//   values, so they are no-ops. E6 is not modeled (build is E4).
Object.assign(Simulator.prototype, {
  applyWeltStartEffects() {
    const welt = this.characters.Welt;
    if (!welt) return;
    const data = this.configs.Welt;

    // A2 Retribution: at the start of battle Welt regenerates 30 Energy (ERR applies).
    let a2Energy = 0;
    if (data.a2_start_energy) a2Energy = this.gainEnergy(welt, data.a2_start_energy, false);

    // A6 Punishment: Effect Hit Rate above 40% grants +20% ATK per 10%, up to +80%.
    const perStack = data.a6_atk_pct_per_10_ehr || 20;
    const capStacks = Math.floor((data.a6_atk_pct_cap || 80) / perStack);
    const over = Math.max(0, (data.ehr || 0) - (data.a6_ehr_threshold || 40));
    const stacks = Math.min(Math.floor(over / 10), capStacks);
    const atkPct = stacks * perStack;
    welt.stacks.a6_atk_pct = atkPct;
    if (atkPct > 0) this.pushAtkBuff('Welt', 'welt_a6', atkPct, null);

    // Surface the battle-start bonuses on Welt's first action.
    welt.pendingTurnStartDetails = Object.assign({}, welt.pendingTurnStartDetails, {
      a6_atk_pct: atkPct,
      a2_start_energy: Math.round(a2Energy * 10) / 10,
    });
  },

  // A2 Retribution: +10% DMG per attack on a Weightless target (max 10 stacks).
  weltGainA2(actor, details) {
    if (!this.weltWeightlessActive) return;
    const data = this.configs.Welt;
    const cur = Math.min((actor.stacks.a2 || 0) + 1, data.a2_max_stacks || 10);
    actor.stacks.a2 = cur;
    this.pushDmgBuff(actor.name, 'welt_a2', cur * (data.a2_dmg_pct_per_stack || 10), null);
    details.a2_stacks = cur;
  },

  // Talent "Time Distortion": 100% ATK Additional DMG when hitting an already-Slowed target.
  weltTalentProc(actor, details) {
    const data = this.configs.Welt;
    const dmg = this.baseDamage(actor, data.talent_mult || 1.0);
    details.talent_dmg = (details.talent_dmg || 0) + dmg;
    // E2 Conflux of Stars: +3 Energy per Talent trigger (ERR applies).
    if (this.weltEidolon >= 2 && data.e2_talent_energy) {
      this.gainEnergy(actor, data.e2_talent_energy, false);
      details.e2_energy = (details.e2_energy || 0) + data.e2_talent_energy;
    }
    return dmg;
  },

  // Pearls of Sweat: on hit, Ensnare the target if it is not Ensnared yet (no re-application).
  weltTryEnsnare(details) {
    if (this.weltEnsnareActive) return;
    const data = this.configs.Welt;
    if ((data.lc_ensnare_chance || 0) <= 0) return;
    this.weltEnsnareActive = true;
    this.weltEnsnareTurnsLeft = data.ensnare_duration || 1;
    details.ensnare = true;
    this.applyDebuff('Welt_ensnare', details);
  },

  // Skill Slow: SPD -10% for 2 turns (debuffs always land in this sim).
  weltApplySlow(details) {
    const data = this.configs.Welt;
    const wasActive = this.weltSlowActive;
    this.weltSlowActive = true;
    this.weltSlowTurnsLeft = data.slow_duration || 2;
    this.recomputeEnemySpd();
    if (details) {
      if (!wasActive) details.welt_slow = true;
      else details.welt_slow_refreshed = true;
    }
  },

  // Ultimate Weightless: DEF -40%, SPD -5%, lasts 2 turns.
  weltApplyWeightless(details) {
    const data = this.configs.Welt;
    const wasActive = this.weltWeightlessActive;
    this.weltWeightlessActive = true;
    this.weltWeightlessTurnsLeft = data.weightless_duration || 2;
    this.recomputeEnemySpd();
    if (details && !wasActive) details.weightless = true;
  },

  // Imprison: 1 turn, action delayed by pct (Ult 12%, Technique 20%) and SPD -10%.
  weltApplyImprison(delayPct, details) {
    const data = this.configs.Welt;
    this.weltImprisonActive = true;
    this.weltImprisonTurnsLeft = data.imprison_duration || 1;
    const delayed = this.delayEnemyAction(delayPct);
    this.recomputeEnemySpd();
    if (details) {
      details.imprison = true;
      if (delayed > 0) details.enemy_action_delay = `+${delayPct}%`;
    }
  },

  // Weightless: each attack on the enemy delays its action by 4%, up to 8 times per enemy turn.
  weltWeightlessOnAllyAttack() {
    const data = this.configs.Welt || {};
    if (this.weltWeightlessDelaysThisTurn >= (data.weightless_delay_max_per_turn ?? 8)) return;
    this.weltWeightlessDelaysThisTurn++;
    this.delayEnemyAction(data.weightless_delay_pct ?? 4);
  },

  weltAttack(actor, kind, details) {
    const data = this.configs.Welt;
    this.weltGainA2(actor, details);

    const hits = kind === 'skill' ? (data.abilities.skill.hits || 5) : 1;
    const mult = data.abilities[kind].mult;
    let total = 0;
    let talentProcs = 0;

    for (let h = 0; h < hits; h++) {
      // Talent only fires on a target that is *already* Slowed.
      const alreadySlowed = this.weltSlowActive;
      total += this.baseDamage(actor, mult);
      if (h === 0) this.weltTryEnsnare(details);
      if (alreadySlowed) {
        total += this.weltTalentProc(actor, details);
        talentProcs++;
      }
      // The Skill's Slow is an on-hit effect and lands after that hit's own damage.
      // Re-applying it refreshes the 2-turn duration.
      if (kind === 'skill' && h === 0) this.weltApplySlow(details);
    }

    // A4 Judgment: +1 Additional DMG instance (80% of Basic / 120% of Skill multiplier).
    const a4Pct = kind === 'basic' ? (data.a4_basic_mult_pct || 0.80) : (data.a4_skill_mult_pct || 1.20);
    const a4Dmg = this.baseDamage(actor, mult * a4Pct);
    total += a4Dmg;
    details.a4_dmg = Math.round(a4Dmg);

    // E1 Legacy of Honor: Skill on a Weightless target adds 1 instance (40% of Ult multiplier).
    if (kind === 'skill' && this.weltWeightlessActive && this.weltEidolon >= 1) {
      total += this.baseDamage(actor, (data.e1_ult_mult_pct || 0.40) * data.abilities.ult.mult);
      details.e1_instance = true;
    }

    if (kind === 'skill') this.applyDebuff('Welt_slow', details);
    details.talent_procs = talentProcs;
    return total;
  },

  weltUlt(actor, details) {
    const data = this.configs.Welt;
    // Weightless + Imprison land with the Ultimate, before its damage resolves.
    this.weltApplyWeightless(details);
    this.weltApplyImprison(data.imprison_delay_pct ?? 12, details);
    this.applyDebuff('Welt_ult', details);

    this.weltGainA2(actor, details);

    const ult = data.abilities.ult;
    const hitMults = [
      ult.mult * (ult.hit1_pct ?? 0.10),
      ult.mult * (ult.hit2_pct ?? 0.90),
    ];
    let total = 0;
    let talentProcs = 0;
    for (let h = 0; h < hitMults.length; h++) {
      const alreadySlowed = this.weltSlowActive;
      total += this.baseDamage(actor, hitMults[h]);
      if (h === 0) this.weltTryEnsnare(details);
      if (alreadySlowed) {
        total += this.weltTalentProc(actor, details);
        talentProcs++;
      }
    }

    // E1 Legacy of Honor also triggers on the Ultimate.
    if (this.weltWeightlessActive && this.weltEidolon >= 1) {
      total += this.baseDamage(actor, (data.e1_ult_mult_pct || 0.40) * ult.mult);
      details.e1_instance = true;
    }
    details.talent_procs = talentProcs;

    // A6 Punishment: the Ultimate restores an extra 5 Energy (ERR applies).
    if (data.a6_ult_energy) this.gainEnergy(actor, data.a6_ult_energy, false);
    details.energy_after = Math.round(actor.energy * 10) / 10;
    return total;
  },
});
