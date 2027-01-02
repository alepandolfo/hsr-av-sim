// Character kit: Dan Heng • Permansor Terrae (Prydwen, May 2026).
// Model notes:
// - No enemy turns / HP / shields in sim -> shields, cleanses, signature healing and
//   E4 (-20% DMG taken) are not simulated; shield uptime is assumed always active
//   for Self-Enshrouded Recluse 4pc (+15% team CD) and Journey (+DMG%).
// - Bondmate = 1st lineup slot (same convention as Lushaka and Huohuo's lowest HP).
// - Souldragon acts on its own timeline at 165 SPD; Bondmate ATK-based Additional DMG
//   uses the Bondmate's own multipliers (CR/CD/DMG%/DEF/RES/vuln).
// - Unconditional ATK% from Though Worlds Apart is an out-of-combat menu stat and is
//   NOT added automatically (re-enter menu ATK when swapping LC).
Object.assign(Simulator.prototype, {
  applyDhptStartEffects() {
    if (!this.characters.DanHengPermansorTerrae) return;
    const actor = this.characters.DanHengPermansorTerrae;
    const data = this.configs.DanHengPermansorTerrae;
    const buffs = data.dhpt_buffs;

    // Combat start: Bondmate designated, A2 active, shield + Souldragon summoned,
    // A4 Sylvanity advances DHPT by 40% AV.
    this.dhptDesignateBondmate(actor, null);
    this.dhptApplyA2(actor, null);
    this.dhptApplyJourneyBuff();
    this.dhptSummonSouldragon(actor, null);
    if (buffs.a4_start_adv_pct) this.advance(actor, buffs.a4_start_adv_pct, 0);
    actor.pendingTurnStartDetails = {
      bondmate: this.dhptBondmate,
      souldragon_summoned: true,
      start_adv: buffs.a4_start_adv_pct,
    };
  },

  dhptDesignateBondmate(actor, details) {
    const bond = this.characterOrder[0] || actor.name;
    this.dhptBondmate = bond;
    if (details) details.bondmate = bond;
    return bond;
  },

  dhptSummonSouldragon(actor, details) {
    if (this.souldragonSummoned) return;
    this.souldragonSummoned = true;
    this.souldragonActionPoints = 0;
    if (details) details.souldragon_summoned = true;
  },

  // A2 Empyreanity: Bondmate gains ATK equal to 15% of DHPT's ATK.
  // Expressed as an equivalent ATK% on the Bondmate's menu ATK.
  dhptApplyA2(actor, details) {
    const bondName = this.dhptBondmate;
    if (!bondName || bondName === actor.name) return;
    const dhptAtk = this.configs[actor.name].atk || 0;
    const bondAtk = this.configs[bondName].atk || 0;
    if (!dhptAtk || !bondAtk) return;
    const extraAtk = dhptAtk * (this.configs[actor.name].dhpt_buffs.a2_bondmate_atk_pct / 100);
    const pct = (extraAtk / bondAtk) * 100;
    this.pushAtkBuff(bondName, 'dhpt_a2', pct, null);
    if (details) details.a2_bondmate_atk = Math.round(extraAtk);
  },

  // Journey, Forever Peaceful: allies with a Shield deal +DMG% (uptime assumed).
  dhptApplyJourneyBuff() {
    const pct = this.configs.DanHengPermansorTerrae?.lc_shield_dmg_bonus || 0;
    if (!pct) return;
    for (const name of this.characterOrder) {
      this.pushDmgBuff(name, 'dhpt_journey', pct, null);
    }
  },

  dhptOnSkill(actor, details) {
    const buffs = this.configs[actor.name].dhpt_buffs;
    this.dhptDesignateBondmate(actor, details);
    this.dhptSummonSouldragon(actor, details);
    this.dhptApplyA2(actor, details);
    details.shield_skill = `+${buffs.shield_skill_pct}% ATK +${buffs.shield_skill_flat} (${buffs.shield_duration}t)`;
    this.notifyShield(actor, details);
    // Sacerdos 4pc: Skill targets one ally (the designated Bondmate).
    this.triggerGearHook('onAllyAbility', actor, this.dhptBondmate, details);
  },

  // A4 Sylvanity: when the Bondmate attacks, DHPT gains +6 Energy and
  // Souldragon advances by +15% AV.
  dhptOnBondmateAttack(details, source) {
    const dhpt = this.characters.DanHengPermansorTerrae;
    if (!dhpt || !this.souldragonSummoned) return;
    const buffs = this.configs.DanHengPermansorTerrae.dhpt_buffs;
    const gained = this.gainEnergy(dhpt, buffs.a4_bondmate_energy, false);
    const blocked = this.configs.Robin && typeof this.robinAdvanceBlocked === 'function'
      && this.robinAdvanceBlocked(dhpt.name, 'Souldragon');
    if (!blocked) {
      const before = this.souldragonActionPoints;
      this.souldragonActionPoints = Math.min(
        before + buffs.a4_souldragon_adv_pct * ACTION_POINT_PER_PERCENT,
        BASE_ACTION_POINTS
      );
      if (details && this.souldragonActionPoints > before) {
        details.a4_energy = Math.round(gained * 10) / 10;
        details.a4_souldragon_adv = buffs.a4_souldragon_adv_pct;
      }
    } else if (details) {
      details.special_guest_advance_blocked = true;
    }
  },

  dhptUlt(actor, details) {
    const data = this.configs[actor.name];
    const buffs = data.dhpt_buffs;
    const bondName = this.dhptDesignateBondmate(actor, details);
    const bondActor = this.characters[bondName];

    let dmg = this.baseDamage(actor, data.abilities.ult.mult);
    details.ult_shield = `+${buffs.shield_skill_pct}% ATK +${buffs.shield_skill_flat}`;
    this.notifyShield(actor, details);
    this.dhptSummonSouldragon(actor, details);

    // Enhance Souldragon for 2 actions (+2 with E2) and boost its AV by 100% (E2).
    this.souldragonEnhancedActions = buffs.ult_fua_actions
      + (this.dhptEidolon >= 2 ? (buffs.e2_extra_fua_actions || 0) : 0);
    details.enhanced_actions = this.souldragonEnhancedActions;
    if (this.dhptEidolon >= 2) {
      const blocked = this.configs.Robin && typeof this.robinAdvanceBlocked === 'function'
        && this.robinAdvanceBlocked(actor.name, 'Souldragon');
      if (!blocked) {
        this.souldragonActionPoints = Math.min(
          this.souldragonActionPoints + buffs.e2_fua_adv_pct * ACTION_POINT_PER_PERCENT,
          BASE_ACTION_POINTS
        );
        details.e2_souldragon_adv = buffs.e2_fua_adv_pct;
      }
    }

    // E1: +1 SP and Bondmate +18% All-Type RES PEN for 3 turns.
    if (this.dhptEidolon >= 1) {
      this.addSp(buffs.e1_sp);
      this.dhptE1TurnsLeft = buffs.e1_duration;
      details.e1_sp = buffs.e1_sp;
      details.e1_res_pen = `+${buffs.e1_bondmate_res_pen_pct}% (${bondName}, ${buffs.e1_duration}t)`;
    }

    // E6: Bondmate deals Additional DMG (330% Bondmate ATK, AoE) on DHPT's Ult.
    if (this.dhptEidolon >= 6 && bondActor) {
      const addl = this.baseDamage(bondActor, buffs.e6_ult_addl_mult, { isUltDmg: false, isUltAttack: false });
      dmg += addl;
      details.e6_addl_dmg = Math.round(addl);
    }

    // Though Worlds Apart: Redoubt for 3 turns after Ult. Only the Bondmate has
    // summons (Souldragon), so only Bondmate gets the extra summon bonus.
    if (data.lc_redoubt_dmg_pct) {
      const dur = data.lc_duration || 3;
      for (const name of this.characterOrder) {
        const pct = data.lc_redoubt_dmg_pct + (name === bondName ? (data.lc_redoubt_summon_pct || 0) : 0);
        this.pushDmgBuff(name, 'dhpt_redoubt', pct, dur);
      }
      details.redoubt = `+${data.lc_redoubt_dmg_pct}% DMG (+${data.lc_redoubt_summon_pct || 0}% ${bondName}, ${dur}t)`;
      if (data.lc_heal_pct) {
        details.lc_heal = `${data.lc_heal_pct}% ATK all + ${data.lc_heal_lowest_pct || data.lc_heal_pct}% lowest`;
        if (this.robinOnAllyHealOrShield) this.robinOnAllyHealOrShield(actor, details, 'heal');
      }
    }
    return dmg;
  },

  nextAvOfSouldragon() {
    if (!this.souldragonSummoned || !this.souldragonSpd) return 0;
    return Math.round((this.globalAv + (BASE_ACTION_POINTS - this.souldragonActionPoints) / this.souldragonSpd) * 10) / 10;
  },

  processSouldragonTurn(cycle) {
    if (!this.dhptPresent || !this.souldragonSummoned) return;
    const dhpt = this.characters.DanHengPermansorTerrae;
    const data = this.configs.DanHengPermansorTerrae;
    const buffs = data.dhpt_buffs;
    const bondName = this.dhptBondmate || this.characterOrder[0];
    const bondActor = this.characters[bondName];
    const details = {
      source: 'Souldragon',
      cleanse: 1,
      shield_talent: `+${buffs.shield_talent_pct}% ATK +${buffs.shield_talent_flat}`,
      shield_a6: `+5% ATK +100 (${this.characterOrder[0]})`,
    };
    this.notifyShield(dhpt, details);

    let dmg = 0;
    if (this.souldragonEnhancedActions > 0) {
      const e2Mult = this.dhptEidolon >= 2 ? (buffs.e2_fua_dmg_mult || 1) : 1;
      // Sunday: Souldragon is the Bondmate's summon -> receives Sunday's summon bonuses
      // when the Bondmate is the Skill/Ult target (sundaySummonOf is ignored without Sunday).
      const dhptPart = this.baseDamage(dhpt, buffs.ult_fua_dhpt_mult, {
        isFollowup: true, isUltDmg: false, isUltAttack: false, sundaySummonOf: bondName,
      });
      let bondPart = 0;
      let a6Part = 0;
      if (bondActor) {
        bondPart = this.baseDamage(bondActor, buffs.ult_fua_bondmate_mult * e2Mult, {
          isFollowup: true, isUltDmg: false, isUltAttack: false, sundaySummonOf: bondName,
        });
        // A6 Sublimity: +40% Bondmate ATK Additional DMG on highest-HP enemy.
        a6Part = this.baseDamage(bondActor, buffs.a6_fua_mult * e2Mult, {
          isFollowup: true, isUltDmg: false, isUltAttack: false, sundaySummonOf: bondName,
        });
      }
      dmg = dhptPart + bondPart + a6Part;
      details.souldragon_enhanced = true;
      details.fua_dhpt = Math.round(dhptPart);
      details.fua_bondmate = Math.round(bondPart);
      details.fua_a6 = Math.round(a6Part);
      this.souldragonEnhancedActions--;
      details.enhanced_actions_left = this.souldragonEnhancedActions;
      this.recordDamage('Souldragon', dmg, cycle);
    }

    this.souldragonActionPoints = 0;
    if (dmg > 0) {
      details.damage = Math.round(dmg);
      // Robin • Summeretto: Souldragon's attack counts as an ally/memosprite attack (Talent + Special Guest).
      if (this.robinOnAllyAttack) this.robinOnAllyAttack({ name: 'Souldragon' }, details, 'souldragon_attack');
    }
    this.pushLog({
      globalAv: Math.round(this.globalAv * 10) / 10,
      cycle,
      character: 'Souldragon',
      action: 'souldragon_attack',
      sp: this.skillPoints,
      nextAv: this.nextAvOfSouldragon(),
      details,
    });
  },
});
