# PACE BAND (paceband.akirunner.com)

目標タイム／ペースから、通過タイム入りのペースバンドを作るサイト。3Dプリント用の 2色 3MF と、紙に印刷する版（A4・実寸）。

- ビルドなしの静的サイト（Cloudflare Pages：ビルドコマンドなし、出力ディレクトリ `/`）
- 3MF は `scad/pace_band.scad` をブラウザ内の OpenSCAD（WebAssembly）で動かして作る。`worker.js` で `part=web_body / web_text / web_clip` を別々に書き出し、`lib/build3mf.js` で 2色の 3MF にまとめる（Bambu Studio / Orca 用に文字＝フィラメント2）
- `scad/pace_band.scad` は MakerWorld 版と同じもの（Web 用の part を3つ足しただけ）。Drive の本体を直したら、ここにもコピーする
- 言語：`lib/i18n.js`（ja / en）。ブラウザの言語で自動、選んだものは localStorage に保存
- 広告：`app.js` の `ADSENSE`（client と2つの slot）を入れると出る。空なら出ない。`?ads=demo` で枠の位置だけ見られる
- 通過タイムの計算は `lib/race.js`（.scad と同じく秒は切り捨て）

## 使っているもの
- OpenSCAD 2025.07.18（GPL-2.0-or-later）WebAssembly 版：npm `openscad-wasm` 0.0.4。`vendor/openscad.js` は .wasm を別ファイル（`vendor/openscad.wasm`）に分けて、読み込みを1回にしただけの変更。ソース：https://github.com/openscad/openscad
- fflate（MIT）、Inter・Manrope（SIL OFL）

## ローカルで動かす
```
python3 -m http.server 8765   # → http://localhost:8765/?ads=demo
```

## 更新するとき

`?v=1.0.5` を index.html・app.js・worker.js でまとめて上げる（ブラウザに古い CSS/JS が残らないように）。

```
grep -rl "?v=1.0.5" index.html app.js worker.js | xargs sed -i "" "s/?v=1.0.5/?v=1.0.6/g"
```

## 広告・アクセス解析

- AdSense：`ca-pub-2476309358811533`。読み込みタグは index.html / privacy.html の `<head>`、広告枠の番号は app.js の `ADSENSE`
- GA4：測定 ID `G-NYNHK4NMHD`。タグは index.html / privacy.html の `<head>`
  - 本番（`paceband.akirunner.com`）で開いたときだけ送る。pages.dev やプレビューでは、専用・「akirunner 全体」（`G-5G31K75RD3`）のどちらにも送らない
- イベント：`make_3mf`・`3mf_ready`・`download_3mf`・`print_paper`・`lang_switch`（入力した内容は送らない）
