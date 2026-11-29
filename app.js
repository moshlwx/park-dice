import {jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs} from "react/jsx-runtime"; function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }import { useEffect, useMemo, useState } from 'react';
import { SECTIONS, PARKS, parkByKey } from './rules.js?v=mx1rc2g4';
import { FAQS, CATS, searchFaqs, searchRuleSections, searchRules, snippet } from './qa.js?v=mx1rc2g4';
import Solo from './solo.js?v=mx1rc2g4';

const TAB_KEY = 'parkdice.tab.v1';

function Rich({ text }) {
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
  return (
    _jsx(_Fragment, { children: 
      parts.map((part, index) => (
        part.startsWith('**') && part.endsWith('**')
          ? _jsx('strong', { children: part.slice(2, -2)}, index)
          : _jsx('span', { children: part}, index)
      ))
    })
  );
}

function ParkCard({ parkKey }) {
  const park = parkByKey(parkKey);
  if (!park) return null;
  return (
    _jsxs('article', { className: "park-card", style: { '--park': park.tone }, children: [
      _jsxs('header', { children: [
        _jsx('span', { className: "park-emoji", 'aria-hidden': "true", children: park.emoji})
        , _jsxs('div', { children: [
          _jsx('h4', { children: park.name})
          , _jsx('span', { className: "park-en", children: park.en})
        ]})
      ]})
      , park.special && _jsxs('p', { children: [_jsx('span', { children: "特殊"}), park.special]})
      , _jsxs('p', { children: [_jsx('span', { children: "黑夜"}), park.night]})
      , _jsxs('p', { children: [_jsx('span', { children: "计分"}), park.score]})
      , park.caveat && _jsx('p', { className: "caveat", children: park.caveat})
    ]})
  );
}

function Block({ block, onOpenSolo }) {
  if (block.t === 'p') return _jsx('p', { children: _jsx(Rich, { text: block.text,} )});
  if (block.t === 'h') return _jsx('h4', { className: "block-h", children: block.text});
  if (block.t === 'ul') {
    return _jsx('ul', { children: block.items.map((item, index) => _jsx('li', { children: _jsx(Rich, { text: item,} )}, index))});
  }
  if (block.t === 'ol') {
    return _jsx('ol', { children: block.items.map((item, index) => _jsx('li', { children: _jsx(Rich, { text: item,} )}, index))});
  }
  if (block.t === 'tip') {
    return (
      _jsxs('aside', { className: "tip", children: [
        block.title && _jsx('b', { children: block.title})
        , _jsx(Rich, { text: block.text,} )
      ]})
    );
  }
  if (block.t === 'chips') {
    return (
      _jsx('div', { className: "flow", children: 
        block.items.map((item, index) => (
          _jsxs('span', { children: [item, _jsx('i', { 'aria-hidden': "true", children: index < block.items.length - 1 ? '→' : ''})]}, index)
        ))
      })
    );
  }
  if (block.t === 'table') {
    return (
      _jsx('div', { className: "table-wrap", children: 
        _jsxs('table', { children: [
          _jsx('thead', { children: _jsx('tr', { children: block.head.map((cell, index) => _jsx('th', { children: cell}, index))})})
          , _jsx('tbody', { children: 
            block.rows.map((row, index) => (
              _jsx('tr', { children: row.map((cell, column) => _jsx('td', { children: _jsx(Rich, { text: cell,} )}, column))}, index)
            ))
          })
        ]})
      })
    );
  }
  if (block.t === 'park') return _jsx(ParkCard, { parkKey: block.key,} );
  if (block.t === 'cta') {
    return _jsx('button', { className: "primary wide" , onClick: onOpenSolo, children: block.text});
  }
  return null;
}

