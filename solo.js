import {jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment} from "react/jsx-runtime"; function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } }import { useEffect, useState } from 'react';
import { PARKS } from './rules.js?v=mx1rc2g4';

const KEY = 'parkdice.solo.v1';
const HIST_KEY = 'parkdice.history.v1';

const RANKS = [
  [15, '日间旅行家'],
  [35, '长途旅行家'],
  [45, '探索家'],
  [55, '冒险家'],
  [65, '开路先锋'],
];
const DEFAULT_ROWS = [2, 4, 6, 8, 10];
const DEFAULT_COLS = 3;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const rankFor = (total) => [...RANKS].reverse().find(([min]) => total >= min) || null;

function blank(park = 'none') {
  return {
    v: 1,
    id: `${Date.now()}`,
    startedAt: new Date().toISOString(),
    park,
    day: 1,
    stop: 0,
    sun: 2,
    turns: 0,
    bottle: { rows: [...DEFAULT_ROWS], cols: DEFAULT_COLS, filled: 0 },
    waterMode: 'keep',
    water: [null, null, null],
    waterBonus: [0, 0, 0],
    notes: 0,
    doodle: false,
    wildlife: 0,
    parkScore: 0,
    finished: false,
    final: null,
    undo: [],
  };
}

function normalize(saved) {
  const base = blank();
  if (!saved || typeof saved !== 'object') return base;
  const bottle = saved.bottle && typeof saved.bottle === 'object' ? saved.bottle : {};
  const rows = Array.isArray(bottle.rows) && bottle.rows.length
    ? bottle.rows.map((value) => clamp(Number(value) || 1, 1, 30)).slice(0, 6)
    : base.bottle.rows;
  const cols = clamp(Number(bottle.cols) || DEFAULT_COLS, 3, 6);
  const water = Array.isArray(saved.water) ? saved.water.slice(0, 3) : base.water;
  while (water.length < 3) water.push(null);
  const waterBonus = Array.isArray(saved.waterBonus) ? saved.waterBonus.slice(0, 3) : [];
  while (waterBonus.length < 3) waterBonus.push(0);
  return {
    ...base,
    ...saved,
    park: saved.park || 'none',
    day: clamp(Number(saved.day) || 1, 1, 3),
    stop: clamp(Number(saved.stop) || 0, 0, 5),
    sun: clamp(Number.isFinite(Number(saved.sun)) ? Number(saved.sun) : 2, 0, 99),
    turns: Math.max(0, Number(saved.turns) || 0),
    bottle: { rows, cols, filled: clamp(Number(bottle.filled) || 0, 0, rows.length * cols) },
    waterMode: saved.waterMode === 'reset' ? 'reset' : 'keep',
    water,
    waterBonus: waterBonus.map((value) => clamp(Number(value) || 0, 0, 30)),
    notes: clamp(Number(saved.notes) || 0, 0, 60),
    doodle: Boolean(saved.doodle),
    wildlife: clamp(Number(saved.wildlife) || 0, 0, 99),
    parkScore: clamp(Number(saved.parkScore) || 0, 0, 99),
    finished: Boolean(saved.finished && saved.final),
    final: saved.final || null,
    undo: Array.isArray(saved.undo) ? saved.undo.slice(-20) : [],
  };
}

function loadGame() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved) return normalize(saved);
  } catch (e) {}
  return blank();
}

function loadHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(HIST_KEY));
    if (Array.isArray(saved)) return saved.filter((item) => item && item.id && item.at);
  } catch (e2) {}
  return [];
}

const bottleScore = (bottle) => {
  const full = Math.floor(bottle.filled / bottle.cols);
  return full > 0 ? (_nullishCoalesce(bottle.rows[full - 1], () => ( 0))) : 0;
};

const dayLabel = (at) => {
  try {
    return new Date(at).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
  } catch (e3) {
    return '';
  }
};

