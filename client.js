/**
 * 摇个签 —— Client 一半。
 *
 * 运行位置：DSH Web GUI 会话标题栏右侧的 `conversation.session.header.utilities`（更多菜单左边）。
 * 约束：只 require('react') / 'react-dom'，不引用任何 @deepseek-ai/* 包；
 * 颜色只用 --dsw-* 主题 token；所有定时器、监听、portal 挂载都在 effect cleanup 里收回。
 */
window.__ModuleLoader__.load({
  id: 'dsh-divination',
  factory(require) {
    const React = require('react')
    const { createPortal } = require('react-dom')
    const h = React.createElement

    const NS = 'divination'
    const STORAGE_KEY = 'dsh-divination:topics'
    const PANEL_WIDTH = 320

    /** 可以问的事。每个主题每天各有一签，互不影响。 */
    const TOPICS = [
      { id: 'release' },
      { id: 'love' },
      { id: 'career' },
      { id: 'exam' },
      { id: 'health' },
    ]

    /** 五支签，各 20%。签级与签文走 i18n，签号固定。 */
    const LEVELS = [
      { id: 'great', tier: 5, signNo: 1 },
      { id: 'good', tier: 4, signNo: 12 },
      { id: 'even', tier: 3, signNo: 33 },
      { id: 'poor', tier: 2, signNo: 56 },
      { id: 'worst', tier: 1, signNo: 67 },
    ]

    const DICT = {
      zh: {
        'level.great': '上上签',
        'level.good': '上签',
        'level.even': '中签',
        'level.poor': '下签',
        'level.worst': '下下签',
        'note.great': '大吉，万事顺遂',
        'note.good': '吉，进退皆宜',
        'note.even': '平，守正待时',
        'note.poor': '小凶，宜缓行',
        'note.worst': '凶，静候转机',
        'trigger.label': '抽签',
        'trigger.expand': '摇个签',
        'trigger.collapse': '收起摇签',
        'trigger.pending': '摇签中…',
        'stage.shaking': '签筒摇晃中',
        'stage.skip': '按 Esc 跳过',
        'stage.close': '收起舞台',
        'panel.title': '摇个签',
        'panel.lead': '心诚则灵，问了也不一定批准上线。',
        'panel.close': '关闭',
        'panel.draw': '摇一摇',
        'panel.drawing': '摇签中…',
        'stage.confirm': '确认',
        'stage.done': '今日已抽，明天再来',
        'panel.view': '看看今天的签',
        'panel.rollover': '每天 0 点刷新，明天再来摇。',
        'stage.brand': '摇个签',
        'stage.topics': '选择方向',
        'stage.draw': '抽一支',
        'result.unit': '第 {no} 签',
        'result.at': '{time} 抽得',
        'result.warn': '今日不宜上线',
        'panel.topic': '问什么',
        'topic.release': '发布',
        'topic.love': '爱情',
        'topic.career': '事业',
        'topic.exam': '学业',
        'topic.health': '健康',
        'hint.release': '心中默念这次要发布的版本',
        'hint.love': '心中默念那个名字',
        'hint.career': '心中默念想拿下的机会',
        'hint.exam': '心中默念要过的那场考试',
        'hint.health': '心中默念最近放心不下的事',
        'topicNote.great.release': '大吉，这次发布顺理成章。',
        'topicNote.good.release': '吉，按计划走，别临时加需求。',
        'topicNote.even.release': '平，先把回归跑完再上。',
        'topicNote.poor.release': '小凶，能推到明天就推。',
        'topicNote.worst.release': '凶，回滚预案先准备好。',
        'topicNote.great.love': '大吉，心意大概率会被接住。',
        'topicNote.good.love': '吉，主动一点，成算更大。',
        'topicNote.even.love': '平，先别急着表态。',
        'topicNote.poor.love': '小凶，对方最近有点累。',
        'topicNote.worst.love': '凶，先把自己的日子过好。',
        'topicNote.great.career': '大吉，正是提出想法的时机。',
        'topicNote.good.career': '吉，稳扎稳打会有回响。',
        'topicNote.even.career': '平，把手头的事做扎实。',
        'topicNote.poor.career': '小凶，别在这个时候跳槽。',
        'topicNote.worst.career': '凶，守成，别冒进。',
        'topicNote.great.exam': '大吉，复习的方向是对的。',
        'topicNote.good.exam': '吉，保持节奏即可。',
        'topicNote.even.exam': '平，基础题别丢分。',
        'topicNote.poor.exam': '小凶，还有时间补短板。',
        'topicNote.worst.exam': '凶，别熬通宵，睡好比刷题重要。',
        'topicNote.great.health': '大吉，状态很好，继续保持。',
        'topicNote.good.health': '吉，作息规律就够用。',
        'topicNote.even.health': '平，别久坐，起来走两步。',
        'topicNote.poor.health': '小凶，今天就早点睡。',
        'topicNote.worst.health': '凶，不舒服别硬扛，去检查。',
        'trigger.done': '今日已抽',
        'result.warn.love': '今天先别表白',
        'result.warn.career': '今天不宜提离职',
        'result.warn.exam': '今天别再刷题了',
        'result.warn.health': '今天务必早点睡',
      },
      en: {
        'level.great': 'Very auspicious',
        'level.good': 'Auspicious',
        'level.even': 'Neutral',
        'level.poor': 'Unfavourable',
        'level.worst': 'Very unfavourable',
        'note.great': 'Great fortune, everything falls into place.',
        'note.good': 'Fortune favours a steady step either way.',
        'note.even': 'Nothing gained, nothing lost — keep to the plan.',
        'note.poor': 'Minor ill luck, slow down.',
        'note.worst': 'Ill luck, wait for a better moment.',
        'trigger.label': 'Draw a lot',
        'trigger.expand': 'Open the fortune-stick tube',
        'trigger.collapse': 'Close the fortune-stick tube',
        'trigger.pending': 'Shaking…',
        'stage.shaking': 'Shaking the tube',
        'stage.skip': 'Esc to skip',
        'stage.close': 'Dismiss',
        'panel.title': 'Shake a Lot',
        'panel.lead': 'Sincerity works. Whether it approves shipping is another matter.',
        'panel.close': 'Close',
        'panel.draw': 'Shake the tube',
        'panel.drawing': 'Shaking…',
        'stage.confirm': 'OK',
        'stage.done': 'Drawn today — come back tomorrow',
        'panel.view': "Today's lot",
        'panel.rollover': 'Resets at midnight.',
        'stage.brand': 'Shake a Lot',
        'stage.topics': 'Direction',
        'stage.draw': 'Draw',
        'result.unit': 'Lot no. {no}',
        'result.at': 'drawn {time}',
        'result.warn': 'Not a good day to ship',
        'panel.topic': 'What to ask',
        'topic.release': 'Release',
        'topic.love': 'Love',
        'topic.career': 'Career',
        'topic.exam': 'Study',
        'topic.health': 'Health',
        'hint.release': 'Hold the release in your mind',
        'hint.love': 'Hold that name in your mind',
        'hint.career': 'Hold the opportunity in your mind',
        'hint.exam': 'Hold the exam in your mind',
        'hint.health': 'Hold what worries you in your mind',
        'topicNote.great.release': 'Great fortune — this release goes through.',
        'topicNote.good.release': 'Auspicious — follow the plan, add nothing.',
        'topicNote.even.release': 'Neutral — finish regression before shipping.',
        'topicNote.poor.release': "Unfavourable — push it to tomorrow if you can.",
        'topicNote.worst.release': 'Ill luck — have the rollback ready.',
        'topicNote.great.love': 'Great fortune — your feelings are likely returned.',
        'topicNote.good.love': 'Auspicious — speaking up helps.',
        'topicNote.even.love': 'Neutral — do not rush a declaration.',
        'topicNote.poor.love': 'Unfavourable — they are tired lately.',
        'topicNote.worst.love': 'Ill luck — take care of yourself first.',
        'topicNote.great.career': 'Great fortune — a good time to propose ideas.',
        'topicNote.good.career': 'Auspicious — steady work gets noticed.',
        'topicNote.even.career': 'Neutral — finish what is in hand.',
        'topicNote.poor.career': 'Unfavourable — do not job-hop now.',
        'topicNote.worst.career': 'Ill luck — hold steady, take no risks.',
        'topicNote.great.exam': 'Great fortune — you are studying the right things.',
        'topicNote.good.exam': 'Auspicious — keep the rhythm.',
        'topicNote.even.exam': 'Neutral — do not drop easy points.',
        'topicNote.poor.exam': 'Unfavourable — there is still time for weak spots.',
        'topicNote.worst.exam': 'Ill luck — sleep beats an all-nighter.',
        'topicNote.great.health': 'Great fortune — good shape, keep it up.',
        'topicNote.good.health': 'Auspicious — regular hours are enough.',
        'topicNote.even.health': 'Neutral — stand up and walk a little.',
        'topicNote.poor.health': 'Unfavourable — sleep early tonight.',
        'topicNote.worst.health': 'Ill luck — do not tough it out, get checked.',
        'trigger.done': 'Drawn today',
        'result.warn.love': 'Not a day to confess',
        'result.warn.career': 'Not a day to resign',
        'result.warn.exam': 'Stop grinding today',
        'result.warn.health': 'Go to bed early tonight',
      },
    }

    /* ---------------------------------------------------------------- 抽签 */

    function cryptoInt(n) {
      const c = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined
      if (!c || typeof c.getRandomValues !== 'function') return -1
      const buf = new Uint32Array(1)
      // 拒绝采样：4294967296 不被 n 整除，丢掉落在尾差区间里的值，保证每个桶等大
      const limit = Math.floor(4294967296 / n) * n
      for (let i = 0; i < 32; i += 1) {
        try { c.getRandomValues(buf) } catch (_) { return -1 }
        if (buf[0] < limit) return buf[0] % n
      }
      return -1
    }

    function randInt(n) {
      const v = cryptoInt(n)
      if (v >= 0) return v
      // crypto 不可用时的兜底；Math.random 存在模偏差，但只在退化路径出现
      return Math.floor(Math.random() * n)
    }

    function draw() {
      const levelIndex = randInt(LEVELS.length)
      const level = LEVELS[levelIndex]
      return { levelIndex, levelId: level.id, tier: level.tier, signNo: level.signNo, at: Date.now() }
    }

    /* ------------------------------------------------------------ 时间格式 */

    function pad(n) { return n < 10 ? '0' + n : String(n) }

    /** 「11-29 08:52」 */
    function stamp(at) {
      const d = new Date(at)
      if (isNaN(d.getTime())) return ''
      return pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
    }

    /* ------------------------------------------------------------ 今日一签 */

    /** 自然日键（本地时区）：同一天只能抽一次，跨过 0 点自动失效。 */
    function dayKey(at) {
      const d = new Date(at)
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
    }

    /** 今天这一签：{ topicId, levelId, signNo, at }，按本机自然日过滤，跨天自动失效。
     * 全局只有一支 —— 方向只决定签文怎么写，不决定能抽几次。
     * sessionStorage 只按标签页隔离，所以这里只管当天；换标签页等于重新开始。 */
    /** 模块级的内存兜底：sessionStorage 不可用（隐私模式/配额满）时，当前页面仍然只认这一支。 */
    let memoryToday = null

    /** 只认三个字段都能对上的记录，存储被改坏或来自旧版本时一律作废。 */
    function normalize(v) {
      if (!v || typeof v.at !== 'number') return null
      if (dayKey(v.at) !== dayKey(Date.now())) return null
      const known = LEVELS.find(l => l.id === v.levelId)
      const topic = TOPICS.find(x => x.id === v.topicId)
      if (!known || !topic) return null
      return { topicId: topic.id, levelId: known.id, tier: known.tier, signNo: known.signNo, at: v.at }
    }

    function readToday() {
      const memo = normalize(memoryToday)
      if (memo) return memo
      try {
        return normalize(JSON.parse(window.sessionStorage.getItem(STORAGE_KEY)))
      } catch (_) {
        return null // 存储不可用或数据损坏，当作今天还没抽
      }
    }

    function writeToday(result) {
      memoryToday = result
      try {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
          topicId: result.topicId, levelId: result.levelId, signNo: result.signNo, at: result.at,
        }))
      } catch (_) { /* 存不进去也不影响：内存兜底已经在上面生效 */ }
    }

    /* -------------------------------------------------------- 动画时序表 */

    /** 各阶段持续时长（毫秒）：摇筒 → 抬签 → 落定。 */
    const T = { shake: 1200, rise: 700, settle: 300 }

    function prefersReducedMotion() {
      try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch (_) { return false }
    }

    /* ------------------------------------------------------------- 小部件 */

    const TUBE_STICKS = [0, 1, 2, 3, 4]

    /** 标题栏入口图标：一支签筒 —— 筒身收窄 + 有厚度的筒沿 + 三支签。
     * 24×24、1.5 描边，单色 currentColor，和标题栏里其它图标同一规格。
     * 筒身刻意画得比筒沿窄、并带一点点收口，直上直下的方口会读成炸薯条盒。 */
    const GLYPH_TUBE = 'M7.7 11h8.6l-.6 7.3a2.2 2.2 0 0 1-2.2 2H10.5a2.2 2.2 0 0 1-2.2-2L7.7 11Z'
    const GLYPH_RIM = 'M6 9.6h12v1.4H6z'
    const GLYPH_STICKS = 'M9.2 9.4V3.8M12 9.4V2.6M14.8 9.4V3.8'

    function TubeGlyph({ size = 20 }) {
      return h('svg', {
        viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true, focusable: 'false',
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.5,
        strokeLinecap: 'round', strokeLinejoin: 'round',
        style: { display: 'block', flex: 'none' },
      },
      h('path', { d: GLYPH_STICKS }),
      h('path', { d: GLYPH_TUBE }),
      h('path', { d: GLYPH_RIM }),
      )
    }

    /** 五支签的扇形位置：left / 高度 / 旋转角度。中间最高、两侧外撇，才像一把签而不是一把薯条。 */
    const STICKS = [
      { left: 14, height: 84, rotate: -20, z: 1 },
      { left: 34, height: 102, rotate: -10, z: 2 },
      { left: 56, height: 116, rotate: 0, z: 3 },
      { left: 78, height: 100, rotate: 10, z: 2 },
      { left: 98, height: 82, rotate: 20, z: 1 },
    ]

    /** 签筒本体：扇形竹签 + 筒口 + 筒身。选中那支在抬签阶段被抽出。 */
    function Tube({ phase, pickedIndex, tier, lifted }) {
      return h('span', { className: 'dg-tube', 'data-phase': phase, 'data-tier': tier || undefined, 'aria-hidden': true },
        h('span', { className: 'dg-halo' }),
        h('span', { className: 'dg-sticks' },
          STICKS.map((st, i) => h('i', {
            key: i,
            className: 'dg-stick dg-stick--' + i + (pickedIndex === i ? (lifted ? ' is-picked' : ' is-final') : ''),
            'data-shuffle': phase === 'shaking' ? 'on' : 'off',
            style: {
              left: st.left + 'px',
              height: st.height + 'px',
              zIndex: st.z,
              transform: 'rotate(' + st.rotate + 'deg)',
              animationDelay: (i * 47) + 'ms',
            },
          }, h('span', { className: 'dg-stick-face' }, h('b', null)))),
        ),
        h('span', { className: 'dg-tube-mouth' }),
        h('span', { className: 'dg-tube-rim' }),
        h('span', { className: 'dg-tube-body' }),
        h('span', { className: 'dg-tube-shine', 'aria-hidden': true }),
        h('span', { className: 'dg-tube-label', 'aria-hidden': true }, h('i', null, '签')),
      )
    }

    function ResultCard({ result, t }) {
      const topic = result.topicId
      const warn = result.tier === 1 && topic === 'release'
      return h('div', {
        className: 'dg-result' + (warn ? ' is-warn' : ''),
        'data-tier': result.tier,
        role: 'status',
        'aria-live': 'polite',
      },
      h('span', { className: 'dg-sheen', 'aria-hidden': true }),
      h('div', { className: 'dg-result-head' },
        h('span', { className: 'dg-level' }, t('level.' + result.levelId)),
        h('span', { className: 'dg-result-tags' },
          // 今天只剩结果页时没有 tab 可看，把当时问的方向标在签级旁边
          h('span', { className: 'dg-chip' }, t('topic.' + topic)),
          h('span', { className: 'dg-result-meta' }, t('result.unit', { no: result.signNo })),
        ),
      ),
      h('p', { className: 'dg-note' }, t('topicNote.' + result.levelId + '.' + topic)),
      warn ? h('div', { className: 'dg-warn' },
        h('span', { className: 'dg-warn-mark', 'aria-hidden': true }, '!'),
        h('span', { className: 'dg-warn-text' }, t('result.warn')),
      ) : null,
      result.tier === 1 && !warn
        ? h('div', { className: 'dg-warn is-soft' },
          h('span', { className: 'dg-warn-mark', 'aria-hidden': true }, '!'),
          h('span', { className: 'dg-warn-text' }, t('result.warn.' + topic)),
        )
        : null,
      h('span', { className: 'dg-at' }, t('result.at', { time: stamp(result.at) })),
      )
    }


    /** 摇签时的粒子：位置/延迟/大小写死在表里，避免每次渲染抖动。 */
    const PARTICLES = [
      [18, 22, 0.0, 3], [31, 68, 0.35, 2], [46, 14, 0.7, 2.5], [58, 76, 0.15, 3],
      [72, 30, 0.55, 2], [84, 62, 0.9, 3], [12, 54, 0.45, 2], [66, 12, 0.6, 2.5],
      [90, 40, 0.25, 2], [26, 88, 0.8, 2.5], [50, 50, 1.05, 2], [76, 88, 1.2, 2],
    ]

    function Particles({ active, tier }) {
      return h('span', { className: 'dg-particles', 'data-active': active ? 'on' : 'off', 'data-tier': tier || undefined, 'aria-hidden': true },
        PARTICLES.map(([left, top, delay, size], i) => h('i', {
          key: i,
          style: { left: left + '%', top: top + '%', animationDelay: delay + 's', width: size + 'px', height: size + 'px' },
        })),
      )
    }

    /**
     * 摇签舞台：铺满整个窗口的浮层。摇签时签筒居中做大动效，抽完收起成结果卡。
     */
    function Stage({ phase, pickedIndex, result, topicId, locked, onPickTopic, onDraw, onClose, panelRef, t }) {
      const drawing = phase === 'shaking' || phase === 'rising' || phase === 'settling'
      const tier = result && !result.pending ? result.tier : null
      const drawn = phase === 'done'
      const tabs = React.useRef(null)

      /** Tab 组的方向键切换：只动选中项和焦点，不展开其它面板。 */
      const onTabKey = (e) => {
        if (drawing) return
        const i = TOPICS.findIndex(x => x.id === topicId)
        const last = TOPICS.length - 1
        let next = -1
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = i === last ? 0 : i + 1
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = i <= 0 ? last : i - 1
        else if (e.key === 'Home') next = 0
        else if (e.key === 'End') next = last
        if (next < 0) return
        e.preventDefault()
        onPickTopic(TOPICS[next].id)
        const node = tabs.current && tabs.current.querySelectorAll('.dg-tab')[next]
        if (node) node.focus()
      }
      return createPortal(h('div', {
        ref: panelRef,
        className: 'dg-stage',
        role: 'dialog',
        'aria-modal': true,
        'aria-label': t('panel.title'),
        'data-phase': phase,
        'data-tier': tier || undefined,
      },
      h('span', { className: 'dg-veil', 'aria-hidden': true }),
      h('span', { className: 'dg-ritual', 'aria-hidden': true }),
      h('span', { className: 'dg-burst', 'aria-hidden': true }),
      h(Particles, { active: drawing || tier !== null, tier }),
      h('div', { className: 'dg-stage-top' },
        h('span', { className: 'dg-stage-brand' }, t('stage.brand')),
        h('button', {
          type: 'button',
          className: 'dg-stage-close',
          'aria-label': t('stage.close'),
          title: t('stage.close'),
          onClick: () => onClose(true),
        }, h('svg', { viewBox: '0 0 12 12', width: 12, height: 12, 'aria-hidden': true, focusable: 'false' },
          h('path', { d: 'M3 3l6 6M9 3l-6 6', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }))),
      ),
      // 今天还没抽时才能换方向；抽过之后 tab 收起，只显示结果
      locked ? null : h('div', {
        ref: tabs,
        className: 'dg-topics',
        role: 'tablist',
        'aria-label': t('stage.topics'),
        onKeyDown: onTabKey,
      },
      TOPICS.map(item => {
        const on = item.id === topicId
        return h('button', {
          key: item.id,
          type: 'button',
          role: 'tab',
          id: 'dg-tab-' + item.id,
          className: 'dg-tab',
          'aria-selected': on,
          'aria-controls': 'dg-tabpanel',
          tabIndex: on ? 0 : -1,
          disabled: drawing,
          onClick: () => onPickTopic(item.id),
        }, t('topic.' + item.id))
      }),
      ),
      h('div', {
        className: 'dg-stage-core',
        id: locked ? undefined : 'dg-tabpanel',
        role: locked ? undefined : 'tabpanel',
        'aria-labelledby': locked ? undefined : 'dg-tab-' + topicId,
      },
        h('div', {
          className: 'dg-tube-wrap' + (tier !== null ? ' is-done' : ''),
        },
        // done 态用静态尺寸，不让动画的最终帧决定布局
        h(Tube, { phase, pickedIndex, tier, lifted: phase === 'rising' || phase === 'settling' }),
        h('span', { className: 'dg-beam', 'aria-hidden': true }),
        h('span', { className: 'dg-ring', 'aria-hidden': true }),
        ),
        result && !result.pending ? h(ResultCard, { result, t }) : null,
        result && result.pending
          ? h('p', { className: 'dg-stage-note' }, t('stage.shaking'), h('em', null, t('stage.skip')))
          : null,
        !result ? h('p', { className: 'dg-stage-hint', 'aria-live': 'polite' }, t('hint.' + topicId)) : null,
      ),
      h('div', { className: 'dg-stage-foot' },
        h('button', {
          type: 'button',
          className: 'dg-btn',
          disabled: drawing,
          onClick: () => (drawn ? onClose(true) : onDraw()),
        }, t(drawing ? 'panel.drawing' : drawn ? 'stage.confirm' : 'stage.draw')),
        drawn ? h('span', { className: 'dg-foot-note' }, t('stage.done')) : null,
      ),
      ), document.body)
    }

    /* ------------------------------------------------------------- 主组件 */

    function DivinationDock(props) {
      const tr = props.t || ((key) => (DICT.zh[key] || key))
      const t = (key, params) => {
        // 缺 key 时交给宿主字典，再不行回退中文；占位符统一替换
        let s = tr(key)
        if (s === undefined || s === null || s === key) s = DICT.zh[key] || key
        if (params) for (const k of Object.keys(params)) s = String(s).split('{' + k + '}').join(String(params[k]))
        return s
      }

      const [stage, setStage] = React.useState(false)
      const [today, setToday] = React.useState(readToday)
      // 方向：今天抽过就锁定成那一签的方向，否则停在用户最后选的方向（默认第一个 = 发布）
      const [topicId, setTopicId] = React.useState(() => {
        const known = readToday()
        return known ? known.topicId : TOPICS[0].id
      })
      const [phase, setPhase] = React.useState('idle')
      const [result, setResult] = React.useState(null)

      const triggerRef = React.useRef(null)
      const stageRef = React.useRef(null)
      const anim = React.useRef({ alive: true, gen: 0, timers: [] })

      /* 卸载：作废本轮动画、清定时器 */
      React.useEffect(() => {
        const state = anim.current
        state.alive = true
        return () => {
          state.alive = false
          state.gen += 1
          state.timers.forEach(clearTimeout)
          state.timers = []
        }
      }, [])

      const later = (fn, ms) => {
        const state = anim.current
        const id = setTimeout(() => {
          state.timers = state.timers.filter(x => x !== id)
          if (state.alive) fn()
        }, ms)
        state.timers.push(id)
      }

      const clearTimers = () => {
        const state = anim.current
        state.gen += 1
        state.timers.forEach(clearTimeout)
        state.timers = []
      }

      /** 收起舞台：作废动画、丢掉做了一半的结果、交还焦点。 */
      const closeStage = (restoreFocus) => {
        clearTimers()
        setStage(false)
        setPhase('idle')
        setResult(current => (current && current.pending ? null : current))
        if (restoreFocus && triggerRef.current) triggerRef.current.focus()
      }

      /* 跨过 0 点自动解锁：按本地零点排一次，窗口重新可见/聚焦时再核对一次（覆盖休眠与改系统时间） */
      React.useEffect(() => {
        const rollover = () => {
          const known = readToday()
          setToday(known)
          if (!known) setTopicId(id => (id === undefined ? TOPICS[0].id : id))
        }
        const mid = new Date()
        mid.setHours(24, 0, 2, 0)
        const timer = setTimeout(rollover, Math.max(1000, mid.getTime() - Date.now()))
        const onVisible = () => { if (!document.hidden) rollover() }
        document.addEventListener('visibilitychange', onVisible)
        window.addEventListener('focus', rollover)
        return () => {
          clearTimeout(timer)
          document.removeEventListener('visibilitychange', onVisible)
          window.removeEventListener('focus', rollover)
        }
      }, [])

      /* Escape 收起舞台 */
      React.useEffect(() => {
        if (!stage) return undefined
        const onKey = (e) => {
          if (e.key !== 'Escape') return
          e.preventDefault()
          closeStage(true)
        }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
      }, [stage])

      /* 舞台打开时锁住页面滚动，并把焦点放到主按钮上 */
      React.useEffect(() => {
        if (!stage) return undefined
        const previous = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        const node = stageRef.current && stageRef.current.querySelector('.dg-btn')
        if (node) node.focus({ preventScroll: true })
        return () => {
          document.body.style.overflow = previous
          // 焦点若落在即将卸载的节点上（如舞台里的按钮），先交还给入口，别让焦点掉进 body
          const active = document.activeElement
          if (!active || active === document.body || (stageRef.current && stageRef.current.contains(active))) {
            if (triggerRef.current) triggerRef.current.focus({ preventScroll: true })
          }
        }
      }, [stage])

      /* 主按钮在摇签期间是 disabled，焦点会掉到 body；摇完把它还回去 */
      React.useEffect(() => {
        if (!stage) return
        if (phase !== 'idle' && phase !== 'done') return
        const node = stageRef.current && stageRef.current.querySelector('.dg-btn')
        if (node) node.focus({ preventScroll: true })
      }, [stage, phase])

      const drawing = phase === 'shaking' || phase === 'rising' || phase === 'settling'

      const roll = (dir) => {
        if (drawing || !dir || readToday()) return
        clearTimers()
        const gen = anim.current.gen
        // 点下按钮就定签并落库：动画只是回放，Esc 收起不会把这一签「摇掉」重抽
        const final = { ...draw(), topicId: dir }
        writeToday(final)
        setToday(final)
        setResult({ ...final, pending: true })
        setPhase('shaking')
        const plan = prefersReducedMotion() ? [{ phase: 'done', wait: 180 }] : [
          { phase: 'rising', wait: T.shake },
          { phase: 'settling', wait: T.rise },
          { phase: 'done', wait: T.settle },
        ]
        let acc = 0
        plan.forEach(step => {
          acc += step.wait
          later(() => {
            if (anim.current.gen !== gen) return
            setPhase(step.phase)
            if (step.phase === 'done') setResult(final)
          }, acc)
        })
      }

      /** 点图标：今天抽过就直接看结果，没抽过就进选方向的页面（不自动摇）。 */
      const openStage = () => {
        clearTimers()
        const known = readToday()
        setStage(true)
        if (known) {
          setToday(known)
          setTopicId(known.topicId)
          setResult(known)
          setPhase('done')
        } else {
          setToday(null)
          setResult(null)
          setPhase('idle')
        }
      }

      /** 换方向：只在今天还没抽的时候可用。 */
      const pickTopic = (id) => {
        if (drawing || readToday()) return
        setTopicId(id)
      }

      /** 抽签按钮：锁定当前选中的方向后开摇。 */
      const startDraw = () => {
        if (drawing || readToday()) return
        roll(topicId)
      }

      const toggle = () => {
        if (stage) closeStage(true)
        else openStage()
      }

      const done = result && !result.pending ? result : null
      const pending = result && result.pending ? result : null
      // 只有抬签之后才把那支签挑出来；摇筒阶段它必须留在筒里
      const liftable = phase === 'rising' || phase === 'settling' || phase === 'done'
      const shown = pending || done
      const pickedIndex = liftable && shown ? shown.levelIndex : -1
      // 入口的 label 只报「今天有没有抽」，不报结果：标题栏里常年飘着签级既吵又玄
      const label = pending ? t('trigger.pending') : today ? t('trigger.done') : t('trigger.label')
      const lead = stage ? t('trigger.collapse') : t('trigger.expand')

      const stageEl = stage ? h(Stage, {
        phase,
        pickedIndex,
        result,
        topicId,
        locked: Boolean(today),
        onPickTopic: pickTopic,
        onDraw: startDraw,
        onClose: closeStage,
        panelRef: stageRef,
        t,
      }) : null

      return h('span', { className: 'dg-root' },
        h('button', {
          ref: triggerRef,
          type: 'button',
          className: 'dg-trigger',
          'data-open': stage ? 'on' : 'off',
          'aria-haspopup': 'dialog',
          'aria-expanded': stage,
          'aria-label': lead + '：' + label,
          title: label,
          onClick: toggle,
        }, h(TubeGlyph, { size: 20 })),
        stageEl,
      )
    }

    /* ---------------------------------------------------------------- CSS */

    const CSS = `
/* ---------- 触发器（标题栏 28px 图标） ---------- */
.dg-root { display: inline-flex; flex: none; align-items: center; }
.dg-trigger {
  display: inline-flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; padding: 0; border: 0; border-radius: var(--dsw-radius-sm);
  background: 0 0; color: var(--dsw-alias-label-tertiary);
  font-family: inherit; cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}
.dg-trigger:focus-visible {
  color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-interactive-bg-hover);
  outline: 2px solid var(--dsw-focus-ring-color); outline-offset: 1px;
}
@media (hover: hover) {
  .dg-trigger:hover, .dg-trigger[data-open='on'] { color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-interactive-bg-hover); }
  .dg-trigger:hover svg { filter: brightness(1.06); }
  .dg-trigger:hover svg { animation: dg-idle-sway 900ms ease-in-out; }
}

/* ---------- 舞台顶部的方向 tab（只在今天还没抽时出现） ---------- */
.dg-topics {
  position: absolute; left: 50%; top: 52px; transform: translateX(-50%);
  display: inline-flex; align-items: center; gap: 4px;
  padding: 3px; border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-interactive-bg-hover);
  pointer-events: auto;
}
.dg-tab {
  display: inline-flex; align-items: center; justify-content: center;
  height: 26px; padding: 0 14px; border: 0; border-radius: var(--dsw-radius-sm);
  background: 0 0; color: var(--dsw-alias-label-tertiary);
  font-family: inherit; font-size: var(--dsh-content-font-size-secondary, 13px); line-height: 1;
  white-space: nowrap; cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease;
}
.dg-tab[aria-selected='true'] {
  background: var(--dsw-specific-menu); color: var(--dsw-alias-label-primary); font-weight: 600;
  box-shadow: var(--dsw-elevation-soft);
}
.dg-tab:disabled { cursor: default; opacity: 0.5; }
.dg-tab:focus-visible { outline: 2px solid var(--dsw-focus-ring-color); outline-offset: -1px; }
@media (hover: hover) { .dg-tab[aria-selected='false']:hover { color: var(--dsw-alias-label-secondary); } }
.dg-close, .dg-stage-close {
  display: inline-flex; align-items: center; justify-content: center;
  width: 20px; height: 20px; padding: 0; border: 0; border-radius: var(--dsw-radius-sm);
  background: 0 0; color: var(--dsw-alias-label-tertiary); cursor: pointer;
}
@media (hover: hover) { .dg-close:hover, .dg-stage-close:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); } }
.dg-close:focus-visible, .dg-stage-close:focus-visible { outline: 2px solid var(--dsw-focus-ring-color); outline-offset: 1px; }
.dg-btn {
  display: inline-flex; align-items: center; justify-content: center;
  height: 30px; padding: 0 16px; border: 0; border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary);
  font-family: inherit; font-size: var(--dsh-content-font-size-secondary, 13px); cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease, transform 120ms ease;
}
@media (hover: hover) { .dg-btn:hover:not(:disabled) { background: var(--dsw-alias-card-fill-hover); transform: translateY(-1px); } }
.dg-btn:disabled { cursor: progress; color: var(--dsw-alias-label-tertiary); }
.dg-btn:focus-visible { outline: 2px solid var(--dsw-focus-ring-color); outline-offset: 2px; }

/* ---------- 全屏舞台 ---------- */
.dg-stage {
  position: fixed; inset: 0; z-index: 1000;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 0; padding: 56px 24px 48px; box-sizing: border-box;
  font-family: inherit; color: var(--dsw-alias-toast-label);
  animation: dg-stage-in 260ms ease-out;
  isolation: isolate;
  overflow-y: auto;
}
.dg-veil {
  position: absolute; inset: 0; z-index: -3;
  background: var(--dsw-alias-toast-bg); opacity: 0.88;
  -webkit-backdrop-filter: blur(2px); backdrop-filter: blur(2px);
  animation: dg-fade-in 240ms ease-out;
}
/* 舞台纹样：两圈极淡的同心环，加一圈缓慢旋转的虚线，做出「仪式感」 */
.dg-ritual {
  position: absolute; left: 50%; top: 46%; width: 720px; height: 720px; margin: -360px 0 0 -360px; z-index: -2;
  border-radius: 50%; pointer-events: none;
  background:
    repeating-conic-gradient(from 0deg, var(--dsw-alias-label-tertiary) 0deg 0.4deg, transparent 0.4deg 12deg);
  opacity: 0.09;
  -webkit-mask-image: radial-gradient(closest-side, transparent 42%, var(--dsw-alias-label-primary) 76%, transparent 100%);
  mask-image: radial-gradient(closest-side, transparent 42%, var(--dsw-alias-label-primary) 76%, transparent 100%);
  animation: dg-ritual-spin 24s linear infinite;
}
.dg-burst {
  position: absolute; inset: 0; z-index: -1; pointer-events: none; opacity: 0;
  background: radial-gradient(closest-side at 50% 46%, var(--dsw-alias-bg-document-selection), transparent 70%);
}
.dg-stage[data-phase='rising'] .dg-burst { animation: dg-burst 720ms ease-out; }
.dg-stage[data-tier='1'] .dg-burst { animation: dg-burst 720ms ease-out, dg-burst-alert 900ms ease-out 720ms; }

.dg-particles { position: absolute; inset: 0; z-index: -1; pointer-events: none; }
.dg-particles i {
  position: absolute; display: block; border-radius: 50%;
  background: var(--dsw-alias-label-primary);
  opacity: 0;
}
.dg-particles[data-active='on'] i { animation: dg-float 2.6s ease-in-out infinite; }
.dg-particles[data-active='on'] i:nth-child(3n) { animation-name: dg-float-alt; }
.dg-particles[data-tier='1'] i { animation-duration: 1.6s; }

.dg-stage-top {
  position: absolute; left: 0; right: 0; top: 0;
  display: flex; align-items: center; justify-content: space-between;
  padding: 16px 20px;
  pointer-events: none;
}
.dg-stage-top > * { pointer-events: auto; }
.dg-stage-brand { font-size: 12px; color: var(--dsw-alias-label-tertiary); letter-spacing: 2px; }
.dg-stage-close { width: 28px; height: 28px; }

.dg-stage-core {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 18px; width: 100%; max-width: 420px;
  flex: 1 1 auto; min-height: 0; overflow: auto;
  padding: 56px 0 8px;
}
.dg-tube-wrap { position: relative; display: flex; align-items: flex-end; justify-content: center; flex: none; }
/* 签筒里的元素都是绝对定位，抽中的签抬起时会让 .dg-tube 变高；高度写死才不会被整体顶出画面 */
.dg-tube-wrap .dg-tube { height: 176px; transform: scale(1.9); transform-origin: 50% 100%; margin-bottom: 30px; transition: transform 380ms ease; }
/* 抽完收小成结果页尺寸；用静态 transform，不用 animation forwards 的最终帧占位 */
.dg-tube-wrap.is-done .dg-tube { transform: scale(0.78); margin-bottom: 12px; }
/* 摇筒阶段抽中的签不能提前抬起 */
.dg-stick.is-final { z-index: 9 !important; }
.dg-beam {
  position: absolute; left: 50%; bottom: 40px; width: 6px; height: 0; margin-left: -3px;
  border-radius: 3px; pointer-events: none;
  background: linear-gradient(to top, var(--dsw-alias-label-primary), transparent);
  opacity: 0;
}
.dg-stage[data-phase='rising'] .dg-beam { animation: dg-beam 700ms ease-out; }
.dg-ring {
  position: absolute; left: 50%; bottom: 40px; width: 40px; height: 40px; margin: 0 0 -20px -20px;
  border-radius: 50%; border: 2px solid var(--dsw-alias-label-primary);
  opacity: 0; pointer-events: none;
}
.dg-stage[data-phase='rising'] .dg-ring { animation: dg-ring 760ms ease-out; }
.dg-stage[data-phase='settling'] .dg-ring { animation: dg-ring 760ms ease-out 160ms; }

.dg-stage-note { margin: 0; display: flex; gap: 10px; align-items: baseline; color: var(--dsw-alias-label-tertiary); font-size: 12px; }
.dg-stage-note em { font-style: normal; opacity: 0.6; }
.dg-stage-hint { margin: 0; color: var(--dsw-alias-label-tertiary); font-size: 12px; letter-spacing: 1px; }
.dg-stage-foot {
  position: relative; flex: none; margin-top: 8px;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
}
.dg-stage-foot .dg-btn { height: 36px; padding: 0 28px; font-size: 14px; letter-spacing: 1px; }
.dg-foot-note { color: var(--dsw-alias-label-tertiary); font-size: 12px; }
.dg-stage[data-tier='1'] .dg-foot-note { color: var(--dsw-alias-label-secondary); }

/* 矮窗口：整体收紧，避免结果卡和按钮打架 */
@media (max-height: 760px) {
  .dg-stage { padding: 40px 16px 16px; }
  .dg-stage-core { gap: 8px; padding: 2px 0; }
  .dg-tube-wrap .dg-tube { height: 176px; transform: scale(0.92); margin: 4px 0 8px; }
  .dg-tube-wrap.is-done .dg-tube { height: 176px; transform: scale(0.58); margin: 0; }
  /* 矮窗口里抬签幅度要小，否则签条顶出画面上沿 */
  .dg-stick.is-picked { animation-name: dg-lift-short; }
  .dg-stage-foot { margin-top: 4px; }
  .dg-stage-foot .dg-btn { height: 30px; padding: 0 20px; font-size: 13px; }
  .dg-result { padding: 12px 14px; }
  .dg-level { font-size: 19px; line-height: 26px; letter-spacing: 3px; }
  .dg-note { font-size: 12px; line-height: 18px; margin-top: 2px; }
  .dg-warn { margin-top: 6px; font-size: 13px; gap: 6px; }
  .dg-at { margin-top: 4px; }
  .dg-ritual { width: 460px; height: 460px; margin: -230px 0 0 -230px; top: 44%; }
}

/* 摇签时的全局暗压与轻震 */
.dg-stage[data-phase='shaking'] { animation: dg-stage-in 260ms ease-out, dg-tremble 560ms ease-in-out 260ms infinite; }
.dg-stage[data-tier='1'] .dg-stage-core { animation: dg-shake-hit 520ms ease-in-out; }

/* ---------- 结果卡 ---------- */
.dg-result {
  position: relative; overflow: hidden; box-sizing: border-box; width: 100%;
  padding: 18px 20px; border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-card-fill);
  border: 1px solid var(--dsw-alias-border-l1);
  animation: dg-result-in 320ms cubic-bezier(0.2, 0.9, 0.3, 1);
  text-align: left;
}
.dg-result.is-warn { border-color: var(--dsw-alias-border-selected); }
.dg-result-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.dg-level { color: var(--dsw-alias-label-primary); font-size: 26px; line-height: 34px; font-weight: 700; letter-spacing: 4px; }
.dg-result-tags { display: inline-flex; align-items: center; gap: 8px; flex: none; }
.dg-chip {
  padding: 1px 8px; border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-secondary);
  font-size: 12px; line-height: 18px; white-space: nowrap;
}
.dg-result-meta, .dg-at { color: var(--dsw-alias-label-tertiary); font-size: 12px; }
.dg-note { margin: 6px 0 0; color: var(--dsw-alias-label-secondary); font-size: 14px; line-height: 22px; }
.dg-warn { display: flex; align-items: center; gap: 8px; margin-top: 12px; color: var(--dsw-alias-label-primary); font-size: 15px; font-weight: 600; }
.dg-warn-mark {
  display: inline-flex; align-items: center; justify-content: center;
  width: 16px; height: 16px; border-radius: 50%;
  border: 1.5px solid var(--dsw-alias-label-primary); font-size: 11px; line-height: 1;
}
.dg-at { display: block; margin-top: 8px; }
.dg-sheen {
  position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(100deg, transparent 30%, var(--dsw-alias-interactive-bg-hover) 50%, transparent 70%);
  transform: translateX(-100%);
  animation: dg-sheen 900ms ease-out 120ms;
}

/* ---------- 签筒本体 ---------- */
/* 刻意保留的「实物色」：朱红陶筒 + 金黄竹签 + 朱砂字。这是签筒的识别要素，
   不随浅色/深色主题切换；舞台、面板、按钮等界面元素仍然全部走 --dsw-* token。 */
:where(.dg-root, .dg-stage) {
  --dg-stick-hi: #f8ecc0;
  --dg-stick: #f2d98a;
  --dg-stick-mid: #e8c766;
  --dg-stick-lo: #d4ab45;
  --dg-stick-edge: rgba(120, 84, 14, 0.42);
  --dg-stick-cap: #c4922c;
  --dg-seal: #b3301f;
  --dg-seal-face: #f7e7b6;
  --dg-tube-hi: #d9694a;
  --dg-tube: #bb4430;
  --dg-tube-mid: #a63526;
  --dg-tube-lo: #7d2318;
  --dg-label-face: #f3e0ab;
  --dg-ink: #8f2a18;
  --dg-mouth-inner: #5c170f;
  --dg-glow: 255, 196, 120;
  --dg-gold-glow: 255, 236, 180;
}
.dg-hint { margin: 0; color: var(--dsw-alias-label-tertiary); font-size: 12px; text-align: center; }
.dg-tube { position: relative; display: block; width: 132px; height: 176px; }
.dg-halo {
  position: absolute; left: 50%; top: 44%; width: 250px; height: 250px; margin: -125px 0 0 -125px;
  border-radius: 50%; pointer-events: none;
  background: radial-gradient(closest-side, rgba(var(--dg-glow), 0.30), rgba(var(--dg-glow), 0));
  opacity: 0; transition: opacity 240ms ease;
}
.dg-tube[data-phase='shaking'] .dg-halo { opacity: 1; animation: dg-halo-pulse 1200ms ease-in-out infinite; }
.dg-tube[data-tier] .dg-halo { animation: dg-halo-out 900ms ease-out forwards; }

/* 签条：竹黄签身，扇形展开，底部被筒口挡住 */
.dg-sticks { position: absolute; left: 0; right: 0; top: 0; height: 120px; z-index: 0; }
.dg-stick {
  position: absolute; bottom: 0; width: 17px;
  border-radius: 3px 3px 2px 2px;
  transform-origin: 50% 100%;
  background: linear-gradient(90deg,
    var(--dg-stick-lo) 0%, var(--dg-stick) 30%, var(--dg-stick-hi) 48%,
    var(--dg-stick-mid) 74%, var(--dg-stick-lo) 100%);
  box-shadow:
    inset 0 0 0 1px var(--dg-stick-edge),
    0 2px 6px rgba(20, 10, 4, 0.35);
}
/* 签头端帽 */
.dg-stick::before {
  content: ''; position: absolute; left: 0; right: 0; top: 0; height: 13px;
  border-radius: 3px 3px 0 0;
  background: linear-gradient(180deg, var(--dg-stick-cap), var(--dg-stick-lo));
}
/* 签身细纹 */
.dg-stick::after {
  content: ''; position: absolute; left: 3px; right: 3px; top: 13px; bottom: 0;
  background: repeating-linear-gradient(180deg,
    rgba(120, 84, 14, 0.16) 0 1px, rgba(255, 255, 255, 0) 1px 5px);
  border-radius: 0 0 2px 2px;
}
/* 朱砂签面 */
.dg-stick-face {
  position: absolute; left: 1px; right: 1px; top: 22px; height: 46px;
  border-radius: 2px;
  display: flex; align-items: center; justify-content: center;
  background: var(--dg-seal-face);
  box-shadow: inset 0 0 0 1.5px var(--dg-seal), inset 0 0 0 3px rgba(255, 255, 255, 0.45);
}
.dg-stick-face b {
  color: var(--dg-ink); font-size: 15px; font-weight: 700; line-height: 1;
}
.dg-stick[data-shuffle='on'] { animation: dg-stick-shake 220ms ease-in-out infinite; }

/* 抽中那支：抬起 + 通体发亮 */
.dg-stick.is-picked {
  animation: dg-lift 620ms cubic-bezier(0.18, 0.9, 0.22, 1) forwards;
  z-index: 9 !important;
  box-shadow: inset 0 0 0 1px rgba(var(--dg-gold-glow), 0.9), 0 0 18px rgba(var(--dg-glow), 0.75);
}
.dg-stick.is-picked .dg-stick-face { box-shadow: inset 0 0 0 2px var(--dg-seal), 0 0 10px rgba(var(--dg-gold-glow), 0.8); }

/* 筒口：椭圆开口，深色内壁压住签条下半截 */
.dg-tube-mouth {
  position: absolute; left: 11px; right: 11px; top: 108px; height: 18px;
  border-radius: 50%; z-index: 4;
  background: radial-gradient(closest-side, var(--dg-tube-lo) 0%, var(--dg-mouth-inner) 62%, var(--dg-mouth-inner) 66%, transparent 68%),
    var(--dg-tube-lo);
  box-shadow: inset 0 3px 7px rgba(0, 0, 0, 0.55);
}
/* 筒口外沿：一圈宽厚陶沿 */
.dg-tube-rim {
  position: absolute; left: 7px; right: 7px; top: 103px; height: 28px;
  border-radius: 50%; z-index: 5;
  background: linear-gradient(180deg, var(--dg-tube-hi) 0%, var(--dg-tube) 46%, var(--dg-tube-lo) 100%);
  box-shadow:
    0 2px 0 rgba(120, 32, 22, 0.9),
    0 4px 10px rgba(0, 0, 0, 0.4);
}
.dg-tube-rim::after {
  content: ''; position: absolute; left: 7%; right: 7%; top: 24%; height: 50%;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(72, 16, 10, 0.85), rgba(72, 16, 10, 0));
}
/* 筒身：朱红圆柱，左右压暗出体积 */
.dg-tube-body {
  position: absolute; left: 13px; right: 13px; top: 114px; bottom: 0;
  border-radius: 4px 4px 16px 16px / 4px 4px 22px 22px; z-index: 2;
  background: linear-gradient(90deg,
    var(--dg-tube-lo) 0%, var(--dg-tube-mid) 10%, var(--dg-tube) 34%,
    var(--dg-tube-hi) 52%, var(--dg-tube) 74%, var(--dg-tube-lo) 100%);
  box-shadow:
    inset 0 -12px 18px rgba(70, 18, 10, 0.55),
    0 12px 22px rgba(0, 0, 0, 0.42);
}
/* 筒身竖高光 */
.dg-tube-shine {
  position: absolute; left: 26px; top: 124px; width: 9px; bottom: 16px;
  border-radius: 5px; z-index: 3; pointer-events: none;
  background: linear-gradient(180deg, rgba(255, 226, 200, 0.55), rgba(255, 226, 200, 0.08));
}
/* 筒身米黄标签牌 */
.dg-tube-label {
  position: absolute; left: 50%; top: 126px; width: 42px; margin-left: -21px; bottom: 12px;
  border-radius: 3px; z-index: 3;
  display: flex; align-items: center; justify-content: center;
  background: var(--dg-label-face);
  box-shadow: inset 0 0 0 2px var(--dg-seal);
}
.dg-tube-label i {
  font-style: normal; font-weight: 700; font-size: 26px; line-height: 1;
  color: var(--dg-ink);
}

/* ---------- 关键帧 ---------- */
@keyframes dg-stage-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes dg-fade-in { from { opacity: 0; } to { opacity: 0.88; } }
@keyframes dg-pop-in { from { opacity: 0; transform: translateY(-8px) scale(0.96); } to { opacity: 1; transform: none; } }
@keyframes dg-ritual-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes dg-tremble {
  0%, 100% { transform: translate3d(0, 0, 0); }
  25% { transform: translate3d(-3px, 1px, 0); }
  75% { transform: translate3d(3px, -1px, 0); }
}
@keyframes dg-shake-hit {
  0%, 100% { transform: none; }
  15% { transform: translateX(-8px); }
  30% { transform: translateX(7px); }
  45% { transform: translateX(-5px); }
  60% { transform: translateX(4px); }
  80% { transform: translateX(-2px); }
}
@keyframes dg-burst {
  0% { opacity: 0; transform: scale(0.6); }
  30% { opacity: 1; }
  100% { opacity: 0; transform: scale(1.5); }
}
@keyframes dg-burst-alert { 0% { opacity: 0.9; } 50% { opacity: 0.35; } 100% { opacity: 0; } }
@keyframes dg-beam {
  0% { height: 0; opacity: 0; }
  40% { height: 260px; opacity: 1; }
  100% { height: 320px; opacity: 0; }
}
@keyframes dg-ring {
  0% { opacity: 0.9; transform: scale(0.3); }
  100% { opacity: 0; transform: scale(6); }
}
@keyframes dg-float {
  0% { opacity: 0; transform: translateY(14px) scale(0.6); }
  30% { opacity: 0.85; }
  100% { opacity: 0; transform: translateY(-46px) scale(1.1); }
}
@keyframes dg-float-alt {
  0% { opacity: 0; transform: translateY(-10px) scale(0.8); }
  40% { opacity: 0.7; }
  100% { opacity: 0; transform: translateY(38px) scale(0.4); }
}
@keyframes dg-tube-sway {
  0%, 100% { transform: rotate(0deg); }
  25% { transform: rotate(-7deg); }
  75% { transform: rotate(7deg); }
}
@keyframes dg-stick-shake {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}
@keyframes dg-lift {
  0% { transform: translateY(0) rotate(0deg) scale(1); }
  60% { transform: translateY(-52px) rotate(-5deg) scale(1.06); }
  100% { transform: translateY(-42px) rotate(-3deg) scale(1.04); }
}
@keyframes dg-lift-short {
  0% { transform: translateY(0) rotate(0deg) scale(1); }
  60% { transform: translateY(-30px) rotate(-5deg) scale(1.05); }
  100% { transform: translateY(-24px) rotate(-3deg) scale(1.03); }
}
@keyframes dg-halo-pulse {
  0%, 100% { transform: scale(0.88); opacity: 0.55; }
  50% { transform: scale(1.04); opacity: 1; }
}
@keyframes dg-halo-out {
  0% { opacity: 1; transform: scale(0.9); }
  100% { opacity: 0; transform: scale(1.6); }
}
@keyframes dg-idle-sway {
  0%, 100% { transform: rotate(0deg); }
  20% { transform: rotate(-8deg); }
  40% { transform: rotate(8deg); }
  60% { transform: rotate(-5deg); }
  80% { transform: rotate(5deg); }
}
@keyframes dg-result-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes dg-sheen { from { transform: translateX(-100%); } to { transform: translateX(100%); } }

/* 窄窗口：tab 换行，别顶到关闭按钮 */
@media (max-width: 520px) {
  .dg-topics { max-width: calc(100% - 40px); flex-wrap: wrap; justify-content: center; }
  .dg-tab { padding: 0 10px; height: 24px; }
}

@media (prefers-reduced-motion: reduce) {
  .dg-stick.is-picked,
  .dg-tube-wrap .dg-tube,
  .dg-trigger:hover svg,
  .dg-stick[data-shuffle='on'],
  .dg-tube[data-phase='shaking'],
  .dg-tube[data-tier] .dg-halo,
  .dg-particles i,
  .dg-ritual,
  .dg-burst,
  .dg-beam,
  .dg-ring,
  .dg-stage[data-phase='shaking'],
  .dg-stage[data-tier='1'] .dg-stage-core,
  .dg-result, .dg-sheen, .dg-tube-wrap.is-done .dg-tube { animation: none; }
  .dg-sheen { display: none; }
  .dg-stage { animation-duration: 1ms; }
}
`

    /* -------------------------------------------------------------- 注册 */

    let styleEl = null

    function installStyle() {
      if (typeof document === 'undefined' || styleEl) return
      styleEl = document.createElement('style')
      styleEl.setAttribute('data-dsh-divination', '')
      styleEl.textContent = CSS
      document.head.appendChild(styleEl)
    }

    function uninstallStyle() {
      if (!styleEl) return
      try { styleEl.remove() } catch (_) { /* 已随文档卸载 */ }
      styleEl = null
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => {
          installStyle()
          return uninstallStyle
        }, 'dsh-divination: styles')

        if (ctx.locale) {
          ctx.effect(() => ctx.locale.register(NS, DICT), 'dsh-divination: dictionaries')
        }

        ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
          name: 'conversation.session.header.utilities',
          id: 'divination',
          order: 5,
          locale: NS,
          inject: () => ({ t: ctx.locale ? ctx.locale.bind(NS) : undefined }),
        }, DivinationDock))
      },
    }
  },
})