function RulesTab({ openId, setOpenId, onOpenSolo }) {
  const [query, setQuery] = useState('');
  const results = useMemo(() => (query.trim() ? searchRuleSections(query, 8) : []), [query]);
  const spots = results.reduce((sum, group) => sum + group.count, 0);

  return (
    _jsxs('div', { className: "rules", children: [
      _jsxs('div', { className: "page-intro", children: [
        _jsx('h2', { children: "电子规则书"})
        , _jsx('p', { children: "3 天 3 夜 · 骰子轮选 + 纸笔填涂"       })
      ]})

      , _jsxs('div', { className: "search", children: [
        _jsxs('svg', { viewBox: "0 0 24 24"   , 'aria-hidden': "true", children: [_jsx('circle', { cx: "11", cy: "11", r: "7",} ), _jsx('path', { d: "m16.5 16.5 4 4"   ,} )]})
        , _jsx('input', {
          type: "search",
          value: query,
          onChange: (event) => setQuery(event.target.value),
          placeholder: "搜规则：领队骰、水壶、计分…",
          'aria-label': "搜索规则",}
        )
        , query && _jsx('button', { className: "clear", onClick: () => setQuery(''), 'aria-label': "清空搜索", children: "×"})
      ]})

      , query.trim() ? (
        _jsxs('div', { className: "hits", children: [
          _jsx('p', { className: "hits-count", children: results.length ? `${results.length} 节 · ${spots} 处提到` : '没有找到相关原文'})
          , results.map((group) => (
            _jsxs('button', {
              className: "hit",

              onClick: () => {
                setOpenId(group.section);
                setQuery('');
                setTimeout(() => _optionalChain([document, 'access', _ => _.getElementById, 'call', _2 => _2(`sec-${group.section}`), 'optionalAccess', _3 => _3.scrollIntoView, 'call', _4 => _4({ behavior: 'smooth', block: 'start' })]), 60);
              },
 children: [
              _jsxs('span', { className: "hit-top", children: [
                _jsx('span', { className: "hit-section", children: group.sectionTitle})
                , _jsxs('span', { className: "hit-count", children: [group.count, " 处" ]})
              ]})
              , _jsx('span', { className: "hit-text", children: snippet(group.best.text, query, 150)})
            ]}, group.section)
          ))
          , !results.length && (
            _jsx('div', { className: "empty", children: 
              _jsx('p', { children: "换个关键词试试：阳光、领队骰、水壶、盾牌、单人、公园名。"})
            })
          )
        ]})
      ) : (
        _jsx('div', { className: "sections", children: 
          SECTIONS.map((section) => {
            const open = openId === section.id;
            return (
              _jsxs('section', { className: `section ${open ? 'open' : ''}`, id: `sec-${section.id}`, children: [
                _jsxs('button', {
                  className: "section-head",
                  onClick: () => setOpenId(open ? null : section.id),
                  'aria-expanded': open,
 children: [
                  _jsx('span', { className: "section-icon", 'aria-hidden': "true", children: section.icon})
                  , _jsxs('span', { className: "section-copy", children: [
                    _jsx('b', { children: section.title})
                    , _jsx('small', { children: section.summary})
                  ]})
                  , _jsx('span', { className: "chevron", 'aria-hidden': "true", children: "›"})
                ]})
                , open && (
                  _jsx('div', { className: "section-body", children: 
                    section.blocks.map((block, index) => (
                      _jsx(Block, { block: block, onOpenSolo: onOpenSolo,}, index )
                    ))
                  })
                )
              ]}, section.id)
            );
          })
        })
      )
    ]})
  );
}

function FaqAnswer({ faq, onOpenRule, compact = false }) {
  return (
    _jsxs('div', { className: `faq-answer ${compact ? 'compact' : ''}`, children: [
      _jsx('p', { children: _jsx(Rich, { text: faq.a,} )})
      , _jsxs('button', { className: "cite", onClick: () => onOpenRule(faq.section), children: ["依据 · "
          , _optionalChain([SECTIONS, 'access', _5 => _5.find, 'call', _6 => _6((section) => section.id === faq.section), 'optionalAccess', _7 => _7.title]) || '规则书', " ›"
      ]})
    ]})
  );
}

