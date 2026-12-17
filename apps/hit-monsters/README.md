# 怪獸終結者 V2
### 遊戲玩法
玩家需要觀察並記住怪獸出現的順序，接著依照正確順序進行點擊，只要成功完成正確順序即可攻擊怪獸，隨著關卡推進，難度將逐步提升，考驗玩家的記憶。

### 字型
中文使用自架的 **Noto Sans TC** 400／700 子集（`css/fonts.css` → `fonts/*.woff2`），
只收錄目前介面與文案用到的字元，不連任何字型 CDN。若新增文案後出現缺字，請重新產生子集：

```bash
# 需要 fonttools 與 brotli；來源為 google/fonts 的 NotoSansTC[wght].ttf
python3 -m fontTools.varLib.instancer NotoSansTC-VF.ttf wght=400 --output=NotoSansTC-400.ttf
pyftsubset NotoSansTC-400.ttf --text-file=chars.txt --flavor=woff2 \
  --layout-features='*' --output-file=fonts/noto-sans-tc-400.woff2
```

`chars.txt` 放入所有 HTML／JS 文案中的字元；700 字重同理換成 `wght=700`。