export default function Solo({ onOpenRules }) {
  const [game, setGame] = useState(loadGame);
  const [history, setHistory] = useState(loadHistory);
  const [tuning, setTuning] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(game));
    } catch (e4) {}
  }, [game]);

  useEffect(() => {
    try {
      localStorage.setItem(HIST_KEY, JSON.stringify(history));
    } catch (e5) {}
  }, [history]);

  // A finished game goes into the record once.
  useEffect(() => {
    if (!game.finished || !game.final) return;
    setHistory((list) => (list.some((item) => item.id === game.id)
      ? list
      : [{ id: game.id, at: game.final.at, park: game.park, total: game.final.total, rank: game.final.rank, day: game.day }, ...list].slice(0, 40)));
  }, [game.finished, game.final, game.id, game.park, game.day]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  const park = PARKS.find((item) => item.key === game.park) || null;
  const bottleNow = bottleScore(game.bottle);
  const bonusNow = game.waterBonus[game.day - 1] || 0;
  const waterNow = bottleNow + bonusNow;
  const capacity = game.bottle.rows.length * game.bottle.cols;
  const fullRows = Math.floor(game.bottle.filled / game.bottle.cols);
  const waterDays = [0, 1, 2].map((index) => (
    _nullishCoalesce(game.water[index], () => ( (index === game.day - 1 && !game.finished ? waterNow : 0)))
  ));
  const waterTotal = waterDays.reduce((sum, value) => sum + value, 0);
  const noteScore = game.notes + (game.doodle ? 5 : 0);
  const total = waterTotal + noteScore + game.wildlife + game.parkScore;
  const rank = rankFor(total);
  const nextRank = RANKS.find(([min]) => total < min) || null;

  const snapshot = (state) => ({
    day: state.day,
    stop: state.stop,
    sun: state.sun,
    turns: state.turns,
    filled: state.bottle.filled,
    water: [...state.water],
  });

  const update = (change) => setGame((state) => {
    if (state.finished) return state;
    return change(state);
  });

  const withUndo = (state) => ({ ...state, undo: [...state.undo, snapshot(state)].slice(-20) });

  const adjustSun = (delta) => update((state) => ({ ...state, sun: clamp(state.sun + delta, 0, 99) }));

  const pick = (kind) => {
    if (game.finished || game.stop >= 5) return;
    if (kind === 'both' && game.sun < 2) {
      setToast('阳光不足：领队 + 远足需要 2 阳光');
      return;
    }
    const at = Math.min(5, game.stop + 1);
    update((state) => {
      if (state.stop >= 5) return state;
      if (kind === 'both' && state.sun < 2) return state;
      return {
        ...withUndo(state),
        stop: Math.min(5, state.stop + 1),
        turns: state.turns + 1,
        sun: kind === 'both' ? state.sun - 2 : state.sun,
      };
    });
    if (kind === 'both') setToast(`支付 2 阳光 · 到达景点 ${at}，获得地标`);
    else if (kind === 'leader') setToast(`到达景点 ${at} · 获得地标，展开图免费涂 1 行`);
    else setToast(`到达景点 ${at} · 本回合结束记得重投骰子`);
  };

  const undoLast = () => {
    if (!game.undo.length || game.finished) return;
    setGame((state) => {
      if (!state.undo.length || state.finished) return state;
      const previous = state.undo[state.undo.length - 1];
      return {
        ...state,
        day: previous.day,
        stop: previous.stop,
        sun: previous.sun,
        turns: previous.turns,
        bottle: { ...state.bottle, filled: previous.filled },
        water: [...previous.water],
        undo: state.undo.slice(0, -1),
      };
    });
    setToast('已撤销上一步');
  };

  const fillTo = (index) => update((state) => {
    const cap = state.bottle.rows.length * state.bottle.cols;
    const target = index + 1 === state.bottle.filled ? index : index + 1;
    const filled = clamp(target, 0, cap);
    if (filled === state.bottle.filled) return state;
    return { ...withUndo(state), bottle: { ...state.bottle, filled } };
  });

  const setNotes = (value) => update((state) => ({ ...state, notes: clamp(value, 0, 60) }));
  const setBonus = (value) => update((state) => {
    const waterBonus = [...state.waterBonus];
    waterBonus[state.day - 1] = clamp(value, 0, 30);
    return { ...state, waterBonus };
  });

  const setWildlife = (value) => update((state) => ({ ...state, wildlife: clamp(value, 0, 99) }));
  const setParkScore = (value) => update((state) => ({ ...state, parkScore: clamp(value, 0, 99) }));
  const toggleDoodle = () => update((state) => ({ ...state, doodle: !state.doodle }));

  const settleNight = () => {
    if (game.finished) return;
    setGame((state) => {
      if (state.finished || state.stop < 5) return state;
      const water = [...state.water];
      water[state.day - 1] = bottleScore(state.bottle) + (state.waterBonus[state.day - 1] || 0);
      const next = { ...withUndo(state), water };
      if (state.day < 3) {
        return {
          ...next,
          day: state.day + 1,
          stop: 0,
          bottle: { ...state.bottle, filled: state.waterMode === 'reset' ? 0 : state.bottle.filled },
        };
      }
      const waterSum = water.reduce((sum, value) => sum + (value || 0), 0);
      const score = waterSum + state.notes + (state.doodle ? 5 : 0) + state.wildlife + state.parkScore;
      const finalRank = rankFor(score);
      return {
        ...next,
        finished: true,
        final: { total: score, rank: finalRank ? finalRank[1] : null, at: new Date().toISOString() },
      };
    });
  };

  const startNew = () => {
    const message = game.finished || game.turns === 0
      ? '开始新的一局？'
      : '开始新的一局？当前这局的记录会被清空（已完成的战绩仍保留）。';
    if (!window.confirm(message)) return;
    const next = blank(game.park);
    // The bottle layout is the paper's, not this game's: keep it for the next one.
    next.bottle = { ...next.bottle, rows: [...game.bottle.rows], cols: game.bottle.cols };
    next.waterMode = game.waterMode;
    setGame(next);
    setToast('');
  };

  const reopen = () => {
    if (!window.confirm('回到计分板修改？这局会先从战绩里移除。')) return;
    setHistory((list) => list.filter((item) => item.id !== game.id));
    setGame((state) => {
      const water = [...state.water];
      water[2] = null;
      return { ...state, water, finished: false, final: null };
    });
  };

  const removeHistory = (id) => {
    if (!window.confirm('删除这条战绩？')) return;
    setHistory((list) => list.filter((item) => item.id !== id));
  };

  const setPark = (key) => setGame((state) => (state.finished ? state : { ...state, park: key }));

  const changeRowCount = (count) => setGame((state) => {
    const rows = [...state.bottle.rows];
    while (rows.length < count) rows.push(clamp((rows[rows.length - 1] || 0) + 2, 1, 30));
    rows.length = count;
    return {
      ...state,
      bottle: {
        ...state.bottle,
        rows,
        filled: clamp(state.bottle.filled, 0, rows.length * state.bottle.cols),
      },
    };
  });

  const changeCols = (count) => setGame((state) => ({
    ...state,
    bottle: {
      ...state.bottle,
      cols: count,
      filled: clamp(state.bottle.filled, 0, state.bottle.rows.length * count),
    },
  }));

  const changeRowValue = (index, value) => setGame((state) => {
    const rows = [...state.bottle.rows];
    rows[index] = clamp(value, 1, 30);
    return { ...state, bottle: { ...state.bottle, rows } };
  });

  const resetBottle = () => {
    if (!window.confirm('恢复默认水壶，并清空本局已填的水？')) return;
    setGame((state) => ({
      ...state,
      bottle: { rows: [...DEFAULT_ROWS], cols: DEFAULT_COLS, filled: 0 },
    }));
  };

  const toggleWaterMode = () => setGame((state) => ({
    ...state,
    waterMode: state.waterMode === 'keep' ? 'reset' : 'keep',
  }));

  if (game.finished && game.final) {
    return (
      _jsxs('div', { className: "solo", children: [
        _jsxs('section', { className: "card result-card" , children: [
          _jsxs('p', { className: "eyebrow", children: ["旅程完成 · "  , dayLabel(game.final.at)]})
          , _jsx('div', { className: "result-medal", 'aria-hidden': "true", children: game.final.total >= 65 ? '🏆' : '🏅'})
          , _jsx('h2', { className: "result-rank", children: game.final.rank || '尚未评级'})
          , _jsxs('p', { className: "result-park", children: [park ? `${park.emoji} ${park.name}` : '未选公园牌', " · 第 3 天黑夜后"    ]})
          , _jsxs('div', { className: "result-total", children: [_jsx('b', { children: game.final.total}), _jsx('span', { children: "分"})]})
          , _jsxs('ul', { className: "breakdown", children: [
            _jsxs('li', { children: [_jsx('span', { children: "水壶"}), _jsx('b', { children: waterDays.reduce((sum, value) => sum + value, 0)})]})
            , _jsxs('li', { children: [_jsx('span', { children: "笔记"}), _jsx('b', { children: noteScore})]})
            , _jsxs('li', { children: [_jsx('span', { children: "野生动物"}), _jsx('b', { children: game.wildlife})]})
            , _jsxs('li', { children: [_jsx('span', { children: "公园牌"}), _jsx('b', { children: game.parkScore})]})
          ]})
          , _jsxs('p', { className: "water-days", children: ["水壶三天：", waterDays.map((value, index) => `第${index + 1}天 ${value}`).join(' · ')]})
          , _jsx('div', { className: "rank-chips", children: 
            RANKS.map(([min, name]) => (
              _jsxs('span', { className: total >= min ? 'on' : '', children: [min, " · "  , name]}, min)
            ))
          })
          , nextRank && _jsxs('p', { className: "hint", children: ["距离「", nextRank[1], "」还差 " , nextRank[0] - total, " 分。" ]})
          , _jsxs('div', { className: "result-actions", children: [
            _jsx('button', { className: "primary", onClick: startNew, children: "再来一局"})
            , _jsx('button', { className: "secondary", onClick: reopen, children: "继续修改"})
          ]})
        ]})

        , _jsx(History, { history: history, onRemove: removeHistory,} )
        , _jsx('p', { className: "disclaimer", children: "电子计分板按规则整理稿搭建；水壶行数与分值可按纸质版调整，牌面细节以实体为准。"})
      ]})
    );
  }

  return (
    _jsxs('div', { className: "solo", children: [
      _jsxs('div', { className: "solo-head", children: [
        _jsx('div', { className: "park-emblem", 'aria-hidden': "true", children: park ? park.emoji : '🎲'})
        , _jsxs('div', { className: "solo-title", children: [
          _jsxs('p', { className: "eyebrow", children: ["单人远足 · 第 "   , game.day, " 天" ]})
          , _jsx('h2', { children: park ? park.name : '未选公园牌'})
        ]})
        , _jsxs('div', { className: "total-chip", children: [_jsx('span', { children: "总分"}), _jsx('b', { children: total})]})
      ]})

      , _jsxs('div', { className: "park-strip", role: "group", 'aria-label': "选择公园牌", children: [
        _jsx('button', { className: game.park === 'none' ? 'on' : '', onClick: () => setPark('none'), children: "不指定"})
        , PARKS.map((item) => (
          _jsxs('button', {

            className: game.park === item.key ? 'on' : '',
            onClick: () => setPark(item.key),
 children: [
            _jsx('span', { 'aria-hidden': "true", children: item.emoji}), item.name
          ]}, item.key)
        ))
      ]})

      , _jsxs('section', { className: "card day-card" , children: [
        _jsxs('div', { className: "day-head", children: [
          _jsxs('div', { className: "sun-bank", children: [
            _jsx('span', { className: "sun-icon", 'aria-hidden': "true", children: "☀️"})
            , _jsx('b', { children: game.sun})
            , _jsx('span', { className: "sun-label", children: "阳光"})
            , _jsxs('div', { className: "sun-buttons", children: [
              _jsx('button', { onClick: () => adjustSun(-1), disabled: game.sun === 0, 'aria-label': "减少一阳光", children: "−"})
              , _jsx('button', { onClick: () => adjustSun(1), 'aria-label': "增加一阳光", children: "＋"})
            ]})
          ]})
          , _jsxs('span', { className: "day-meta", children: ["景点 " , game.stop, "/5"]})
        ]})

        , _jsxs('div', { className: "journey", 'aria-label': `团队标记在第 ${game.stop} 个景点`, children: [
          _jsx('span', { className: `jstop ${game.stop === 0 ? 'here' : 'done'}`, children: "起"})
          , [1, 2, 3, 4, 5].map((step) => (
            _jsx('span', { className: `jstop ${step <= game.stop ? 'done' : ''} ${step === game.stop ? 'here' : ''}`, children: 
              step
            }, step)
          ))
          , _jsx('span', { className: "jline", 'aria-hidden': "true",} )
        ]})

        , game.stop < 5 ? (
          _jsxs(_Fragment, { children: [
            _jsx('p', { className: "turn-label", children: "本回合拿骰"})
            , _jsxs('div', { className: "picks", children: [
              _jsxs('button', { className: "pick", onClick: () => pick('hike'), children: [
                _jsx('b', { children: "远足骰"})
                , _jsx('small', { children: "免费 · 前进 1 格"    })
              ]})
              , _jsxs('button', { className: "pick", onClick: () => pick('leader'), children: [
                _jsx('b', { children: "领队骰"})
                , _jsx('small', { children: "免费 · 得地标"  })
              ]})
            ]})
            , _jsxs('button', { className: "pick wide" , onClick: () => pick('both'), disabled: game.sun < 2, children: [
              _jsx('b', { children: "领队 + 远足"  })
              , _jsx('small', { children: game.sun < 2 ? '需要 2 阳光' : '支付 2 阳光 · 得地标'})
            ]})
            , _jsx('p', { className: "hint", children: "拿领队骰会获得当前地标，并在展开图免费涂 1 行；每回合结束重投全部骰子。泰迪目标奖励的阳光也用 ＋ 记录。"    })
          ]})
        ) : (
          _jsxs('div', { className: "night", children: [
            _jsxs('p', { className: "eyebrow", children: ["第 " , game.day, " 天 · 黑夜"   ]})
            , _jsx('h3', { children: "抵达终点，天黑了"})
            , _jsx('p', { children: "先结算日志与公园牌黑夜奖励，再按水壶计分。"})
            , _jsxs('div', { className: "night-water", children: [_jsx('span', { children: "水壶本夜"}), _jsx('b', { children: waterNow}), _jsx('span', { children: "分"})]})
            , _jsxs('p', { className: "hint", children: ["已满 " , fullRows, " 行 · 公园牌奖励每人每夜限一次"   ]})
            , _jsx('button', { className: "primary", onClick: settleNight, children: 
              game.day < 3 ? `结算黑夜，进入第 ${game.day + 1} 天` : '结算黑夜，查看总分'
            })
          ]})
        )

        , _jsxs('div', { className: "day-foot", children: [
          game.undo.length > 0 && _jsx('button', { className: "link", onClick: undoLast, children: "撤销上一步"})
          , _jsx('button', { className: "link quiet" , onClick: startNew, children: "重新开始"})
        ]})
        , toast && _jsx('p', { className: "toast", role: "status", children: toast})
      ]})

      , _jsxs('section', { className: "card", children: [
        _jsxs('div', { className: "card-head", children: [
          _jsx('h3', { children: "水壶"})
          , _jsx('button', { className: "link", onClick: () => setTuning(true), children: "水壶设置"})
        ]})
        , _jsxs('p', { className: "hint", children: ["从左到右、从上到下；黑夜取「完全填满的最靠下一行」。"

          , game.waterMode === 'reset' ? '每夜结算后清零，次日重填。' : '整局共用一只水壶，不清零。'
        ]})
        , _jsx('div', { className: "bottle", children: 
          game.bottle.rows.map((score, row) => (
            _jsxs('div', { className: "brow", children: [
              _jsx('span', { className: "bscore", children: score})
              , _jsx('div', { className: "bcells", style: { '--cols': game.bottle.cols }, children: 
                Array.from({ length: game.bottle.cols }, (_, col) => {
                  const index = row * game.bottle.cols + col;
                  const on = index < game.bottle.filled;
                  return (
                    _jsx('button', {

                      className: `bcell ${on ? 'on' : ''}`,
                      onClick: () => fillTo(index),
                      'aria-label': `第 ${row + 1} 行第 ${col + 1} 格，${on ? '已填，点击撤回' : '空，点击填充'}`,}, col
                    )
                  );
                })
              })
            ]}, row)
          ))
        })
        , _jsxs('div', { className: "score-line bonus-line" , children: [
          _jsxs('div', { className: "score-label", children: [
            _jsx('b', { children: "本夜加成"})
            , _jsx('small', { children: "公园奖励等，如冰川花 2 阳光 +3"   })
          ]})
          , _jsx(Stepper, { value: bonusNow, onChange: setBonus, label: "水壶本夜加成", max: 30,} )
        ]})
        , _jsxs('div', { className: "water-foot", children: [
          _jsxs('span', { children: ["已填 " , game.bottle.filled, "/", capacity]})
          , _jsxs('b', { children: ["本夜 " , waterNow, " 分" , bonusNow ? `（水壶 ${bottleNow} + 加成 ${bonusNow}）` : '']})
        ]})
        , _jsx('p', { className: "hint", children: "行数、格数与每行分值都可点「水壶设置」改成和纸质版一样。"})
      ]})

      , _jsxs('section', { className: "card", children: [
        _jsxs('div', { className: "card-head", children: [
          _jsx('h3', { children: "计分"})
          , _jsx('span', { className: "hint", children: "随时记，自动合计"})
        ]})

        , _jsxs('div', { className: "score-line", children: [
          _jsxs('div', { className: "score-label", children: [
            _jsx('b', { children: "笔记"})
            , _jsx('small', { children: "每行 1 分 · 一面最多 3 行"      })
          ]})
          , _jsx(Stepper, { value: game.notes, onChange: setNotes, label: "笔记行数", max: 60,} )
        ]})
        , _jsxs('button', { className: `doodle ${game.doodle ? 'on' : ''}`, role: "switch", 'aria-checked': game.doodle, onClick: toggleDoodle, children: [
          _jsx('span', { className: "switch", 'aria-hidden': "true", children: _jsx('span', {} )})
          , _jsx('span', { children: "最后一面画了简笔画"})
          , _jsx('b', { children: "5 分" })
        ]})

        , _jsxs('div', { className: "score-line", children: [
          _jsxs('div', { className: "score-label", children: [
            _jsx('b', { children: "野生动物"})
            , _jsx('small', { children: "已圈出的分数盾牌合计"})
          ]})
          , _jsx(Stepper, { value: game.wildlife, onChange: setWildlife, label: "野生动物分",} )
        ]})

        , _jsxs('div', { className: "score-line", children: [
          _jsxs('div', { className: "score-label", children: [
            _jsx('b', { children: "公园牌"})
            , _jsx('small', { children: park ? park.name : '未选公园牌'})
          ]})
          , _jsx(Stepper, { value: game.parkScore, onChange: setParkScore, label: "公园牌分",} )
        ]})
        , park && (
          _jsxs('div', { className: "park-note", children: [
            _jsxs('p', { children: [_jsx('span', { children: "计分"}), park.score]})
            , _jsxs('p', { children: [_jsx('span', { children: "黑夜"}), park.night]})
            , park.special && _jsxs('p', { children: [_jsx('span', { children: "特殊"}), park.special]})
            , park.caveat && _jsx('p', { className: "caveat", children: park.caveat})
            , _jsx('button', { className: "link", onClick: () => onOpenRules('parks'), children: "查看公园牌规则"})
          ]})
        )
      ]})

      , _jsxs('section', { className: "card total-card" , children: [
        _jsxs('div', { className: "total-line", children: [
          _jsx('span', { children: "当前总分"})
          , _jsx('b', { children: total})
        ]})
        , _jsxs('div', { className: "parts", children: [
          _jsxs('span', { children: ["水壶 " , waterTotal]})
          , _jsxs('span', { children: ["笔记 " , noteScore]})
          , _jsxs('span', { children: ["野生动物 " , game.wildlife]})
          , _jsxs('span', { children: ["公园 " , game.parkScore]})
        ]})
        , _jsxs('p', { className: "water-days", children: ["水壶三天：", waterDays.map((value, index) => `第${index + 1}天 ${value}`).join(' · ')]})
        , _jsx('div', { className: "rank-chips", children: 
          RANKS.map(([min, name]) => (
            _jsxs('span', { className: total >= min ? 'on' : '', children: [min, " · "  , name]}, min)
          ))
        })
        , _jsxs('p', { className: "hint", children: [
          rank ? `当前等级：${rank[1]}` : '还没到日间旅行家'
          , nextRank ? ` · 距「${nextRank[1]}」还差 ${nextRank[0] - total} 分` : ' · 已达最高等级'
        ]})
      ]})

      , _jsx(History, { history: history, onRemove: removeHistory,} )
      , _jsx('p', { className: "disclaimer", children: "电子计分板按规则整理稿搭建；水壶行数与分值可按纸质版调整，牌面细节以实体为准。"})

      , tuning && (
        _jsx('div', { className: "sheet-backdrop", onClick: () => setTuning(false), children: 
          _jsxs('div', { className: "sheet", role: "dialog", 'aria-modal': "true", 'aria-label': "水壶设置", onClick: (event) => event.stopPropagation(), children: [
            _jsxs('div', { className: "sheet-head", children: [
              _jsx('h3', { children: "水壶设置"})
              , _jsx('button', { className: "link", onClick: () => setTuning(false), children: "完成"})
            ]})
            , _jsx('p', { className: "hint", children: "按你的纸质单人计分版调整行数和每行分值；改完立即生效，已记录的夜晚分数不变。"})
            , _jsxs('div', { className: "setting-line", children: [
              _jsx('span', { children: "行数"})
              , _jsx(Stepper, { value: game.bottle.rows.length, onChange: changeRowCount, label: "水壶行数", min: 3, max: 6,} )
            ]})
            , _jsxs('div', { className: "setting-line", children: [
              _jsx('span', { children: "每行格数"})
              , _jsx(Stepper, { value: game.bottle.cols, onChange: changeCols, label: "每行格数", min: 3, max: 6,} )
            ]})
            , _jsx('div', { className: "rows-editor", children: 
              game.bottle.rows.map((value, index) => (
                _jsxs('div', { className: "setting-line", children: [
                  _jsxs('span', { children: ["第 " , index + 1, " 行分值" ]})
                  , _jsx(Stepper, { value: value, onChange: (next) => changeRowValue(index, next), label: `第 ${index + 1} 行分值`, min: 1, max: 30,} )
                ]}, index)
              ))
            })
            , _jsxs('div', { className: "setting-line", children: [
              _jsx('span', { children: "水壶跨天保留"})
              , _jsx('button', {
                className: `switch ${game.waterMode === 'keep' ? 'on' : ''}`,
                role: "switch",
                'aria-checked': game.waterMode === 'keep',
                onClick: toggleWaterMode,
                'aria-label': "水壶跨天保留",
 children: 
                _jsx('span', {} )
              })
            ]})
            , _jsx('p', { className: "hint", children: "保留：整局共用水壶，每夜按最低完整行记分。关闭：每夜结算后清零，次日重填。规则书没有写明，请按你的纸质版选。"})
            , _jsx('button', { className: "secondary wide" , onClick: resetBottle, children: "恢复默认（5 行 × 3 格，2/4/6/8/10）"    })
          ]})
        })
      )
    ]})
  );
}