function QaTab({ onOpenRule }) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('全部');
  const [expanded, setExpanded] = useState(null);
  const trimmed = query.trim();
  const faqHits = useMemo(() => (trimmed ? searchFaqs(trimmed, 3) : []), [trimmed]);
  const ruleHits = useMemo(() => (trimmed.replace(/\s/g, '').length >= 2 ? searchRules(trimmed, 3) : []), [trimmed]);
  const list = useMemo(() => (cat === '全部' ? FAQS : FAQS.filter((faq) => faq.cat === cat)), [cat]);

  return (
    _jsxs('div', { className: "qa", children: [
      _jsxs('div', { className: "page-intro", children: [
        _jsx('h2', { children: "规则问答"})
        , _jsx('p', { children: "离线查原文 · 不猜规则"  })
      ]})

      , _jsxs('div', { className: "search", children: [
        _jsxs('svg', { viewBox: "0 0 24 24"   , 'aria-hidden': "true", children: [_jsx('circle', { cx: "11", cy: "11", r: "7",} ), _jsx('path', { d: "m16.5 16.5 4 4"   ,} )]})
        , _jsx('input', {
          type: "search",
          value: query,
          onChange: (event) => setQuery(event.target.value),
          placeholder: "问一条：领队骰要付多少阳光？",
          'aria-label': "问一条规则",}
        )
        , query && _jsx('button', { className: "clear", onClick: () => setQuery(''), 'aria-label': "清空问题", children: "×"})
      ]})

      , trimmed ? (
        _jsxs('div', { className: "qa-results", children: [
          faqHits.length > 0 && (
            _jsxs('section', { className: "answer-block", children: [
              _jsx('p', { className: "block-label", children: "直接回答"})
              , faqHits.map((faq) => (
                _jsxs('article', { className: "faq-card open" , children: [
                  _jsx('h3', { children: faq.q})
                  , _jsx(FaqAnswer, { faq: faq, onOpenRule: onOpenRule, compact: true,} )
                ]}, faq.id)
              ))
            ]})
          )

          , ruleHits.length > 0 && (
            _jsxs('section', { className: "answer-block", children: [
              _jsx('p', { className: "block-label", children: "规则原文依据"})
              , ruleHits.map((doc, index) => (
                _jsxs('button', { className: "source", onClick: () => onOpenRule(doc.section), children: [
                  _jsx('span', { className: "hit-section", children: doc.sectionTitle})
                  , _jsx('span', { className: "source-text", children: snippet(doc.text, trimmed, 170)})
                  , _jsx('span', { className: "cite", children: "打开这一节 ›" })
                ]}, `${doc.section}-${index}`)
              ))
            ]})
          )

          , !faqHits.length && !ruleHits.length && (
            _jsxs('div', { className: "empty", children: [
              _jsx('b', { children: "没找到明确条款"})
              , _jsx('p', { children: "试试这些关键词：领队骰、阳光、水壶、盾牌、望远镜、终点、单人、等级，或直接搜公园名。"})
              , _jsx('div', { className: "keys", children: 
                ['领队骰', '水壶', '野生动物', '单人', '优胜美地'].map((key) => (
                  _jsx('button', { onClick: () => setQuery(key), children: key}, key)
                ))
              })
            ]})
          )

          , (faqHits.length > 0 || ruleHits.length > 0) && (
            _jsx('p', { className: "disclaimer", children: "答案来自规则整理稿；牌面细节与实体冲突时，以实体为准。"})
          )
        ]})
      ) : (
        _jsxs(_Fragment, { children: [
          _jsx('div', { className: "cats", role: "tablist", 'aria-label': "问答分类", children: 
            ['全部', ...CATS].map((name) => (
              _jsx('button', {

                role: "tab",
                'aria-selected': cat === name,
                className: cat === name ? 'on' : '',
                onClick: () => setCat(name),
 children: 
                name
              }, name)
            ))
          })

          , _jsx('div', { className: "faq-list", children: 
            list.map((faq) => {
              const open = expanded === faq.id;
              return (
                _jsxs('article', { className: `faq-card ${open ? 'open' : ''}`, children: [
                  _jsxs('button', { className: "faq-q", onClick: () => setExpanded(open ? null : faq.id), 'aria-expanded': open, children: [
                    _jsx('span', { children: faq.q})
                    , _jsx('span', { className: "chevron", 'aria-hidden': "true", children: "›"})
                  ]})
                  , open && _jsx(FaqAnswer, { faq: faq, onOpenRule: onOpenRule,} )
                ]}, faq.id)
              );
            })
          })

          , _jsx('p', { className: "disclaimer", children: "这里是离线检索：只从这本规则整理稿里找依据，不调用模型、不做推测。找不到时请以实体规则书为准。"})
        ]})
      )
    ]})
  );
}

