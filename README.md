# 漫遊 Roamwise

以繁體中文呈現的智慧旅遊行程管理前端展示版，採原生 HTML、CSS 與 JavaScript ES modules，不需安裝前端套件。

## 開啟

可用 VS Code Live Server 開啟專案根目錄的 `index.html`，或從根目錄啟動任一靜態 HTTP server。ES modules 需透過 HTTP 開啟，不建議直接以 `file://` 開啟。

## 核心操作

1. 使用 Firebase Authentication 以 Google 登入。
2. 從行程庫建立行程，輸入目的地、1–30 天與交通方式。
3. 輸入偏好探索景點，選取候選後產生每日初版排程。
4. 在編輯頁切換日期、調整時間、拖曳或用上／下移排序、增刪景點，查看三種交通方式與預算。
5. 按「保存行程」先保存本機資料，再執行 AI 健檢。

## 模組

- `index.html`、`styles.css`：介面骨架與 RWD 樣式。
- `src/main.js`：畫面呈現、互動流程與表單驗證。
- `src/services.js`：登入、行程資料存取、AI 與路線服務介面及模擬實作。
- `src/data.js`：展示用候選景點與初始行程。
- `tests/core.test.js`：資料驗證、模擬服務與本機 CRUD 測試。

## Firebase 設定

網站使用既有 Firebase 專案 `2026-10-30` 的 Web app（GitHub Pages 網址對應的 app），透過 Firebase Authentication 執行 Google 登入，並用 Firebase AI Logic 的 Gemini 產生旅遊對話與規劃內容。行程仍儲存在瀏覽器的 `localStorage`。

Firebase Console 已啟用 Google 登入、加入正式網域、註冊 Fraud Defense，且 AI Logic 已強制執行 App Check。前端設定：

1. `src/firebase-config.js` 已填入此 Web app 的 Firebase 公開設定。
2. 複製註冊此 Web app 時使用的 reCAPTCHA Enterprise **Key ID / Site key**，填入 `recaptchaEnterpriseSiteKey`。可在 Google Cloud Console 的 **Security > reCAPTCHA Enterprise > Keys** 找到。不可使用 secret key。
3. App Check 必須在取得 Firebase Auth 與 AI Logic 服務前初始化；程式會啟用 token 自動更新。

沒有 site key 時，Google 登入仍可使用，AI 對話會停用。雲端行程儲存、Routes API 與即時價格查詢尚未實作。

Firebase Web 設定中的 API key 是前端識別設定，不是伺服器密碼；請使用 Firebase Authentication 與產品安全規則保護資料。AI 使用 Firebase AI Logic Web SDK 13.4.0 和 `gemini-3.8-flash`。

## 測試

```sh
node --test
```

