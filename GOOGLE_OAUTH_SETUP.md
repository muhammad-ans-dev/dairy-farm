# Google OAuth Setup

Google sign-in uses the Google Identity Services button in the storefront. An `origin_mismatch` error means the browser URL that opened the button is not listed in the OAuth client's authorized JavaScript origins.

## Required Google Cloud settings

1. Open Google Cloud Console > APIs & Services > Credentials.
2. Open the OAuth 2.0 Client ID used by `VITE_GOOGLE_CLIENT_ID`.
3. Confirm the application type is `Web application`.
4. Add every storefront origin you use under **Authorized JavaScript origins**:
   - `http://localhost:5173`
   - `http://127.0.0.1:5173`
   - `https://shop.abdullahsdairyfarm.com`
5. If Google login is later added to the admin app, add its origins separately:
   - `http://localhost:5174`
   - `http://127.0.0.1:5174`
   - `https://admin.abdullahsdairyfarm.com`

## Required environment values

Use the same web client ID in both places:

```env
# frontend/.env or storefront deployment env
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id

# backend/.env or API deployment env
GOOGLE_CLIENT_ID=your-google-oauth-client-id
```

After changing either Google Cloud origins or env values, restart the storefront Vite app and the backend API.
