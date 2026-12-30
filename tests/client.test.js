import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const source = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8')

function mount(language = 'zh', value = {}) {
  const slots = {}
  let plugin, t
  runInNewContext(source, { window: { __ModuleLoader__: { load: mod => { plugin = mod } } } })
  assert.equal(plugin.id, '@zhanghuafenggit/dsh-ponytail')
  const state = { status: 'ready', writable: true, revision: 1, value }
  const calls = []
  const form = {
    getSnapshot: () => state,
    mutate(ops, revision) {
      calls.push(structuredClone({ ops, revision }))
      for (const op of ops) state.value[op.path[0]] = op.value
      state.revision++
      return true
    }
  }
  // Retain hook state between explicit renders without installing React.
  let cursor
  const hooks = []
  const react = {
    createElement: (type, props, ...children) => ({ type, props, children: children.flat().filter(Boolean) }),
    useSyncExternalStore: (_, snapshot) => snapshot(),
    useState(initial) {
      const index = cursor++
      if (!(index in hooks)) hooks[index] = initial
      return [hooks[index], next => { hooks[index] = next }]
    }
  }
  plugin.factory(name => { assert.equal(name, 'react'); return react }).apply({
    effect: run => run(),
    locale: { register: (_, dict) => { t = key => dict[language][key] }, bind: () => t },
    configForms: {
      get: id => { assert.equal(id, 'ponytail-rules-zhf'); return form },
      whileServed: (ids, run) => { assert.equal(ids.join(), 'ponytail-rules-zhf'); run() }
    },
    slots: {
      inject: (_, run) => run(),
      register: (props, card) => { slots[props.name] = { props, card } }
    }
  })
  const { card, props } = slots['plugins.bundle.config']
  assert.equal(props.key, '@zhanghuafenggit/dsh-ponytail')
  assert.equal(slots['plugins.item'].props.id, 'ponytail-rules-zhf')
  assert.equal(slots['plugins.item'].card, card)
  assert.equal(card({ view: 'summary', t }), t('summary'))
  function render() {
    cursor = 0
    const editor = card({ view: 'detail', t })
    const tree = editor.type(editor.props)
    const labels = tree.children.filter(el => el.type === 'label')
    const footer = tree.children.at(-1).children
    return {
      links: tree.children.find(el => el.props?.className === 'pt-origin').children.filter(el => el.type === 'a'),
      advancedNote: labels.at(-1).children[0].children[1].children[0],
      inputs: labels.map(label => label.children[1].props),
      status: footer[0].children[0],
      discard: footer[1].props, save: footer.at(-1).props
    }
  }
  return { render, state, form, calls, title: slots['plugins.item'].props.label() }
}

test('关闭总开关保留分项，仅提交改动并带上版本', async () => {
  const { render, calls, title } = mount()
  assert.equal(title, 'Ponytail 开发规范')
  assert.deepEqual(render().inputs.map(input => input.checked), [true, true, true, true, true, false])
  render().inputs[2].onChange({ target: { checked: false } })
  render().inputs[0].onChange({ target: { checked: false } })
  assert.ok(render().inputs.slice(1).every(input => input.disabled))
  await render().save.onClick()
  assert.deepEqual(calls, [{ revision: 1, ops: [
    { op: 'set', path: ['review'], value: false }, { op: 'set', path: ['enabled'], value: false }
  ] }])
  assert.equal(render().status, '已保存')
  render().inputs[0].onChange({ target: { checked: true } })
  assert.equal(render().inputs[2].checked, false)
  assert.equal(render().inputs[2].disabled, false)
})

test('中英文均展示两处来源和高级工作流风险', () => {
  for (const lang of ['zh', 'en']) {
    const { inputs, links, advancedNote } = mount(lang).render()
    assert.equal(inputs[5]['aria-label'], lang === 'zh' ? '高级工作流' : 'Advanced workflows')
    assert.match(advancedNote, lang === 'zh' ? /推送.*非草稿 PR.*强制.*工作树/ : /push.*non-draft PR.*force.*worktree/)
    assert.deepEqual(links.map(a => [a.props.href, a.children[0]]), [
      ['https://github.com/DietrichGebert/ponytail', 'DietrichGebert/ponytail'],
      ['https://github.com/cursor/plugins/tree/main/pstack', 'Lauren Tan (@poteto) · pstack']
    ])
    const { meta } = JSON.parse(readFileSync(new URL('../locale/' + lang + '.json', import.meta.url), 'utf8'))
    assert.match(meta.description, /DietrichGebert\/ponytail.*pstack/)
  }
})

test('旧配置默认关闭高级工作流，可放弃草稿、保存启用并再次关闭', async () => {
  const { render, calls } = mount('zh', { enabled: true, implementation: true, review: false, testing: true, delivery: true })
  assert.equal(render().inputs[5].checked, false)
  render().inputs[5].onChange({ target: { checked: true } })
  render().discard.onClick()
  assert.equal(render().inputs[5].checked, false)
  for (const value of [true, false]) {
    render().inputs[5].onChange({ target: { checked: value } })
    await render().save.onClick()
    assert.equal(render().inputs[5].checked, value)
    assert.equal(render().inputs[2].checked, false)
    assert.deepEqual(calls.at(-1), { revision: value ? 1 : 2, ops: [{ op: 'set', path: ['advanced'], value }] })
  }
})

test('保存失败保留草稿，版本冲突可放弃修改，只读时禁用', async () => {
  const { render, form, state, title } = mount('en', { delivery: false })
  assert.match(title, /development guidelines/)
  render().inputs[4].onChange({ target: { checked: true } })
  form.mutate = async () => { throw Error('offline') }
  await render().save.onClick()
  assert.match(render().status, /Save failed/)
  assert.equal(render().inputs[4].checked, true)
  assert.equal(render().save.disabled, false)
  state.revision++
  assert.equal(render().save.disabled, true)
  assert.match(render().status, /changed elsewhere/)
  render().discard.onClick()
  assert.equal(render().inputs[4].checked, false)
  state.writable = false
  assert.ok(render().inputs.every(input => input.disabled))
})
