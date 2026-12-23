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
    listing/           # 投稿人提供的市场展示资料（可选）
      listing.json
      day.webp
      night.webp
pets/
  diandian/
    pet.json
    idle.webp          # 其他动作文件略
    listing/
      listing.json
index.json             # CI 自动生成，勿手改
```

## 版本升级

改插件目录里的 `plugin.json` 的 `version` 后再提 PR 即可，CI 会按新版本号发新 Release。

## 市场展示资料

投稿人可在 `plugins/<id>/listing/` 或 `pets/<id>/listing/` 中添加 `listing.json` 和展示图片，随资源一起提交 PR。参考 [Hello 面板](plugins/hello-view/listing/) 和 [点点猫](pets/diandian/listing/)。CI 会排除资源根目录下的 `listing/`，手动打包也请排除该目录。仅更新介绍或截图无需提高安装包版本。合并后 CI 自动更新索引。

- description 为列表简介，title 和 paragraphs（字符串数组）用于详情说明，usage 为安装后的操作。内容均为纯文本。
- 插件可用 preview 和 nightPreview 指向同目录日间、夜间图片，caption 说明预览内容。示意图请标注示例数据。文件名用小写字母、数字和连字符，扩展名 png、webp 或 jpg，单张不超过 5 MiB。
- 宠物预览和动作继续由 pet.json 定义。没有 listing.json 时沿用安装包说明。
