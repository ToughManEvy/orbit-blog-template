# Orbit Blog · 纸页博客

[English](README.md) | **简体中文**

一个自托管的中文个人博客框架，源自 Lorne's orbit 的设计与功能。保留纸质风格、响应式布局和完整写作后台，无需自建服务器。

## 界面预览

以下截图取自模板实际页面，演示文章为示例数据，不含原博客个人内容。

**博客首页**

![博客首页与置顶文章](docs/screenshots/home.jpg)

| 文章阅读 | Markdown 编辑与实时预览 |
| --- | --- |
| ![文章阅读页面](docs/screenshots/article.jpg) | ![Markdown 写作后台](docs/screenshots/editor.jpg) |

## 功能特性

- Markdown 写作、预览、草稿自动保存、图片上传与排版
- 分类、搜索、文章归档、置顶、仅管理员可见的文章
- 相册、评论与回复、留言板、访问统计
- 管理员登录、限流、ZIP 备份

## 架构

```text
浏览器 → Workers Static Assets (HTML / CSS / JS)
       → /api → Cloudflare Worker → D1 (文章、评论、留言、统计)
       → /uploads → R2 (图片)
```

需要 Node.js 22.13+、npm、Cloudflare 账号（正式部署时需要）。本地开发不需要 Cloudflare 账号。Cloudflare 各服务有配额与可能的费用，请检查自己的计划。

## 1. 本地快速开始

```sh
git clone https://github.com/ToughManEvy/orbit-blog-template.git
cd orbit-blog-template
npm ci
npm run hash-password
```

输入一个至少 12 位、随机且不复用的长密码（建议 24 位以上）。终端生成 SHA-256 哈希；把它复制到项目根目录的 `.dev.vars`。生成独立的 JWT_SECRET：

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

新建 `.dev.vars`（参考 `.dev.vars.example`）：

```dotenv
ADMIN_PASSWORD_HASH=粘贴刚生成的64位十六进制哈希
JWT_SECRET=粘贴刚生成的随机密钥
```

不要提交实际密码、哈希或 JWT 密钥。管理员用户名默认 `admin`，可修改 `wrangler.jsonc` 的 `vars.ADMIN_USERNAME`。

```sh
npm run db:local
npm run dev
```

打开 http://127.0.0.1:8787 ，导航栏右上角登录管理员，写第一篇文章。数据库从空白开始，不含原作者文章、评论或图片。

## 2. 自定义

编辑 `site.config.json`：

- title：站点标题
- subtitle：首页标语
- description：网页描述
- categories：文章分类（前端和 API 共用）

重启开发服务器或重新部署后生效。已有文章的分类不会自动迁移，请先备份再改动。样式在 `styles.css`，图标在 `public/favicon.svg`，时区默认 Asia/Shanghai。

## 3. 部署到 Cloudflare

以下步骤创建你自己的独立资源，不使用原作者的 Cloudflare 实例。

```sh
npx wrangler login
npx wrangler d1 create orbit-blog
npx wrangler r2 bucket create orbit-blog-images
```

如果尚未启用 R2，请先在 Cloudflare Dashboard 中完成启用。将 D1 命令返回的 database_id 写入 `wrangler.jsonc`；数据库名、Worker 名称和 R2 桶名称可以按需更改，但配置必须与实际资源名称一致。模板的全零数据库 ID 只供本地开发，不可用于正式发布。

```sh
npx wrangler d1 migrations apply DB --remote
npx wrangler secret put ADMIN_PASSWORD_HASH
npx wrangler secret put JWT_SECRET
npm run deploy
```

分别粘贴密码哈希与随机 JWT 密钥即可。如果当前 Wrangler/账号提示 Worker 尚未创建，可先 `npm run deploy` 创建空站（未配置密钥时管理员登录将被禁用），再添加密钥；随后确认登录正常。部署命令返回 workers.dev 地址。自定义域名在 Cloudflare Dashboard 的 Worker 页面配置。

## 4. 验证、维护和备份

```sh
npm run check
npm test
npm run build
```

`npm test` 使用内存 SQLite 测试权限、置顶和访问统计，不触达生产数据。浏览器交互测试：先运行 `npx playwright install chromium`，再运行 `npm run test:ui`。可另启一个**空白测试实例**后执行 `npm run smoke`：设置 SMOKE_USERNAME、SMOKE_PASSWORD 为本地测试账号密码。该脚本会创建并清理测试文章、评论、留言和图片，只允许 localhost。

管理员「完整备份到本地」导出 ZIP（含文章、留言、评论和检测到的引用图片）。请检查 `data/backup.json` 的 failedImages 为空，并离线检查引用图片。浏览器尚未发表的草稿独立保存在本机，不在 ZIP 中；统计数据也不包含在备份中。备份含私人文章和评论者邮箱，应私下保存且不能提交 Git。

如需从兼容 ZIP 恢复，先解压至私有目录，复制其 images/ 到 public/images/，设置 BACKUP_JSON 为其 data/backup.json 的路径，执行 `npm run import:backup`。审核生成的 cloudflare-backup-import.sql，仅在已迁移的空白目标数据库中运行 `npx wrangler d1 execute DB --local --file cloudflare-backup-import.sql`；验证无误后才考虑远程导入（将 --local 替换为 --remote）。恢复要求文章分类仍有效；导入会覆盖相同 ID 的记录。避免对有真实数据的数据库直接执行。隐藏文章的素材如果已上传到公开 R2 路径，知道图片地址的人仍可能直接访问；不要用于需要严格私密的资料。

原项目的密码格式为 SHA-256，保留兼容方案并有登录限流；务必使用高熵不复用的密码。若面向多个用户或存储高敏感数据，应改用成熟的认证方案并进行安全审查。

## 许可证

MIT（详见 LICENSE）。依赖遵循各自许可证；站点名称、个人内容、真实凭据、原作者图片不在模板内。
