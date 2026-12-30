# Ponytail 开发规范 · DeepSeek Harness

为 DeepSeek Harness（DSH）的编程会话自动加入四组中文开发规范。总开关和四个分项默认开启，关闭总开关会保留分项选择。设置页支持中文和英文。

**v1.1.0 新增「高级工作流」，默认关闭。** 升级不会自动启用。开启后，模型可能在审查前改动代码、推送工作分支、创建非草稿 PR，或在专门清理时强制移除本任务的工作树。使用前请确认项目约定与工具权限。

## 规则来源

- [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail/tree/c01848810e995f356b91dfcf5d1d24fa8c5dda67) 提供最小改动、优先复用、沿调用链审查和回归验证的基础。
- [Lauren Tan（@poteto）的 pstack v0.15.51](https://github.com/cursor/plugins/tree/af458a9b16b38f5777f6961c27cd628910380dfa/pstack) 提供可逆决策、原型比较、分工、验证、注释清理和交付流程的参考。可查看 [poteto-mode](https://github.com/cursor/plugins/tree/af458a9b16b38f5777f6961c27cd628910380dfa/pstack/skills/poteto-mode)、[interrogate](https://github.com/cursor/plugins/tree/af458a9b16b38f5777f6961c27cd628910380dfa/pstack/skills/interrogate) 和 [no-comments](https://github.com/cursor/plugins/tree/af458a9b16b38f5777f6961c27cd628910380dfa/pstack/skills/no-comments)。
- [zhanghuafenggit](https://github.com/zhanghuafenggit) 独立整理中文指引并适配 DSH。分组开关、授权边界、模型偏好和清理条件由本插件定义。两套上游均采用 MIT 许可。参见[版权声明](LICENSE)和[实际提示词](lib/index.js)。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/settings-dark.png">
  <img src="docs/settings.png" alt="Ponytail 插件设置面板，包含总开关、四组规则、高级工作流和保存按钮" width="652">
</picture>

*实际设置组件在独立测试环境中的预览。浅色展示默认配置，深色展示高级工作流开启后的状态。*

## 安装

从 [GitHub Release](https://github.com/zhanghuafenggit/dsh-ponytail/releases/tag/v1.1.0) 下载 [dsh-ponytail-1.1.0.tgz](https://github.com/zhanghuafenggit/dsh-ponytail/releases/download/v1.1.0/dsh-ponytail-1.1.0.tgz)，可用同页的 `.sha256` 文件校验。使用 DSH 的插件管理器安装本地包，或在匹配版本的 DSH CLI 中通过安装包链接添加到目标配置。

```sh
dsh plugin --profile desktop add https://github.com/zhanghuafenggit/dsh-ponytail/releases/download/v1.1.0/dsh-ponytail-1.1.0.tgz
```

使用其他配置时，将 `desktop` 改为对应的 profile 名。若 DSH 提示需要重启，先等当前任务完成再重启。包名为 `@zhanghuafenggit/dsh-ponytail`。安装包已经包含运行所需的插件代码，无需构建。

## 使用

在 DSH 桌面版中打开 **插件 → 我的 → 内置 → Ponytail 开发规范**，调整开关后点击 **保存**。已安装列表的插件详情页也提供同一设置面板。设置影响当前 profile 下使用常规系统提示词的会话，在下一次组装提示词时生效。

「高级工作流」仅向已开启的分组追加指引。关闭任意分组时，该组的基础和高级指引一起撤回。

| 分项 | 基础指引 | 开启高级工作流后追加 |
| --- | --- | --- |
| 最小改动与复用 | 授权范围内自行处理可逆技术决策，产品问题先问。沿调用链复用稳定逻辑，清理冗余注释。 | 默认委派开发与修复，多种方案隔离实现并交叉评判。没有先例的新架构或全新交互比较 2～3 个原型。 |
| 代码审查与审计 | 普通审查按影响分级。要求 `interrogate` 时只报告复跑证实的问题。 | 普通审查前可清理注释、做局部等价重构。明确只读、仅讨论或 `interrogate` 时跳过清理。 |
| 测试与验证 | 为关键逻辑保留针对性测试，修复前后复跑同一用例。 | 复杂度超过极简单修改时，复用或补充可复跑工具，列出命令和结果。 |
| 交付反馈 | 说明结论、验证结果、未验证项和风险。 | 开发或修复验证后整理提交、推送工作分支并创建或更新非草稿 PR。隔离临时产物，专门清理工作树时先核验归属、文件与引用。 |

委派优先使用宿主可用的 `gpt-6.3-astra` 和 `medium`，不支持指定时遵从宿主配置。插件不修改模型配置，也不安装外部工具或 Cursor 插件。没有子代理时由主代理完成任务。

需要审查时保持原文件不变，可以明确要求「只读审查，不改文件」。只需本地开发时可以指定「仅本地修改，不提交、不推送」。合并、部署、发消息或更新工单仍需单独授权。

只想暂时停用时，请在面板内关闭 **Ponytail 开发规范** 并保存。插件会向已收到该规范的会话撤回相应指令，原有历史仍然保留。重新打开会恢复之前的分项选择。已发送的请求不受影响，使用独占完整提示词的预设可能不会加入这些段落。

## 工作方式与隐私

- 通过 DSH 的 [`ctx.systemPrompt.section()`](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-rc.1/packages/core/system-prompt/README.zh.md) 注册四个独立段落。未变化的段落沿用已有上下文，关闭的段落返回空文本。DSH 在上下文压缩后可重建有效段落。
- 规则随插件发布，无需联网读取上游。插件不读写项目文件、全局 `AGENTS.md`、历史对话或凭据，不自行发起模型请求。启用的规则作为系统提示词的一部分，由 DSH 随对话发送给当前模型。
- 插件只注入指引。模型可以据此调用宿主已开放的工具，实际文件和远程操作受用户授权、项目约定与宿主权限约束。若项目文件或其他插件已提供相同要求，请按需关闭重复的分项。

## 开发与验证

使用 Node.js 24 运行以下命令。

```sh
npm ci --ignore-scripts
npm test
npm pack --ignore-scripts
```

测试覆盖 64 种开关组合、旧配置升级、撤回与恢复、中英文来源链接、保存冲突和只读状态。支持的版本范围见 [package.json](package.json)，其他版本未逐一实机验证。
