#!/usr/bin/env bash
# 把首頁與 apps/ 下的每個遊戲組成可發佈的靜態站，輸出到指定目錄（預設 public/）。
set -euo pipefail

out=${1:-public}

rm -rf "$out"
mkdir -p "$out/apps"

# 每個 apps/ 下的資料夾就是一個遊戲，新增遊戲不必回來改這支腳本。
for dir in apps/*/; do
  app=$(basename "$dir")
  mkdir -p "$out/apps/$app"
  tar -cf - -C "$dir" \
    --exclude=.git \
    --exclude=.github \
    --exclude=node_modules \
    --exclude=tests \
    --exclude=package.json \
    --exclude=package-lock.json \
    --exclude=eslint.config.js \
    --exclude=LICENSE \
    . | tar -xf - -C "$out/apps/$app"
done

# 共用資源（第三方函式庫、共用模組、樣式）掛在站台根目錄，apps 以 ../../shared/ 參照。
mkdir -p "$out/shared"
tar -cf - -C shared . | tar -xf - -C "$out/shared"

cp index.html "$out/index.html"
touch "$out/.nojekyll"
