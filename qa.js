// 问答数据与本地检索：不调用模型，只从规则整理稿里找依据。
import { SECTIONS, PARKS, parkByKey } from './rules.js';

const STOP = [
  '请问', '想问', '一下', '怎么', '怎样', '如何', '多少', '几个', '可以', '能不能', '是否',
  '什么', '哪些', '为什么', '哪里', '规则', '如果', '需要', '必须', '一个', '时候', '我们',
  '这个', '那个', '还是', '以及', '并且', '的话', '要付', '要花',
];

const clean = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[\s，。！？、；：""''（）()《》「」【】·,.!?;:'"…—–-]/g, '')
    .replace(new RegExp(STOP.join('|'), 'g'), ' ');

export function grams(query) {
  const text = clean(query);
  const set = new Set();
  for (const segment of text.match(/[\u4e00-\u9fa5]+/g) || []) {
    if (segment.length === 1) set.add(segment);
    for (let i = 0; i < segment.length - 1; i++) set.add(segment.slice(i, i + 2));
  }
  for (const word of text.match(/[a-z0-9]+/g) || []) set.add(word);
  return [...set];
}

const strip = (text) => String(text || '').replace(/\*\*/g, '');

const plainBlock = (block) => {
  if (block.t === 'p') return [strip(block.text)];
  if (block.t === 'ul' || block.t === 'ol') return block.items.map(strip);
  if (block.t === 'table') return block.rows.map((row) => `${row[0]}：${row[1]}`);
  if (block.t === 'tip') return [`${block.title ? block.title + '：' : ''}${strip(block.text)}`];
  if (block.t === 'h') return [];
  if (block.t === 'chips') return [block.items.join(' → ')];
  if (block.t === 'park') {
    const park = parkByKey(block.key);
    if (!park) return [];
    return [
      `${park.name}特殊规则：${park.special || '无'}`,
      `${park.name}黑夜奖励：${park.night}`,
      `${park.name}计分：${park.score}`,
    ].filter((line) => !line.endsWith('：无'));
  }
  return [];
};

const DOCS = [];
for (const section of SECTIONS) {
  for (const block of section.blocks) {
    for (const text of plainBlock(block)) {
      if (!text) continue;
      DOCS.push({ section: section.id, sectionTitle: section.title, text });
    }
  }
}

const coverage = (list, text) => {
  if (!list.length) return 0;
  const haystack = text.toLowerCase();
  let hits = 0;
  for (const gram of list) if (haystack.includes(gram)) hits++;
  return hits / list.length;
};

export function searchRules(query, limit = 4) {
  const list = grams(query);
  if (!list.length) return [];
  const scored = DOCS.map((doc) => {
    const base = coverage(list, `${doc.text} ${doc.sectionTitle}`);
    return { ...doc, score: base, sectionHit: coverage(list, doc.sectionTitle) > 0 };
  })
    .filter((doc) => doc.score >= (list.length <= 2 ? 0.5 : 0.34))
    .sort((a, b) => b.score - a.score || (b.sectionHit - a.sectionHit) || a.text.length - b.text.length);

  const perSection = {};
  const picked = [];
  for (const doc of scored) {
    perSection[doc.section] = (perSection[doc.section] || 0) + 1;
    if (perSection[doc.section] > 2) continue;
    picked.push(doc);
    if (picked.length >= limit) break;
  }
  return picked;
}

/// The rulebook search shows one card per section, so a keyword does not
/// scatter into ten near-identical lines.
export function searchRuleSections(query, limit = 6) {
  const list = grams(query);
  if (!list.length) return [];
  const order = new Map(SECTIONS.map((section, index) => [section.id, index]));
  const firstHit = (text) => {
    let at = -1;
    for (const gram of list) {
      const index = text.toLowerCase().indexOf(gram);
      if (index >= 0 && (at < 0 || index < at)) at = index;
    }
    return at < 0 ? 999 : at;
  };
  const groups = new Map();
  for (const doc of DOCS) {
    const score = coverage(list, `${doc.text} ${doc.sectionTitle}`);
    if (score < (list.length <= 2 ? 0.5 : 0.34)) continue;
    const group = groups.get(doc.section) || {
      section: doc.section, sectionTitle: doc.sectionTitle, count: 0, best: doc, bestScore: 0, bestFirst: 999,
    };
    group.count += 1;
    const first = firstHit(doc.text);
    if (score > group.bestScore || (score === group.bestScore && first < group.bestFirst)) {
      group.best = doc;
      group.bestScore = score;
      group.bestFirst = first;
    }
    groups.set(doc.section, group);
  }
  return [...groups.values()]
    .sort((a, b) => b.count - a.count || (order.get(a.section) ?? 99) - (order.get(b.section) ?? 99))
    .slice(0, limit);
}

export function snippet(text, query, size = 104) {
  const content = strip(text);
  const list = grams(query);
  let at = -1;
  for (const gram of list) {
    const index = content.toLowerCase().indexOf(gram);
    if (index >= 0 && (at < 0 || index < at)) at = index;
  }
  if (content.length <= size) return content;
  const start = Math.max(0, at < 0 ? 0 : at - 26);
  const end = Math.min(content.length, start + size);
  return `${start > 0 ? '…' : ''}${content.slice(start, end)}${end < content.length ? '…' : ''}`;
}

export const CATS = ['基础', '白昼', '黑夜', '计分', '单人', '公园', '核对'];

export const FAQS = [
  {
    id: 'goal', cat: '基础', section: 'overview',
    q: '这个游戏的目标是什么？',
    keys: '目标 分数 最高 三天三夜 笔记 水壶 野生动物 公园 赢 胜利 获胜',
    a: '三天三夜间靠笔记、水壶、野生动物和公园奖励累计分数，多人局最高者胜；单人局对照五档评价看自己的等级。',
  },
  {
    id: 'rounds', cat: '基础', section: 'overview',
    q: '一局要玩几轮、怎么轮转？',
    keys: '几轮 结构 白昼 黑夜 三天 计分',
    a: '共 3 轮，每轮 = 一个白昼阶段 + 一个黑夜阶段。白昼轮选骰子并结算，团队标记到终点后进入黑夜；第三轮黑夜后做最终计分。',
  },
  {
    id: 'players', cat: '基础', section: 'setup',
    q: '这个游戏几个人能玩？',
    keys: '人数 单人 多人 第三位 第四位',
    a: '多人设置里写到了第四位玩家的起始阳光，另有独立的单人远足模式；具体人数上限与时长以盒面为准，规则书里留了「待补」。',
  },
  {
    id: 'start-sun', cat: '基础', section: 'setup',
    q: '起始阳光怎么给？',
    keys: '起始 初始 阳光 第一位 第二位 第三位 第四位 单人',
    a: '每位玩家起始 1 个阳光；顺时针第二位额外 +1，第三、第四位额外 +2（在阳光区域圈出）。单人模式改为以 2 个阳光开始。',
  },
  {
    id: 'park-pick', cat: '基础', section: 'setup',
    q: '公园牌怎么选？',
    keys: '公园牌 选择 翻开 行动面 几张',
    a: '设置时翻开一张公园牌，行动面朝上放在版图旁；每局一张。单人局同样先选一张公园牌。',
  },
  {
    id: 'duration', cat: '基础', section: 'setup',
    q: '一局大概要多久？',
    keys: '时长 多久 一局 时间 轻量',
    a: '规则书整理稿没有记录时长，以盒面为准；它是一款轻量纸笔游戏，规则量不大，单人一局很快。',
  },
  {
    id: 'leader-cost', cat: '白昼', section: 'day',
    q: '领队骰要付多少阳光？',
    keys: '领队骰 支付 阳光 剩余远足骰 免费',
    a: '支付等同于**骰子区剩余远足骰数量**的阳光；如果远足骰已经拿光，领队骰免费。',
  },
  {
    id: 'leader-steps', cat: '白昼', section: 'day',
    q: '拿了领队骰之后会发生什么？',
    keys: '领队骰 结算 步骤 移动 标记 涂写 重投',
    a: '四步：①团队标记移到下一个景点；②在日志标记新景点图标和领队骰图标；③所有玩家（含你）可在当前景点对应的展开图免费涂 1 行；④下一位玩家拿走全部远足骰并重投。原文写「三步」但列了四条，这里按四条。',
  },
  {
    id: 'day-end', cat: '白昼', section: 'day',
    q: '白昼阶段什么时候结束？',
    keys: '白昼 结束 终点 团队标记',
    a: '当团队标记抵达旅途终点时，白昼结束，进入黑夜。单人局每回合自动前进，走完 5 个景点就天黑。',
  },
  {
    id: 'night-order', cat: '黑夜', section: 'night',
    q: '黑夜先结算什么？',
    keys: '黑夜 顺序 结算 地标 公园 水壶',
    a: '所有玩家同时结算自己的日志与公园牌黑夜区域，顺序自选；但每个地标区域必须完全结算完，才能结算下一个（划掉小圆点表示已结算）。之后再发动公园牌奖励、结算水壶。',
  },
  {
    id: 'park-night-once', cat: '黑夜', section: 'night',
    q: '公园牌奖励一晚上能发动几次？',
    keys: '公园牌 黑夜 奖励 一次 阳光',
    a: '每位玩家每个黑夜阶段**仅限一次**，并且要支付牌面指定的阳光。',
  },
  {
    id: 'water-score', cat: '计分', section: 'night',
    q: '水壶怎么计分？',
    keys: '水壶 计分 最靠下 完全填满 一行 数字',
    a: '看水壶里「完全填满的最靠下一行」，把那一行的数字填进计分区域。最终计分时把三轮的水壶得分相加。',
  },
  {
    id: 'water-reset', cat: '黑夜', section: 'night',
    q: '水壶每夜要清零吗？',
    keys: '水壶 清零 擦掉 保留 跨天 每夜 重填',
    a: '规则书没有写明是否每夜擦掉重填，只说按最低完整行计分、三轮相加。本 App 默认整局保留，可在「水壶设置」里切成每天清零；以你的纸质版为准。',
  },
  {
    id: 'sun', cat: '白昼', section: 'day',
    q: '阳光怎么获得、怎么花？',
    keys: '阳光 获得 支付 画叉 描圈 无法使用',
    a: '阳光骰每有 1 个图标就描 1 个圆圈。拿领队骰时支付（金额 = 剩余远足骰数），黑夜发动公园牌奖励时支付；使用时在阳光上画叉。拿到无法使用的骰子改为获得 1 阳光。',
  },
  {
    id: 'useless-die', cat: '白昼', section: 'day',
    q: '拿到的骰子没法用怎么办？',
    keys: '骰子 无法使用 阳光',
    a: '改为获得 1 个阳光 🌞。',
  },
  {
    id: 'double-die', cat: '白昼', section: 'day',
    q: '双图标骰怎么结算？',
    keys: '双图标 骰子 斜杠 二选一 都触发',
    a: '没有斜杠：两个图标效果都触发，顺序自定。有斜杠：必须二选一。',
  },
  {
    id: 'landmark-order', cat: '白昼', section: 'day',
    q: '地标必须按顺序画吗？',
    keys: '地标 顺序 左到右 上到下 笔记 黑夜区域',
    a: '必须从左到右、从上到下填涂；也可以在黑夜区域对应的位置填 1 个圆圈。公园独特地标（带箭头图标）按公园牌上的特定图标处理。',
  },
  {
    id: 'pencil', cat: '计分', section: 'day',
    q: '铅笔一行怎么算分？',
    keys: '铅笔 一行 展开图 涂写 简笔画 5 分',
    a: '在一面待完成的展开图右页涂 1 行；每行 1 分，一面展开图最多 3 行。若在最后一面画了简笔画，计 5 分。',
  },
  {
    id: 'wildlife', cat: '计分', section: 'day',
    q: '野生动物怎么拿分？',
    keys: '野生动物 盾牌 划去 方格 奖励 计分',
    a: '划掉该动物横行的下一个方格（从左到右），立即获得该格奖励；当上下方格都被划去，圈出对应的分数盾牌，最终累加盾牌分数。',
  },
  {
    id: 'telescope', cat: '白昼', section: 'day',
    q: '望远镜怎么触发？',
    keys: '望远镜 圆圈 图标 骰面效果 一次',
    a: '在望远镜区域填满任意一个空白圆圈。某个图标旁的两个圆圈都填满后，划掉该图标并获得该骰面效果。每种图标仅限一次。',
  },
  {
    id: 'solo-start', cat: '单人', section: 'solo',
    q: '单人模式怎么拿骰？',
    keys: '单人 初始 阳光 拿骰 领队骰 远足骰 重投',
    a: '以 2 个阳光开始。每回合拿 1 或 2 颗骰：免费拿 1 颗领队骰或 1 颗远足骰；付 2 阳光拿 1 领队 + 1 远足。每回合结束重投所有骰子。',
  },
  {
    id: 'solo-move', cat: '单人', section: 'solo',
    q: '单人模式团队标记怎么走？',
    keys: '单人 团队标记 前进 景点 地标 领队骰',
    a: '每个回合结束后都前进到下一个景点。拿了领队骰就获得你所在地标；没拿则不会获得地标（但照常涂写）。',
  },
  {
    id: 'solo-rank', cat: '单人', section: 'solo',
    q: '单人评价等级？',
    keys: '单人 等级 分数 日间旅行家 长途旅行家 探索家 冒险家 开路先锋',
    a: '15 日间旅行家 · 35 长途旅行家 · 45 探索家 · 55 冒险家 · 65 开路先锋。',
  },
  {
    id: 'teddy', cat: '单人', section: 'solo',
    q: '护林员泰迪的指引是什么？',
    keys: '泰迪 护林员 目标 额外 阳光 单人牌',
    a: '每座公园完成泰迪的目标（见单人牌背面）时，额外获得阳光。规则书没写具体数额，以单人牌为准。',
  },
  {
    id: 'yosemite', cat: '公园', section: 'parks',
    q: '优胜美地怎么计分、黑夜能做什么？',
    keys: '优胜美地 森林 瀑布 草原 山脉 望远镜 铅笔 水',
    a: '笔记中一对「森林 + 瀑布」简笔画 3 分；一对「草原 + 山脉」2 分。黑夜花 2 阳光，获得望远镜 / 铅笔 / 水；原文没写三选一还是全拿，以牌面为准。',
  },
  {
    id: 'deathvalley', cat: '公园', section: 'parks',
    q: '死亡谷的特殊规则？',
    keys: '死亡谷 水 阳光 骷髅 展开图 野生动物',
    a: '任何时候获取水都改为获得阳光；完成骷髅展开图可任意划去一个野生动物；黑夜花 3 阳光，在一面展开图上涂写最多 3 行。整理稿没记录额外计分，待补。',
  },
  {
    id: 'arches', cat: '公园', section: 'parks',
    q: '拱门怎么计分？',
    keys: '拱门 展开图 相邻 地标 笔记 计分',
    a: '每有一面「地标与相邻笔记都不同」的已完成展开图得 1 分。完成拱门展开图后，相邻一面展开图上的简笔画可获得对应奖励；黑夜花 2 阳光在特定展开图涂 1 行（共三行）。',
  },
  {
    id: 'glacier', cat: '公园', section: 'parks',
    q: '冰川怎么玩？',
    keys: '冰川 水壶 3 分 简笔画 水 雪花',
    a: '黑夜花 2 阳光使水壶计分 +3；花 2 阳光画简笔画；花 1 阳光获得水。完成的雪花展开图额外 1 分。',
  },
  {
    id: 'smokies', cat: '公园', section: 'parks',
    q: '大烟山怎么计分？',
    keys: '大烟山 山脉 2 分 草原 云朵 水 野生动物',
    a: '每有一个山脉简笔画得 2 分。完成草原或云朵展开图各获得 1 水；黑夜花 2 阳光划去任意一个野生动物。',
  },
  {
    id: 'acadia', cat: '公园', section: 'parks',
    q: '阿卡迪亚怎么玩？',
    keys: '阿卡迪亚 橡子 森林 草原 野生动物 翻倍',
    a: '完成橡子展开图后，可在下一面空白展开图上画森林或草原；黑夜每有一面完成的森林 / 草原展开图，支付 1 阳光拿关联奖励；野生动物部分得分翻倍。',
  },
  {
    id: 'caveats', cat: '核对', section: 'notes',
    q: '规则书有哪些待核对的地方？',
    keys: '核对 疑点 三步 优胜美地 死亡谷 人数 时长',
    a: '领队骰原文写三步实列四条；优胜美地黑夜奖励没写是否三选一；死亡谷额外计分缺失；人数与时长未记录；公园摘要是压缩版，具体图标以实体牌为准。',
  },
];

export function searchFaqs(query, limit = 2) {
  const list = grams(query);
  if (!list.length) return [];
  const scored = FAQS.map((faq) => ({ ...faq, score: coverage(list, `${faq.q} ${faq.keys}`) }))
    .filter((faq) => faq.score >= (list.length <= 2 ? 0.5 : 0.45))
    .sort((a, b) => b.score - a.score);
  // A clearly better answer stands alone; a one-word question may keep its
  // near-equals. Otherwise a query about the leader die would list every
  // question that also mentions 阳光.
  if (!scored.length) return [];
  const top = scored[0].score;
  return scored.filter((faq) => faq.score >= Math.max(0.45, top - 0.15)).slice(0, limit);
}

export const PARKS_LIST = PARKS;
