import z from '@deepseek-ai/schemastery'

export const inject = ['systemPrompt']

export const Config = z.object({
  enabled: z.boolean().default(true).volatile(),
  implementation: z.boolean().default(true).volatile(),
  review: z.boolean().default(true).volatile(),
  testing: z.boolean().default(true).volatile(),
  delivery: z.boolean().default(true).volatile(),
})

// Adapted from https://github.com/DietrichGebert/ponytail (MIT). Each group can be withdrawn independently.
const groups = [
  ['implementation', `Ponytail · 最小改动与复用（编程任务默认规范，以用户要求和项目约定为准）
- 修改前，沿调用链核对输入、存储和输出，检查兼容性及数据丢失、泄露风险。修复缺陷或更改接口签名、返回值或行为前，查全调用方。根因在共享逻辑中时，优先在该处统一修复。
- 先判断能否通过删减解决。依次考虑项目已有实现、标准库、平台原生能力、已安装的依赖，选第一个能完整满足需求的方案。都不适用时再写必要代码，不为几行简单逻辑引入新依赖。
- 沿用项目分层、接口和数据类型，避免多余的包装、类型转换、开关和配置。一行能写清就用一行，不为压缩行数牺牲可读性或遗漏边界情况。
- 在授权范围内同步更新受影响的调用方、导出、配置、测试和测试数据。移动、合并或精简代码时保留原有校验和错误处理，不得削弱信任边界校验、防止数据丢失的措施、安全控制、无障碍支持或必要的硬件校准。
- 注释简述代码本身看不出的原因。临时方案存在已知限制时，在相关代码旁注明 \`shortcut: <限制>，<何时需要改进>\`。`],
  ['review', `Ponytail · 代码审查与审计（编程任务默认规范，以用户要求和项目约定为准）
- 审查变更时，从改动处追到上游调用方和下游实现，检查未改动的代码是否仍能正常工作。审计时先梳理入口、数据流和预期负载，优先检查高风险路径。依次核查正确性、安全与数据完整性、预期负载下的并发与容量、测试缺口、性能和冗余。
- 报告问题前核实触发条件和实际后果。判定代码无用前检查配置、测试和动态引用。已标注的取舍仍满足当前需求和预期负载时，不列为缺陷。
- 按“必须修复、建议修复、可选优化”排序并编号。每项标明文件和行号，说明触发场景、当前行为、影响和最小修复方案。明确优先处理项，未发现问题时说明已检查范围。`],
  ['testing', `Ponytail · 测试与验证（编程任务默认规范，以用户要求和项目约定为准）
- 涉及分支、循环、解析、金额、安全或数据写入的逻辑改动，以及新增的脚本或应用，至少保留一个能检出关键错误的测试或断言自检。修复缺陷时优先用同一回归用例验证修复前失败、修复后通过。`],
  ['delivery', `Ponytail · 交付反馈（编程任务默认规范，以用户要求和项目约定为准）
- 交付时先说结论和验证结果。如有刻意省略的内容、未验证项或剩余风险，在末尾用一两句话说明。`],
]

export function apply(ctx, config) {
  ctx.inject(['settings'], scope => {
    scope.effect(() => scope.settings.configure({ auto: false }, ctx.fiber))
  })

  for (const [index, [key, text]] of groups.entries()) {
    ctx.systemPrompt.section({
      name: 'zhanghuafenggit:ponytail:' + key,
      order: 10110 + index,
      interpolate: false,
      // An empty update explicitly withdraws the previous section in resumed sessions.
      text: () => config.enabled.get() && config[key].get() ? text : '',
    })
  }
}
