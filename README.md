# UBStats · CUBAL & AUBL 校园篮球数据中心

一个可离线安装运行的现代 PWA（Progressive Web App），用于展示 **AUBL（亚洲大学生篮球联赛）** 与 **CUBAL（中国大学生篮球联赛）** 各队详情、球员档案与多维数据统计。

## 功能亮点
- **双联赛切换**：完整支持 AUBL（2025 / 2026 / 2026–27 赛季）与 CUBAL 第 28 届（2025–26）数据浏览。
- **球队与球员档案**：官方队徽、动态球队主题色、球员头像、身高、体重、年龄、推算年级（`年级(估)`）及球队均龄。
- **三档数据模式（基础 / 完整 / 高阶）**：
  - `基础`：PPG / RPG / APG / SPG / BPG / FG% / 3P% / FT% / EFF
  - `完整`：出场/首发、前/后板、失误、犯规、两分/三分/罚球进出、正负值、总得分
  - `高阶`：TS%、eFG%、USG%、TOV%、AST/TO、3PAr、FTr、GmSc 与每 40 分钟换算产出（全部高阶指标支持悬停查看**含义 + 计算公式**）
- **六维能力雷达图 & 球员对比**：纯 SVG 雷达图叠加与双向指标对比条（负向指标自动按越低越优高亮）。
- **PWA 离线安装**：内置 Web App Manifest 与 Service Worker，支持安装到桌面与手机主屏幕并离线浏览缓存数据。

## 数据来源说明
- **AUBL（亚洲大学生篮球联赛）**：同步自官方后端 `https://api.aubl.com/api/v1/`（Sportradar 官方统计），已随仓库提供离线快照 `public/data/aubl-data.json`。
- **CUBAL（中国大学生篮球联赛）**：旧官网已停运且暂无公开免费 REST API。其中 5 支双栖球队（清华、北大、太原理工、上海交大、浙江大学）自动联动 AUBL 官方档案；其余球队基于第 28 届公开战报整理（`public/data/cubal-data.json`），绝不虚构场均小数，并支持在「数据中心」页面导入自定义 JSON / CSV。

## 本地运行与同步

```bash
# 安装依赖
npm install

# 启动开发模式（含 /api/aubl 实时代理）
npm run dev

# 构建生产包
npm run build

# 预览生产包（支持完整 PWA 安装与 Service Worker）
npm run preview

# 从 AUBL 官网重新同步最新赛季离线快照
npm run sync:aubl
```

## Zeabur 部署指南
1. 在 [Zeabur](https://zeabur.com/) 新建项目，选择 **Deploy from GitHub** 并选中 `Iconeusss/UBStats`。
2. Zeabur 会自动识别为 **Vite** 静态站点项目：
   - Build Command：`npm run build`
   - Output Directory：`dist`
3. 绑定默认域名即可访问并安装为 PWA。

> 说明：纯静态托管环境下，AUBL 赛季列表、球队/球员档案、基础/完整/高阶数据与 CUBAL 数据均直接来自随仓库打包的 `public/data/*.json`，开箱即用；仅「在线逐场 Box Score」和「页面内实时刷新」需要服务端代理（本地 `npm run dev` / `npm run preview` 可用）。更新线上数据时，本地执行 `npm run sync:aubl` 后提交并推送即可触发 Zeabur 自动重部署。
