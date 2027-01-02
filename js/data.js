const ELATION_BASE_DMG_LV80 = 7535;
const SP_MIN = 0;
const SP_MAX = 5;
const SP_START = 3;

const BASE_ACTION_POINTS = 10000;
const ACTION_POINT_PER_PERCENT = 100;
const FOLLOWUP_DEPTH_CAP = 10;
const VONWACQ_ADVANCE = 40;
const MAX_AV = 350;
// Default enemy base SPD (standard enemy: 100 base -> 132 effective at level 86+).
const DEFAULT_ENEMY_SPD = 100;
// Enemy level SPD multiplier: Lv 1-64 x1.0, 65-77 x1.1, 78-85 x1.2, 86+ x1.32.
function enemySpdLevelMultiplier(level) {
  const lv = Number(level) || 0;
  if (lv >= 86) return 1.32;
  if (lv >= 78) return 1.2;
  if (lv >= 65) return 1.1;
  return 1.0;
}

const ELATION_CHARACTERS = ['AventurineWaveflair'];
const NIHILITY_CHARACTERS = ['Acheron', 'MortenaxBlade', 'Welt'];
// Trailblaze Companions present in this roster (Welt, Sunday, Dan Heng • Permansor Terrae, Himeko • Nova).
const TRAILBLAZE_COMPANIONS = ['DanHengPermansorTerrae', 'Welt', 'Sunday', 'HimekoNova'];
const HIMEKO_PROTOCOL_BY_COMPANION = {
  Welt: 'decimation',
  Sunday: 'verdict',
  DanHengPermansorTerrae: 'verdict',
};
// Memosprites: action-log name -> owning playable character and table label.
// Memosprite rows (action counts, damage) are hidden unless the owner is in the team.
// Register future memosprites here; slot coloring and visibility follow automatically.
const MEMOSPRITES = {
  Ica: { owner: 'Hyacine', label: 'Ica (memosprite)' },
  Souldragon: { owner: 'DanHengPermansorTerrae', label: 'Souldragon' },
  Songbirds: { owner: 'Robin', label: 'Songbirds' },
};

const ELEMENT_OPTIONS = ['Physical', 'Fire', 'Ice', 'Lightning', 'Wind', 'Quantum', 'Imaginary'];
const PATH_OPTIONS = ['Destruction', 'Hunt', 'Erudition', 'Harmony', 'Nihility', 'Preservation', 'Abundance', 'Remembrance', 'Elation'];

// Toughness Reduction data (data only: break / Weakness Break DMG is not calculated yet).
// Values use the in-game "Actual" scale (same scale as enemy.toughness = 360): basic ATK 30,
// Skill 60, Ultimate 90; Fandom / gachabase "In-Game" values x3. Each attack may carry a `toughness` object:
//   total            = total Toughness Reduction of one use on one target (all hits/bounces on it)
//   main / adjacent  = primary and adjacent hits (Blast)
//   bounce / bounces = per-bounce hit and number of bounces
//   per_hit / hits   = per-hit value and number of hits (multi-hit single target)
//   ignores_weakness = reduces Toughness regardless of Weakness Type
// Some kits also keep the toughness next to the damage data they use: `technique_toughness` (character
// level, technique entry attack), `ex1_followup.toughness`, `talent.toughness`, `ica.toughness`,
// `elation_skill.toughness` / `all_in_toughness` and `dhpt_buffs.ult_fua_toughness`.
// Absent `toughness` = ability deals no damage / no Toughness Reduction.
// Additional DMG instances (not an attack) have 0 Toughness Reduction.

