# 漫遊 Roamwise

以繁體中文呈現的自由行規劃網站。此版本保留 Firebase Google 登入，AI 互動改為京都固定示範資料，不會呼叫 Gemini 或消耗 Firebase AI Logic 配額。

## 開啟

用 VS Code Live Server 開啟專案根目錄的 `index.html`，或使用任一靜態 HTTP server。ES modules 需透過 HTTP 開啟，不建議直接以 `file://` 開啟。

## 示範流程

1. 使用 Google 登入，或選擇免登入示範。
2. 建立京都行程，設定天數、交通方式與節奏。
3. 在旅遊靈感對話中查看四個固定京都景點，勾選想去的地點。
4. 產生示範排程，回到主頁查看簡易行程表。

行程資料保存在瀏覽器 `localStorage`。景點與排程皆為固定示範內容，非即時資訊。

## 模組

- `index.html`、`styles.css`：介面骨架與 RWD 樣式。
- `src/main.js`：登入、示範流程、景點選擇及行程表呈現。
- `src/services.js`：本機行程資料存取與資料驗證。
- `src/firebase-services.js`：Firebase Authentication；此版本不初始化 Firebase AI Logic。

## Firebase

`src/firebase-config.js` 需包含已註冊的 Firebase Web app 設定，Google 登入需在 Firebase Authentication 啟用 Google provider，並允許目前網站網域。Firebase AI Logic 與 Gemini 請求已從此示範版本停用。

## 測試

```sh
node --test
```
