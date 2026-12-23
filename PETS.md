# Nanuk Pet Pack v1

将目录放在 pets/<id>/ 下提交 PR。以 [点点猫](pets/diandian/pet.json) 为例，先用自己的素材和署名替换示例。桌面宠物设置支持导入 ZIP，导入后点击使用。切换到另一只宠物后才能卸载。

- 投稿时可把[市场展示资料](README.md#市场展示资料)放入 `pets/<id>/listing/` 一起提交。手动制作安装 ZIP 时请排除该目录。
- 清单 pet.json 使用 UTF-8。specVersion 为数字 1。id 与目录名相同，仅用小写字母、数字和连字符，1 到 64 字符。保留 bear、niumou 和 Windows 设备名。
- name、author、version 必填，版本为三段非负整数 x.y.z。市场要求 license 和 HTTPS source，使用 attribution 保留完整许可、原作者、作品来源和改动说明。只能提交有权再分发的素材。
- animations 必须将 idle、think、ans、done、fail、greet 映射到待机、思考、回答、完成、失败和招呼的 WebP 文件。可选 extras 为至多 32 个空闲动作，preview 默认用 idle。推荐透明动画 WebP，统一画布和落脚点。
- ZIP 根目录仅含清单和声明的 WebP，允许单层同名目录包装。文件主名遵循 id 规则。清单最多 64 KiB，压缩前后均不得超过 24 MiB。禁止脚本和外链资源。
- 本地安装会替换同 ID 包。发布更新需提高版本号。市场经 SHA-256 校验后安装到 ~/.nanuk/pets/<id>/，通过配置 pet.character 切换。内置北极熊负责回退。

## 社区素材

[Awesome Codex Pet](https://codexpet.top/) 中的 Diandian（LLLucasXU）和 Desk Otter（zihualiu1997）按各自 submission.json 的 MIT License 条目收录。原始精灵图拆分为 9 个循环动画并设置播放速度。详细来源、授权和改动见包内 pet.json。
