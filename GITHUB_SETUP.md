# First GitHub Upload Guide

Use this after the project has been prepared locally.

## 1. Create an Empty GitHub Repository

1. Sign in to GitHub.
2. Click **New repository**.
3. Name it something like `dairy-farm`.
4. Choose **Private** if you do not want the code public.
5. Do not add GitHub's README, `.gitignore`, or license yet, because this project already has local files.
6. Create the repository.

## 2. Connect This Folder to GitHub

Open PowerShell in the project root:

```powershell
cd "D:\web\final_version\mern\Dairy Farm"
```

Check what Git will include:

```powershell
git status
```

Create the first commit:

```powershell
git add .
git commit -m "Initial Dairy Farm project"
```

Connect your GitHub repository. Replace `YOUR_USERNAME` and `YOUR_REPOSITORY` with the names GitHub shows you:

```powershell
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
git push -u origin main
```

GitHub may ask you to sign in. Follow the browser/device prompt or use GitHub Desktop if you prefer a visual tool.

## 3. After Uploading

- Open the repository page on GitHub and confirm `backend`, `frontend`, `docs`, `README.md`, and `DEPLOYMENT.md` are visible.
- Confirm real `.env` files, `node_modules`, `frontend/dist-storefront`, `frontend/dist-admin`, and `deploy-zips` are not visible.
- Keep future work in this folder, then use:

```powershell
git status
git add .
git commit -m "Describe your change"
git push
```
