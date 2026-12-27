# Harrish Bala Enterprises — Eco-Friendly Tableware & Bulk Supply

A full-stack storefront, bulk enquiry workflow, and protected admin dashboard for **Harrish Bala Enterprises**. The customer storefront faithfully reproduces the reference design—including the announcement bar, header, pale-mint hero section, 14-item category grid, 19-row price list, bulk order enquiry form, and dark-green footer—backed by a Node.js + Express + TypeScript REST API with MongoDB (Mongoose) support.

## Key Features

- **Customer Storefront (`/`)**
  - Slim dark-green announcement bar and sticky brand header with live cart count.
  - Two-column hero with featured product **Add to Cart** and **WhatsApp Order** actions.
  - **Shop by Category** 4-column grid (14 eco-friendly product categories with centered trailing row).
  - **Price List** with 19 size/product rows and instant `ADD` actions.
  - **Bulk Order Enquiry** form with inline validation, database persistence, unique reference numbers (`HBE-YYMMDD-XXXX`), and prefilled WhatsApp message link.
  - Slide-over **Shopping Cart** drawer with quantity controls, subtotal, persistence across refreshes, and server-side price/availability revalidation on submission.
  - Dark-green footer with clickable `tel:`, `mailto:`, website, and Admin Login links.
- **Protected Admin Portal (`/admin/login` & `/admin/dashboard`)**
  - One-time first-run admin account setup (locks once claimed, or overridden by `ADMIN_EMAIL` / `ADMIN_PASSWORD`).
  - Password hashing with `bcryptjs`, JWT Bearer authentication kept strictly in memory, and rate limiting.
  - Overview KPIs and owner verification checklist banner.
  - Full CRUD for **Products** (with validated JPG/PNG/WebP image upload) and **Price List** entries.
  - **Enquiries** manager with search, status filters (`New`, `Contacted`, `In Progress`, `Completed`, `Cancelled`), internal notes, itemized cart views, and WhatsApp reply links.
  - **Business Settings** editor updating announcement text, hero copy/images, featured product, phone numbers, WhatsApp number, email, website, and address live on the storefront.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, React Router, Tailwind CSS v4, Lucide icons.
- **Backend:** Node.js, Express, TypeScript, Zod validation, Multer image uploads, Helmet, CORS allowlist, express-rate-limit, bcryptjs, jsonwebtoken.
- **Database:** MongoDB via Mongoose (`server/models/index.ts`) when `MONGODB_URI` is provided; automatic persistent local JSON store (`server/data/store.json`) when running without an external MongoDB instance.

## Project Structure

```
├── public/
│   ├── images/              # Cropped product & hero photos from owner reference
│   ├── logo/                # Brand logo & icon assets
│   └── uploads/             # Admin-uploaded product/hero/logo images
├── server/
│   ├── config/seedData.ts   # Initial 14 categories, 14 products, 19 price-list rows, settings
│   ├── models/index.ts      # Mongoose schemas & indexes
│   ├── services/repository.ts # Dual-mode repository (MongoDB / persistent JSON store)
│   ├── validators/schemas.ts  # Zod schemas for all routes
│   ├── middleware/auth.ts   # JWT verification, rate limiters, error handler
│   ├── routes/
│   │   ├── publicRoutes.ts  # Public catalogue, price list, settings, enquiries
│   │   └── adminRoutes.ts   # Auth, stats, CRUD, uploads
│   ├── scripts/
│   │   ├── seed.ts          # CLI seed script
│   │   └── createAdmin.ts   # Env-driven one-time admin creator
│   └── utils/helpers.ts     # Slugs, reference numbers, safe WhatsApp URLs
├── server.ts                # Unified Express + Vite entrypoint (port 3000)
├── src/
│   ├── components/          # AnnouncementBar, Header, Hero, ProductCard, ProductGrid, PriceList, BulkEnquiryForm, Footer, CartDrawer
│   ├── context/             # CartContext, AuthContext
│   ├── pages/               # HomePage, AdminLoginPage, AdminDashboardPage
│   ├── services/api.ts      # Typed REST API client
│   └── types/index.ts       # Shared TypeScript interfaces
├── .env.example
└── package.json
```

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Configure environment**
   Copy `.env.example` to `.env` and set your values:
   - Set `MONGODB_URI` to connect MongoDB Atlas or a local MongoDB server (optional for local preview).
   - Set `JWT_SECRET` to a long random string in production.
   - Set `WHATSAPP_NUMBER` to your verified business WhatsApp number (digits with country code, e.g. `919043548257`).
   - Optionally set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (min 8 chars).
3. **Run development server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.
4. **Seed MongoDB & create admin (optional CLI)**
   ```bash
   npm run seed
   npm run create-admin
   ```
5. **Production build & start**
   ```bash
   npm run build
   npm start
   ```

## API Endpoints

### Public
- `GET /api/health` — Server status & storage mode
- `GET /api/settings` — Public storefront settings
- `GET /api/categories` — Active categories
- `GET /api/products` — Active products (supports `?category=` and `?search=`)
- `GET /api/products/:id` — Product detail
- `GET /api/price-list` — Active price-list rows
- `POST /api/enquiries` — Save bulk/product enquiry & return reference number + WhatsApp URL
- `POST /api/enquiries/cart` — Revalidate cart prices server-side, save order enquiry, return WhatsApp URL

### Admin Auth
- `GET /api/admin/auth/status` — Check whether first-run setup is open
- `POST /api/admin/auth/setup` — One-time initial admin creation (locked once an admin exists)
- `POST /api/admin/auth/login` — Authenticate admin & return JWT Bearer token
- `POST /api/admin/auth/logout` — Sign out
- `GET /api/admin/auth/me` — Current authenticated admin

### Protected Admin (`Authorization: Bearer <token>`)
- `GET /api/admin/dashboard/stats`
- `GET|POST|PUT|DELETE /api/admin/categories`
- `GET|POST|PUT|DELETE /api/admin/products`
- `GET|POST|PUT|DELETE /api/admin/price-list`
- `GET /api/admin/enquiries`, `GET /api/admin/enquiries/:id`, `PATCH /api/admin/enquiries/:id/status`, `PATCH /api/admin/enquiries/:id/notes`
- `GET|PUT /api/admin/settings`
- `POST /api/admin/upload` — Multipart JPG/PNG/WebP image upload (3MB limit)

## Owner Verification Checklist Before Production

Initial seed values were extracted from the reference screenshot and marked as pending verification in the Admin Dashboard:
1. Confirm exact rates for all 14 products and 19 price-list rows.
2. Confirm contact phone numbers, WhatsApp number, email, website, and service locations in **Business Settings**.
3. Replace cropped product photos with high-resolution studio photos using the image uploader when ready.
4. Configure `MONGODB_URI`, `JWT_SECRET`, and persistent object storage for uploads on your production host.
