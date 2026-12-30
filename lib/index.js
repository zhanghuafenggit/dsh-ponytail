import z from '@deepseek-ai/schemastery'

export const inject = ['systemPrompt']

export const Config = z.object({
  enabled: z.boolean().default(true).volatile(),
  implementation: z.boolean().default(true).volatile(),
  review: z.boolean().default(true).volatile(),
  testing: z.boolean().default(true).volatile(),
  delivery: z.boolean().default(true).volatile(),
  advanced: z.boolean().default(false).volatile(),
})

// Adapted from DietrichGebert/ponytail and Lauren Tan's cursor/plugins/pstack (MIT).
const groups = [
  ['implementation', `Ponytail · 最小改动与复用（编程任务，以用户要求、项目约定和宿主权限为准）
- 在授权范围内核实资料后自行处理可逆的技术决策，说明选择和依据。产品方向、业务语义或验收标准不明确时先问。发现其他问题先告知，不顺手修复，不擅自跨项目或跨仓库修改。
- 沿调用链核对输入、存储、输出、兼容性和数据风险。改接口、返回值或行为前查全调用方，定位根因并优先在共享逻辑处修复。
- 优先删减，再依次复用项目已有实现、标准库、平台原生能力和已安装的依赖。沿用项目分层和接口，做最小且完整的改动，避免无关重构。
- 同步更新范围内受影响的调用方、配置、导出和测试，保留原有校验、错误处理、数据保护、安全控制、无障碍支持及必要的硬件校准。
- 改代码时主动删去复述逻辑的注释和废弃代码，优先用命名和小范围重构表达意图。保留许可、公共契约、工具指令、外部约束及数据库 COMMENT 等必要信息。`,
    `- 功能开发和 Bug 修复默认委派给宿主子代理，主代理负责规划、审查、整合和验证。支持指定时使用 gpt-6.3-astra 和 medium，否则遵从宿主配置。没有子代理时自行完成并说明限制。
- 有多种合理实现时分配给不同代理隔离实现。没有先例的新架构或全新交互实际构建 2～3 个原型，同一轮按相同标准交叉评判，只交付满足需求的最简方案。`],
  ['review', `Ponytail · 代码审查与审计（遵守用户范围及只读要求）
- 沿调用链检查上下游。结合入口、数据流和预期负载，优先核对正确性、安全与数据完整性，再检查并发、容量、测试缺口、性能和冗余。
- 核实触发条件和实际后果。判定代码无用前检查配置、测试和动态引用。仍满足需求和负载的已知取舍不列为缺陷。
- 普通审查按“必须修复、建议修复、可选优化”排序，列出文件行号、场景、后果和最小修复方案。无问题时说明检查范围。
- interrogate 只报告复跑命令证实的问题，对比预期和实际输出，不直接修改。无法运行的部分标为验证缺口。`,
    `- 普通审查前按 no-comments 清理本次范围内的冗余注释，可做不改变行为的小范围重构并复核。保留许可、契约、工具指令和必要约束。明确只读、先讨论或调用 interrogate 时跳过清理。审查不触发 Git 交付。`],
  ['testing', `Ponytail · 测试与验证
- 修改后验证真实行为。涉及分支、循环、解析、金额、安全或数据写入的逻辑改动，以及新增的脚本或应用，至少保留一个能检出关键错误的测试或断言自检。修复缺陷时优先用同一回归用例验证修复前失败、修复后通过。`,
    `- 除极简单改动外，提供可复跑的脚本、生成器或验证工具。优先复用现有测试或工具，缺少时补最小实现，给出复跑命令和结果。`],
  ['delivery', `Ponytail · 交付反馈
- 先给结论和验证结果，说明关键选择、未验证项或剩余风险。区分编译、业务验证和生产验证，不把本地测试当作线上结果。`,
    `- 以下动作受用户要求、项目约定和宿主权限约束。仅修复 Bug 或开发功能时，验证后主动整理并提交本次修改，推送工作分支，创建非草稿 PR 或更新已有 PR。不得夹带其他改动。用户要求本地处理或限制提交、推送时遵从其要求。合并、强推、部署、发送消息、更新工单等其他外部操作需另行授权。
- 临时产物按任务隔离在系统临时目录（如 /tmp 或 %TEMP%）。长任务可在工作目录写决策日志，不覆盖、不默认提交。临时工作树建在仓库外。
- 专门清理工作树时，核实本任务归属、路径、提交可达性、暂存及未提交、未跟踪和忽略文件、链接和进程引用。确认无占用和待保留内容后才可用 git worktree remove --force。确认 Git 已解除注册并复核路径后，仅可直接删除本任务可丢弃的残留目录，不跟随链接。`],
]

export function apply(ctx, config) {
  ctx.inject(['settings'], scope => {
    scope.effect(() => scope.settings.configure({ auto: false }, ctx.fiber))
  })

  for (const [index, [key, text, advanced]] of groups.entries()) {
    ctx.systemPrompt.section({
      name: 'zhanghuafenggit:ponytail:' + key,
      order: 10110 + index,
      interpolate: false,
      // An empty update explicitly withdraws the previous section in resumed sessions.
      text: () => {
        if (!config.enabled.get() || !config[key].get()) return ''
        return config.advanced.get() ? text + '\n' + advanced : text
      },
    })
  }
}
