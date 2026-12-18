# Parkly 全台停車資訊查詢

Parkly 是一個支援桌機、平板與手機的 RWD 停車資訊網站。前端以 Vite 啟動，後端透過 Python 串接 TDX、地方政府公開資料與 Neon Lakebase Postgres，提供附近停車場、路邊停車、剩餘車位、費率、距離、地圖查詢與個人化功能。

安全架構、JWT 驗證、密碼雜湊與資料保存原則請參考 [SECURITY.md](SECURITY.md)。

## 主要功能

- 顯示全台 TDX 停車場與路邊停車資料
- 整合高雄市政府等地方政府公開資料，並排除重複項目
- 支援地址搜尋與瀏覽器定位
- 搜尋框會即時建議常用地標、縣市與目前載入的停車場名稱
- 移動地圖後自動辨識縣市並更新目前區域的停車資訊
- 跨縣市查詢使用 TDX 資料快取，減少重複等待
- 依 300 公尺、500 公尺、1 公里、2 公里範圍同步篩選地圖與左側清單
- 停車場以 `P` 標記，路邊車格以不同狀態的圓點標記
- 縮小地圖時將鄰近標記合併為區域數量
- 顯示剩餘車格、總車格、距離、費率與導航入口
- 固定導覽列、手機版漢堡選單與完整 RWD 版面
- Neon PostGIS 依地圖中心與公里數執行空間索引查詢
- Neon Managed Auth 電子郵件註冊、登入、session 還原與登出
- Firebase Authentication Google 社群登入與免密碼訪客模式
- 跨裝置收藏停車資訊、儲存常用地點與建立空位提醒
- 獨立「我的 Parkly」頁面集中管理收藏、地點、提醒、最近搜尋與資料回報
- 未登入時先以瀏覽器本機儲存，登入後自動合併至帳號；最近搜尋保留 30 天、最多 20 筆
- 資料錯誤回報、同步執行紀錄與每 30 分鐘車位歷史抽樣
- 智慧推薦排序、近 7 日空位趨勢摘要與會員最近搜尋

## 使用技術

- HTML5、SCSS / CSS、Tailwind CSS
- JavaScript、jQuery、Vite
- Leaflet、MapLibre GL
- Python 3 HTTP API
- Neon Lakebase Postgres、PostGIS、Managed Better Auth
- Google Cloud Run、Secret Manager、Firebase Hosting
- TDX 運輸資料流通服務
- 地方政府停車開放資料

## 執行環境

開始前請先安裝：

