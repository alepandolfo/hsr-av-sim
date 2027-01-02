// Character kit: Sparkle (post-4.0 "Novaflare" rework; gachabase 4.0.0 / Prydwen).
// Model notes:
// - Buff durations follow the in-game rule: Sparkle-owned effects tick down at the END
//   of the affected unit's turn and only if the effect was already present when that
//   turn began ("does not tick down on the turn it is applied").
//   * Dreamdiver CRIT DMG buff (2 turns) and Cipher (3 turns) tick on the holder's turns.
//   * Figment (2 turns) and E1 SPD (2 turns) tick on Sparkle's turns.
//   * Figment is a single 3-stack buff whose duration is refreshed every time an ally
//     (including Sparkle) consumes Skill Points; its stacks apply before the damage of
//     the attack that spent the SP.
// - Skill target = 1st lineup slot; if Sparkle herself is the 1st slot, the next ally.
//   Skill CRIT DMG buff is snapshotted from Sparkle's effective CD at cast time.
//   Skill also triggers the generic Sacerdos 4pc hook on that ally target.
// - Cipher is tracked per ally independently; E1 +40% ATK follows that ally's Cipher.
// - Ultimate SP overflow is banked (max 10) and refills at the end of any ally's turn
//   (including Sparkle's own turn) while SP is below the dynamic maximum.
// - A4 Artificial Flower: an ally consuming 3+ SP in a single turn makes Sparkle's next
//   Skill free (tracked on the acting character's turn).
// - E3: Skill Lv.12 / Basic Lv.7. E5: Ultimate & Talent Lv.12.
// - ERR applies to every Energy gain (Basic 20 + A2 10, Skill 30, Ult 5, A2 +1 per SP,
//   Technique 20). No fixed Energy gains.
Object.assign(Simulator.prototype, {
  applySparkleStartEffects() {
    const actor = this.characters.Sparkle;
    if (!actor) return;
    const buffs = this.configs.Sparkle.sparkle_buffs;
    // A6 Nocturne: all allies +45% ATK (permanent while Sparkle is on the field).
    for (const name of this.characterOrder) {
      this.pushAtkBuff(name, 'sparkle_a6', buffs.a6_team_atk_pct || 45, null);
    }
    // E1: at battle start Sparkle gains +15% SPD for 2 of her turns.
    if (this.sparkleEidolon >= 1) {
      this.sparkleE1SpdActive = true;
      this.sparkleE1SpdTurnsLeft = buffs.e1_spd_duration || 2;
      this.recomputeActorSpd(actor);
    }
  },

  sparkleSkillTarget() {
    const first = this.characterOrder[0];
    if (first && first !== 'Sparkle') return first;
    const next = this.characterOrder.find(n => n !== 'Sparkle');
    return next || 'Sparkle';
  },

  sparkleApplyCdBuff(target, value, turns) {
    if (!target) return;
    target.sparkleCd = { value, turnsLeft: turns || 2, tickPending: false };
  },

  sparkleSkill(actor, details) {
    const buffs = this.configs.Sparkle.sparkle_buffs;
    const targetName = this.sparkleSkillTarget();
    const target = this.characters[targetName];

    // Snapshot Sparkle's effective CRIT DMG (incl. team buffs active right now).
    const trace = this.createDamageTrace();
    this.computeSharedCrit('Sparkle', {}, trace);
    const sparkleCd = trace.cd || 0;
    let value = sparkleCd * (buffs.skill_cd_share_pct || 24) / 100 + (buffs.skill_cd_flat_pct || 45);
    if (this.sparkleE6Enabled) value += sparkleCd * (buffs.e6_cd_share_pct || 30) / 100;
    value = Math.round(value * 100) / 100;
    const duration = buffs.skill_duration || 2;

    this.sparkleApplyCdBuff(target, value, duration);
    this.sparkleLastCdTarget = targetName;
    details.sparkle_target = targetName;
    details.sparkle_cd_buff = `+${value}% (${duration}t)`;

    // Sacerdos 4pc: Skill targets one ally.
    this.triggerGearHook('onAllyAbility', actor, targetName, details);

    // E6: Skill's CRIT DMG buff also applies to every teammate with Cipher.
    if (this.sparkleE6Enabled) {
      const spread = [];
      for (const name of this.characterOrder) {
        if (name === targetName) continue;
        const ally = this.characters[name];
        if (ally.sparkleCipherTurnsLeft > 0) {
          this.sparkleApplyCdBuff(ally, value, duration);
          spread.push(name);
        }
      }
      if (spread.length) details.sparkle_e6_spread = spread.join(', ');
    }

    // 50% Action Advance; never advances Sparkle herself. Blocked for other allies while Sparkle is Special Guest.
    if (targetName !== 'Sparkle') {
      const blocked = this.configs.Robin && typeof this.robinAdvanceBlocked === 'function'
        && this.robinAdvanceBlocked(actor.name, targetName);
      if (blocked) {
        details.sparkle_advance = 0;
        details.special_guest_advance_blocked = true;
      } else {
        this.advance(target, buffs.skill_advance_pct || 50, undefined, actor.name);
        details.sparkle_advance = buffs.skill_advance_pct || 50;
      }
    } else {
      details.sparkle_advance = 0;
    }

    // E1: using Skill refreshes Sparkle's +15% SPD for 2 turns.
    if (this.sparkleEidolon >= 1) {
      this.sparkleE1SpdActive = true;
      this.sparkleE1SpdTurnsLeft = buffs.e1_spd_duration || 2;
      this.sparkleE1SpdTickPending = false;
      this.recomputeActorSpd(actor);
      details.sparkle_e1_spd = `+${buffs.e1_spd_pct || 15}% (${buffs.e1_spd_duration || 2}t)`;
    }
  },

  sparkleUlt(actor, details) {
    const data = this.configs.Sparkle;
    const buffs = data.sparkle_buffs;
    const max = this.getSpMax();

    // Recover SP; record overflow (bank capped at 10).
    const gain = (buffs.ult_sp_gain || 6) + (this.sparkleE4Enabled ? (buffs.e4_ult_sp_gain || 1) : 0);
    const before = this.skillPoints;
    const overflow = Math.max(0, before + gain - max);
    this.skillPoints = Math.min(max, before + gain);
    this.sparkleSpRecord = Math.min(buffs.sp_record_max || 10, this.sparkleSpRecord + overflow);
    details.sparkle_ult_sp = gain;
    if (overflow > 0) details.sparkle_overflow = overflow;
    details.sparkle_sp_record = this.sparkleSpRecord;

    // Cipher to all allies (independent 3-turn duration each) + E1 ATK for Cipher holders.
    const cipherDur = buffs.cipher_duration || 3;
    for (const name of this.characterOrder) {
      const ally = this.characters[name];
      ally.sparkleCipherTurnsLeft = cipherDur;
      ally.sparkleCipherTickPending = false;
      if (this.sparkleEidolon >= 1) {
        this.pushAtkBuff(name, 'sparkle_e1', buffs.e1_atk_pct || 40, null);
      }
    }
    details.sparkle_cipher = cipherDur;

    // E6: an ally benefiting from Skill's CRIT DMG buff spreads it to all Cipher holders.
    if (this.sparkleE6Enabled) {
      let srcName = null;
      const last = this.sparkleLastCdTarget;
      if (last && this.characters[last]?.sparkleCd?.turnsLeft > 0) srcName = last;
      if (!srcName) {
        for (const name of this.characterOrder) {
          const a = this.characters[name];
          if (a.sparkleCd && a.sparkleCd.turnsLeft > 0) { srcName = name; break; }
        }
      }
      if (srcName) {
        const value = this.characters[srcName].sparkleCd.value;
        const duration = buffs.skill_duration || 2;
        for (const name of this.characterOrder) {
          const a = this.characters[name];
          if (a.sparkleCipherTurnsLeft > 0) this.sparkleApplyCdBuff(a, value, duration);
        }
        details.sparkle_e6_spread = `+${value}% (from ${srcName})`;
      }
    }

    // Dance! Dance! Dance!: advances all allies (player characters only, not Aha Instant).
    const adv = data.lc_advance_on_ult_pct || 0;
    if (adv > 0) {
      for (const name of this.characterOrder) {
        this.advance(this.characters[name], adv, undefined, actor.name);
      }
      details.sparkle_lc_advance = adv;
    }
  },

  // Called when any ally (including Sparkle) actually consumes SP.
  onSparkleSpConsumed(actorName, amount) {
    const buffs = this.configs.Sparkle.sparkle_buffs;
    const maxStacks = buffs.figment_max_stacks || 3;
    this.sparkleFigmentStacks = Math.min(maxStacks, this.sparkleFigmentStacks + amount);
    this.sparkleFigmentTurnsLeft = buffs.figment_duration || 2;
    this.sparkleFigmentTickPending = false;

    // A4 Artificial Flower: 3+ SP consumed in a single turn -> next Skill is free.
    this.sparkleSpSpentThisTurn += amount;
    if (this.sparkleSpSpentThisTurn >= (buffs.a4_sp_threshold || 3)) {
      this.sparkleFreeSkill = true;
    }

    // A2 Almanac: ally holding Skill's CRIT DMG buff consumes SP -> Sparkle +1 Energy per SP.
    const consumer = actorName ? this.characters[actorName] : null;
    if (consumer && consumer.sparkleCd && consumer.sparkleCd.turnsLeft > 0) {
      const sparkle = this.characters.Sparkle;
      if (sparkle) this.gainEnergy(sparkle, (buffs.a2_ally_sp_energy || 1) * amount, false);
    }
  },

  sparkleOnTurnStart(actor) {
    if (actor.sparkleCipherTurnsLeft > 0) actor.sparkleCipherTickPending = true;
    if (actor.sparkleCd && actor.sparkleCd.turnsLeft > 0) actor.sparkleCd.tickPending = true;
    if (actor.name === 'Sparkle') {
      if (this.sparkleFigmentTurnsLeft > 0) this.sparkleFigmentTickPending = true;
      if (this.sparkleE1SpdActive) this.sparkleE1SpdTickPending = true;
    }
  },

  sparkleOnTurnEnd(actor) {
    // Cipher: ticks at end of the holder's turn (only if present at turn start).
    if (actor.sparkleCipherTurnsLeft > 0) {
      if (actor.sparkleCipherTickPending) {
        actor.sparkleCipherTurnsLeft--;
        if (actor.sparkleCipherTurnsLeft <= 0) {
          actor.sparkleCipherTurnsLeft = 0;
          actor.atkBuffs = actor.atkBuffs.filter(b => b.id !== 'sparkle_e1');
        }
      }
      actor.sparkleCipherTickPending = false;
    }
    // Dreamdiver CRIT DMG buff: ticks at end of the holder's turn.
    if (actor.sparkleCd) {
      if (actor.sparkleCd.turnsLeft > 0 && actor.sparkleCd.tickPending) {
        actor.sparkleCd.turnsLeft--;
        if (actor.sparkleCd.turnsLeft <= 0) actor.sparkleCd = null;
      }
      if (actor.sparkleCd) actor.sparkleCd.tickPending = false;
    }
    // Sparkle's own buffs: Figment and E1 SPD tick on her turns.
    if (actor.name === 'Sparkle') {
      if (this.sparkleFigmentTurnsLeft > 0 && this.sparkleFigmentTickPending) {
        this.sparkleFigmentTurnsLeft--;
        if (this.sparkleFigmentTurnsLeft <= 0) {
          this.sparkleFigmentTurnsLeft = 0;
          this.sparkleFigmentStacks = 0;
        }
      }
      this.sparkleFigmentTickPending = false;
      if (this.sparkleE1SpdActive && this.sparkleE1SpdTickPending) {
        this.sparkleE1SpdTurnsLeft--;
        if (this.sparkleE1SpdTurnsLeft <= 0) {
          this.sparkleE1SpdActive = false;
          this.sparkleE1SpdTurnsLeft = 0;
          this.recomputeActorSpd(actor);
        }
      }
      this.sparkleE1SpdTickPending = false;
    }
    // Ultimate SP bank: refill at the end of any ally's turn if SP is below the max.
    if (this.sparkleSpRecord > 0) {
      const max = this.getSpMax();
      if (this.skillPoints < max) {
        const take = Math.min(this.sparkleSpRecord, max - this.skillPoints);
        this.skillPoints += take;
        this.sparkleSpRecord -= take;
      }
    }
  },
});
