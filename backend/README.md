# UBStats 本机数据服务

前端沿用 React 和 Vite 的构建产物。FastAPI 在同一个端口提供网页、查询和管理接口。SQLite 文件和原始比赛资料放在网站发布目录之外。无需改动静态部署流程。

## 使用

- 在主机打开 [管理台](http://127.0.0.1:2000/?tab=datacenter)，可更新数据、查看记录或预览并替换共享资料。
- 其他设备使用主机的局域网 IPv4 地址和端口 2000。程序仅允许同一子网读取。局域网使用 HTTP，请只共享适合局域网所有人查看的数据。管理写入只接受回环接口、对应 Host、同源请求及管理请求头。
- “仅导入此浏览器”保存在该浏览器的 localStorage。分享原有资料时可先导出私人 JSON，在管理台预览，确认后发布。已有同校同名球员保留联赛统计，只补充资料。新增球员标注共享来源，不进入全国赛排行榜。
- 共享导入为整表替换。旧版非空共享资料在数据目录的 `backups` 下按版本号保留。重新导入旧文件可恢复。不同客户端约每 20 秒自动检查版本，返回页面时也会检查。
- 局域网服务不可用时，网页能在已有页面或可读取到静态文件的环境下使用内置快照。普通 HTTP 局域网地址不保证离线重开网页。管理服务不会把私人导入写入网站发布目录。

## 启动

在项目根目录用 PowerShell 执行。Python 3.13 和 Node.js 24 已验证。设置 `UBSTATS_LAN` 时使用当前网卡实际地址和前缀。留空只监听本机。

```powershell
python.exe -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
npm.cmd --prefix frontend ci
$env:VITE_BASE = '/'
npm.cmd --prefix frontend run build
$env:UBSTATS_HOME = "$HOME\UBStats-Local"
$env:UBSTATS_SOURCES = "$env:UBSTATS_HOME\CUBAL-sources"
$env:UBSTATS_PORT = '2000'
.\.venv\Scripts\python.exe -m backend.serve
```

使用已安装的主机启动脚本时无需重复配置。FastAPI 默认提供 `frontend/dist/` 中的网页，可用 `UBSTATS_DIST` 指定其他构建目录。修改前端后，在项目根目录重新执行 `npm.cmd --prefix frontend run build`，刷新网页即可。

数据库位于 `UBSTATS_HOME/ubstats.sqlite3`。首次启动从 `frontend/public/data` 初始化，其后保留数据库里的更新。禁止把数据库、备份或原始文件放入 `frontend/dist` 或 `frontend/public`。同一数据库只启动一个服务进程。停止服务后再复制数据库做完整备份。

## 同步范围

- 服务运行期间，按北京时间每天 08:15 检查 AUBL，每周一 09:15 复核 CUBAL。错过运行时段后可在管理台手动触发。后台只写本机数据库，不提交 Git，不对外部署。
- AUBL 按球员名单和已确认比赛日归属赛季。逐场来源无法确认赛季时只显示汇总。新赛季需先更新 `scripts/sync-aubl.mjs` 中的赛季配置。进程同步使用临时输出目录，失败不覆盖数据库。
- CUBAL 使用 `CUBAL-2025-26-men.pdf`、`CUBAL-2025-26-sources.json`、`boxscores/<比赛编号>.json`。只检查第 28 届已索引的全国赛比赛日。按参赛队与联赛标识查找补录，复用已核实技术统计，核对比分、时间、首发和球员合计。新增比赛日、新届次和比分更正需人工核对索引与名单。不会把其他届次并入本届。
- `GET /api/v1/status` 返回覆盖情况和任务记录。`GET /api/v1/snapshot` 返回一致版本的完整快照。`GET /api/v1/players` 接受 league、season、q。`GET /api/v1/games` 接受 league、season、team、player。`PUT /api/v1/shared` 使用当前 version 和 rows。`POST /api/v1/sync/{league}` 启动手动同步。

## 检查

```powershell
.\.venv\Scripts\python.exe -m unittest backend.test_local -v
.\frontend\node_modules\.bin\tsc.cmd --noEmit -p frontend\tsconfig.json
```
