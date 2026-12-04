# 漫遊 Roamwise

以繁體中文呈現的智慧旅遊行程管理前端展示版，採原生 HTML、CSS 與 JavaScript ES modules，不需安裝前端套件。

## 開啟

可用 VS Code Live Server 開啟專案根目錄的 `index.html`，或從根目錄啟動任一靜態 HTTP server。ES modules 需透過 HTTP 開啟，不建議直接以 `file://` 開啟。

## 核心操作

1. 在登入頁使用模擬 Google 登入。
2. 從行程庫建立行程，輸入目的地、1–30 天與交通方式。
3. 輸入偏好探索景點，選取候選後產生每日初版排程。
4. 在編輯頁切換日期、調整時間、拖曳或用上／下移排序、增刪景點，查看三種交通方式與預算。
5. 按「保存行程」先保存本機資料，再執行一次模擬 AI 健檢。

## 模組

- `index.html`、`styles.css`：介面骨架與 RWD 樣式。
- `src/main.js`：畫面呈現、互動流程與表單驗證。
- `src/services.js`：登入、行程資料存取、AI 與路線服務介面及模擬實作。
- `src/data.js`：展示用候選景點與初始行程。
- `tests/core.test.js`：資料驗證、模擬服務與本機 CRUD 測試。

## 展示版限制

所有資料存在瀏覽器 `localStorage`，僅供目前瀏覽器展示，不是雲端個人資料庫。Google 登入、Firebase Authentication、Cloud Firestore、Firebase AI Logic、Google Routes API 與 App Check 尚未連接。畫面中的登入、AI 回覆、健檢、交通估時與部分價格都是示範資料；正式串接前需以供應商即時回傳且可驗證的資料取代。手動輸入價格必須提供 HTTPS 價格來源才能納入合計。

## 測試

```sh
node --test
```