const CHARACTER_LIBRARY = {
  Acheron: {
    display_name:'Acheron', element:'Lightning', path:'Nihility', default_relic:'Eagle4pc', default_ornament:'Izumo2pc',
    spd:105.3, energy_max:0, err:0,
    slashed_dream_start:5, slashed_dream_max:9, quadrivalent_ascendance_max:3,
    crimson_knot_start:5, has_vonwacq:false, ult_priority:0,
    lc_slashed_dream_on_basic:1, lc_slashed_dream_on_skill:1, lc_slashed_dream_on_followup:1,
    atk:4138, hp:3167, def:954, cr:66.8, cd:194.8, ehr:17.7, break_effect:5.8, dmg_bonus:0, effect_res:15.9,
    e1_cr_vs_debuffed:18,
    e2_slashed_dream_gain:1, e2_crimson_knot_gain:1,
    e4_ult_vuln_pct:8,
    e6_ult_res_pen_pct:20,
    a4_other_nihility_1:1.15, a4_other_nihility_2:1.60,
    ult_atk_dmg_per_knot:15, ult_atk_dmg_cap:60, ult_res_shred:20, ult_res_shred_lvl12:22,
    thunder_core_dmg_per_stack:30, thunder_core_max_stacks:3, thunder_core_duration:3,
    stygian_resurge_bounces:6, stygian_resurge_mult:0.25,
    technique_used:false, ex_enabled:true,
    technique_toughness:{total:60, ignores_weakness:true},
    abilities:{
      basic:{sp_gain:1, mult:1.0, lvl7_mult:1.10,
        toughness:{total:30, ignores_weakness_at_e6:true}},
      skill:{slashed_dream:1, sp_gain:-1, mult:1.6, lvl12_mult:1.76,
        toughness:{main:60, adjacent:30, total:60, ignores_weakness_at_e6:true}},
      ult:{energy_cost:0, rainblade_mult:0.24, lvl12_rainblade_mult:0.259, stygian_mult:1.20, lvl12_stygian_mult:1.30,
        toughness:{rainblade_main:15, rainblade_aoe:15, stygian:15, stygian_bounce:0,
          total_main:105, total_other:60, ignores_weakness:true}},
    },
    // EX1 counts as Ultimate DMG by its own ability (ignores Weakness); bounce hits do not reduce Toughness.
    ex1_followup:{slashed_dream_gain:1, crimson_knot_gain:1, mult_main:3.0, bounces:6, mult_bounce:0.8,
      toughness:{main:30, bounce:0, bounces:6, total:30, ignores_weakness:true}},
  },
  Ashveil: {
    display_name:'Ashveil', element:'Lightning', path:'Hunt', default_relic:'Eagle4pc', default_ornament:'ConvergingStars2pc',
    spd:135.6, energy_max:150, energy_start_pct:0, err:0,
    charge_start:2, charge_max:3,
    gluttony_start:0, gluttony_max:12,
    has_vonwacq:false, ult_priority:0,
    technique_used:false,
    technique_toughness:{total:0}, // Technique DMG (100% ATK) has no Toughness Reduction
    atk:3043, hp:2774, def:1144, cr:79, cd:134.6, ehr:23.3, break_effect:0, dmg_bonus:53.2, effect_res:12.9,
    abilities:{
      basic:{energy_gain:20, sp_gain:1, mult:1.0, toughness:{total:30}},
      skill:{energy_gain:30, sp_gain:-1, gluttony_gain:1, mult:2.0, bait_bonus_mult:1.0, toughness:{total:60}},
      ult:{energy_cost:150, energy_gain:5, charge_gain:3, mult:4.0, toughness:{total:90}},
    },
    // Talent FUA (also the enhanced FUA launched by the Ultimate): 15 on the base hit; the extra
    // 200% hits from consuming Gluttony do not reduce Toughness.
    talent:{bait_energy:8, charge_cost:1, gluttony_gain:2, mult:2.0,
      toughness:{total:15, enhanced_extra_hit:0}},
    a6_team_cd:40, a6_followup_cd:80, bait_def_shred:40,
    a2_skill_gluttony:1, a2_ult_gluttony:2,
    a4_fua_dmg_pct:80, a4_fua_dmg_per_gluttony_pct:10,
    e1_dmg_taken_pct:24, e1_dmg_taken_low_hp_pct:36,
    e2_gluttony_max:18, e2_refund_pct:35,
    e4_atk_pct:40, e4_duration:3,
    e6_res_shred_pct:20, e6_dmg_per_gluttony_pct:4, e6_max_stacks:30,
  },
  MortenaxBlade: {
    display_name:'Mortenax Blade', element:'Fire', path:'Nihility', default_relic:'Eagle4pc', default_ornament:'Vonwacq2pc',
    spd:174, energy_max:160, energy_overflow:80, energy_start_pct:0.75, err:0.244,
    charge_start:0, charge_max:9, has_vonwacq:true, ult_priority:0,
    technique_used:false,
    technique_toughness:{total:60}, // technique attacks on entry in-game (no damage modeled in sim)
    atk:0, hp:5228, def:956, cr:61.3, cd:79.1, ehr:40, break_effect:27.8, dmg_bonus:22.4, effect_res:7.3,
    abilities:{
      basic:{energy_gain:20, sp_gain:1, mult:0.5, enhanced_mult:1.0, lvl7_mult:0.55, lvl7_enhanced_mult:1.10,
        toughness:{total:30, enhanced_total:30}},
      skill:{energy_gain:30, sp_gain:0, mult:0.72, mult_bounce:0.24, bounces:4, lvl12_mult:0.79, lvl12_mult_bounce:0.264,
        toughness:{main:30, bounce:15, bounces:4, total:90}},
      ult:{energy_cost:160, energy_gain:5, enhanced_mult:3.50, lvl12_enhanced_mult:3.78, toughness:{total:60}},
    },
    talent:{charge_trigger:9, energy_refund:25, lvl12_energy_refund:27},
    skill_hp_cost_pct:10,
    ult_hp_cost_pct:20,
    balefire_bind_def_shred:30,
    balefire_bind_vuln_pct:50,
    balefire_bind_duration:2,
    lvl12_balefire_bind_def_shred:32,
    lvl12_balefire_bind_vuln_pct:54,
    infinite_fury_cr:20,
    infinite_fury_cd:60,
    lvl12_infinite_fury_cd:66,
    e1_zone_res_shred:20,
    e1_countdown_delay_pct:15,
    e2_fua_dmg_bonus:75,
    e4_extra_ally_dmg_pct:50,
    e6_tenax_mult_pct:150,
    a6_zone_ally_dmg_pct:50,
    a6_other_nihility_ult_dmg_pct:75,
    a6_no_other_nihility_self_dmg_pct:75,
    countdown_spd:70, countdown_av:Math.round(10000/70*10)/10,
  },
  Hyacine: {
    display_name:'Hyacine', element:'Wind', path:'Remembrance', default_relic:'WarriorGoddess4pc', default_ornament:'GiantTree2pc',
    spd:208.2, energy_max:140, energy_start_pct:0, err:0.194,
    has_vonwacq:false, ult_priority:0,
    technique_used:false,
    atk:0, hp:4610, def:1365, cr:10.5, cd:83.6, ehr:15.1, break_effect:39.5, dmg_bonus:0, healing_boost:34.5, effect_res:42.1,
    abilities:{
      basic:{energy_gain:20, sp_gain:1, mult:0.50, toughness:{total:30}},
      skill:{energy_gain:30, sp_gain:-1, mult:0},
      ult:{energy_cost:140, energy_gain:5, mult:0},
    },
    // Little Ica's "Rainclouds, Time to Go!" (the only damaging Memosprite Skill).
    ica:{summon_energy:15, first_summon_bonus:30, toughness:{total:30}},
    hyacine_buffs:{
      ult_team_hp_pct:30, ult_team_hp_flat:600, ult_duration:3,
      spd_threshold:200, spd_hp_pct:20, spd_heal_boost_per_spd:1, spd_heal_boost_cap:200,
      skill_heal_allies_pct:8, skill_heal_allies_flat:160,
      skill_heal_ica_pct:10, skill_heal_ica_flat:200,
      ult_heal_allies_pct:10, ult_heal_allies_flat:200,
      ult_heal_ica_pct:12, ult_heal_ica_flat:240,
      ica_base_mult:0.20, tally_clear_pct:50,
      talent_ica_dmg_per_stack:80, talent_max_stacks:3, talent_duration:2,
      e1_hp_pct:50, e1_heal_on_attack_pct:8,
      technique_hp_pct:20, technique_duration:2,
    },
  },
  Huohuo: {
    display_name:'Huohuo', element:'Wind', path:'Abundance', default_relic:'WarriorGoddess4pc', default_ornament:'Lushaka2pc',
    spd:164.4, energy_max:140, energy_start_pct:30/140, err:0.364,
    has_vonwacq:false, ult_priority:0,
    technique_used:false,
    atk:1523, hp:5209, def:1239, cr:19.9, cd:88.8, ehr:15.5, break_effect:27.2, dmg_bonus:0, healing_boost:34.5, effect_res:28.8,
    abilities:{
      basic:{energy_gain:20, sp_gain:1, mult:0.50, lvl7_mult:0.55, toughness:{total:30}},
      skill:{energy_gain:30, sp_gain:-1, mult:0},
      ult:{energy_cost:140, energy_gain:5},
    },
    huohuo_buffs:{
      dp_duration:3, dp_duration_e1:4, dp_start_duration:2, talent_max_triggers:6,
      skill_main_pct:24, skill_main_flat:640, skill_adj_pct:19.2, skill_adj_flat:512,
      talent_heal_pct:4.5, talent_heal_flat:120,
      ult_restore_pct:20, ult_atk_pct:40, ult_atk_turns:2, a4_atk_bonus_pct:24,
      a4_energy_threshold:160,
      a2_start_energy:30, a6_talent_energy:1,
      e1_outgoing_healing:20, e1_spd_pct:12,
      e3_ult_restore_pct:21, e3_ult_atk_pct:43.2, e3_talent_pct:4.8, e3_talent_flat:133.5,
      e5_skill_main_pct:22.4, e5_skill_main_flat:623, e5_skill_adj_pct:17.92, e5_skill_adj_flat:498.4,
      e6_dmg_bonus_pct:50, e6_duration:2,
      technique_atk_shred_pct:25, technique_duration:2,
    },
  },
  AventurineWaveflair: {
    display_name:'Aventurine Waveflair', element:'Quantum', path:'Elation', default_relic:'EverGlorious4pc', default_ornament:'Punklorde2pc',
    spd:169.8, energy_max:130, energy_start_pct:0,
    has_vonwacq:false, ult_priority:0,
    atk:1524, hp:4232, def:1078, cr:94.2, cd:147.6, ehr:3.8, break_effect:10.3, dmg_bonus:0, effect_res:0,
    err:0.194,
    elation_base:0,
    certified_banger_skill_elation_mult:0.40,
    certified_banger_ult_elation_mult:0.72,
    cheers_fixed_punchline:20,
    technique_used:false,
    technique_toughness:{total:60},
    fervor_max:30,
    fervor_start:0,
    punchline_start:0,
    fervor_trigger:10,
    abilities:{
      basic:{energy_gain:20, sp_gain:1, mult:1.0, fervor_gain:1, punchline_gain:1, toughness:{total:30}},
      skill:{energy_gain:30, sp_gain:-1, mult:2.4, fervor_gain:4, punchline_gain:4, toughness:{total:30}},
      ult:{energy_cost:130, energy_gain:5, mult:4.0, fervor_gain:8, punchline_gain:6, spd_buff_pct:30, spd_buff_turns:4, toughness:{total:60}},
    },
    // Elation Skill toughness: extra Fervor-consuming bounces do not reduce Toughness.
    // Certified Banger extra Elation DMG (Skill 40% / Ultimate 72%) is Additional DMG: 0 Toughness Reduction.
    elation_skill:{
      aoe_mult:0.60,
      bounces:10,
      bounce_mult:0.18,
      per_fervor_mult:0.21,
      toughness:{main:30, bounce:10, bounces:10, total:130, fervor_extra:0},
      all_in_toughness:{main:60, bounce:15, bounces:10, total:210, fervor_extra:0},
      certified_banger_toughness:0,
    },
    a2_spd_threshold:140,
    a2_elation_pct:30,
    a2_elation_per_extra_spd:1,
    a2_max_extra_spd:200,
    a4_sole_aha_spd_bonus:25,
    a4_sole_certified_banger_gain:2,
    a4_multi_team_elation:20,
    a4_multi_self_elation:80,
    a6_self_cd:48,
    a6_team_cd:48,
    a6_team_cd_duration:3,
    lc_cr_bonus:0,
    lc_elation_per_stack:0,
    lc_elation_max_stacks:2,
  },
  Welt: {
    display_name:'Welt', element:'Imaginary', path:'Nihility', default_relic:'Eagle4pc', default_ornament:'Vonwacq2pc',
    spd:155, energy_max:120, energy_start_pct:0, err:0.244,
    has_vonwacq:false, ult_priority:0,
    technique_used:false,
    ehr:75,
    atk:2078, hp:3638, def:943, cr:5, cd:82.4, break_effect:25.2, dmg_bonus:14.4, effect_res:0,
    abilities:{
      basic:{energy_gain:20, sp_gain:1, mult:1.0, toughness:{total:30}},
      skill:{energy_gain:30, sp_gain:-1, mult:0.72, hits:5, toughness:{per_hit:30, hits:5, total:150}},
      ult:{energy_cost:120, energy_gain:5, mult:1.5, hit1_pct:0.10, hit2_pct:0.90, toughness:{total:60}},
    },
    // Talent, A4 and E1 trigger Additional DMG (not an attack): 0 Toughness Reduction.
    talent_mult:1.0,
    a2_start:0, a2_start_energy:30, a2_dmg_pct_per_stack:10, a2_max_stacks:10,
    a4_basic_mult_pct:0.80, a4_skill_mult_pct:1.20,
    a6_ehr_threshold:40, a6_atk_pct_per_10_ehr:20, a6_atk_pct_cap:80, a6_ult_energy:5,
    e1_ult_mult_pct:0.40, e2_talent_energy:3,
    e4_res_shred_pct:30,
    weightless_def_shred_pct:40,
    weightless_spd_shred_pct:5,
    weightless_duration:2,
    weightless_delay_pct:4,
    weightless_delay_max_per_turn:8,
    slow_spd_shred_pct:10,
    slow_duration:2,
    imprison_delay_pct:12,
    imprison_spd_shred_pct:10,
    imprison_duration:1,
    technique_imprison_delay_pct:20,
    ensnare_duration:1,
  },
  DanHengPermansorTerrae: {
    display_name:'Dan Heng • Permansor Terrae', element:'Physical', path:'Preservation', default_relic:'SelfEnshrouded4pc', default_ornament:'Lushaka2pc',
    spd:162.4, energy_max:135, energy_start_pct:0, err:0.244,
    has_vonwacq:false, ult_priority:0,
    technique_used:false,
    atk:2833, hp:3057, def:1814, cr:5, cd:74.6, ehr:4.3, break_effect:18.7, dmg_bonus:0, effect_res:8.6,
    souldragon_spd:165,
    abilities:{
      basic:{energy_gain:20, sp_gain:1, mult:1.0, toughness:{total:30}},
      skill:{energy_gain:30, sp_gain:-1, mult:0},
      ult:{energy_cost:135, energy_gain:5, mult:3.0, toughness:{total:60}},
    },
    // Enhanced Souldragon FUA deals 60 Toughness Reduction on Dan Heng's hit (20 in-game x3).
    // The Bondmate Additional DMG, A6 Additional DMG and E6 Additional DMG (330%) are Additional DMG: 0 Toughness Reduction.
    dhpt_buffs:{
      a2_bondmate_atk_pct:15,
      a4_start_adv_pct:40, a4_bondmate_energy:6, a4_souldragon_adv_pct:15,
      shield_skill_pct:20, shield_skill_flat:400, shield_talent_pct:10, shield_talent_flat:200,
      shield_max_pct:300, shield_duration:3,
      ult_fua_actions:2, ult_fua_dhpt_mult:0.80, ult_fua_bondmate_mult:0.80, ult_fua_toughness:60,
      a6_fua_mult:0.40,
      e1_sp:1, e1_bondmate_res_pen_pct:18, e1_duration:3,
      e2_extra_fua_actions:2, e2_fua_adv_pct:100, e2_fua_dmg_mult:2.0,
      e6_enemy_dmg_taken_pct:20, e6_bondmate_def_ignore_pct:12, e6_ult_addl_mult:3.30,
    },
  },
  Sparkle: {
    display_name:'Sparkle', element:'Quantum', path:'Harmony', default_relic:'Eagle4pc', default_ornament:'Lushaka2pc',
    spd:153.3, energy_max:110, energy_start_pct:0, err:0.244,
    has_vonwacq:false, ult_priority:0,
    technique_used:false,
    atk:1391, hp:5025, def:1016, cr:7.5, cd:200.3, ehr:194, break_effect:12.3, dmg_bonus:0, effect_res:30.7,
    abilities:{
      basic:{energy_gain:20, sp_gain:1, mult:1.0, lvl7_mult:1.10, toughness:{total:30}},
      skill:{energy_gain:30, sp_gain:-1, mult:0},
      ult:{energy_cost:110, energy_gain:5},
    },
    sparkle_buffs:{
      a6_team_atk_pct:45, a6_res_pen_pct:10,
      a2_basic_energy:10, a2_ally_sp_energy:1,
      a4_sp_threshold:3,
      max_sp_bonus:2, e4_max_sp_bonus:1,
      skill_cd_share_pct:24, skill_cd_flat_pct:45,
      lvl12_skill_cd_share_pct:26.4, lvl12_skill_cd_flat_pct:48.6,
      skill_duration:2, skill_advance_pct:50,
      ult_sp_gain:6, e4_ult_sp_gain:1, sp_record_max:10,
      cipher_duration:3, cipher_bonus_per_stack_pct:6, lvl12_cipher_bonus_per_stack_pct:6.48,
      figment_per_stack_pct:4, lvl12_figment_per_stack_pct:4.4, figment_max_stacks:3, figment_duration:2,
      e1_atk_pct:40, e1_spd_pct:15, e1_spd_duration:2,
      e2_def_shred_per_stack_pct:10,
      e6_cd_share_pct:30,
      technique_sp:3, technique_energy:20,
    },
    lc_advance_on_ult_pct:0,
  },
  Sunday: {
    display_name:'Sunday', element:'Imaginary', path:'Harmony', default_relic:'Sacerdos4pc', default_ornament:'Lushaka2pc',
    spd:160.6, energy_max:130, energy_start_pct:0, err:0.344,
    has_vonwacq:false, ult_priority:0,
    technique_used:false,
    atk:1648, hp:4303, def:1335, cr:10.1, cd:221.4, ehr:4.3, break_effect:0, dmg_bonus:0, effect_res:40.8,
    abilities:{
      basic:{energy_gain:20, sp_gain:1, mult:1.0, lvl7_mult:1.10, toughness:{total:30}},
      skill:{energy_gain:30, sp_gain:-1, mult:0},
      ult:{energy_cost:130, energy_gain:5},
    },
    sunday_buffs:{
      skill_dmg_pct:30, skill_summon_bonus_pct:50, lvl12_skill_dmg_pct:33, lvl12_skill_summon_bonus_pct:55,
      skill_duration:2, skill_advance_pct:100,
      talent_cr_pct:20, lvl12_talent_cr_pct:22, talent_duration:3,
      e6_talent_max_stacks:3, e6_talent_duration_bonus:1, e6_excess_cr_to_cd_pct:2,
      ult_energy_pct:20, a2_min_energy:40, ult_duration:3,
      ult_cd_share_pct:30, ult_cd_flat_pct:12, lvl12_ult_cd_share_pct:33.6, lvl12_ult_cd_flat_pct:12.8,
      a4_start_energy:25,
      technique_dmg_pct:50, technique_duration:2,
      e1_def_ignore_pct:16, e1_summon_def_ignore_pct:40, e1_duration:2,
      e2_sp_gain:2, e2_beatified_dmg_pct:30,
      e4_turn_energy:8,
    },
    lc_err_pct:0, lc_ult_sp_gain:0, lc_ult_sp_interval:2, lc_next_ally_dmg_pct:0, lc_next_ally_duration:1,
  },
  HimekoNova: {
    display_name:'Himeko • Nova', element:'Fire', path:'Erudition', default_relic:'NavigatorSeesIt4pc', default_ornament:'FallenStarAnchorage2pc',
    spd:106.9, energy_max:150, energy_start_pct:0,
    has_vonwacq:false, ult_priority:0,
    technique_used:false,
    ehr:3.8, effect_res:0,
    atk:4239, hp:2992, def:1145, cr:82.3, cd:151.7, break_effect:36.9, dmg_bonus:8,
    err:0,
    source_energy_start:0,
    himeko_enemies:3,
    lc_def_ignore_pct:0, lc_assist_energy:0, lc_sail_dmg_pct:0, lc_sail_ult_dmg_pct:0, lc_sail_max_stacks:0, lc_sail_turns:2,
    // Himeko • Nova ignores Weakness Types when reducing Toughness (Talent / all her attacks).
    // Ult: Beam/Pulse totals are the official 48 (E0) / 66 (E6) in-game values x3 = 144 / 198
    // with all bounces on one target; the E6 extra Pulse hit (160% ATK) has 0 Toughness Reduction.
    abilities:{
      basic:{energy_gain:20, sp_gain:1, mult:1.0, toughness:{total:30, ignores_weakness:true}},
      skill:{energy_gain:30, sp_gain:-1, mult:0},
      ult:{energy_cost:150, energy_gain:5, beam_mult:0.32, pulse_mult:0.20, pulse_bounce_mult:0.30, pulse_extra_mult:1.60, final_hit_mult:0.80, final_hits:3,
        toughness:{beam:6, pulse:6, pulse_bounce:6, pulse_extra_e6:0, final_hit_bounce:12, final_hits:3,
          total_e0:144, total_e6:198, ignores_weakness:true}},
      assist:{energy_gain:18, sp_gain:0, self_mult:2.0, ally_mult:1.60, self_bounces:4, ally_bounces:3, bounce_mult:0.32, ally_bounce_mult:0.24,
        toughness:{main:30, bounce:15, self_bounces:4, ally_bounces:3, e1_extra_bounces:1, total_self:90, total_ally:75, ignores_weakness:true}},
    },
    himeko_buffs:{
      assist_uses_cap:1, e2_uses_cap:2,
      semaphore_turns:3, semaphore_ally_dmg_pct:20,
      a2_turn_start_energy:5, a4_advance_pct:100,
      source_energy_cap:3, e6_source_energy_cap:6,
      a6_source_energy_on_ult:3, a6_source_energy_threshold:3, a6_bounce_bonus_pct:30,
      talent_res_pen_pct:20, talent_cd_pct:80,
      base_free_launch_limit:2, e1_free_launch_limit:3,
      verdict_ult_count:2, e1_verdict_ult_count:1,
      decimation_charge_required:9, e1_decimation_charge_required:6,
      e1_self_bounces_bonus:1,
      e2_damage_mult:1.3, e2_extra_recovery:1,
      e4_self_extra_res_pen_pct:10,
      e6_fire_res_pen_pct:20, e6_assist_dmg_pct:75, e6_beam_extra_source_energy:1, e6_pulse_extra_threshold:6,
      verdict_ally_dmg_pct:100, verdict_ult_dmg_pct:100,
      decimation_ally_cd_pct:100, decimation_skill_cd_pct:100,
      assist_himeko_energy:18, assist_ally_energy:4,
    },
  },
  Robin: {
    display_name:'Robin • Summeretto', element:'Wind', path:'Remembrance', default_relic:'WorldRemaking4pc', default_ornament:'Amphoreus2pc',
    spd:163.3, energy_max:140, energy_start_pct:0, err:0.194, default_lc:3,
    has_vonwacq:false, ult_priority:0,
    technique_used:false,
    // Menu stats of the reference build (2pc/LC unconditional stats already included).
    hp:6600, atk:1539, def:941, cr:27.7, cd:90.1, break_effect:46.6, dmg_bonus:0, ehr:7.3, effect_res:0,
    abilities:{
      basic:{energy_gain:20, sp_gain:1, mult:0.50, lvl7_mult:0.55, toughness:{total:30}},
      skill:{energy_gain:30, sp_gain:-1, mult:0},
      ult:{energy_cost:140, energy_gain:5},
    },
    robin_buffs:{
      songbirds_hp_pct:70, songbirds_base_spd_pct:180,
      songbirds_skill_mult:1.5, songbirds_skill_lvl7_mult:1.65,
      songbirds_skill_energy:20, songbirds_skill_toughness:30,
      near_sea_heartbeat_energy:20,
      skill_heal_pct:1.0, skill_heal_lvl12_pct:1.1, skill_vibes:6,
      technique_vibes:6, technique_dmg_pct:30, technique_duration:2, technique_advance_pct:20,
      max_vibes:50, e4_vibes:12,
      // 3B: Talent Vibes, Drummie/Paddie, A2/A4/A6, Fever/Zone/countdown (Lv.10 / Lv.6 values).
      talent_vibes_per_attack:1, talent_vibes_per_heal_shield:1,
      drummie_vibes:6, paddie_vibes:12,
      a2_atk_hp_pct:16, a2_atk_hp_per_vibes_pct:0.4,
      a2_cd_pct:40, a2_cd_per_vibes_pct:1.5, a2_duration:2,
      a4_groove_gain:12, a4_groove_cap:12, a4_energy:3,
      a6_cr_pct:50,
      fever_dmg_pct:60, fever_dmg_per_vibes_pct:2.0,
      fever_vuln_members_pct:[8,12,16],
      fever_zone_def_ignore_pct:15, fever_zone_def_ignore_per_vibes_pct:0.5,
      fever_countdown_spd:140, fever_countdown_deduct_pct:0.5, fever_countdown_min_deduct:12,
      songbirds_disappear_adv_pct:50,
      // 3C: Ultimate/Special Guest and Eidolons E1-E6 (Lv.10/12/15 params from robin.html).
      ult_advance_pct:100, ult_vibes:2, ult_duration:2,
      ult_energy_pct:20, ult_energy_lvl12_pct:21.6,
      e1_tally_pct:1.0, e1_true_pct:11, e1_true_per_vibes_pct:0.1, e1_tally_clear_pct:0.5,
      e2_max_vibes_bonus:20, e2_vibes_bonus:2, e2_res_pen_pct:18,
      talent_def_ignore_lvl12_pct:16,
      fever_dmg_lvl7_pct:66, fever_dmg_per_vibes_lvl7_pct:2.2,
      fever_vuln_members_lvl7_pct:[8.8,13.2,17.6],
      e4_spd_pct:20, e4_spd_per_vibes_pct:0.5,
      e6_skill_mult_increase_pct:100, e6_fever_energy:140, e6_ult_charges:2,
    },
  },
};