- [Node.js](https://nodejs.org/) 22 LTS（包含 npm；目前不建議使用 Node 24 執行 Firebase CLI 登入）
- [Python](https://www.python.org/) 3.10 以上版本（只有開發本機 API 時需要）
- 可連線至 TDX 與地圖服務的網路環境

可在 PowerShell 中確認版本：

```powershell
node --version
npm --version
python --version
```

## 安裝步驟

1. 複製 repository：

   ```powershell
   git clone https://github.com/xiang940804/parkly-taiwan-parking.git
   cd parkly-taiwan-parking
   ```

2. 安裝前端套件：

   ```powershell
   npm install
   ```

3. 安裝 Python API 套件：

   ```powershell
   python -m pip install -r api/requirements.txt
   ```

`.env.example` 只包含變數名稱與範例值；真正的 `.env` 已由 `.gitignore` 排除，不會上傳到 GitHub。

## 開啟伺服器

一般前端開發不需要設定 TDX 或 Neon，也不需要另外啟動 Python API。Vite 預設將 `/api` 代理到已部署的 Parkly API：

```powershell
npm run dev
```

成功後以瀏覽器開啟：

<http://127.0.0.1:5173/>

請勿直接雙擊 `index.html` 開啟網站。SCSS、JavaScript 模組、API 代理與部分樣式需要經過 Vite 才能正確載入。

### 關閉伺服器

在 PowerShell 視窗按下 `Ctrl + C`。

### 選用：開發本機 Python API

只有修改 `api/server.py` 時才需要本機 API。第一次設定時，將範例檔複製為不會提交到 Git 的 `.env`：

```powershell
Copy-Item .env.example .env
```

開啟 `.env`，填入自己的本機開發值：

```dotenv
PARKLY_API_PROXY=http://127.0.0.1:8000
TDX_CLIENT_ID=your_client_id
TDX_CLIENT_SECRET=your_client_secret
PARKLY_API_HOST=127.0.0.1
PARKLY_API_PORT=8000
```

設定一次後，之後不需要在每個 PowerShell 工作階段重新輸入。使用兩個 PowerShell 視窗分別執行：

```powershell
npm run api
```

```powershell
npm run dev
```

Python API 會自動讀取專案根目錄的 `.env`；Vite 也會使用同一份檔案中的 `PARKLY_API_PROXY`。

如果已設定 Neon，Python API 會依序讀取 `.env`、`.env.local`、`.env.neon`，既有作業系統環境變數具有最高優先權。資料庫已有快取時，即使本機沒有 TDX 金鑰仍能查詢停車資訊。

## Neon 資料庫與 Auth 設定

Neon CLI 不需要全域安裝，以下指令會使用官方 CLI：

```powershell
npx neonctl login
npx neonctl link --project-name parkly-taiwan-parking --region-id aws-ap-southeast-1
```

若已經有 Neon 專案，改用：

```powershell
npx neonctl link --project-id <NEON_PROJECT_ID> --no-env-pull --no-config -y
```

套用 `neon.ts` 中宣告的 Managed Auth，並拉取本機分支變數：

```powershell
npm run neon:plan
npm run neon:deploy
npx neonctl env pull --file .env.local
```

`.env.local`、`.env.neon` 與 `.neon` 都已由 Git 忽略。請勿提交 `DATABASE_URL`；應用程式使用 hostname 含 `-pooler` 的 pooled URL，schema 與批次匯入使用 `DATABASE_URL_UNPOOLED`。

Firebase Google／訪客登入設定請先複製 `firebase.auth.example.json` 為 `.firebase-auth.local.json`，填入自己的 Firebase 支援信箱與網域，再執行 `npm run deploy:auth`。本機檔已由 Git 忽略，避免公開 repository 暴露私人支援信箱。

第一次建立資料庫後，匯入全台 Firebase 快照並執行 PostGIS smoke test：

```powershell
npm run db:import
npm run db:verify
```

正式與本機前端還需要公開的 Auth URL：

```dotenv
VITE_NEON_AUTH_URL=https://your-neon-auth-url
```

本專案的 Vite 設定也會在本機自動使用 `NEON_AUTH_BASE_URL`。部署前請把正式 Firebase 網域加入 Neon Auth trusted domains：

```powershell
npx neonctl neon-auth domain add https://<PROJECT_ID>.web.app
npx neonctl neon-auth domain add https://<PROJECT_ID>.firebaseapp.com
```

### Neon Agent skills 與 MCP

專案已安裝並鎖定以下官方 skills：

- `neon`
- `neon-postgres`
- `neon-auth`

檢查或更新：

```powershell
npx neonctl skills status
npx neonctl skills update -y
```

`.codex/config.toml` 使用 OAuth 模式的專案限定 Neon MCP，不保存 API key。新的 Codex 工作階段會載入此 MCP，第一次使用時依畫面完成 Neon OAuth 即可。

## TDX 金鑰說明

- 請先至 [TDX 運輸資料流通服務](https://tdx.transportdata.tw/) 申請自己的 Client ID 與 Client Secret。
- 本機 Python API 只從 `.env` 或作業系統環境變數讀取 TDX 金鑰，程式碼中沒有預設金鑰。
- 正式網站由 Google Secret Manager 管理部署用 TDX 金鑰，使用正式網站不需要設定本機金鑰。
- 金鑰由 Python API 讀取，不會傳送至瀏覽器前端。
- GitHub repository 不保存 Client Secret；無論公開或私人 repository 都不應提交長效金鑰。
- 請勿將 Client Secret 放進前端 JavaScript，否則開啟網站的人可以查看。

本機建議使用 `.env`，也可以臨時使用 PowerShell 工作階段環境變數：

```powershell
$env:TDX_CLIENT_ID = "<目前的 Client ID>"
$env:TDX_CLIENT_SECRET = "<目前的 Client Secret>"
npm run api
```

關閉該 PowerShell 視窗後，這兩個工作階段變數就不會繼續保留。請不要將實際 Secret 提交到 Git。

環境變數優先於 `.env`。因此正式 Cloud Run 仍維持原本做法：從 Google Secret Manager 注入 `TDX_CLIENT_ID` 與 `TDX_CLIENT_SECRET`，不會被 `.env` 覆蓋；Docker 映像也不包含 `.env`。

只執行前端時可直接使用預設正式 Parkly API；要完整執行本機前後端時，請在自己的 `.env` 填入 TDX 申請資料。

## 服務架構

| 服務 | 位址 | 用途 |
| --- | --- | --- |
| Vite 前端 | `http://127.0.0.1:5173` | 載入 HTML、SCSS、JavaScript 與地圖介面 |
| 正式 Parkly API | `https://parkly-tw-20261120.web.app/api` | 預設開發資料來源，不需要本機金鑰 |
| 本機 Python API（選用） | `http://127.0.0.1:8000` | 修改後端程式時使用 |
| Neon Lakebase Postgres | 新加坡 `aws-ap-southeast-1` | 51,800 筆全台主資料、即時狀態、PostGIS 與會員資料 |

Vite 預設將 `/api/*` 請求轉送到正式 Parkly API；如需測試本機後端，可用 `PARKLY_API_PROXY` 改成 `http://127.0.0.1:8000`。

## 地圖標記說明

- 綠色或橘色 `P`：停車場
- 藍色空心圓：路邊車格目前有空位
- 藍色實心圓：路邊車格目前已占用
- 灰色圓點：資料來源未提供即時占用狀態
- 數字標記：目前地圖比例下合併的區域數量，點擊後會放大

不同縣市的開放資料完整度不同；如果來源只提供路段級座標，網站會以路段位置呈現，不會建立不存在的單一車格座標。

## 常用指令

| 指令 | 功能 |
| --- | --- |
| `npm install` | 安裝前端套件 |
| `npm run api` | 啟動 Python API（8000） |
| `npm run cache:parking` | 重新建立全台 22 縣市 Firebase 停車快取 |
| `npm run cache:sanitize` | 清除快取費率欄位中誤混入的聯絡資訊 |
| `npm run db:import` | 將 22 縣市快照 idempotent upsert 至 Neon |
| `npm run db:verify` | 執行不輸出憑證的 PostGIS 唯讀驗證 |
| `npm run neon:plan` | 預覽 `neon.ts` 基礎設施異動 |
| `npm run neon:deploy` | 套用 Neon Auth 等宣告並更新本機分支環境 |
| `npm run dev` | 啟動 Vite 開發伺服器（5173） |
| `npm run build` | 建立正式版檔案到 `dist` |
| `npm run preview` | 預覽已建置的前端檔案 |
| `npm run deploy:web` | 建置並重新部署 Firebase Hosting |

正式建置：

```powershell
npm run build
```

產生的靜態檔案會放在 `dist` 目錄。正式部署時仍需部署 Python API，並設定 `/api` 的反向代理。

## API 範例

健康檢查：

```text
GET http://127.0.0.1:8000/api/health
```

查詢指定中心點附近停車資料：

```text
GET http://127.0.0.1:8000/api/parking?lat=22.6273&lon=120.3014&radius=1&type=all
```

常用參數：

- `lat`：地圖中心緯度
- `lon`：地圖中心經度
- `radius`：搜尋半徑，單位為公里
- `type`：`all`、`offstreet` 或 `curb`

## 全台快取與費用控制

- `public/data/parking/` 包含 22 縣市的 TDX 停車快照，Vite 建置時會複製到 Firebase Hosting。
- 使用者移動到不同縣市時，前端先載入 Firebase 快取，再由 Cloud Run 查詢 Neon PostGIS 的目前範圍。
- 即時查詢以約 100 公尺網格建立瀏覽器快取 5 分鐘；Cloud Run 回應也可由 Firebase CDN 共用 5 分鐘。
- 地圖拖曳不直接呼叫 TDX；TDX 用於批次建立／更新全台快取，只有資料庫不可用的備援情況才由 API 使用具時效的 TDX 快取。
- 即時剩餘車位仍可能因政府資料來源或快取時間而短暫延遲。
- 正式專案的 Cloud Run 最大執行個體為 1、最小為 0，並設定每月 NT$30 的 Cloud Run Spend cap（約低於 US$1）。
- 另有涵蓋整個 Parkly 專案的每月 NT$30 警示預算，會在 50%、80% 與 100% 寄送通知。
- Spend cap 只涵蓋 Cloud Run，Google 官方亦說明執行判定並非瞬時完成；Firebase Hosting、建置儲存及其他服務不包含在此上限內。

重新產生快取前，確認專案根目錄的 `.env` 已填入 TDX 變數：

```powershell
npm run cache:parking
npm run build
```

## 專案結構

```text
網頁程式設計課程/
├─ api/                         Python API、TDX 與地方資料整合
│  ├─ database.py               Neon/PostGIS、會員資料與同步紀錄
│  ├─ schema.sql                可重複執行的資料庫 schema
│  └─ requirements.txt          psycopg 與 JWT 驗證套件
├─ .agents/skills/              專案鎖定的 Neon 官方 skills
├─ .codex/config.toml           專案限定 Neon MCP（OAuth，無 API key）
├─ public/data/parking/         22 縣市 Firebase Hosting 停車快取
├─ scripts/build_parking_cache.py  全台快取產生程式
├─ scripts/import_neon_cache.py 全台快取匯入 Neon
├─ scripts/verify_neon.py       Neon/PostGIS 唯讀 smoke test
├─ src/                         前端 JavaScript 與 SCSS
├─ neon.ts                      Neon 基礎設施宣告
├─ index.html                   首頁
├─ package.json                 npm 指令與套件設定
├─ vite.config.js               Vite 與 API 代理設定
├─ Parkly-專題簡報內容.md       簡報文字素材
└─ README.md                    專案說明
```


