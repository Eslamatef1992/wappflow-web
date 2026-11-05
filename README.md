# WappFlow Web — public website (English / Arabic)

Marketing website for WappFlow, the WhatsApp Business platform. Static site (React + Vite + Tailwind), so it can be hosted anywhere.

Related repos: **[wappflow-admin](https://github.com/Eslamatef1992/wappflow-admin)** (customer dashboard and super-admin panel) · **[wappflow-api](https://github.com/Eslamatef1992/wappflow-api)** (backend).

## What's on the page

English and Arabic (right-to-left) with a language switch: animated WhatsApp chatbot demo, solutions (marketing, sales, support, e-commerce), product screenshots, industries, setup steps, integrations, live pricing from your plans, FAQ and footer. Log in / Start free trial buttons open the dashboard in the same language.

## Setup

```bash
npm install
cp .env.example .env      # set VITE_APP_URL to your dashboard address
npm run dev               # http://localhost:5174
npm run build             # → dist/ (upload this folder to your web host)
```

| Setting | Meaning |
|---|---|
| `VITE_APP_URL` | Dashboard address, e.g. `https://app.wappflow.com`. Log in / sign up buttons go here. |
| `VITE_API_URL` | API address, only if different from the dashboard. Used to load plans for the pricing section. |

On the backend (wappflow-api), add this site's address to `SITE_URL` in `.env` so the browser is allowed to load the plans. If the API can't be reached, the pricing section shows built-in example plans instead.

## Before launch

- **All text** is in `src/site/content.js` (English and Arabic side by side).
- Set your sales **email** and **WhatsApp number** in `CONTACT` at the top of that file ("Talk to sales" buttons).
- Publish **/terms** and **/privacy** pages (linked from the footer).
- Screenshots live in `public/site/`, logo files in `public/brand/`.

## Hosting example (Nginx)

```nginx
server {
    server_name wappflow.com www.wappflow.com;
    root /var/www/wappflow-web/dist;
    location / { try_files $uri $uri/ /index.html; }
}
```
