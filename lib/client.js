window.__ModuleLoader__.load({
  id: '@zhanghuafenggit/dsh-ponytail',
  factory: require => {
    const { createElement: h, useState, useSyncExternalStore } = require('react')
    const id = 'ponytail-rules-zhf'
    const ns = 'settings.ponytailRulesZhf'
    const keys = ['enabled', 'implementation', 'review', 'testing', 'delivery', 'advanced']
    const zh = {
      enabled: 'Ponytail 开发规范',
      scope: '适用于当前配置下的普通会话。保存后，下次组装提示词时生效。',
      source: '规则来源', adaptation: '独立 DSH 适配版',
      summary: '四组中文开发指引可独立启停，高级工作流默认关闭。',
      implementationNote: '查清调用链，优先复用现有实现，保留必要的安全校验。',
      reviewNote: '检查受影响的上下游，根据触发条件和影响给问题分级。',
      testingNote: '为关键逻辑添加针对性测试，用回归用例验证修复。',
      deliveryNote: '先给结论和验证结果，再说明未验证项与剩余风险。',
      advanced: '高级工作流',
      advancedNote: '默认关闭，仅增强已开启的分组。默认委派开发任务、实现并比较多个方案、审查前可修改代码。可能推送 Git 分支、创建非草稿 PR 或强制移除本任务的临时工作树。仍须遵守用户授权和宿主权限。',
      unavailable: '此配置暂不可用。',
      implementation: '最小改动与复用', review: '代码审查与审计', testing: '测试与验证', delivery: '交付反馈',
      paused: '已关闭，分项选择将保留。', loading: '正在读取设置…', readOnly: '设置为只读。',
      conflict: '设置已在其他位置更新。请放弃修改后重新选择。', failed: '保存失败，修改已保留，请重试。',
      discard: '放弃修改', save: '保存', saving: '保存中…', saved: '已保存'
    }
    const en = {
      enabled: 'Ponytail development guidelines',
      scope: 'Applies to regular chats in this profile the next time DSH assembles the prompt.',
      source: 'Guidelines by', adaptation: 'Independent DSH adaptation',
      summary: 'Toggle four Chinese coding guidelines independently. Advanced workflows are off by default.',
      implementationNote: 'Trace callers, reuse existing code and keep necessary safeguards.',
      reviewNote: 'Check related code and rank concrete issues by their impact.',
      testingNote: 'Test critical logic and reproduce fixes with regression tests.',
      deliveryNote: 'Report the outcome, checks, unverified items and remaining risks.',
      advanced: 'Advanced workflows',
      advancedNote: 'Off by default. Applies only to enabled groups. Delegates development by default, compares implementations and allows edits before review. May push branches, open non-draft PRs or force-remove temporary worktrees for this task. User authorization and host permissions still apply.',
      unavailable: 'Settings are currently unavailable.',
      implementation: 'Minimal changes and reuse', review: 'Code review and auditing',
      testing: 'Testing and verification', delivery: 'Delivery feedback',
      paused: 'Off. Your selections will be kept.', loading: 'Loading settings…', readOnly: 'Settings are read-only.',
      conflict: 'Settings changed elsewhere. Discard your edits and try again.', failed: 'Save failed. Your edits are still here. Try again.',
      discard: 'Discard', save: 'Save', saving: 'Saving…', saved: 'Saved'
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(ns, { zh, en }), id + ': locale')
      const translate = ctx.locale.bind(ns)
      const form = ctx.configForms.get(id)
      const subscribe = fn => form.subscribe(fn)
      const snapshot = () => form.getSnapshot()

      function Editor({ t }) {
        const state = useSyncExternalStore(subscribe, snapshot)
        const [draft, setDraft] = useState(null)
        const [result, setResult] = useState('')
        if (state.status !== 'ready') return h('span', { role: 'status' }, t(state.status === 'unavailable' ? 'unavailable' : 'loading'))

        const saving = result === 'saving'
        const conflict = draft && draft.revision !== state.revision && !saving
        const disabled = saving || !state.writable || !!conflict
        const saved = key => state.value?.[key] ?? (key !== 'advanced')
        const value = key => draft?.changes[key] ?? saved(key)
        function edit(key, checked) {
          const changes = { ...draft?.changes, [key]: checked }
          if (checked === saved(key)) delete changes[key]
          setDraft(Object.keys(changes).length ? { changes, revision: state.revision } : null)
          setResult('')
        }
        async function save() {
          const live = snapshot()
          if (!draft || disabled || live.status !== 'ready' || !live.writable || live.revision !== draft.revision) return
          setResult('saving')
          const ops = Object.entries(draft.changes).map(([key, value]) => ({ op: 'set', path: [key], value }))
          try {
            if (await form.mutate(ops, draft.revision)) {
              setDraft(null)
              setResult('saved')
              return
            }
          } catch { /* Keep the draft for retry. */ }
          setResult('failed')
        }

        return h('section', { className: 'dsh-ponytail-zhf', 'aria-label': t('enabled') },
          h('p', null, t('scope')),
          keys.map(key => h('label', { key },
            h('span', null, t(key), key !== 'enabled' && h('small', null, t(key + 'Note'))),
            h('input', {
              type: 'checkbox', role: 'switch', 'aria-label': t(key), checked: value(key),
              disabled: disabled || (key !== 'enabled' && !value('enabled')),
              onChange: event => edit(key, event.target.checked)
            }))),
          !value('enabled') && h('p', null, t('paused')),
          h('p', { className: 'pt-origin' }, t('source'), ' ',
            h('a', { href: 'https://github.com/DietrichGebert/ponytail', target: '_blank', rel: 'noopener noreferrer' },
              'DietrichGebert/ponytail'), ' · ',
            h('a', { href: 'https://github.com/cursor/plugins/tree/main/pstack', target: '_blank', rel: 'noopener noreferrer' },
              'Lauren Tan (@poteto) · pstack'), ' · ', t('adaptation')),
          h('footer', null,
            h('small', { role: 'status' }, conflict ? t('conflict') : !state.writable ? t('readOnly') :
              result && !saving ? t(result) : ''),
            draft && h('button', { type: 'button', disabled: saving, onClick: () => {
              setDraft(null)
              setResult('')
            } }, t('discard')),
            h('button', { type: 'button', disabled: disabled || !draft, onClick: save }, t(saving ? 'saving' : 'save'))))
      }

      function Card({ view, t }) {
        return view === 'summary' ? t('summary') : h(Editor, { t })
      }
      function register(name, props) {
        ctx.effect(() => ctx.configForms.whileServed([id], () => ctx.slots.inject(name,
          () => ctx.slots.register({ name, locale: ns, ...props }, Card))), id + ': ' + name)
      }
      register('plugins.item', { id, order: 12, label: () => translate('enabled') })
      register('plugins.bundle.config', { key: '@zhanghuafenggit/dsh-ponytail' })
    }
    return { apply, inject: ['slots', 'locale', 'configForms'] }
  },
  meta: () => ({ stylesheets: { 'ponytail.css': { text: () => `
    .dsh-ponytail-zhf{--line:var(--dsw-alias-border-l3,ButtonBorder);--accent:var(--dsw-alias-state-business-primary,Highlight);color:var(--dsw-alias-label-primary,CanvasText);background:var(--dsw-alias-bg-layer-2,Canvas);padding:18px 20px;border-radius:var(--dsw-radius-md,12px);line-height:1.5;overflow-wrap:anywhere;color-scheme:light}
    body[data-ds-dark-theme] .dsh-ponytail-zhf{color-scheme:dark}
    .dsh-ponytail-zhf p,.dsh-ponytail-zhf small{margin:0;color:var(--dsw-alias-label-secondary,inherit);font-size:.9em}
    .dsh-ponytail-zhf label{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 0;cursor:pointer}
    .dsh-ponytail-zhf label small{display:block;line-height:1.55;margin-top:3px}
    .dsh-ponytail-zhf label:first-of-type span{font-size:1.12em}
    .dsh-ponytail-zhf label:first-of-type{font-weight:600;padding-block:16px;border-bottom:1px solid var(--line);margin-bottom:4px}
    .dsh-ponytail-zhf label:has(:disabled){cursor:default;opacity:.6}
    .dsh-ponytail-zhf input{box-sizing:border-box;padding:0;appearance:none;flex:none;margin:0;width:34px;height:20px;border:0;border-radius:20px;background:GrayText;cursor:inherit}
    .dsh-ponytail-zhf input:checked{background:var(--accent)}
    .dsh-ponytail-zhf input::before{content:"";display:block;background:white;border-radius:50%;width:16px;height:16px;margin:2px}
    .dsh-ponytail-zhf input:checked::before{transform:translateX(14px)}
    .dsh-ponytail-zhf .pt-origin{margin:10px 0 12px;font-size:.86em}
    .dsh-ponytail-zhf a{color:inherit;text-decoration:underline;text-underline-offset:3px}
    .dsh-ponytail-zhf footer{display:flex;gap:8px;align-items:center;flex-wrap:wrap;border-top:1px solid var(--line);margin-top:8px;padding-top:12px}
    .dsh-ponytail-zhf small{flex:1 1 100px}
    .dsh-ponytail-zhf button{font:inherit;color:inherit;background:transparent;border:1px solid var(--line);border-radius:8px;padding:5px 14px;cursor:pointer}
    .dsh-ponytail-zhf button:last-child{background:var(--dsw-alias-label-primary,ButtonText);color:var(--dsw-alias-bg-layer-2,Canvas)}
    .dsh-ponytail-zhf button:disabled{opacity:.5;cursor:default}
    .dsh-ponytail-zhf :is(button,input):focus-visible{outline:2px solid var(--accent);outline-offset:3px}
    @media(forced-colors:active){.dsh-ponytail-zhf input{appearance:auto}.dsh-ponytail-zhf input::before{display:none}}
  ` } } })
})
