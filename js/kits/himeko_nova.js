// Character kit: himeko_nova (Fire / Erudition)
//
// Model notes:
// - Official kit modeled at E0-E6 with Lv.10 multipliers. E3/E5 are skill-level
//   increases only; the stored multipliers are already the Lv.10 values, so they
//   are no-ops (same convention as the other kits in this simulator).
// - No enemy turns: Weakness-ignore Toughness damage, Fire Weakness Break and the
//   Technique's Cruising/instant-kill overworld behavior are not modeled.
// - Debuffs always land / no Effect RES: the stored EHR (3.8%) is display-only.
// - No RNG: random single-target bounces are valued at their guaranteed expected
//   total (each bounce instance is always counted).
// - Talent "Of Fire and Far Faring": Himeko's +20% All-Type RES PEN and +80% CRIT
//   DMG are treated as unconditional self buffs while she is on the field (kaption
//   phrases them as granted by Assist Skills; the in-game Territory is always up).
//   E4 makes the 20% All-Type RES PEN team-wide and adds +10% for Himeko (30% self);
//   E6 adds +20% Fire RES PEN for Himeko (all her damage is Fire).
// - Shared Assist pool: starts at 1 use, cap 1 (cap 2 at E2, still starts at 1).
//   Himeko's own Assist does not spend a use. The Skill refills the pool to cap.
//   Policy for allies: Trailblaze Companions use Assist whenever a use is
//   available (before their own Skill/Basic); at E2 any ally does (all of them
//   get the extra turn then). During the extra turn granted by A4/E2 they take
//   their normal action instead of using Assist again.
// - Semaphore: Skill applies 3 turns to Himeko and +20% DMG to all allies while it
//   lasts. It ticks at the start of Himeko's turn: 3 -> 2 -> 1 -> 0; while still
//   active after ticking, 1 use is recovered (+1 extra at E2). The buff covers
//   Himeko's actions on T, T+1 and T+2 (and allies acting before her T+3 start)
//   and is removed at the start of her T+3 turn.
// - Sail (LC): the 2-turn duration ticks down at the start of Himeko's turns and
//   is refreshed to 2 whenever a stack is gained.
// - Start of Himeko's turn order: (1) A2 +5 Energy (x ERR) if uses == cap,
//   (2) Semaphore tick / recovery, (3) Sail tick / expiry, (4) generic gear
//   onTurnStart (Navigator 4pc loses 1 stack) and temporary buff ticks.
// - "After using Assist Skill" effects (LC Sail / +6 Energy x ERR, Navigator 4pc
//   stack, E6 +75% Assist DMG and +1 Source Energy) are applied after that Assist's
//   damage resolves; the triggering Assist does not benefit from the bonuses it
//   activates. Protocol activation by a Companion's Assist is also applied after
//   that Assist's damage; subsequent hits benefit from the active protocol.
//   The LC triggers on any Assist Skill use (Himeko's own, an ally's, or a free one).
// - E6: the +75% Assist DMG bonus is a single permanent, non-stacking additive
//   DMG% bonus once any Assist has been used/launched (own, ally, manual or free).
// - Companion Protocol (one active at a time; newest activation replaces it;
//   counters persist across switches):
//   * Verdict (Sunday / Dan Heng • Permansor Terrae / any Trailblazer Companion
//     mapped in HIMEKO_PROTOCOL_BY_COMPANION): Himeko +100% DMG and +100% additional
//     Ult DMG. After 2 ally Ultimates (1 at E1) she launches a free Assist.
//     Trailblaze Companions without a mapping (none in the current roster) would
//     use Assist without changing the active protocol.
//   * Decimation (Welt): all allies +100% CD and +100% additional Skill CD
//     (Assist counts as Skill; Skill context is tracked for all actors). Gains 1
//     Charge per enemy hit by a damaging ally action, using the slot's
//     "Decimation Enemies" field (default 3; Himeko's own damaging actions count,
//     follow-ups/EX do not). At 9 Charge (6 at E1) consumes all Charge and launches
//     a free Assist; that free Assist cannot grant Charge. Charge is capped at the
//     threshold ("no overcap").
//   * Free launches share a limit of 2 per Ultimate cycle (3 at E1), reset when
//     Himeko uses her Ultimate. If a counter reaches its threshold while the limit
//     is exhausted, it stays at the threshold and launches right after the next
//     Ultimate's reset. Verdict counts ally Ultimates (excluding Himeko, including
//     Acheron). A free Assist launches as soon as the action that reached the
//     threshold finishes resolving (before the Ultimate check for that action).
// - Ultimate: deterministic DP over (beamsLeft, Source Energy) maximizing the sum
//   of multipliers of Beam (32%) and Pulse (20% + bounces); the 3 Final Hits (80%)
//   are a constant tail. A6 adds +3 Source Energy on Ultimate use (cap 3, cap 6 at
//   E6), Beam +1 (+2 total at E6), Pulse consumes ALL current Source Energy: >1 SE
//   gives 1 bounce per SE (30%, 39% when SE >= 3 from A6); at E6 Pulse with SE >= 6
//   adds one 160% AoE hit. Source Energy from Assist Skill uses (E6) persists
//   between Ultimates. The 6th Beam is followed by an automatic Pulse and the
//   Final Hits. Bounces are listed before the AoE hit (display order only).
// - E2: final x1.30 multiplier on Ultimate and Assist damage. E3/E5 no-ops.
// - Extra turn A4/E2: the ally Assistant grants an immediate extra turn after the
//   action (advance 100%); that extra turn cannot use Assist again or grant another
//   extra turn. Himeko's own Assist never grants an extra turn.
// - Technique: once at battle start (no damage, no SP cost) applies the Skill:
//   refills Assist uses, grants Semaphore 3, +30 Energy x ERR and a Navigator 4pc
//   stack. Technique points, Cruise and waves are out of scope for this 350 AV sim.
// - Unconditional stats (Navigator 2pc ATK +12%, Fallen Star CR +8%) are already
//   in the menu stats; only conditional parts are computed here.
Object.assign(Simulator.prototype, {
  himekoIsPresent() {
    return !!(this.characters && this.characters.HimekoNova && this.himekoState);
  },

  applyHimekoStartEffects() {
    if (!this.characters || !this.characters.HimekoNova || !this.himekoState) return;
    const data = this.configs.HimekoNova;
    this.himekoState.enemies = Math.max(1, Math.floor(Number(data?.himeko_enemies) || 3));
  },

  himekoSourceEnergyCap() {
    const hs = this.himekoState;
    const hb = this.configs.HimekoNova?.himeko_buffs || {};
    return hs.e6 ? (hb.e6_source_energy_cap || 6) : (hb.source_energy_cap || 3);
  },

  himekoApplySemaphoreToTeam() {
    const hb = this.configs.HimekoNova.himeko_buffs || {};
    const pct = hb.semaphore_ally_dmg_pct ?? 20;
    for (const name of this.characterOrder) {
      this.pushDmgBuff(name, 'himeko_semaphore', pct, null);
    }
  },

  himekoClearSemaphoreBuff() {
    for (const name of this.characterOrder) {
      const actor = this.characters[name];
      if (!actor || !actor.dmgBuffs) continue;
      actor.dmgBuffs = actor.dmgBuffs.filter(b => b.id !== 'himeko_semaphore');
    }
  },

  // Skill "Upraise the Vanward Cresset": no damage; refills Assist uses to cap,
  // applies Navigator's Semaphore (3 turns, +20% DMG to all allies).
  himekoApplySkill(actor, details) {
    const hs = this.himekoState;
    const hb = this.configs.HimekoNova.himeko_buffs || {};
    hs.assistUses = hs.assistCap;
    hs.semaphoreTurns = hb.semaphore_turns || 3;
    this.himekoApplySemaphoreToTeam();
    // Using Skill (or an Assist Skill) feeds the wearer's Navigator 4pc relic.
    this.triggerGearHook('onSkill', actor, details);
    if (details) {
      details.himeko_assist_uses = hs.assistUses;
      details.himeko_assist_cap = hs.assistCap;
      details.himeko_semaphore = hs.semaphoreTurns;
    }
  },

  himekoOnTurnStart(actor) {
    const hs = this.himekoState;
    const hb = this.configs.HimekoNova.himeko_buffs || {};
    if (!hs) return;
    const details = actor.pendingTurnStartDetails || {};

    // (1) A2: at the start of the turn, if Assist uses are at the cap, +5 Energy (x ERR).
    if (hs.assistUses >= hs.assistCap) {
      const gained = this.gainEnergy(actor, hb.a2_turn_start_energy ?? 5, false);
      if (gained > 0) details.himeko_a2_energy = Math.round(gained * 10) / 10;
    }

    // (2) Semaphore: -1 turn; if still active, recover 1 use (+1 extra at E2).
    if (hs.semaphoreTurns > 0) {
      hs.semaphoreTurns--;
      if (hs.semaphoreTurns > 0) {
        const recover = 1 + (hs.e2 ? (hb.e2_extra_recovery ?? 1) : 0);
        hs.assistUses = Math.min(hs.assistCap, hs.assistUses + recover);
      } else {
        hs.semaphoreTurns = 0;
        this.himekoClearSemaphoreBuff();
      }
    }

    // (3) Sail (LC): 2-turn duration, refreshed whenever a stack is gained.
    if (hs.sailStacks > 0) {
      hs.sailTurnsLeft--;
      if (hs.sailTurnsLeft <= 0) {
        hs.sailStacks = 0;
        hs.sailTurnsLeft = 0;
      }
    }

    details.himeko_assist_uses = hs.assistUses;
    details.himeko_assist_cap = hs.assistCap;
    details.himeko_semaphore = hs.semaphoreTurns;
    if (hs.sailStacks > 0) details.himeko_sail = hs.sailStacks;
    actor.pendingTurnStartDetails = details;
  },

  himekoAnnotateDetails(details, actor, action, opts) {
    opts = opts || {};
    if (!this.himekoIsPresent() || !details) return;
    const hs = this.himekoState;
    const isHimeko = actor.name === 'HimekoNova';
    if (hs.protocol) details.himeko_protocol = hs.protocol;
    if (hs.protocol === 'verdict') {
      details.himeko_verdict_count = hs.verdictCount;
      details.himeko_verdict_required = hs.verdictRequired;
    } else if (hs.protocol === 'decimation') {
      details.himeko_decimation_charge = hs.decimationCharge;
      details.himeko_decimation_required = hs.decimationRequired;
    }
    if (!opts.brief || isHimeko) {
      details.himeko_free_launch = `${hs.freeLaunchCount}/${hs.freeLaunchLimit}`;
      const himeko = this.characters.HimekoNova;
      details.himeko_source_energy = Math.round((himeko.stacks.source_energy || 0) * 100) / 100;
      details.himeko_source_energy_cap = this.himekoSourceEnergyCap();
    }
    if (isHimeko) {
      details.himeko_assist_uses = hs.assistUses;
      details.himeko_assist_cap = hs.assistCap;
      details.himeko_semaphore = hs.semaphoreTurns;
      if (hs.sailStacks > 0) details.himeko_sail = hs.sailStacks;
    }
  },

  // Assist Skill "Trailblaze, By Your Side" — always scaled with Himeko's stats
  // and credited to Himeko. isOwn: Himeko's launch (200% + 4x32%, E1 +1 bounce);
  // otherwise an ally's use (160% + 3x24%). E2: final x1.30.
  himekoComputeAssistDamage(isOwn) {
    const himeko = this.characters.HimekoNova;
    const data = this.configs.HimekoNova;
    const hs = this.himekoState;
    const ab = data.abilities.assist || {};
    const hb = data.himeko_buffs || {};
    const aoeMult = isOwn ? (ab.self_mult ?? 2.0) : (ab.ally_mult ?? 1.6);
    const baseBounces = isOwn ? (ab.self_bounces ?? 4) : (ab.ally_bounces ?? 3);
    const bounceCount = baseBounces + ((isOwn && hs.e1) ? (hb.e1_self_bounces_bonus ?? 1) : 0);
    const bounceMult = isOwn ? (ab.bounce_mult ?? 0.32) : (ab.ally_bounce_mult ?? 0.24);
    const finalMul = hs.e2 ? (hb.e2_damage_mult ?? 1.3) : 1;
    const opts = { isSkillDmg: true, isAssist: true, isUltDmg: false, isUltAttack: false, finalMul };
    let dmg = this.baseDamage(himeko, aoeMult, opts);
    for (let i = 0; i < bounceCount; i++) {
      dmg += this.baseDamage(himeko, bounceMult, opts);
    }
    return { dmg, aoeMult, bounceCount, bounceMult, finalMul };
  },

  // After-effects of any Assist Skill use (Himeko's own, ally's, or free).
  himekoAfterAssistUse(actor, kind, details) {
    const himeko = this.characters.HimekoNova;
    const data = this.configs.HimekoNova;
    const hs = this.himekoState;
    const ab = data.abilities.assist || {};
    const hb = data.himeko_buffs || {};

    // Companion Protocol: a Trailblaze Companion other than Himeko using Assist
    // activates her protocol (the newest protocol replaces the previous one).
    if (actor.name !== 'HimekoNova' && Object.prototype.hasOwnProperty.call(HIMEKO_PROTOCOL_BY_COMPANION, actor.name)) {
      hs.protocol = HIMEKO_PROTOCOL_BY_COMPANION[actor.name];
      details.himeko_protocol_activated = hs.protocol;
    }

    // Navigator 4pc: Assist counts as Himeko using Skill.
    this.triggerGearHook('onSkill', himeko, details);

    // A Star That Lights the Night: +6 Energy (x ERR) and +1 Sail (2 turns, max 3, refresh).
    if ((data.lc_sail_max_stacks || 0) > 0) {
      hs.sailStacks = Math.min(data.lc_sail_max_stacks, hs.sailStacks + 1);
      hs.sailTurnsLeft = data.lc_sail_turns || 2;
      details.himeko_sail = hs.sailStacks;
    }
    if (data.lc_assist_energy) {
      const lcGain = this.gainEnergy(himeko, data.lc_assist_energy, false);
      details.himeko_lc_energy = Math.round(lcGain * 10) / 10;
    }

    // E6: after any Assist Skill use/launch, +75% Assist Skill DMG (permanent,
    // non-stacking) and +1 Source Energy.
    if (hs.e6) {
      hs.e6AssistBuff = true;
      const cap = this.himekoSourceEnergyCap();
      himeko.stacks.source_energy = Math.min(cap, (himeko.stacks.source_energy || 0) + 1);
      details.himeko_e6_assist = true;
    }

    // Assist energy: Himeko +18 (x ERR); ally user +4 (x ERR).
    const ownGain = this.gainEnergy(himeko, ab.energy_gain ?? hb.assist_himeko_energy ?? 18, false);
    details.himeko_assist_energy = Math.round(ownGain * 10) / 10;
    if (kind === 'ally' && actor.name !== 'HimekoNova') {
      const allyGain = this.gainEnergy(actor, hb.assist_ally_energy ?? 4, false);
      details.assist_ally_energy = Math.round(allyGain * 10) / 10;
    }
  },

  // Assist Skill action taken during a turn (Himeko's own free launch while
  // Semaphore is active, or an ally spending 1 shared use). SP cost is 0.
  himekoAssistAction(actor, details, cycle) {
    const hs = this.himekoState;
    const isOwn = actor.name === 'HimekoNova';
    if (!isOwn) {
      hs.assistUses = Math.max(0, hs.assistUses - 1);
      details.himeko_uses_spent = 1;
    }
    const info = this.himekoComputeAssistDamage(isOwn);
    details.himeko_assist_type = isOwn ? 'own' : 'ally';
    details.himeko_aoe_mult_pct = Math.round(info.aoeMult * 1000) / 10;
    details.himeko_bounces = info.bounceCount;
    details.himeko_bounce_mult_pct = Math.round(info.bounceMult * 1000) / 10;
    if (info.finalMul !== 1) details.himeko_final_mult = info.finalMul;
    details.damage = Math.round(info.dmg);
    this.recordDamage('HimekoNova', info.dmg, cycle);
    this.himekoAfterAssistUse(actor, isOwn ? 'own' : 'ally', details);

    // A4 (Trailblaze Companions) / E2 (any ally): immediate extra turn.
    if (!isOwn) {
      const companion = TRAILBLAZE_COMPANIONS.includes(actor.name);
      if (companion || hs.e2) {
        actor.himekoPendingExtraTurn = true;
        details.extra_turn = true;
        details.extra_turn_from = companion ? 'A4 Companion' : 'E2';
      }
    }
    details.himeko_assist_uses = hs.assistUses;
    details.himeko_assist_cap = hs.assistCap;
    details.energy = Math.round(actor.energy * 10) / 10;
    if (!isOwn) details.himeko_energy = Math.round(this.characters.HimekoNova.energy * 10) / 10;
    return info.dmg;
  },

  // Orbital Annihilation Pulse value at a given Source Energy amount.
  himekoPulseValue(se) {
    const data = this.configs.HimekoNova;
    const hb = data.himeko_buffs || {};
    const ult = data.abilities.ult;
    const hs = this.himekoState;
    let total = ult.pulse_mult ?? 0.20;
    let bounceMult = ult.pulse_bounce_mult ?? 0.30;
    let bounceCount = 0;
    let extra = 0;
    if (se >= (hb.a6_source_energy_threshold ?? 3)) {
      bounceMult *= 1 + (hb.a6_bounce_bonus_pct ?? 30) / 100;
    }
    if (se > 1) {
      bounceCount = se;
      total += se * bounceMult;
    }
    if (hs.e6 && se >= (hb.e6_pulse_extra_threshold ?? 6)) {
      extra = ult.pulse_extra_mult ?? 1.60;
      total += extra;
    }
    return { total, bounceCount, bounceMult, extra };
  },

  // Deterministic DP over (beamsLeft, Source Energy): maximize the sum of
  // Beam/Pulse multipliers; the auto Pulse fires when no Beams remain.
  himekoPlanUlt(startSe) {
    const hs = this.himekoState;
    const data = this.configs.HimekoNova;
    const hb = data.himeko_buffs || {};
    const ult = data.abilities.ult;
    const cap = this.himekoSourceEnergyCap();
    const beamGain = 1 + (hs.e6 ? (hb.e6_beam_extra_source_energy ?? 1) : 0);
    const beamMult = ult.beam_mult ?? 0.32;
    const memo = new Map();
    const solve = (beamsLeft, se) => {
      const key = `${beamsLeft},${se}`;
      if (memo.has(key)) return memo.get(key);
      let res;
      if (beamsLeft === 0) {
        res = { value: this.himekoPulseValue(se).total, seq: [{ type: 'pulse', auto: true }] };
      } else {
        const nextSe = Math.min(cap, se + beamGain);
        const afterBeam = solve(beamsLeft - 1, nextSe);
        res = { value: beamMult + afterBeam.value, seq: [{ type: 'beam' }].concat(afterBeam.seq) };
        if (se > 0) {
          const afterPulse = solve(beamsLeft, 0);
          const pulseValue = this.himekoPulseValue(se).total + afterPulse.value;
          if (pulseValue > res.value + 1e-9) {
            res = { value: pulseValue, seq: [{ type: 'pulse', auto: false }].concat(afterPulse.seq) };
          }
        }
      }
      memo.set(key, res);
      return res;
    };
    return solve(6, startSe);
  },

  // Ultimate "We, Too, Stride the Stars": 6 Beams / Pulses per DP, automatic
  // Pulse after the 6th Beam, then 3 Final Hits. E2 final x1.30. Resets the
  // per-Ultimate free Assist launch limit.
  himekoUlt(actor, details) {
    const data = this.configs.HimekoNova;
    const hs = this.himekoState;
    const hb = data.himeko_buffs || {};
    const ult = data.abilities.ult;
    const cap = this.himekoSourceEnergyCap();
    const beamGain = 1 + (hs.e6 ? (hb.e6_beam_extra_source_energy ?? 1) : 0);
    const carried = actor.stacks.source_energy || 0;
    let se = Math.min(cap, carried + (hb.a6_source_energy_on_ult ?? 3));
    details.himeko_se_before_ult = carried;
    details.himeko_se_after_a6 = se;
    details.himeko_se_cap = cap;

    const plan = this.himekoPlanUlt(se);
    const finalMul = hs.e2 ? (hb.e2_damage_mult ?? 1.3) : 1;
    const opts = { isUltDmg: true, isUltAttack: true, isSkillDmg: false, finalMul };
    const tokens = [];
    let dmg = 0;
    let beamCount = 0, pulseCount = 0, pulseBounceCount = 0, pulseExtraCount = 0;

    for (const step of plan.seq) {
      if (step.type === 'beam') {
        dmg += this.baseDamage(actor, ult.beam_mult ?? 0.32, opts);
        se = Math.min(cap, se + beamGain);
        beamCount++;
        tokens.push('B');
      } else {
        const pi = this.himekoPulseValue(se);
        for (let i = 0; i < pi.bounceCount; i++) dmg += this.baseDamage(actor, pi.bounceMult, opts);
        dmg += this.baseDamage(actor, ult.pulse_mult ?? 0.20, opts);
        if (pi.extra > 0) {
          dmg += this.baseDamage(actor, pi.extra, opts);
          pulseExtraCount++;
        }
        pulseCount++;
        pulseBounceCount += pi.bounceCount;
        tokens.push(`P(${se})${step.auto ? '*' : ''}`);
        se = 0;
      }
    }
    const finalHits = ult.final_hits ?? 3;
    const finalMult = ult.final_hit_mult ?? 0.80;
    for (let i = 0; i < finalHits; i++) dmg += this.baseDamage(actor, finalMult, opts);
    tokens.push(`Final×${finalHits}`);
    actor.stacks.source_energy = se;

    details.himeko_ult_plan = tokens.join('→');
    details.himeko_ult_plan_mult_pct = Math.round((plan.value + finalHits * finalMult) * 1000) / 10;
    details.himeko_ult_beams = beamCount;
    details.himeko_ult_pulses = pulseCount;
    details.himeko_ult_pulse_bounces = pulseBounceCount;
    details.himeko_ult_pulse_extra_hits = pulseExtraCount;
    details.himeko_ult_final_hits = finalHits;
    details.himeko_se_after = se;
    if (finalMul !== 1) details.himeko_final_mult = finalMul;

    // Each Ultimate resets the per-cycle free Assist launch count.
    hs.freeLaunchCount = 0;
    return dmg;
  },

  // Additive DMG% bonuses on Himeko's hits (baseDamage hook).
  himekoDmgBonusPct(actorName, opts) {
    if (actorName !== 'HimekoNova' || !this.himekoState) return [];
    const hs = this.himekoState;
    const data = this.configs.HimekoNova;
    const hb = data.himeko_buffs || {};
    const out = [];
    if (hs.protocol === 'verdict') {
      out.push(['Companion Protocol: Verdict', hb.verdict_ally_dmg_pct ?? 100]);
      if (opts.isUltDmg) out.push(['Companion Protocol: Verdict (Ult)', hb.verdict_ult_dmg_pct ?? 100]);
    }
    if (hs.e6 && hs.e6AssistBuff && opts.isAssist) {
      out.push(['Himeko • Nova · E6 Assist DMG', hb.e6_assist_dmg_pct ?? 75]);
    }
    if (opts.isAssist && hs.sailStacks > 0 && (data.lc_sail_dmg_pct || 0) > 0) {
      out.push([`A Star That Lights the Night · Sail ×${hs.sailStacks}`, hs.sailStacks * data.lc_sail_dmg_pct]);
    }
    if (opts.isUltDmg && hs.sailStacks > 0 && (data.lc_sail_max_stacks || 0) > 0 && hs.sailStacks >= data.lc_sail_max_stacks) {
      out.push([`A Star That Lights the Night · Sail ×${hs.sailStacks} (Ult)`, hs.sailStacks * data.lc_sail_ult_dmg_pct]);
    }
    return out;
  },

  // Decimation Charge: +N (slot "Decimation Enemies") per damaging action.
  himekoAddDecimationCharge(details) {
    const hs = this.himekoState;
    if (!hs || hs.protocol !== 'decimation') return;
    hs.decimationCharge = Math.min(hs.decimationRequired, hs.decimationCharge + hs.enemies);
    if (details) {
      details.himeko_decimation_charge = hs.decimationCharge;
      details.himeko_decimation_required = hs.decimationRequired;
    }
  },

  // Ultimate bookkeeping, run after the Ultimate's damage is known and before
  // the log entry is created: Verdict counts ally Ultimates; Decimation gains
  // Charge from Himeko's damaging Ultimate; details are annotated.
  himekoOnUltEnd(actor, dmg, details) {
    if (!this.himekoIsPresent()) return;
    const hs = this.himekoState;
    if (actor.name !== 'HimekoNova' && hs.protocol === 'verdict') {
      hs.verdictCount = Math.min(hs.verdictRequired, hs.verdictCount + 1);
      details.himeko_verdict_count = hs.verdictCount;
      details.himeko_verdict_required = hs.verdictRequired;
    }
    if (dmg > 0) this.himekoAddDecimationCharge(details);
    this.himekoAnnotateDetails(details, actor, 'ult', { brief: actor.name !== 'HimekoNova' });
  },

  // Launch free Assists while the active protocol counter has reached its
  // threshold and the per-Ultimate launch limit has room.
  himekoResolveProtocolTriggers() {
    const hs = this.himekoState;
    if (!hs || hs.resolvingProtocol) return;
    hs.resolvingProtocol = true;
    try {
      let guard = 0;
      while (guard++ < 10 && hs.protocol && hs.freeLaunchCount < hs.freeLaunchLimit) {
        let protocol = null;
        if (hs.protocol === 'verdict' && hs.verdictCount >= hs.verdictRequired) {
          hs.verdictCount -= hs.verdictRequired;
          protocol = 'verdict';
        } else if (hs.protocol === 'decimation' && hs.decimationCharge >= hs.decimationRequired) {
          hs.decimationCharge = 0;
          protocol = 'decimation';
        }
        if (!protocol) break;
        hs.freeLaunchCount += 1;
        this.himekoLaunchFreeAssist(protocol);
      }
    } finally {
      hs.resolvingProtocol = false;
    }
  },

  himekoLaunchFreeAssist(protocol) {
    const himeko = this.characters.HimekoNova;
    const hs = this.himekoState;
    const cycle = this.cycleAt(this.globalAv);
    const details = {
      free_assist: true,
      triggered_by: protocol === 'verdict' ? 'Companion Protocol: Verdict' : 'Companion Protocol: Decimation',
    };
    const info = this.himekoComputeAssistDamage(true);
    details.himeko_assist_type = 'own';
    details.himeko_aoe_mult_pct = Math.round(info.aoeMult * 1000) / 10;
    details.himeko_bounces = info.bounceCount;
    details.himeko_bounce_mult_pct = Math.round(info.bounceMult * 1000) / 10;
    if (info.finalMul !== 1) details.himeko_final_mult = info.finalMul;
    details.damage = Math.round(info.dmg);
    this.recordDamage('HimekoNova', info.dmg, cycle);
    this.himekoAfterAssistUse(himeko, 'free', details);
    details.energy = Math.round(himeko.energy * 10) / 10;
    this.himekoAnnotateDetails(details, himeko, 'assist');
    this.pushLog({
      globalAv: Math.round(this.globalAv * 10) / 10,
      cycle,
      character: 'HimekoNova',
      action: 'assist',
      sp: this.skillPoints,
      nextAv: this.nextAvOf('HimekoNova'),
      details,
    });
    this.triggerAllyAttack(himeko, details, 0, 'assist');
    this.flushExQueue();
  },
});
