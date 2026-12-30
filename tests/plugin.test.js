import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Config, inject, apply } from '../lib/index.js'

function mount(options = {}) {
  const config = Config(options)
  const sections = []
  apply({
    inject: () => {}, // The optional settings service is absent in a headless host.
    systemPrompt: { section: section => sections.push(section) },
  }, config)
  return {
    sections,
    read: () => sections.map(section => section.text()),
    change: patch => {
      const next = Config(patch)
      for (const key of Object.keys(patch)) config[key] = next[key]
    },
  }
}

test('默认开启四个有独立来源的普通提示词段', () => {
  const { sections, read } = mount()
  assert.deepEqual(inject, ['systemPrompt'])
  assert.equal(sections.length, 4)
  assert.equal(new Set(sections.map(s => s.name)).size, 4)
  assert.ok(sections.every(s => s.interpolate === false && !s.complete && Number.isFinite(s.order)))
  const texts = read()
  assert.match(texts[0], /标准库.*平台原生能力.*已安装的依赖/)
  assert.match(texts[0], /可逆.*业务/)
  assert.match(texts[0], /最小改动/)
  assert.match(texts[1], /interrogate.*复跑/)
  assert.doesNotMatch(texts[2], /可复跑/)
  assert.doesNotMatch(texts.join('\n'), /默认委派|强制移除|非草稿 PR|no-comments|worktree remove --force|gpt-6\.3-astra/)
  assert.match(texts[1], /必须修复、建议修复、可选优化/)
  assert.match(texts[2], /修复前失败、修复后通过/)
  assert.match(texts[3], /未验证项或剩余风险/)
  assert.deepEqual(read(), texts)
})

test('高级工作流仅增强启用的组，缺少配置的旧用户默认关闭', () => {
  const { read, change } = mount()
  const basic = read()
  assert.deepEqual(basic, mount({ advanced: false }).read())
  change({ advanced: true })
  const detailed = read()
  assert.match(detailed[0], /默认委派.*gpt-6\.3-astra.*medium/)
  assert.match(detailed[0], /2～3 个原型.*交叉评判/)
  assert.match(detailed[1], /no-comments.*只读.*interrogate/)
  assert.match(detailed[2], /可复跑.*复用/)
  assert.match(detailed[3], /工作分支.*非草稿 PR/)
  assert.match(detailed[3], /专门清理.*git worktree remove --force.*解除注册/)
  assert.match(detailed[3], /外部操作.*授权/)
  assert.doesNotMatch(detailed.join('\n'), /shortcut:/)
  change({ enabled: false })
  assert.deepEqual(read(), ['', '', '', ''])
  change({ enabled: true })
  assert.deepEqual(read(), detailed)
  change({ advanced: false })
  assert.deepEqual(read(), basic)
})

test('64 种开关组合均只返回启用项，关闭的段显式返回空文本', () => {
  const groups = ['implementation', 'review', 'testing', 'delivery']
  const keys = ['enabled', ...groups, 'advanced']
  const basic = mount().read()
  const detailed = mount({ advanced: true }).read()
  for (let mask = 0; mask < 2 ** keys.length; mask++) {
    const options = Object.fromEntries(keys.map((k, i) => [k, Boolean(mask & (1 << i))]))
    const expected = options.advanced ? detailed : basic
    assert.deepEqual(mount(options).read(),
      groups.map((k, i) => options.enabled && options[k] ? expected[i] : ''), JSON.stringify(options))
  }
})

test('不重挂插件即可撤回和恢复，关闭总开关不改变分项', () => {
  const { read, change } = mount()
  const original = read()
  change({ review: false })
  const partial = read()
  assert.deepEqual(partial, [original[0], '', ...original.slice(2)])
  change({ enabled: false })
  assert.deepEqual(read(), ['', '', '', ''])
  change({ enabled: true })
  assert.deepEqual(read(), partial)
  change({ review: true })
  assert.deepEqual(read(), original)
})

test('包入口、配置标识、语言文件与 DSH 清单相符', () => {
  const file = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
  const pkg = JSON.parse(file('package.json'))
  const patch = file(pkg.dsh.bundle.patch)
  assert.ok(patch.includes("name: '" + pkg.name + "'"))
  assert.match(patch, /id: ponytail-rules-zhf\b/)
  assert.equal(pkg.exports['.'], pkg.main)
  assert.ok(file(pkg.exports['./client']).includes(pkg.name))
  assert.ok(file(pkg.icon).includes('<svg'))
  for (const lang of ['zh', 'en']) assert.ok(JSON.parse(file('locale/' + lang + '.json')).meta.title)
})
