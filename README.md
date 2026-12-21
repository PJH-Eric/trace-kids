# 描描寫字本（Trace & Write）

給幼兒園小朋友的引導式寫字小遊戲。跟著綠色起點和箭頭，一筆一筆描寫：

| 分類 | 內容 | 題數 |
| --- | --- | --- |
| 注音符號 | ㄅ～ㄦ | 37 |
| 國字注音 | 小一國語常見字：爸 ㄅㄚˋ、花 ㄏㄨㄚ、九 ㄐㄧㄡˇ、左 ㄗㄨㄛˇ…（同一版面依序寫注音與聲調） | 88 |
| 數字 | 0～9 | 10 |
| 英文字母 | Aa～Zz（大寫寫完接小寫，四線格） | 26 |
| 簡單國字 | 一～十、人、山、水、左、右、竹、雨…（小一常見字） | 56 |
| 英文單字 | apple、bear、duck、chair、pear、train…（附自繪配圖，在四線格寫完整個字） | 52 |

純單機、零後端。教材與注音錄音隨網站提供，可在本機執行。

正式入口為 https://pjh-eric.github.io/trace-kids/，推送 `main` 會自動建置並部署 GitHub Pages。Vercel 入口 https://trace-kids.vercel.app/ 也會同步從 `main` 部署。兩個網站使用相同教材與 SEO 設定，GitHub Pages 為 canonical 網址，共用 GA4 統計在此正式入口啟用。

## 玩法

- 一次只亮一筆：綠色圓點是起點、箭頭是方向，淡黃色是要寫的範圍；開啟「提示動畫」時會有一隻小手沿著筆畫示範方向，示範時也由小手帶著寫。
- 判定寬鬆：大致沿著寫就算過。寫反方向、太短或偏太多時，那一筆會清掉並提示原因。
- 同一筆連錯 3 次會自動示範，之後放寬判定範圍；隨時可按「示範」或「重寫」。
- 寫完一題得到星星（沒寫錯 3 顆、錯 1～3 次 2 顆、其他 1 顆），第一次完成會得到貼紙，收在「貼紙簿」。
- 完成題目後可透過系列遊戲的共用結算分享元件預覽、分享或下載 PNG 佳績圖片。首頁提供回遊戲大廳與贊助入口。
- 六種題型的「唸給我聽」都有內附音檔。國字注音唸出題目所標注的完整字音，英文字母唸字母名稱，數字在英文介面唸英文，其餘介面唸國語。用本機伺服器開啟時，這些音檔可離線播放。國字與英文也保留瀏覽器朗讀作為播放失敗時的備援。

## 本機執行

需要 Node.js 20 以上（沒有任何執行期依賴）。

```bash
npm start            # http://localhost:5180/
```

Windows 可直接雙擊 `啟動遊戲.bat`。

## 測試與檢查

```bash
npm install          # 只安裝檢查用的 Playwright（開發依賴）
npm test             # 判定規則、內容完整性、三語字典
npm run check:flow   # 用滑鼠實際描寫的整合流程檢查
npm run check:rwd    # 各尺寸 × 直橫向 × 三語系截圖與版面檢查，輸出到 screenshots/
npm run glyph:sheet  # 筆畫校正圖（筆畫疊在標楷體上，供人工比對）
```

## 多語系

介面支援繁中（預設）、简中、English，右上角地球按鈕切換，沿用遊戲大廳共用語言偏好 `game-island-lang`；網址可帶 `?lang=zh-Hant|zh-Hans|en`，返回大廳時會傳遞目前語系。

繁中字典（`public/js/i18n.js`）是唯一中文原稿，簡中由 OpenCC 轉出，請勿手改 `locales-hans.js`：

```bash
pip install opencc-python-reimplemented
npm run gen:hans
```

## 資料保存

設定與進度只存在這個瀏覽器的 localStorage（key 前綴 `traceKids.v1.`）。清除網站資料會遺失進度；設定裡的「清除進度與貼紙」只清進度，「恢復預設設定」不影響進度。儲存被封鎖（例如部分無痕模式）時仍可遊玩，只是不會保存。

## 專案結構

```
public/            靜態網站（可直接部署到任何靜態主機，例如 Netlify）
  js/path.js       路徑解析與取樣
  js/glyphs.js     每個字的筆順中心線（0～100 格子座標）
                   注音的筆畫數、筆順與起筆方向參照教育部《國字標準字體筆順學習網》，線條為自行繪製
  js/content.js    分類與題目（id 一經發佈不改）
  js/trace.js      判定與練習流程（純邏輯，Node 測試共用）
  js/writer.js     描寫畫布
  js/app.js        畫面流程
server.js          本機預覽用的零依賴靜態伺服器
scripts/           檢查與工具腳本
tests/             單元測試
```

## 部署

`public/` 是完整的靜態網站，不需要建置與環境變數。正式網址：https://trace-kids-writing.netlify.app

Netlify 站台連動 GitHub repository 的 `main` 分支，push 後會依 `netlify.toml` 自動把 `public/` 發佈上線；開 PR 時會產生預覽網址。

手動部署（不經 GitHub）：`netlify deploy --dir public --prod --site-name trace-kids-writing`

## 素材

圖示與配圖為本專案自繪，操作音效為即時合成。字形顯示優先使用系統的標楷體，沒有時退回其他楷體或襯線字。

注音符號錄音來自教育部《國語注音符號手冊》。國字、國字注音與國語數字使用 Audio-CMN 真人錄音，單獨的「了」讀作ㄌㄧㄠˇ。英文字母、英文單字與英文數字使用 Kokoro 預先合成的美式發音。各來源與授權見[音檔授權資訊](public/audio/NOTICE.txt)。
