# Nanuk Resources · 资源市场

宠物包放在 pets/ 下，见 [制作与投稿规范](PETS.md)。插件和宠物共享 index.json 和 market Release，授权以各资源包为准。

本地运行 npm install --no-save --ignore-scripts fflate@0.8.2，然后运行 node .github/scripts/build.cjs 生成 ZIP 和索引。发布同版本的内容不可变，改动后请升级版本。

## 插件

Nanuk 官方插件市场数据源。**仓库即货架**：插件以目录形式进仓库，PR 审核 merge 即上架，CI 自动打包、发 Release、重生成 `index.json`——官网市场页与 Nanuk 插件中心共用这份 index。

## 如何上架你的插件

1. 准备插件目录：`<你的插件id>/` 内含 `plugin.json` 与插件文件（规范见 [插件开发文档](https://lunar-landing.github.io/nanuk/docs/plugin-dev.html)）
2. Fork 本仓库（或直接对本仓库提 PR），把目录放进 `plugins/` 下
3. 提交 PR，标题建议 `插件：<id> v<版本>`，说明里写清楚插件做什么
4. 维护者审核 merge 后，CI 自动完成：manifest 校验 → 打 zip → 发布 Release → 更新 [index.json](index.json)
5. 上架完成：官网市场页与 Nanuk 插件中心即可看到并一键安装

## 审核要点

- `plugin.json` 字段完整：`id`（小写字母/数字/连字符）、`name`、`version`，且 `mcp` / `ui` 至少声明一项
- `ui.entry` 必须是目录内相对路径（禁止绝对路径与 `..`）
- 不含恶意代码、不采集用户数据、不内嵌密钥
- 提交前请在本地装进 `~/.nanuk/plugins/` 实测可用

## 目录结构

```
plugins/
  hello-view/          # 目录名 = 插件 id
    plugin.json
    index.html
index.json             # CI 自动生成，勿手改
```

## 版本升级

改插件目录里的 `plugin.json` 的 `version` 后再提 PR 即可，CI 会按新版本号发新 Release。
