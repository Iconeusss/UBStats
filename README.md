# UBStats · CUBAL & AUBL 校园篮球数据中心

一个可离线安装运行的现代 PWA（Progressive Web App），用于展示 **AUBL（亚洲大学生篮球联赛）** 与 **CUBAL（中国大学生篮球联赛）** 各队详情、球员档案与多维数据统计。

## 目录结构

```text
UBStats/
├── frontend/       React、TypeScript、Vite 和 PWA 配置
│   ├── src/        页面、组件、样式和数据处理
│   ├── public/     图标和赛事快照
│   ├── vendor/     本地图标库 yoin-symbols
│   └── dist/       构建生成的静态网站
├── backend/        FastAPI 接口、SQLite 存储和定时任务
└── scripts/        比赛数据同步和图标生成脚本
```

## 局域网版

本机服务使用 FastAPI、SQLAlchemy、SQLite 和 APScheduler。默认端口为 2000。[管理台](http://127.0.0.1:2000/?tab=datacenter)仅允许在主机打开，局域网地址提供只读浏览。参见[启动、更新与备份说明](backend/README.md)。

## 功能亮点
- 首页和球员库支持最低出场次数。CUBAL 全国赛榜单默认至少 2 场，球员库默认展示全部名单。
- 手机默认使用卡片，表格横向滚动时固定球员列。详情页可切换近 5 场与全部已收录比赛，查看得分、篮板、助攻、抢断和盖帽走势。
- **双联赛切换**：完整支持 AUBL（2025 / 2026 / 2026–27 赛季）与 CUBAL 第 28 届（2025–26）数据浏览。
- **球队与球员档案**：官方队徽、动态球队主题色、球员头像、身高、体重、年龄、推算年级（`年级(估)`）及球队均龄。
- **三档数据模式（基础 / 完整 / 高阶）**：
  - `基础`：PPG / RPG / APG / SPG / BPG / FG% / 3P% / FT% / EFF
  - `完整`：出场/首发、前/后板、失误、犯规、两分/三分/罚球进出、正负值、总得分
  - `高阶`：TS%、eFG%、USG%、TOV%、AST/TO、3PAr、FTr、GmSc 与每 40 分钟换算产出（全部高阶指标支持悬停查看**含义 + 计算公式**）
- **六维能力雷达图 & 球员对比**：纯 SVG 雷达图叠加与双向指标对比条（负向指标自动按越低越优高亮）。
- **PWA 离线安装**：内置 Web App Manifest 与 Service Worker，支持安装到桌面与手机主屏幕并离线浏览缓存数据。

## 数据来源说明
- **AUBL（亚洲大学生篮球联赛）**：同步自官方后端 `https://api.aubl.com/api/v1/`（Sportradar 官方统计），已随仓库提供离线快照 `frontend/public/data/aubl-data.json`。
- CUBAL 男篮名单来自中国学生体育联合会第 28 届参赛公示，已收录的全国赛逐场数据来自直播吧。球员场均只计有出场时间的比赛。AUBL 只补充同校同名球员的档案，不参与 CUBAL 比赛统计。
- AUBL 明细按赛季和球员 ID 隔离。2025 和 2026 赛季未取得可核实的明细时，仅展示该赛季汇总。

## 本地运行与同步

```bash
# 从项目根目录进入前端目录并安装依赖
cd frontend
npm ci

# 启动开发模式（含 /api/aubl 实时代理）
npm run dev

# 构建生产包
npm run build

# 预览生产包（支持完整 PWA 安装与 Service Worker）
npm run preview

# 从 AUBL 官网重新同步最新赛季离线快照
npm run sync:aubl

# 重新生成应用图标
npm run generate:icons
```

也可以留在项目根目录执行 `npm --prefix frontend run build`。前端开发服务器默认使用 2000 端口。若局域网服务已在运行，可用 `npm --prefix frontend run dev -- --port 5173` 单独调试前端。

纯静态托管发布 `frontend/dist/`，内置快照来自 `frontend/public/data/*.json`。Python 服务独立维护本机数据库，自动更新和共享管理只在服务启动时可用。普通局域网 HTTP 地址不能依赖 Service Worker 离线加载。更改部署地址或端口后，原浏览器私人导入不会自动迁移。
