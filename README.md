# Dairy Farm MERN App

A production-oriented MERN project for Abdullah Dairy Farm. The app has a shared Express/MongoDB backend, a public storefront, and a protected admin dashboard.

## Project Structure

```text
Dairy Farm/
  backend/              Express API, MongoDB models, auth, reports, payments
  frontend/             React/Vite storefront and admin dashboard
  frontend/deploy/      cPanel .htaccess files for split deployments
  frontend/public/      Public assets, sitemap.xml, robots.txt
  docs/                 Project documentation and visual guide
  DEPLOYMENT.md         cPanel deployment notes
```

Generated folders such as `node_modules`, `frontend/dist-storefront`, `frontend/dist-admin`, `backend/public`, logs, real `.env` files, and `deploy-zips` are intentionally ignored by Git.

## Requirements

- Node.js 22 or newer recommended
- npm
- MongoDB Atlas connection string
- SMTP credentials for password reset and customer emails
- Google OAuth client ID if Google login is enabled
- Cloudinary credentials if payment receipt uploads are enabled

## Local Setup

Install dependencies from the project root:

```bash
npm run install:all
```

Create environment files from the safe examples:

```bash
copy backend\.env.example backend\.env
copy frontend\.env.storefront.example frontend\.env.storefront
copy frontend\.env.admin.example frontend\.env.admin
```

Edit those new `.env` files with your real local or production values. Never commit the real `.env` files.

Start the full development setup:

```bash
npm run dev
```

Default local URLs:

- Backend API: `http://localhost:5000/api`
- Storefront: `http://localhost:5173`
- Admin: `http://localhost:5174/admin/login`

## Useful Scripts

```bash
npm run lint
npm run build
npm run build:storefront
npm run build:admin
npm --prefix backend run email:test -- your-email@example.com
```

For cPanel deployment, follow [DEPLOYMENT.md](DEPLOYMENT.md).

## GitHub Safety Notes

- Commit source code, docs, lockfiles, and `.env.example` files.
- Do not commit `backend/.env`, `frontend/.env`, `node_modules`, build folders, logs, or `deploy-zips`.
- Add production secrets directly in your hosting control panel, not in GitHub.
