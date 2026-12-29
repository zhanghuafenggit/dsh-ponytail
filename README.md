# Ponytail 开发规范 · DeepSeek Harness

为 DeepSeek Harness（DSH）的编程会话自动加入四组中文开发规范。总开关和四个分项默认开启，关闭总开关会保留分项选择。设置页支持中文和英文。

**规则来源**　[DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail)，原作者 [DietrichGebert](https://github.com/DietrichGebert)，采用 MIT 许可。本仓库是 [zhanghuafenggit](https://github.com/zhanghuafenggit) 独立开发的 DSH 适配版。中文规则根据上游的 [AGENTS.md](https://github.com/DietrichGebert/ponytail/blob/c01848810e995f356b91dfcf5d1d24fa8c5dda67/AGENTS.md)、[开发指引](https://github.com/DietrichGebert/ponytail/blob/c01848810e995f356b91dfcf5d1d24fa8c5dda67/skills/ponytail/SKILL.md)、[审查](https://github.com/DietrichGebert/ponytail/blob/c01848810e995f356b91dfcf5d1d24fa8c5dda67/skills/ponytail-review/SKILL.md)和[审计](https://github.com/DietrichGebert/ponytail/blob/c01848810e995f356b91dfcf5d1d24fa8c5dda67/skills/ponytail-audit/SKILL.md) 整理。[查看本插件实际注入的文字](lib/index.js) · [版权及许可](LICENSE)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/settings-dark.png">
  <img src="docs/settings.png" alt="Ponytail 插件设置面板，包含总开关、四组规则和保存按钮" width="652">
</picture>

*实际设置组件在独立测试环境中的预览。深色示例仅开启审查与交付两项。*

## 安装

从 [GitHub Release](https://github.com/zhanghuafenggit/dsh-ponytail/releases/tag/v1.0.0) 下载 [dsh-ponytail-1.0.0.tgz](https://github.com/zhanghuafenggit/dsh-ponytail/releases/download/v1.0.0/dsh-ponytail-1.0.0.tgz)，可用同页的 `.sha256` 文件校验。使用 DSH 的插件管理器安装本地包，或在匹配版本的 DSH CLI 中通过安装包链接添加到目标配置。

```sh
dsh plugin --profile desktop add https://github.com/zhanghuafenggit/dsh-ponytail/releases/download/v1.0.0/dsh-ponytail-1.0.0.tgz
```

使用其他配置时，将 `desktop` 改为对应的 profile 名。若 DSH 提示需要重启，先等当前任务完成再重启。包名为 `@zhanghuafenggit/dsh-ponytail`。安装包已经包含运行所需的插件代码，无需构建。

## 使用

在 DSH 桌面版中打开 **插件 → 我的 → 内置 → Ponytail 开发规范**，调整开关后点击 **保存**。已安装列表的插件详情页也提供同一设置面板。设置影响当前 profile 下使用常规系统提示词的会话，在下一次组装提示词时生效。

| 分项 | 主要约定 |
| --- | --- |
| 最小改动与复用 | 追踪调用链，优先删减或复用，保留校验与错误处理。 |
| 代码审查与审计 | 检查改动以外的上下游，按触发条件和实际影响列出问题及修复方案。 |
| 测试与验证 | 关键逻辑保留针对性测试，缺陷修复尽量验证同一用例从失败到通过。 |
| 交付反馈 | 先给结论和验证结果，再说明未验证项及剩余风险。 |

只想暂时停用时，请在面板内关闭 **Ponytail 开发规范** 并保存。插件会向已收到该规范的会话撤回相应指令，原有历史仍然保留。重新打开会恢复之前的分项选择。已发送的请求不受影响，使用独占完整提示词的预设可能不会加入这些段落。

## 工作方式与隐私

- 通过 DSH 的 [`ctx.systemPrompt.section()`](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-rc.1/packages/core/system-prompt/README.zh.md) 注册四个独立段落。未变化的段落沿用已有上下文，关闭的段落返回空文本。DSH 在上下文压缩后可重建有效段落。
- 规则随插件发布，无需联网读取上游。插件不读写项目文件、全局 `AGENTS.md`、历史对话或凭据，不自行发起模型请求。启用的规则作为系统提示词的一部分，由 DSH 随对话发送给当前模型。
- 仅提供开发指引，不会自动执行代码审查、测试、提交或发布。若项目文件或其他插件已提供相同要求，请按需关闭重复的分项。

## 开发与验证

使用 Node.js 24 运行以下命令。

```sh
npm ci --ignore-scripts
npm test
npm pack --ignore-scripts
```

测试覆盖 32 种开关组合、撤回与恢复、保存冲突和只读状态。已使用 DSH `0.4.0-rc.1` 的 Cordis 和系统提示词组件进行隔离验证，并在 Windows 桌面端确认设置页和来源链接正常显示。允许安装的版本范围见 [package.json](package.json)，其他版本未逐一实机验证。
