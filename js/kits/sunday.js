// Character kit: Sunday (Imaginary, Harmony) — gachabase release 4.8.0 (Skill/Ult/Talent Lv.10, Basic Lv.6).
// Model notes:
// - No enemy turns / HP in sim: A6 Haven in Palm (dispel 1 debuff) and "knocked down dispels
//   The Beatified" are no-ops.
// - Skill target = 1st lineup slot; if Sunday himself is 1st, the next ally. In solo Sunday
//   targets himself (buffs apply, but no action advance on Harmony and no Beatified/SP refund).
// - Ultimate target = the same ally, excluding Sunday himself. In solo there is no valid ally
//   target: the Ultimate is still cast (cost paid, Ult Energy gain), with no Energy restore /
//   Beatified. E2's first-Ult SP recovery still happens.
// - "Immediate action" = 100% action advance on the ally and their summon. It is NOT applied
//   to allies following the Path of Harmony (per kit). Dan Heng • Permansor Terrae's
//   Souldragon gets +100% AV when the Bondmate is targeted; Ica has no own timeline in sim.
// - "Target has a summon": Hyacine with Ica summoned (icaSummoned) or the Bondmate of
//   Dan Heng • Permansor Terrae (Souldragon summoned). If the Bondmate is targeted, the
//   Souldragon receives the Skill/Ult/E1 bonuses (E1: 40% DEF ignore for the summon).
// - Skill DMG boost is additive: 30% + 50% (target has a summon) = 80% (Lv.12: 33% + 55% = 88%),
//   lasting 2 turns, applied to the ally and their summon.
// - Talent CR (+20%, 3 turns; E5 Lv.12 +22%; E6: up to 3 stacks, 4 turns, also applied by Ult),
//   E1 DEF ignore (16% ally / 40% summon, 2 turns) and Technique (+50% DMG, 2 turns) are
//   tracked per ally and tick at the END of the holder's turn only if already active at the
//   start of that turn (Sparkle convention); the immediate turn granted by Skill counts as
//   the first of those turns.
// - The Beatified: CD +30% of Sunday's CD + 12% (Lv.12: 33.6% + 12.8%), snapshotted from
//   Sunday's effective CD at cast; lasts 3 turns and decreases at the start of every Sunday
//   turn; only the most recent Ult target keeps it. E2 +30% DMG applies to The Beatified
//   (ally and their summon).
// - Energy: A4 +25 at battle start and E4 +8 at the start of Sunday's turns are affected by
//   ERR. Ult ally Energy restore = max(20% of target Max Energy, 40 from A2), fixed (no ERR);
//   skipped for allies without an Energy bar (Acheron).
// - E2: first Ult recovers 2 SP (respects the SP cap). E3: Basic Lv.7 + Ult Lv.12.
//   E5: Skill/Talent Lv.12. E6 excess CR -> CD: while the holder has the Talent CR boost and
//   their CR exceeds 100%, every 1% excess grants +2% CD (CR still counted capped at 100%).
// - LC But the Battle Isn't Over: ERR is already reflected in the menu ERR field (not added
//   again); Ult on ally gives +1 SP once every 2 ally-targeted Ultimates; after Skill, the next
//   ally to start a turn (not Sunday; summons do not consume it) deals +30..50% DMG for that turn.
// - Sacerdos 4pc: Sunday's Skill/Ult trigger the generic relic hook (applySacerdos4pc in engine.js).
Object.assign(Simulator.prototype, {
  sundayGetState(actor) {
    if (!actor) return {};
    if (!actor.sunday) {
      actor.sunday = {
        skillDmgPct:0, skillTurns:0, skillPending:false,
        talentStacks:0, talentTurns:0, talentPending:false,
        e1Turns:0, e1Pending:false,
        techPct:0, techTurns:0, techPending:false,
      };
    }
    return actor.sunday;
  },

  sundaySkillTarget() {
    const first = this.characterOrder[0];
    if (first && first !== 'Sunday') return first;
    const next = this.characterOrder.find(n => n !== 'Sunday');
    return next || 'Sunday';
  },

  sundayAllyTarget() {
    const first = this.characterOrder[0];
    if (first && first !== 'Sunday') return first;
    return this.characterOrder.find(n => n !== 'Sunday') || null;
  },

  sundayHasSummon(name) {
    if (name === 'Hyacine' && this.characters.Hyacine) return !!this.characters.Hyacine.icaSummoned;
    if (this.dhptPresent && this.souldragonSummoned && this.dhptBondmate === name) return true;
    return false;
  },

  sundayIsHarmony(name) {
    const path = this.configs[name]?.path || CHARACTER_LIBRARY[name]?.path;
    return path === 'Harmony';
  },

  applySundayStartEffects() {
    if (!this.characters.Sunday) return;
    const actor = this.characters.Sunday;
    const buffs = this.configs.Sunday.sunday_buffs;
    // A4 Exalted Sweep: regenerates 25 Energy when battle starts (ERR applies).
    const before = actor.energy;
    this.gainEnergy(actor, buffs.a4_start_energy ?? 25, false);
    const gained = Math.round((actor.energy - before) * 10) / 10;
    actor.pendingTurnStartDetails = Object.assign(actor.pendingTurnStartDetails || {}, {
      sunday_a4_energy: gained,
    });
  },

  sundayOnTurnStart(actor) {
    const st = this.sundayGetState(actor);
    if (st.skillTurns > 0) st.skillPending = true;
    if (st.talentTurns > 0) st.talentPending = true;
    if (st.e1Turns > 0) st.e1Pending = true;
    if (st.techTurns > 0) st.techPending = true;

    // Heir (LC): next ally taking action (except the wearer) gets +DMG% for this turn.
    const lcPct = this.configs.Sunday.lc_next_ally_dmg_pct || 0;
    if (lcPct > 0 && actor.name !== 'Sunday' && this.sundayLcNextAllyArmed && !this.sundayLcNextAllyTarget) {
      this.sundayLcNextAllyTarget = actor.name;
    }

    if (actor.name === 'Sunday') {
      // The Beatified: duration -1 at the start of each of Sunday's turns.
      if (this.sundayBeatifiedTarget && this.sundayBeatifiedTurnsLeft > 0) {
        this.sundayBeatifiedTurnsLeft--;
        if (this.sundayBeatifiedTurnsLeft <= 0) {
          this.sundayBeatifiedTarget = null;
          this.sundayBeatifiedCdValue = 0;
        }
      }
      // E4 Sculpture's Preamble: regenerates 8 Energy when the turn starts (ERR applies).
      if (this.sundayE4Enabled) {
        const buffs = this.configs.Sunday.sunday_buffs;
        const before = actor.energy;
        this.gainEnergy(actor, buffs.e4_turn_energy ?? 8, false);
        const gained = Math.round((actor.energy - before) * 10) / 10;
        actor.pendingTurnStartDetails = Object.assign(actor.pendingTurnStartDetails || {}, {
          sunday_e4_energy: gained,
        });
        if (actor.energy >= this.configs.Sunday.abilities.ult.energy_cost) {
          this.checkUltimates();
        }
      }
    }
  },

  sundayOnTurnEnd(actor) {
    const st = actor.sunday;
    if (st) {
      if (st.skillTurns > 0) {
        if (st.skillPending) {
          st.skillTurns--;
          if (st.skillTurns <= 0) { st.skillTurns = 0; st.skillDmgPct = 0; }
        }
      }
      st.skillPending = false;
      if (st.talentTurns > 0) {
        if (st.talentPending) {
          st.talentTurns--;
          if (st.talentTurns <= 0) { st.talentTurns = 0; st.talentStacks = 0; }
        }
      }
      st.talentPending = false;
      if (st.e1Turns > 0) {
        if (st.e1Pending) {
          st.e1Turns--;
          if (st.e1Turns <= 0) st.e1Turns = 0;
        }
      }
      st.e1Pending = false;
      if (st.techTurns > 0) {
        if (st.techPending) {
          st.techTurns--;
          if (st.techTurns <= 0) { st.techTurns = 0; st.techPct = 0; }
        }
      }
      st.techPending = false;
    }
    // Heir (LC): the +DMG% lasts only for this ally's turn.
    if (this.sundayLcNextAllyTarget === actor.name) {
      this.sundayLcNextAllyArmed = false;
      this.sundayLcNextAllyTarget = null;
    }
  },

  sundayTryTechnique(targetName, details) {
    const data = this.configs.Sunday;
    if (!data || !data.technique_used || this.sundayTechniqueApplied || !targetName) return;
    const target = this.characters[targetName];
    if (!target) return;
    const buffs = data.sunday_buffs;
    const st = this.sundayGetState(target);
    st.techPct = buffs.technique_dmg_pct ?? 50;
    st.techTurns = buffs.technique_duration ?? 2;
    st.techPending = false;
    this.sundayTechniqueApplied = true;
    if (details) details.sunday_technique = `+${st.techPct}% (${st.techTurns}t)`;
  },

  sundayApplyTalent(targetName, details) {
    const buffs = this.configs.Sunday.sunday_buffs;
    const target = this.characters[targetName];
    if (!target) return;
    const st = this.sundayGetState(target);
    const maxStacks = this.sundayE6Enabled ? (buffs.e6_talent_max_stacks ?? 3) : 1;
    const dur = (buffs.talent_duration ?? 3) + (this.sundayE6Enabled ? (buffs.e6_talent_duration_bonus ?? 1) : 0);
    st.talentStacks = Math.min(st.talentStacks + 1, maxStacks);
    st.talentTurns = dur;
    st.talentPending = false;
    const pct = buffs.talent_cr_pct ?? 20;
    if (details) {
      details.sunday_talent_cr = `+${pct * st.talentStacks}% CR (${st.talentTurns}t${st.talentStacks > 1 ? `, ×${st.talentStacks}` : ''})`;
    }
  },

  sundaySkill(actor, details) {
    const buffs = this.configs.Sunday.sunday_buffs;
    const targetName = this.sundaySkillTarget();
    const target = this.characters[targetName];
    details.sunday_target = targetName;

    // Skill DMG boost: 30% (+50% additive if the target has a summon), 2 turns.
    const hasSummon = this.sundayHasSummon(targetName);
    let dmgPct = buffs.skill_dmg_pct ?? 30;
    if (hasSummon) dmgPct += buffs.skill_summon_bonus_pct ?? 50;
    const dur = buffs.skill_duration ?? 2;
    const st = this.sundayGetState(target);
    st.skillDmgPct = dmgPct;
    st.skillTurns = dur;
    st.skillPending = false;
    details.sunday_skill_dmg = `+${dmgPct}% (${dur}t)${hasSummon ? ' (summon)' : ''}`;

    // After using Skill on The Beatified, recovers 1 Skill Point.
    if (this.sundayBeatifiedTarget === targetName && this.sundayBeatifiedTurnsLeft > 0) {
      const applied = this.addSp(1);
      if (applied) details.sunday_sp_refund = applied;
    }

    // Talent: target's CRIT Rate up.
    this.sundayApplyTalent(targetName, details);

    // Technique: first ability used on an ally target.
    this.sundayTryTechnique(targetName, details);

    // E1: target ignores 16% DEF (their summon ignores 40% DEF).
    if (this.sundayE1Enabled) {
      const e1Dur = buffs.e1_duration ?? 2;
      st.e1Turns = e1Dur;
      st.e1Pending = false;
      details.sunday_e1 = `-${buffs.e1_def_ignore_pct ?? 16}% DEF (summon -${buffs.e1_summon_def_ignore_pct ?? 40}%) ${e1Dur}t`;
    }

    // Sacerdos 4pc (wearer's relic triggers on Skill/Ult on one ally target).
    this.triggerGearHook('onAllyAbility', actor, targetName, details);

    // Immediate action: 100% advance for the ally and their summon (not for Harmony allies).
    // Blocked for other friendly targets while Sunday is Special Guest.
    if (!this.sundayIsHarmony(targetName)) {
      const advPct = buffs.skill_advance_pct ?? 100;
      const blocked = this.configs.Robin && typeof this.robinAdvanceBlocked === 'function'
        && this.robinAdvanceBlocked(actor.name, targetName);
      if (blocked) {
        details.special_guest_advance_blocked = true;
      } else {
        this.advance(target, advPct, undefined, actor.name);
        details.sunday_advance = advPct;
      }
      if (this.dhptPresent && this.souldragonSummoned && this.dhptBondmate === targetName) {
        const sdBlocked = this.configs.Robin && typeof this.robinAdvanceBlocked === 'function'
          && this.robinAdvanceBlocked(actor.name, 'Souldragon');
        if (!sdBlocked) {
          const before = this.souldragonActionPoints;
          this.souldragonActionPoints = Math.min(
            before + advPct * ACTION_POINT_PER_PERCENT,
            BASE_ACTION_POINTS
          );
          if (this.souldragonActionPoints > before) details.sunday_summon_advance = advPct;
        }
      }
    }

    // Heir (LC): after Skill, next ally taking action (except Sunday) deals +DMG% for 1 turn.
    const lcPct = this.configs.Sunday.lc_next_ally_dmg_pct || 0;
    if (lcPct > 0) {
      this.sundayLcNextAllyArmed = true;
      this.sundayLcNextAllyTarget = null;
      details.sunday_lc_next_ally = `+${lcPct}% (${this.configs.Sunday.lc_next_ally_duration || 1}t)`;
    }
  },

  sundayUlt(actor, details) {
    const data = this.configs.Sunday;
    const buffs = data.sunday_buffs;

    // E2: after the first use of Ultimate, recovers 2 Skill Points.
    this.sundayUltUses = (this.sundayUltUses || 0) + 1;
    if (this.sundayE2Enabled && !this.sundayE2FirstUltDone) {
      this.sundayE2FirstUltDone = true;
      const sp = this.addSp(buffs.e2_sp_gain ?? 2);
      if (sp > 0) details.sunday_e2_sp = sp;
    }

    const targetName = this.sundayAllyTarget();
    if (!targetName) {
      details.sunday_target = 'none';
      return;
    }
    const target = this.characters[targetName];
    const targetData = this.configs[targetName];
    details.sunday_target = targetName;
    if (this.sundayE2Enabled) details.sunday_e2_dmg = `+${buffs.e2_beatified_dmg_pct ?? 30}% (The Beatified)`;

    // Regenerates Energy by 20% of target Max Energy (A2: min 40), fixed (no ERR).
    if (targetData && targetData.energy_max) {
      const amount = Math.max(
        targetData.energy_max * (buffs.ult_energy_pct ?? 20) / 100,
        buffs.a2_min_energy ?? 40
      );
      const before = target.energy;
      this.gainEnergy(target, amount, true);
      const gained = Math.round((target.energy - before) * 10) / 10;
      details.sunday_energy_given = `${gained} → ${targetName}`;
    }

    // Snapshot Sunday's effective CRIT DMG for The Beatified.
    const trace = this.createDamageTrace();
    this.computeSharedCrit('Sunday', {}, trace);
    const sundayCd = trace.cd || 0;
    let cdVal = sundayCd * (buffs.ult_cd_share_pct ?? 30) / 100 + (buffs.ult_cd_flat_pct ?? 12);
    cdVal = Math.round(cdVal * 100) / 100;
    const dur = buffs.ult_duration ?? 3;
    this.sundayBeatifiedTarget = targetName;
    this.sundayBeatifiedTurnsLeft = dur;
    this.sundayBeatifiedCdValue = cdVal;
    details.sunday_beatified = `${targetName} +${cdVal}% CD (${dur}t)`;

    // E6: Ultimate also applies the Talent CRIT Rate boost to the target.
    if (this.sundayE6Enabled) this.sundayApplyTalent(targetName, details);

    // Technique: first ability used on an ally target.
    this.sundayTryTechnique(targetName, details);

    // Sacerdos 4pc.
    this.triggerGearHook('onAllyAbility', actor, targetName, details);

    // Heir (LC): regenerates 1 SP once every 2 Ultimates used on an ally.
    const lcSp = data.lc_ult_sp_gain || 0;
    const interval = data.lc_ult_sp_interval || 2;
    if (lcSp > 0 && this.sundayUltUses % interval === 0) {
      const sp = this.addSp(lcSp);
      if (sp > 0) details.sunday_lc_sp = sp;
    }
  },

  // DMG% bonus from Sunday effects for a damage instance (percent).
  // opts.sundaySummonOf = owner name when the damage belongs to a summon (Ica / Souldragon).
  getSundayDmgBonusPct(actorName, opts, trace) {
    opts = opts || {};
    const buffs = this.configs.Sunday.sunday_buffs;
    let total = 0;
    const add = (label, pct) => {
      if (!pct) return;
      total += pct;
      if (trace) trace.dmgBonus.push([label, pct]);
    };
    if (opts.sundaySummonOf) {
      const ownerName = opts.sundaySummonOf;
      const owner = this.characters[ownerName];
      const st = owner && owner.sunday;
      if (st && st.skillTurns > 0) add(`Sunday · Skill DMG (summon of ${ownerName})`, st.skillDmgPct);
      if (this.sundayE2Enabled && this.sundayBeatifiedTarget === ownerName && this.sundayBeatifiedTurnsLeft > 0) {
        add(`Sunday · E2 The Beatified DMG (summon of ${ownerName})`, buffs.e2_beatified_dmg_pct ?? 30);
      }
      return total;
    }
    const actor = this.characters[actorName];
    const st = actor && actor.sunday;
    if (st && st.skillTurns > 0) add('Sunday · Skill DMG', st.skillDmgPct);
    if (st && st.techTurns > 0) add('Sunday · Technique DMG', st.techPct || (buffs.technique_dmg_pct ?? 50));
    if (this.sundayE2Enabled && this.sundayBeatifiedTarget === actorName && this.sundayBeatifiedTurnsLeft > 0) {
      add('Sunday · E2 The Beatified DMG', buffs.e2_beatified_dmg_pct ?? 30);
    }
    const lcPct = this.configs.Sunday.lc_next_ally_dmg_pct || 0;
    if (lcPct > 0 && this.sundayLcNextAllyTarget === actorName) {
      add('Heir · Next ally DMG (LC)', lcPct);
    }
    return total;
  },

  // CR / CD contributions from Sunday for computeSharedCrit.
  sundayCritAdjust(actorName, opts) {
    opts = opts || {};
    const out = { cr: [], cd: [] };
    const ownerName = (opts.sundaySummonOf && opts.sundaySummonOf !== actorName) ? opts.sundaySummonOf : null;
    const key = ownerName || actorName;
    const actor = this.characters[key];
    const st = actor && actor.sunday;
    const buffs = this.configs.Sunday.sunday_buffs;
    if (st && st.talentTurns > 0 && st.talentStacks > 0) {
      const val = st.talentStacks * (buffs.talent_cr_pct ?? 20);
      const label = `Sunday · Talent CR${st.talentStacks > 1 ? ` ×${st.talentStacks}` : ''}${ownerName ? ` (${key})` : ''}`;
      out.cr.push({ label, value: val });
    }
    if (this.sundayBeatifiedTarget === key && this.sundayBeatifiedTurnsLeft > 0) {
      const label = `Sunday · The Beatified${ownerName ? ` (${key})` : ''} (${this.sundayBeatifiedTurnsLeft}t)`;
      out.cd.push({ label, value: this.sundayBeatifiedCdValue });
    }
    return out;
  },

  // E1 DEF ignore (percent) for the ally (16%) or their summon (40%).
  sundayDefIgnore(actorName, opts) {
    opts = opts || {};
    const buffs = this.configs.Sunday.sunday_buffs;
    const ownerName = opts.sundaySummonOf || (actorName === 'Ica' ? 'Hyacine' : null);
    if (ownerName) {
      const owner = this.characters[ownerName];
      const st = owner && owner.sunday;
      if (st && st.e1Turns > 0) {
        return { pct: buffs.e1_summon_def_ignore_pct ?? 40, label: `Sunday · E1 (summon of ${ownerName})` };
      }
      return { pct: 0, label: '' };
    }
    const actor = this.characters[actorName];
    const st = actor && actor.sunday;
    if (st && st.e1Turns > 0) {
      return { pct: buffs.e1_def_ignore_pct ?? 16, label: 'Sunday · E1' };
    }
    return { pct: 0, label: '' };
  },
});