export default function App() {
  const [tab, setTab] = useState(() => {
    try {
      const saved = localStorage.getItem(TAB_KEY);
      if (saved === 'rules' || saved === 'qa' || saved === 'solo') return saved;
    } catch (e) {}
    return 'rules';
  });
  const [openSection, setOpenSection] = useState(null);
  const [jump, setJump] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(TAB_KEY, tab);
    } catch (e2) {}
    window.scrollTo({ top: 0 });
  }, [tab]);

  useEffect(() => {
    if (!jump) return;
    let cancelled = false;
    let attempts = 0;
    let timer;
    const go = () => {
      if (cancelled) return;
      const target = document.getElementById(`sec-${openSection}`);
      if (target) {
        const top = target.getBoundingClientRect().top + window.scrollY - 10;
        window.scrollTo({ top: Math.max(0, top) });
        // The section may still be settling right after a tab switch; one
        // correction after layout is cheaper than a wrong-looking jump.
        if (attempts++ < 2) timer = setTimeout(go, 180);
        return;
      }
      if (attempts++ < 12) timer = setTimeout(go, 80);
    };
    timer = setTimeout(go, 150);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [jump, openSection]);

  const openRule = (sectionId) => {
    setTab('rules');
    setOpenSection(sectionId);
    setJump((value) => value + 1);
  };

  return (
    _jsxs('div', { className: "app", children: [
      _jsxs('main', { className: "content", children: [
        tab === 'rules' && (
          _jsx(RulesTab, { openId: openSection, setOpenId: setOpenSection, onOpenSolo: () => setTab('solo'),} )
        )
        , tab === 'qa' && _jsx(QaTab, { onOpenRule: openRule,} )
        , tab === 'solo' && _jsx(Solo, { onOpenRules: openRule,} )
      ]}, tab)

      , _jsxs('nav', { className: "tabbar", 'aria-label': "主要导航", children: [
        _jsxs('button', { className: tab === 'rules' ? 'on' : '', onClick: () => setTab('rules'), 'aria-current': tab === 'rules' ? 'page' : undefined, children: [
          _jsxs('svg', { viewBox: "0 0 24 24"   , 'aria-hidden': "true", children: [
            _jsx('path', { d: "M4 5.5A1.5 1.5 0 0 1 5.5 4H10a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H5.5A1.5 1.5 0 0 1 4 15.5z"                       ,} )
            , _jsx('path', { d: "M20 5.5A1.5 1.5 0 0 0 18.5 4H14a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h4.5a1.5 1.5 0 0 0 1.5-1.5z"                      ,} )
          ]})
          , _jsx('span', { children: "规则"})
        ]})
        , _jsxs('button', { className: tab === 'qa' ? 'on' : '', onClick: () => setTab('qa'), 'aria-current': tab === 'qa' ? 'page' : undefined, children: [
          _jsxs('svg', { viewBox: "0 0 24 24"   , 'aria-hidden': "true", children: [
            _jsx('path', { d: "M20 12a8 8 0 1 1-3.2-6.4"     ,} )
            , _jsx('path', { d: "M20 4v5h-5" ,} )
            , _jsx('path', { d: "M9.6 9.2a2.4 2.4 0 1 1 3.3 2.2c-.6.3-.9.8-.9 1.4v.3"        ,} )
            , _jsx('path', { d: "M12 16.6h.01" ,} )
          ]})
          , _jsx('span', { children: "问答"})
        ]})
        , _jsxs('button', { className: tab === 'solo' ? 'on' : '', onClick: () => setTab('solo'), 'aria-current': tab === 'solo' ? 'page' : undefined, children: [
          _jsxs('svg', { viewBox: "0 0 24 24"   , 'aria-hidden': "true", children: [
            _jsx('path', { d: "M5 19.5 6 15l9.5-9.5a2.1 2.1 0 0 1 3 3L9 18z"          ,} )
            , _jsx('path', { d: "m14 7 3 3"   ,} )
            , _jsx('path', { d: "M5 19.5 9 18"   ,} )
          ]})
          , _jsx('span', { children: "单人"})
        ]})
      ]})
    ]})
  );
}
