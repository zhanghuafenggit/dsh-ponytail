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
  assert.deepEqual(render().inputs.map(input => input.checked), Array(5).fill(true))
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
