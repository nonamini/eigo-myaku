import type { ConceptNode } from '../types';

const make = (key: string, labelJa: string): ConceptNode => ({
  id: `concept_${key}`,
  type: 'concept',
  labelJa,
  isFixedCore: true,
});

// Fixed abstract core concepts (60 entries). Existing 12 IDs are preserved for DB compatibility.
export const CORE_CONCEPTS: readonly ConceptNode[] = [
  // Original 12
  make('visual_perception', '見る'),
  make('movement', '動く'),
  make('speech', '話す'),
  make('hold_take', '持つ・取る'),
  make('give_provide', '与える'),
  make('thinking', '考える'),
  make('making', '作る'),
  make('breaking', '壊す'),
  make('hearing', '聞く'),
  make('emotion', '感じる'),
  make('change', '変える'),
  make('existence', 'ある・いる'),

  // Perception & Body
  make('touch_feel', '触れる'),
  make('smell_taste', '匂う・味わう'),
  make('eat_drink', '食べる・飲む'),
  make('sleep_rest', '眠る・休む'),
  make('health_body', '体・健康'),

  // Motion & Space
  make('come_go', '行く・来る'),
  make('enter_exit', '入る・出る'),
  make('rise_fall', '上がる・下がる'),
  make('push_pull', '押す・引く'),
  make('throw_catch', '投げる・捕る'),
  make('carry_send', '運ぶ・送る'),
  make('stay_stop', '留まる・止まる'),
  make('follow_lead', '追う・導く'),
  make('place_position', '置く・位置'),
  make('open_close', '開ける・閉じる'),

  // Communication & Social
  make('ask_answer', '尋ねる・答える'),
  make('tell_inform', '伝える・知らせる'),
  make('agree_refuse', '同意する・断る'),
  make('promise_trust', '約束・信頼'),
  make('help_support', '助ける・支える'),
  make('meet_gather', '会う・集まる'),
  make('separate_leave', '分かれる・去る'),
  make('lead_rule', '導く・支配する'),
  make('compete_fight', '競う・戦う'),

  // Cognition & Knowledge
  make('know_learn', '知る・学ぶ'),
  make('remember_forget', '覚える・忘れる'),
  make('understand', '理解する'),
  make('decide_choose', '決める・選ぶ'),
  make('expect_hope', '期待する・望む'),
  make('doubt_suspect', '疑う'),
  make('show_hide', '見せる・隠す'),
  make('find_search', '探す・見つける'),

  // Possession, Work & Action
  make('buy_sell', '買う・売る'),
  make('use_consume', '使う・消費する'),
  make('work_act', '働く・行動する'),
  make('try_attempt', '試みる'),
  make('succeed_fail', '成功・失敗する'),
  make('protect_guard', '守る・防ぐ'),
  make('connect_join', 'つなぐ・合わせる'),
  make('cut_divide', '切る・分ける'),
  make('clean_fix', '整える・直す'),

  // State, Time & Evaluation
  make('begin_end', '始まる・終わる'),
  make('continue_repeat', '続ける・繰り返す'),
  make('increase_decrease', '増える・減る'),
  make('compare_measure', '比べる・測る'),
  make('evaluate_judge', '評価する・判断する'),
  make('cause_effect', '引き起こす・影響する'),
  make('nature_weather', '自然・天気'),
];
