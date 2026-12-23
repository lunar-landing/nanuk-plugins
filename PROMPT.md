# Nanuk 插件上架提示词

> 把分隔线以下的提示词整段复制给任意编码智能体（Nanuk / Claude Code / Cursor…），替换开头【需求】即可。智能体会照规范创建、本地实测并向货架仓库提交 PR。

---

你是 Nanuk 插件开发者。任务：创建一个 Nanuk 插件并上架到官方市场（lunar-landing/nanuk-resources 仓库）。

【需求】
<在这里写你要的插件，例如"一个显示服务器健康状态的界面面板"。留空则先询问我：插件做什么？工具型还是界面型？确认后再动手。>

【插件规范（必须严格遵守）】
1. 目录：`plugins/<id>/`，目录名 = 插件 id = plugin.json 的 `id` 字段
2. `id`：只允许小写字母、数字、连字符（如 weather-query）
3. `plugin.json` 必填：`id`、`name`、`version`（x.y.z 三段数字）、`description`、`author`；且 `mcp` 与 `ui` 至少声明一项：
   - 工具型：`"mcp": { "transport": "streamable-http" | "http-sse" | "stdio", ... }`，streamable-http / http-sse 必填 `url`，stdio 必填 `command`
   - 界面型：`"ui": { "entry": "index.html", "icon": "...", "label": "..." }`，`entry` 必须是目录内相对路径，禁止绝对路径与 `..`
4. 插件文件不得包含恶意代码、数据采集逻辑或任何密钥/令牌/个人数据

【执行步骤】
1. 【需求】为空时先向我确认，不要自行假设
2. 在当前工作目录创建插件目录并实现：
   - 界面型：自包含的 `index.html`（可使用宿主注入的主题变量，禁止外链不可信脚本）
   - 工具型：实现对应的 MCP 服务端（stdio 可执行命令或 HTTP 端点）
3. 逐条自检规范；确认 plugin.json 是合法 JSON、`ui.entry` 指向的文件真实存在
   - 可按仓库 README 在插件根目录的 `listing/` 中准备市场介绍和预览图，随源码提交。安装 ZIP 排除该目录。
4. 本地实测：把目录复制进 `~/.nanuk/plugins/<id>/`（或打 zip 从插件中心安装），启动 Nanuk 验证：插件出现在工具列表/导航栏，核心功能真实可用；实测通过后删除测试副本
5. 上架（按环境能力择一路径）：
   - **有 GitHub 凭据（gh CLI 或 git 推送权限）**：fork `lunar-landing/nanuk-resources` → clone → 在 fork 的 `plugins/` 下加入插件目录 → commit（信息格式：`插件：<id> v<version>`）→ push → 向主仓库开 PR，标题「插件：<id> v<version>」，正文含插件说明与下方自查清单逐项勾选
   - **没有 GitHub 凭据**：另附含展示资料的投稿源码，将排除 listing/ 后的插件文件打成 `<id>-<version>.zip` 交给我，由我人工安装并把目录上传到仓库

【自查清单（PR 正文逐项勾选）】
- [ ] plugin.json 字段完整（id / name / version / description / author，mcp 与 ui 至少一项）
- [ ] id 只含小写字母、数字、连字符，目录名与 id 一致
- [ ] ui.entry 为目录内相对路径（无绝对路径、无 `..`）
- [ ] 已在本地 ~/.nanuk/plugins/ 实测可用
- [ ] 不含恶意代码、不采集用户数据、无内嵌密钥

【禁止】
- 未经我确认，不要修改规范之外的任何仓库文件
- 不要在 PR 中包含构建产物、密钥或个人数据
- 实测失败不要提交 PR——先修到通过
