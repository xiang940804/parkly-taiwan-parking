# Parkly 安全設計

## 身分驗證

- 電子郵件／密碼由 Neon Managed Auth（Better Auth）處理。Parkly API 不接收、不記錄，也不儲存明文密碼。
- Better Auth 預設以 `scrypt` 加鹽雜湊密碼，登入時只做雜湊驗證，不可還原原始密碼。
- Google 與訪客模式由 Firebase Authentication 處理；Parkly 後端只接收短效 ID Token。
- Neon JWT 必須通過 EdDSA 簽章、精確 issuer、到期時間、簽發時間及 subject 驗證。
- Firebase ID Token 由 Firebase Admin SDK 驗證簽章、issuer、audience、期限及專案 ID。
- 受保護 API 使用 `Authorization: Bearer`，不依賴跨站 Cookie，因此不會把密碼或 session token寫入 Parkly 資料庫。

## 資料最小化

- `app_users` 只保存 Auth provider subject、顯示名稱及 Parkly 內部 UUID。
- Parkly 不重複保存 Auth provider 的 email 或密碼。
- 最近搜尋只保留 30 天，且每位使用者最多保留 20 筆。
- 收藏、常用地點、提醒、搜尋紀錄與回報均以已驗證的使用者 UUID 限制查詢範圍。

## 應用程式防護

- SQL 全部使用參數化查詢；動態資料表名稱有固定 allowlist。
- 前端所有外部資料在插入 HTML 前均經過 escaping。
- API JSON request body 上限 64 KB，並有每 instance 的滑動視窗限流。
- Firebase Hosting 設定 CSP、HSTS、禁止 iframe、Permissions Policy、`nosniff` 與嚴格 Referrer Policy。
- 正式 Secret 儲存在 Google Secret Manager；`.env*`、私鑰與本機 Neon 設定不進入 Git。
- 正式相依套件需通過 `npm audit --omit=dev`；部署前執行建置與 Python 語法檢查。

## 已知邊界

- 應用程式內限流是單一 Cloud Run instance 的輕量防護。若遭遇大量惡意流量，應在入口增加 Cloud Armor／API Gateway 等集中式限流。
- 訪客帳號是 Firebase 暫時身分；清除瀏覽器資料後可能無法取回。重要收藏應改用 Google 或電子郵件正式帳號。
- 登出會結束瀏覽器 session，但已簽發的短效 JWT 仍可能有效至到期；敏感操作若增加，應額外檢查 token revocation／近期驗證時間。

## 漏洞回報

請勿在公開 Issue 張貼 Token、連線字串、個資或漏洞細節。請使用 GitHub repository 的 Private vulnerability reporting／Security Advisory 回報。