function Stepper({ value, onChange, label, min = 0, max = 99 }) {
  return (
    _jsxs('div', { className: "stepper", children: [
      _jsx('button', { onClick: () => onChange(Math.max(min, value - 1)), disabled: value <= min, 'aria-label': `减少${label}`, children: "−"})
      , _jsx('b', { 'aria-live': "polite", children: value})
      , _jsx('button', { onClick: () => onChange(Math.min(max, value + 1)), disabled: value >= max, 'aria-label': `增加${label}`, children: "＋"})
    ]})
  );
}

function History({ history, onRemove }) {
  if (!history.length) return null;
  return (
    _jsxs('section', { className: "history", children: [
      _jsxs('div', { className: "card-head", children: [
        _jsx('h3', { children: "战绩"})
        , _jsxs('span', { className: "hint", children: [history.length, " 局" ]})
      ]})
      , _jsx('ul', { children: 
        history.map((item) => {
          const park = PARKS.find((entry) => entry.key === item.park);
          return (
            _jsxs('li', { children: [
              _jsxs('div', { className: "h-main", children: [
                _jsx('b', { children: park ? `${park.emoji} ${park.name}` : '未选公园牌'})
                , _jsxs('small', { children: [dayLabel(item.at), " · "  , item.rank || '未评级']})
              ]})
              , _jsx('b', { className: "h-total", children: item.total})
              , _jsx('button', { className: "h-del", onClick: () => onRemove(item.id), 'aria-label': "删除这条战绩", children: "×"})
            ]}, item.id)
          );
        })
      })
    ]})
  );
}
