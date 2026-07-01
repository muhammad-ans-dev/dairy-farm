# cPanel Deployment

This project now builds an admin bundle plus a combined shop Node app. The shop Node app serves both the backend API and the public storefront.

## Frontend Builds

From the project root:

```bash
npm run build
```

Outputs:

- `frontend/dist-storefront` is copied into the backend `public/` folder for `https://shop.abdullahsdairyfarm.com`
- `frontend/dist-admin` for `https://admin.abdullahsdairyfarm.com`

You can also build only one target:

```bash
npm run build:storefront
npm run build:admin
```

## Frontend Environment

Create real env files from the examples before building:

- `frontend/.env.storefront` from `frontend/.env.storefront.example`
- `frontend/.env.admin` from `frontend/.env.admin.example`

Both frontends should point to the shop-hosted backend:

```env
VITE_API_BASE_URL=https://shop.abdullahsdairyfarm.com/api
```

For the storefront build, also set the canonical site URL:

```env
VITE_SITE_URL=https://shop.abdullahsdairyfarm.com
```

If `VITE_API_BASE_URL` is omitted, the frontend derives the backend host from the current domain in production, so `shop.abdullahsdairyfarm.com` and `admin.abdullahsdairyfarm.com` call `https://shop.abdullahsdairyfarm.com/api`.

## Backend Environment

Create `backend/.env` from `backend/.env.example`.

Set both frontend origins:

```env
CORS_ORIGINS=https://shop.abdullahsdairyfarm.com,https://admin.abdullahsdairyfarm.com
```

Keep `NODE_ENV=production` and `TRUST_PROXY=true` when your Node app runs behind cPanel, Apache, Passenger, Cloudflare, or another proxy.

Keep farm day boundaries aligned to Pakistan for rolling milk reports:

```env
BUSINESS_TIME_ZONE=Asia/Karachi
```

Use a fresh `JWT_SECRET` with at least 32 characters. The backend now fails startup if production env values are missing, weak, local-only, or still look like placeholders.

Password reset OTP emails require SMTP settings in the shop Node app `.env`.

For Gmail, `SMTP_USER` must be the Gmail address and `SMTP_PASS` must be a Google App Password, not the normal Gmail password. For cPanel email, use the mailbox SMTP settings from cPanel:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-16-character-app-password
SMTP_FROM_NAME=Abdullah Dairy Farm
SMTP_FROM_EMAIL=your-email@gmail.com
```

After updating SMTP env values, restart the shop Node app. Logged-in owners can verify configuration at `/api/auth/admin/email-status`.

Optional production rate-limit controls:

```env
API_RATE_LIMIT_MAX=600
CONTACT_RATE_LIMIT_MAX=5
```

After the shop Node app starts, verify:

```bash
curl https://shop.abdullahsdairyfarm.com/api/health
```

It should return `status: ok` and `database: connected`.

The shop subdomain must be configured as a Node app whose startup file is `server.js`. The backend zip includes the built storefront in `public/`, so do not upload the standalone shop static zip over the Node app root.

## cPanel Rewrites

Use these rewrite templates in each subdomain document root:

- Storefront subdomain: `frontend/deploy/storefront.htaccess`
- Admin subdomain: `frontend/deploy/admin.htaccess`

The storefront rewrite sends `/admin` and `/admin/...` to `/`, so the admin login is not available from the shop subdomain.

## Google Search Console

Submit the sitemap from the `https://shop.abdullahsdairyfarm.com/` URL-prefix property, or use a domain property for `abdullahsdairyfarm.com`. A sitemap submitted under `https://abdullahsdairyfarm.com/` as a URL-prefix property is not allowed to list `https://shop.abdullahsdairyfarm.com/...` URLs.

## Route Behavior

- Storefront build supports `/`, `/shop`, `/login`, `/orders/history`, `/profile`, and customer pages.
- Storefront build does not import admin routes or admin pages.
- Admin build supports `/admin/login`, `/admin/dashboard`, and all existing `/admin/...` dashboard links.
- On the admin subdomain, `/login` redirects to `/admin/login`.

## Performance Release Replacement

The performance release is distributed as two archives:

- Admin static archive: extract directly into `/home2/abdull34/admin.abdullahsdairyfarm.com`
- Shop Node archive: extract directly into `/home2/abdull34/shop.abdullahsdairyfarm.com`

Before extracting, keep the existing shop `.env` file. The deployment archive intentionally does not contain `.env` and must not replace production secrets.

After extracting:

1. Open **Setup Node.js App** in cPanel.
2. Select the shop application and click **Restart**.
3. Purge the domain cache from **LiteSpeed Web Cache Manager**.
4. Verify `https://shop.abdullahsdairyfarm.com/api/health`.
5. Check the storefront and admin site in a private browser window.

This release does not add a new npm dependency, so reinstalling packages is not required when the existing production `node_modules` is healthy.

## Customer English and Urdu

The storefront supports English and Urdu customer routes:

- English: `/`, `/shop`, `/about`, `/contact`, `/help`
- Urdu: `/ur`, `/ur/shop`, `/ur/about`, `/ur/contact`, `/ur/help`

Visitors can switch language from the storefront or authentication navbar. The current URL is the language source of truth, so `/ur/...` always renders Urdu and the matching non-prefixed URL always renders English. Urdu pages use right-to-left layout, while English remains the default.

The Urdu translation dictionary is loaded only when a visitor opens an Urdu URL. It is not part of the English page preload, so adding Urdu does not increase the normal English startup download.

All customer-side internal links and redirects must use the localized route helper. The production check `node frontend/scripts/check-customer-navigation.mjs` fails if a fixed English-only customer route such as `to="/about"` is introduced.

The Contact page Google Map requires the backend Content Security Policy in `backend/server.js` to allow frames from `https://www.google.com` and `https://maps.google.com`. Restart the cPanel Node application after deploying backend changes so the updated security header becomes active.

Urdu checkout keeps translated payment instructions but inherits exact operational bank fields (bank name, account title, account number, and IBAN) from the published English support settings when Urdu fields are empty. Deploy and restart the backend whenever this fallback changes.

The storefront sitemap contains English/Urdu alternate URLs. Private Urdu customer routes such as `/ur/checkout`, `/ur/profile`, and `/ur/orders/` are excluded through `robots.txt`.

Product and website-content schemas now accept Urdu fields. Until Urdu values are entered through the future bilingual admin editor, the storefront uses production Urdu defaults and safe category-based product translations.
