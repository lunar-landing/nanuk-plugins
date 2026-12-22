#!/usr/bin/env bash
# 插件上架流水线核心：对齐 nanuk validate_manifest 关键规则逐插件校验，
# 通过后打 zip 发 Release（tag: <id>-v<version>，重跑同版本=替换资产），最后重生成 index.json。
set -euo pipefail

REPO="lunar-landing/nanuk-plugins"
mkdir -p dist
: > /tmp/entries.ndjson

for mf in plugins/*/plugin.json; do
  [ -f "$mf" ] || continue
  dir=$(dirname "$mf")
  id=$(jq -r '.id // ""' "$mf")
  name=$(jq -r '.name // ""' "$mf")
  ver=$(jq -r '.version // ""' "$mf")
  desc=$(jq -r '.description // ""' "$mf")
  author=$(jq -r '.author // ""' "$mf")

  # ── 校验（与 nanuk validate_manifest 同口径）──
  [ -n "$id" ] || { echo "::error::${mf}: 缺 id"; exit 1; }
  echo "$id" | grep -Eq '^[a-z0-9-]+$' || { echo "::error::${mf}: id 只允许小写字母/数字/连字符"; exit 1; }
  [ -n "$name" ] || { echo "::error::${mf}: 缺 name"; exit 1; }
  [ -n "$ver" ] || { echo "::error::${mf}: 缺 version"; exit 1; }
  jq -e '(.mcp != null) or (.ui != null)' "$mf" >/dev/null \
    || { echo "::error::${mf}: 需要 mcp（工具型）或 ui（界面型）声明至少一项"; exit 1; }
  jq -re 'if .ui then (.ui.entry | test("^(?!/)(?!.*(^|/)\\.\\.(/|$)).+") ) else true end' "$mf" >/dev/null \
    || { echo "::error::${mf}: ui.entry 必须是目录内相对路径（禁止绝对路径与 ..）"; exit 1; }
  if jq -e '.mcp != null' "$mf" >/dev/null; then
    tr=$(jq -r '.mcp.transport // ""' "$mf")
    case "$tr" in
      streamable-http|http-sse) [ -n "$(jq -r '.mcp.url // ""' "$mf")" ] || { echo "::error::${mf}: mcp.url 必填"; exit 1; } ;;
      stdio) [ -n "$(jq -r '.mcp.command // ""' "$mf")" ] || { echo "::error::${mf}: mcp.command 必填"; exit 1; } ;;
      *) echo "::error::${mf}: 不支持的 mcp.transport：$tr"; exit 1 ;;
    esac
  fi

  # ── 打 zip（目录名 = 插件 id，与解压落位规范一致）──
  zip_name="${id}-${ver}.zip"
  (cd "$dir" && zip -qr "$OLDPWD/dist/${zip_name}" .)
  echo "[pack] ${zip_name}"

  # ── 单一固定 Release 当货架文件柜（tag: market）：Releases 页只有一条，所有插件版本共存其资产列表 ──
  tag="market"
  if gh release view "$tag" -R "$REPO" >/dev/null 2>&1; then
    gh release upload "$tag" "dist/${zip_name}" -R "$REPO" --clobber
  else
    gh release create "$tag" "dist/${zip_name}" -R "$REPO" --target "$GITHUB_SHA" \
      --title "插件货架 · 全部安装包" --notes "所有插件所有版本的 zip 安装包自动汇聚于此（CI 维护）。"
  fi

  url="https://github.com/${REPO}/releases/download/market/${zip_name}"

  # 类型面：mcp=工具型(tool)，ui=界面型(view)，可并存
  types=""
  if jq -e '.mcp != null' "$mf" >/dev/null; then types="tool"; fi
  if jq -e '.ui != null' "$mf" >/dev/null; then types="${types:+$types,}view"; fi
  types_json=$(jq -nc --arg t "$types" '$t | split(",")')

  # 下载量：market Release 里同名资产的自带计数（CI 时点快照，市场页再拉 releases API 实时刷新）
  downloads=$(gh api "repos/${REPO}/releases/tags/market" --jq ".assets[] | select(.name == \"${zip_name}\") | .download_count" 2>/dev/null || echo 0)

  jq -n --arg id "$id" --arg name "$name" --arg ver "$ver" --arg desc "$desc" --arg author "$author" --arg url "$url" --argjson types "$types_json" --argjson dl "${downloads:-0}" \
    '{id:$id, name:$name, version:$ver, description:$desc, author:$author, downloadUrl:$url, types:$types, downloads:$dl}' >> /tmp/entries.ndjson
done

# ── 重生成 index.json（市场页与插件中心的数据源）──
jq -s '{updatedAt: $t, plugins: .}' --arg t "$(date -u +%FT%TZ)" /tmp/entries.ndjson > index.json
cat index.json
