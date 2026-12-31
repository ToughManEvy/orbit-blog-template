# Orbit Blog

**English** | [简体中文](README.zh-CN.md)

A self-hosted personal blog template based on the design and features of Lorne's orbit. It retains the original paper-inspired design, responsive layout, and full writing dashboard without requiring you to manage a server.

The interface is currently in Simplified Chinese.

## Screenshots

The following screenshots show the actual template interface rendered with sample posts, not the original blog's content.

**Homepage**

![Orbit Blog homepage with a featured post and article grid](docs/screenshots/home.jpg)

| Article reader | Markdown editor with live preview |
| --- | --- |
| ![Article reading interface](docs/screenshots/article.jpg) | ![Markdown writing dashboard](docs/screenshots/editor.jpg) |

## Features

- Markdown writing, live preview, automatic draft saving, image uploads, and image layout tools
- Categories, search, archives, pinned posts, and admin-only posts
- Photo gallery, threaded comments, guestbook, and visitor analytics
- Administrator authentication, rate limiting, and ZIP backups

## Architecture

```text
Browser → Workers Static Assets (HTML / CSS / JS)
        → /api → Cloudflare Worker → D1 (posts, comments, messages, analytics)
        → /uploads → R2 (images)
```

Requirements: Node.js 22.13+ and npm. A Cloudflare account is required for production deployment, but not for local development. Check the quotas and potential charges for your Cloudflare plan.

## 1. Quick start

```sh
git clone https://github.com/ToughManEvy/orbit-blog-template.git
cd orbit-blog-template
npm ci
npm run hash-password
```

Enter a unique, randomly generated password of at least 12 characters (24 or more recommended). The command prints a SHA-256 hash. Copy it into a new `.dev.vars` file in the project root.

Generate a separate JWT secret:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Create `.dev.vars` using `.dev.vars.example` as a reference:

```dotenv
ADMIN_PASSWORD_HASH=your_generated_64_character_hex_hash
JWT_SECRET=your_generated_random_secret
```

Never commit your password, password hash, or JWT secret. The default administrator username is `admin`; change `vars.ADMIN_USERNAME` in `wrangler.jsonc` if desired.

```sh
npm run db:local
npm run dev
```

Open http://127.0.0.1:8787. Sign in through the administrator button in the top-right navigation and write your first post. The database starts empty; it does not include the original author's posts, comments, or images.

## 2. Customization

Edit `site.config.json`:

| Setting | Description |
| --- | --- |
| `title` | Site title |
| `subtitle` | Homepage tagline |
| `description` | Page description |
| `categories` | Post categories shared by the frontend and API |

Restart the development server or redeploy to apply changes. Existing posts are not automatically migrated when categories change, so back up your data first. Customize the appearance in `styles.css` and the favicon in `public/favicon.svg`. The default time zone is Asia/Shanghai.

## 3. Deploy to Cloudflare

These steps create your own isolated resources rather than using the original author's Cloudflare instance.

```sh
npx wrangler login
npx wrangler d1 create orbit-blog
npx wrangler r2 bucket create orbit-blog-images
```

If R2 is not enabled, enable it in the Cloudflare Dashboard first. Copy the `database_id` returned by the D1 creation command into `wrangler.jsonc`. You can choose your own names for the Worker, D1 database, and R2 bucket, but their configured names must match the resources you create. The placeholder all-zero database ID is intended for local development only and cannot be used for production.

```sh
npx wrangler d1 migrations apply DB --remote
npx wrangler secret put ADMIN_PASSWORD_HASH
npx wrangler secret put JWT_SECRET
npm run deploy
```

Paste your generated password hash and JWT secret when prompted by the respective commands. If Wrangler reports that the Worker does not exist yet, run `npm run deploy` first to create an empty site. Admin sign-in is disabled until secrets are configured. Set the secrets afterward and verify that sign-in works.

The deployment command returns your `workers.dev` address. You can add a custom domain from the Worker's page in the Cloudflare Dashboard.

## 4. Testing, maintenance, and backups

```sh
npm run check
npm test
npm run build
```

`npm test` uses in-memory SQLite to test permissions, pinned posts, and analytics without touching production data.

For browser interaction tests, run:

```sh
npx playwright install chromium
npm run test:ui
```

You can also start a **separate, empty test instance**, set `SMOKE_USERNAME` and `SMOKE_PASSWORD` to its local test credentials, and run `npm run smoke`. The script creates and cleans up test posts, comments, messages, and images, and is restricted to localhost.

### Backups

The admin dashboard's "完整备份到本地" (Download full backup) button exports a ZIP containing posts, comments, guestbook messages, and detected referenced images. Check that `failedImages` in `data/backup.json` is empty, and verify locally that the referenced images are present. Unpublished browser drafts are stored separately on the original device and are not included. Analytics data is not included either. Backups can contain private posts and commenters' email addresses; store them privately and never commit them to Git.

To restore a compatible ZIP backup:

1. Extract it into a private directory and copy its `images/` folder contents into `public/images/`.
2. Set `BACKUP_JSON` to the path of the extracted `data/backup.json` and run `npm run import:backup`.
3. Review the generated `cloudflare-backup-import.sql`. Apply it only to an empty destination database with migrations already applied:

   ```sh
   npx wrangler d1 execute DB --local --file cloudflare-backup-import.sql
   ```

After verifying the result locally, consider importing into a remote database by replacing `--local` with `--remote`. The post categories must remain valid. Importing replaces records with matching IDs, so avoid running this directly against an existing database with real data.

Images attached to hidden posts may still be reachable by anyone who knows their publicly served R2 URLs. Do not use hidden posts for information that requires strict confidentiality.

### Security

The project retains the original SHA-256 password hash format for compatibility and uses login rate limiting. Always use a long, high-entropy password that is not reused elsewhere. For multi-user deployments or highly sensitive information, adopt a mature authentication solution and conduct a security review.

## License

MIT. See [LICENSE](LICENSE). Dependencies are governed by their respective licenses. The original site branding, personal content, credentials, and images are not included in this template.