const CHARACTER_OPTIONS = {
  Acheron:{lc_options:[
    {name:"Along the Passing Shore", default_superimposition:1, superimposition:[
      {sd_on_basic:1,sd_on_skill:1,sd_on_followup:1,cd_bonus:36,lc_vs_debuffed_dmg_bonus:24,ult_dmg_bonus:24},
      {sd_on_basic:1,sd_on_skill:1,sd_on_followup:1,cd_bonus:42,lc_vs_debuffed_dmg_bonus:28,ult_dmg_bonus:28},
      {sd_on_basic:1,sd_on_skill:1,sd_on_followup:1,cd_bonus:48,lc_vs_debuffed_dmg_bonus:32,ult_dmg_bonus:32},
      {sd_on_basic:1,sd_on_skill:1,sd_on_followup:1,cd_bonus:54,lc_vs_debuffed_dmg_bonus:36,ult_dmg_bonus:36},
      {sd_on_basic:1,sd_on_skill:1,sd_on_followup:1,cd_bonus:60,lc_vs_debuffed_dmg_bonus:40,ult_dmg_bonus:40},
    ]},
    {name:"Boundless Choreo", default_superimposition:1, superimposition:[
      {sd_on_basic:0,sd_on_skill:0,sd_on_followup:0,cr_bonus:8,cd_bonus:0,lc_vs_debuffed_dmg_bonus:0,ult_dmg_bonus:0,cd_vs_slowed_or_def_reduced:24},
      {sd_on_basic:0,sd_on_skill:0,sd_on_followup:0,cr_bonus:10,cd_bonus:0,lc_vs_debuffed_dmg_bonus:0,ult_dmg_bonus:0,cd_vs_slowed_or_def_reduced:30},
      {sd_on_basic:0,sd_on_skill:0,sd_on_followup:0,cr_bonus:12,cd_bonus:0,lc_vs_debuffed_dmg_bonus:0,ult_dmg_bonus:0,cd_vs_slowed_or_def_reduced:36},
      {sd_on_basic:0,sd_on_skill:0,sd_on_followup:0,cr_bonus:14,cd_bonus:0,lc_vs_debuffed_dmg_bonus:0,ult_dmg_bonus:0,cd_vs_slowed_or_def_reduced:42},
      {sd_on_basic:0,sd_on_skill:0,sd_on_followup:0,cr_bonus:16,cd_bonus:0,lc_vs_debuffed_dmg_bonus:0,ult_dmg_bonus:0,cd_vs_slowed_or_def_reduced:48},
    ]},
    {name:"No LC bonus", no_superimposition:true, default_superimposition:1, superimposition:[
      {sd_on_basic:0,sd_on_skill:0,sd_on_followup:0,cd_bonus:0,lc_vs_debuffed_dmg_bonus:0,ult_dmg_bonus:0,cd_vs_slowed_or_def_reduced:0},
    ]}
  ]},
  Ashveil:{lc_options:[
    {name:"Worrisome, Blissful", default_superimposition:1, superimposition:[
      {followup_applies_debuff:true,cr_bonus:18,followup_dmg_bonus:30,tame_cd_per_stack:12},
      {followup_applies_debuff:true,cr_bonus:21,followup_dmg_bonus:35,tame_cd_per_stack:14},
      {followup_applies_debuff:true,cr_bonus:24,followup_dmg_bonus:40,tame_cd_per_stack:16},
      {followup_applies_debuff:true,cr_bonus:27,followup_dmg_bonus:45,tame_cd_per_stack:18},
      {followup_applies_debuff:true,cr_bonus:30,followup_dmg_bonus:50,tame_cd_per_stack:20},
    ]},
    {name:"No LC bonus", no_superimposition:true, default_superimposition:1, superimposition:[
      {followup_applies_debuff:false,cr_bonus:0,followup_dmg_bonus:0,tame_cd_per_stack:0},
    ]}
  ]},
  MortenaxBlade:{lc_options:[
    {name:"Before the Tutorial Mission Starts", default_superimposition:5, superimposition:[
      {energy_on_attack:4},
      {energy_on_attack:5},
      {energy_on_attack:6},
      {energy_on_attack:7},
      {energy_on_attack:8},
    ]},
    {name:"No LC bonus", no_superimposition:true, default_superimposition:1, superimposition:[
      {energy_on_attack:0},
    ]}
  ]},
  Hyacine:{lc_options:[
    {name:"Long May Rainbows Adorn the Sky", default_superimposition:1, superimposition:[
      {spd_pct:18, hp_consume_pct:1, memosprite_extra_pct:250, enemy_dmg_taken_pct:18, enemy_dmg_taken_duration:2, applies_debuff:true},
      {spd_pct:21, hp_consume_pct:1.25, memosprite_extra_pct:312.5, enemy_dmg_taken_pct:22.5, enemy_dmg_taken_duration:2, applies_debuff:true},
      {spd_pct:24, hp_consume_pct:1.5, memosprite_extra_pct:375, enemy_dmg_taken_pct:27, enemy_dmg_taken_duration:2, applies_debuff:true},
      {spd_pct:27, hp_consume_pct:1.75, memosprite_extra_pct:437.5, enemy_dmg_taken_pct:31.5, enemy_dmg_taken_duration:2, applies_debuff:true},
      {spd_pct:30, hp_consume_pct:2, memosprite_extra_pct:500, enemy_dmg_taken_pct:36, enemy_dmg_taken_duration:2, applies_debuff:true},
    ]},
    {name:"No LC bonus", no_superimposition:true, default_superimposition:1, superimposition:[
      {spd_pct:0, hp_consume_pct:0, memosprite_extra_pct:0, enemy_dmg_taken_pct:0, enemy_dmg_taken_duration:0, applies_debuff:false},
    ]}
  ]},
  Huohuo:{lc_options:[
    {name:"Night of Fright", default_superimposition:1, superimposition:[
      {lc_heal_on_ally_ult_pct:10, lc_atk_per_stack:2.4, lc_max_stacks:5},
      {lc_heal_on_ally_ult_pct:11, lc_atk_per_stack:2.8, lc_max_stacks:5},
      {lc_heal_on_ally_ult_pct:12, lc_atk_per_stack:3.2, lc_max_stacks:5},
      {lc_heal_on_ally_ult_pct:13, lc_atk_per_stack:3.6, lc_max_stacks:5},
      {lc_heal_on_ally_ult_pct:14, lc_atk_per_stack:4.0, lc_max_stacks:5},
    ]},
    {name:"No LC bonus", no_superimposition:true, default_superimposition:1, superimposition:[
      {lc_heal_on_ally_ult_pct:0, lc_atk_per_stack:0, lc_max_stacks:0},
    ]},
  ]},
  AventurineWaveflair:{lc_options:[
    {name:"Today's Good Luck", default_superimposition:5, superimposition:[
      {cr_bonus:12, elation_per_stack:12, elation_max_stacks:2},
      {cr_bonus:14, elation_per_stack:14, elation_max_stacks:2},
      {cr_bonus:16, elation_per_stack:16, elation_max_stacks:2},
      {cr_bonus:18, elation_per_stack:18, elation_max_stacks:2},
      {cr_bonus:20, elation_per_stack:20, elation_max_stacks:2},
    ]},
    {name:"No LC bonus", no_superimposition:true, default_superimposition:1, superimposition:[
      {cr_bonus:0, elation_per_stack:0, elation_max_stacks:0},
    ]}
  ]},
  Welt:{lc_options:[
    {name:"Resolution Shines as Pearls of Sweat", default_superimposition:4, superimposition:[
      {ensnare_chance:60, ensnare_def_shred_pct:12},
      {ensnare_chance:70, ensnare_def_shred_pct:13},
      {ensnare_chance:80, ensnare_def_shred_pct:14},
      {ensnare_chance:90, ensnare_def_shred_pct:15},
      {ensnare_chance:100, ensnare_def_shred_pct:16},
    ]},
    {name:"No LC bonus", no_superimposition:true, default_superimposition:1, superimposition:[
      {ensnare_chance:0, ensnare_def_shred_pct:0},
    ]}
  ]},
  DanHengPermansorTerrae:{lc_options:[
    {name:"Journey, Forever Peaceful", default_superimposition:1, superimposition:[
      {lc_shield_dmg_bonus:12},
      {lc_shield_dmg_bonus:14},
      {lc_shield_dmg_bonus:16},
      {lc_shield_dmg_bonus:18},
      {lc_shield_dmg_bonus:20},
    ]},
    {name:"Though Worlds Apart", default_superimposition:1, superimposition:[
      {lc_redoubt_dmg_pct:24, lc_redoubt_summon_pct:12, lc_heal_pct:10, lc_heal_lowest_pct:10, lc_duration:3},
      {lc_redoubt_dmg_pct:30, lc_redoubt_summon_pct:15, lc_heal_pct:13, lc_heal_lowest_pct:13, lc_duration:3},
      {lc_redoubt_dmg_pct:36, lc_redoubt_summon_pct:18, lc_heal_pct:15, lc_heal_lowest_pct:15, lc_duration:3},
      {lc_redoubt_dmg_pct:42, lc_redoubt_summon_pct:21, lc_heal_pct:18, lc_heal_lowest_pct:18, lc_duration:3},
      {lc_redoubt_dmg_pct:48, lc_redoubt_summon_pct:24, lc_heal_pct:20, lc_heal_lowest_pct:20, lc_duration:3},
    ]},
    {name:"No LC bonus", no_superimposition:true, default_superimposition:1, superimposition:[
      {lc_shield_dmg_bonus:0, lc_redoubt_dmg_pct:0, lc_redoubt_summon_pct:0, lc_heal_pct:0, lc_heal_lowest_pct:0},
    ]}
  ]},
  Sparkle:{lc_options:[
    {name:"Dance! Dance! Dance!", default_superimposition:5, superimposition:[
      {lc_advance_on_ult_pct:16},
      {lc_advance_on_ult_pct:18},
      {lc_advance_on_ult_pct:20},
      {lc_advance_on_ult_pct:22},
      {lc_advance_on_ult_pct:24},
    ]},
    {name:"No LC bonus", no_superimposition:true, default_superimposition:1, superimposition:[
      {lc_advance_on_ult_pct:0},
    ]}
  ]},
  Sunday:{lc_options:[
    {name:"But the Battle Isn't Over", default_superimposition:1, superimposition:[
      {lc_err_pct:10, lc_ult_sp_gain:1, lc_ult_sp_interval:2, lc_next_ally_dmg_pct:30, lc_next_ally_duration:1},
      {lc_err_pct:12, lc_ult_sp_gain:1, lc_ult_sp_interval:2, lc_next_ally_dmg_pct:35, lc_next_ally_duration:1},
      {lc_err_pct:14, lc_ult_sp_gain:1, lc_ult_sp_interval:2, lc_next_ally_dmg_pct:40, lc_next_ally_duration:1},
      {lc_err_pct:16, lc_ult_sp_gain:1, lc_ult_sp_interval:2, lc_next_ally_dmg_pct:45, lc_next_ally_duration:1},
      {lc_err_pct:18, lc_ult_sp_gain:1, lc_ult_sp_interval:2, lc_next_ally_dmg_pct:50, lc_next_ally_duration:1},
    ]},
    {name:"No LC bonus", no_superimposition:true, default_superimposition:1, superimposition:[
      {lc_err_pct:0, lc_ult_sp_gain:0, lc_ult_sp_interval:2, lc_next_ally_dmg_pct:0, lc_next_ally_duration:1},
    ]}
  ]},
  HimekoNova:{lc_options:[
    {name:"A Star That Lights the Night", default_superimposition:1, superimposition:[
      {lc_def_ignore_pct:32, lc_assist_energy:6, lc_sail_dmg_pct:20, lc_sail_ult_dmg_pct:20, lc_sail_max_stacks:3, lc_sail_turns:2},
      {lc_def_ignore_pct:36, lc_assist_energy:6, lc_sail_dmg_pct:25, lc_sail_ult_dmg_pct:25, lc_sail_max_stacks:3, lc_sail_turns:2},
      {lc_def_ignore_pct:40, lc_assist_energy:6, lc_sail_dmg_pct:30, lc_sail_ult_dmg_pct:30, lc_sail_max_stacks:3, lc_sail_turns:2},
      {lc_def_ignore_pct:44, lc_assist_energy:6, lc_sail_dmg_pct:35, lc_sail_ult_dmg_pct:35, lc_sail_max_stacks:3, lc_sail_turns:2},
      {lc_def_ignore_pct:48, lc_assist_energy:6, lc_sail_dmg_pct:40, lc_sail_ult_dmg_pct:40, lc_sail_max_stacks:3, lc_sail_turns:2},
    ]},
    {name:"No LC bonus", no_superimposition:true, default_superimposition:1, superimposition:[
      {lc_def_ignore_pct:0, lc_assist_energy:0, lc_sail_dmg_pct:0, lc_sail_ult_dmg_pct:0, lc_sail_max_stacks:0, lc_sail_turns:2},
    ]}
  ]},
  Robin:{lc_options:[
    {name:"Rise and Sing", default_superimposition:1, superimposition:[
      {lc_hp_pct:30, lc_ult_sp_gain:1, lc_start_adv_pct:30, lc_new_melody_turns:2, lc_team_spd_pct:20},
      {lc_hp_pct:37.5, lc_ult_sp_gain:1, lc_start_adv_pct:32.5, lc_new_melody_turns:2, lc_team_spd_pct:25},
      {lc_hp_pct:45, lc_ult_sp_gain:1, lc_start_adv_pct:35, lc_new_melody_turns:2, lc_team_spd_pct:30},
      {lc_hp_pct:52.5, lc_ult_sp_gain:1, lc_start_adv_pct:37.5, lc_new_melody_turns:2, lc_team_spd_pct:35},
      {lc_hp_pct:60, lc_ult_sp_gain:1, lc_start_adv_pct:40, lc_new_melody_turns:2, lc_team_spd_pct:40},
    ]},
    {name:"To Evernight's Stars", default_superimposition:1, superimposition:[
      {lc_hp_pct:30, lc_noctis_def_ignore_pct:20, lc_wearer_memo_dmg_pct:30, lc_memo_disappear_energy:8},
      {lc_hp_pct:37.5, lc_noctis_def_ignore_pct:22.5, lc_wearer_memo_dmg_pct:37.5, lc_memo_disappear_energy:10},
      {lc_hp_pct:45, lc_noctis_def_ignore_pct:25, lc_wearer_memo_dmg_pct:45, lc_memo_disappear_energy:12},
      {lc_hp_pct:52.5, lc_noctis_def_ignore_pct:27.5, lc_wearer_memo_dmg_pct:52.5, lc_memo_disappear_energy:14},
      {lc_hp_pct:60, lc_noctis_def_ignore_pct:30, lc_wearer_memo_dmg_pct:60, lc_memo_disappear_energy:16},
    ]},
    {name:"Memory's Curtain Never Falls", default_superimposition:5, superimposition:[
      {spd_pct:6, lc_skill_team_dmg_pct:8, lc_skill_team_dmg_turns:3},
      {spd_pct:7.5, lc_skill_team_dmg_pct:10, lc_skill_team_dmg_turns:3},
      {spd_pct:9, lc_skill_team_dmg_pct:12, lc_skill_team_dmg_turns:3},
      {spd_pct:10.5, lc_skill_team_dmg_pct:14, lc_skill_team_dmg_turns:3},
      {spd_pct:12, lc_skill_team_dmg_pct:16, lc_skill_team_dmg_turns:3},
    ]},
    {name:"The Story's Next Page", default_superimposition:1, superimposition:[
      {lc_hp_pct:16, lc_memo_outgoing_heal_pct:12, lc_memo_outgoing_heal_turns:1},
      {lc_hp_pct:20, lc_memo_outgoing_heal_pct:15, lc_memo_outgoing_heal_turns:1},
      {lc_hp_pct:24, lc_memo_outgoing_heal_pct:18, lc_memo_outgoing_heal_turns:1},
      {lc_hp_pct:28, lc_memo_outgoing_heal_pct:21, lc_memo_outgoing_heal_turns:1},
      {lc_hp_pct:32, lc_memo_outgoing_heal_pct:24, lc_memo_outgoing_heal_turns:1},
    ]},
    {name:"No LC bonus", no_superimposition:true, default_superimposition:1, superimposition:[
      {lc_hp_pct:0, lc_ult_sp_gain:0, lc_start_adv_pct:0, lc_new_melody_turns:0, lc_team_spd_pct:0,
       lc_noctis_def_ignore_pct:0, lc_wearer_memo_dmg_pct:0, lc_memo_disappear_energy:0,
       spd_pct:0, lc_skill_team_dmg_pct:0, lc_skill_team_dmg_turns:3,
       lc_memo_outgoing_heal_pct:0, lc_memo_outgoing_heal_turns:1},
    ]},
  ]},
};

const TECHNIQUE_CAPABLE = ['Acheron','Ashveil','MortenaxBlade','Hyacine','AventurineWaveflair','Huohuo','Welt','DanHengPermansorTerrae','Sparkle','Sunday','HimekoNova','Robin'];
const EX_CAPABLE = ['Acheron'];
