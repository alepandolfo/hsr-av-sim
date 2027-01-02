// Cavern Relic Set Database (4pc conditional / in-combat effects).
// Unconditional 2pc stats (e.g. +6% SPD, +16% CD) are expected to already be
// present in the out-of-combat character stats entered in the UI.
// Sacerdos' Relived Ordeal 4pc parameters (generic, any wearer).
const SACERDOS_CD_PER_STACK_PCT = 18;
const SACERDOS_MAX_STACKS = 2;
const SACERDOS_DURATION = 2;

const RELIC_SETS = {
  Eagle4pc: {
    name: 'Eagle of Twilight Line (4pc)',
    description: 'Advances action forward by 25% after using Ultimate.',
    onUlt(sim, actor, details) {
      sim.advance(actor, 25);
      details.eagle_advance = 25;
    },
  },

  WarriorGoddess4pc: {
    name: 'Warrior Goddess of Sun and Thunder (4pc)',
    description: 'After healing allies, grants Gentle Rain for 2 turns: wearer SPD +6% and team CRIT DMG +15%.',
    onHeal(sim, actor, details) {
      const wasActive = (actor.warriorGoddessTurnsLeft || 0) > 0;
      const hadTeamCd = sim.hasAnyWarriorGoddessActive();
      actor.warriorGoddessTurnsLeft = 2;
      if (!wasActive) {
        sim.recomputeActorSpd(actor);
        details.warrior_goddess_spd = `spd→${Math.round(actor.spd * 10) / 10}`;
      }
      if (!hadTeamCd) {
        details.warrior_goddess_cd = '+15% CD (team)';
      }
    },
    onTurnStart(sim, actor) {
      if ((actor.warriorGoddessTurnsLeft || 0) > 0) {
        actor.warriorGoddessTurnsLeft--;
        if (actor.warriorGoddessTurnsLeft <= 0) {
          sim.recomputeActorSpd(actor);
        }
      }
    },
  },

  EverGlorious4pc: {
    name: 'Ever-Glorious Magical Girl (4pc)',
    description: 'Elation DMG ignores 10% DEF + 1% per 5 team Punchline (max 10 stacks = 20% DEF ignore).',
    getDefIgnore(sim, actorName, opts) {
      if (!opts || !opts.isElationDmg) return 0;
      const punchline = sim.getTeamPunchline();
      const stacks = Math.min(Math.floor(punchline / 5), 10);
      return 10 + stacks;
    },
  },

  SelfEnshrouded4pc: {
    name: 'Self-Enshrouded Recluse (4pc)',
    description: 'Increases Shield Effect provided by wearer by 12%. While an ally has a Shield provided by the wearer, ally CRIT DMG +15% (shield uptime assumed; applied team-wide in computeSharedCrit).',
  },

  Sacerdos4pc: {
    name: "Sacerdos' Relived Ordeal (4pc)",
    description: "When using Skill or Ultimate on one ally target, increases the target's CRIT DMG by 18% for 2 turns, stacking up to 2 times.",
    onAllyAbility(sim, actor, targetName, details) {
      sim.applySacerdos4pc(actor, targetName, details);
    },
  },

  NavigatorSeesIt4pc: {
    name: 'As Navigator Isee Sees It (4pc)',
    description: 'When the wearer enters combat or uses Skill, Skill and Ultimate DMG +18%, stacking up to 3 times. At the start of the wearer\'s turn or after using Ultimate, removes 1 stack.',
    onBattleStart(sim, actor) {
      actor.stacks.navigator_4pc = Math.min(3, (actor.stacks.navigator_4pc || 0) + 1);
    },
    onSkill(sim, actor, details) {
      actor.stacks.navigator_4pc = Math.min(3, (actor.stacks.navigator_4pc || 0) + 1);
      if (details) details.navigator_4pc = actor.stacks.navigator_4pc;
    },
    onUltAfterDamage(sim, actor, details) {
      const before = actor.stacks.navigator_4pc || 0;
      if (before > 0) {
        actor.stacks.navigator_4pc = before - 1;
        if (details) details.navigator_4pc_after_ult = actor.stacks.navigator_4pc;
      }
    },
    onTurnStart(sim, actor) {
      const before = actor.stacks.navigator_4pc || 0;
      if (before > 0) actor.stacks.navigator_4pc = before - 1;
    },
    getDmgBonusPct(sim, actorName, opts) {
      if (!opts || !(opts.isSkillDmg || opts.isUltDmg)) return 0;
      const actor = sim.characters[actorName];
      const stacks = actor?.stacks?.navigator_4pc || 0;
      return stacks * 18;
    },
  },

  WorldRemaking4pc: {
    name: 'World-Remaking Deliverer (4pc)',
    description: 'After the wearer uses Basic ATK or Skill, if the wearer\'s memosprite is on the field, increases Max HP of the wearer and their memosprite by 24% and all allies\' DMG dealt by 15%, lasting until after the wearer\'s next use of Basic ATK or Skill.',
    trigger(sim, actor, details) {
      const wasActive = !!actor.worldRemakingActive;
      const active = sim.wearerMemospriteOnField(actor.name);
      actor.worldRemakingActive = active;
      if (!details) return;
      if (active) details.world_remaking = wasActive ? 'refreshed' : '+24% HP / +15% ally DMG';
      else if (wasActive) details.world_remaking_ended = true;
    },
    onBasic(sim, actor, details) {
      this.trigger(sim, actor, details);
    },
    onSkill(sim, actor, details) {
      this.trigger(sim, actor, details);
    },
    getMaxHpPct(sim, actorName) {
      const actor = sim.characters[actorName];
      return actor && actor.worldRemakingActive ? 24 : 0;
    },
    getTeamDmgBonusPct(sim, wearerName) {
      const actor = sim.characters[wearerName];
      return actor && actor.worldRemakingActive ? 15 : 0;
    },
  },

  None: {
    name: 'None',
    description: 'No relic set bonus.',
  },
};
