// Planar Ornament Set Database (2pc conditional / in-combat effects).
// Unconditional stats that appear on the out-of-combat menu (e.g. Izumo +12% ATK,
// Vonwacq +5% ERR) are expected to already be in the UI inputs.
const ORNAMENT_SETS = {
  Izumo2pc: {
    name: 'Izumo Gensei and Takama Divine Realm (2pc)',
    description: 'When at least 2 allies share the same Path, wearer CRIT Rate +12%.',
    getCritRate(sim, actorName) {
      const path = sim.configs[actorName]?.path;
      if (!path) return 0;
      return (sim.pathCounts[path] || 0) >= 2 ? 12 : 0;
    },
  },

  ConvergingStars2pc: {
    name: 'City of Converging Stars (2pc)',
    description: 'After using a Follow-Up Attack, wearer ATK +24% for 2 turns.',
    onFollowup(sim, actor) {
      actor.convergingStarsTurnsLeft = 2;
    },
    onTurnStart(sim, actor) {
      if ((actor.convergingStarsTurnsLeft || 0) > 0) {
        actor.convergingStarsTurnsLeft--;
      }
    },
    getAtkMultiplier(sim, actorName) {
      const actor = sim.characters[actorName];
      return actor && (actor.convergingStarsTurnsLeft || 0) > 0 ? 1.24 : 1.0;
    },
  },

  Vonwacq2pc: {
    name: 'Sprightly Vonwacq (2pc)',
    description: 'When wearer SPD ≥ 120, advances action forward by 40% at battle start.',
    onBattleStart(sim, actor) {
      if (actor.baseSpd >= 120) {
        sim.advance(actor, 40, 0);
      }
    },
  },

  Punklorde2pc: {
    name: 'Punklorde Stage Zero (2pc)',
    description: 'Elation +8%. When Elation first reaches 40% / 80%, wearer CRIT DMG +20% / +32%.',
    getElationBonus() {
      return 8;
    },
    onBattleStart(sim, actor) {
      sim.checkPunklordeForActor(actor);
    },
    getCritDmg(sim, actorName) {
      const actor = sim.characters[actorName];
      if (!actor) return 0;
      sim.checkPunklordeForActor(actor);
      let bonus = 0;
      if (actor.punklordeCd1Active) bonus += 20;
      if (actor.punklordeCd2Active) bonus += 32;
      return bonus;
    },
  },

  GiantTree2pc: {
    name: 'Giant Tree of Rapt Brooding (2pc)',
    description: 'SPD +6%. When wearer SPD is 135/180 or higher, wearer and memosprite Outgoing Healing +12%/+20%.',
    getOutgoingHealingPct(sim, actorName) {
      const actor = sim.characters[actorName];
      if (!actor) return 0;
      if (actor.spd >= 180) return 20;
      if (actor.spd >= 135) return 12;
      return 0;
    },
  },

  Lushaka2pc: {
    name: 'Lushaka, the Sunken Seas (2pc)',
    description: 'ERR +5% (in UI). If the wearer is not the 1st character in the lineup, the 1st character gets +12% ATK.',
    onBattleStart(sim, actor) {
      if (sim.characterOrder[0] === actor.name) return;
      sim.pushAtkBuff(sim.characterOrder[0], 'lushaka', 12, null);
    },
  },

  FallenStarAnchorage2pc: {
    name: 'Fallen Star Anchorage (2pc)',
    description: 'CRIT Rate +8% (in UI). When entering combat, if the wearer and another teammate are both Trailblaze Companions characters, wearer CRIT DMG +32%.',
    getCritDmg(sim, actorName) {
      if (!TRAILBLAZE_COMPANIONS.includes(actorName)) return 0;
      const hasOther = sim.characterOrder.some(n => n !== actorName && TRAILBLAZE_COMPANIONS.includes(n));
      return hasOther ? 32 : 0;
    },
  },

  Amphoreus2pc: {
    name: 'Amphoreus, The Eternal Land (2pc)',
    description: "CRIT Rate +8% (in UI). While the wearer's memosprite is on the field, increases all allies' SPD by 8%. This effect cannot be stacked.",
    getTeamSpdPct(sim, wearerName) {
      return sim.wearerMemospriteOnField(wearerName) ? 8 : 0;
    },
  },

  None: {
    name: 'None',
    description: 'No ornament set bonus.',
  },
};
