# Crown Excel Backend – API Contract Prompt

Use this document when implementing or extending the **crown-excel-landing-backend** API. It defines which endpoints to create and the exact response shapes the frontends (CMS and public landing) expect.

---

## Copy-paste prompt (for AI or brief)

**Prompt:** You are working on **crown-excel-landing-backend** (NestJS, Prisma, PostgreSQL). The API base is `http://localhost:3000` with prefix `/api/v1`. Implement and maintain the APIs described in this document. For each endpoint: use the exact **method and path** listed; for CMS routes require JWT and the stated roles (ADMIN/EDITOR/MODERATOR); return the **exact response shape** specified so the CMS (crown-excel-cms) and the public landing (crown-excel-landing) work without changes. Use DTOs, services, and controllers per NestJS best practices. Reference the sections below for request/response contracts (Auth, Carousel, Products, Categories, Featured, Settings, Translations, Media, Reviews, Dashboard, Health).

---

## Context

- **Backend:** NestJS, PostgreSQL (Prisma), JWT auth.
- **Base URL:** `http://localhost:3000` (configurable).
- **API prefix:** `/api/v1` (all routes below are relative to this prefix).
- **Consumers:**  
  - **CMS** (crown-excel-cms): React admin; uses `VITE_API_URL` → `http://localhost:3000/api/v1`.  
  - **Landing** (crown-excel-landing): Public site; uses `VITE_API_BASE_URL` → `http://localhost:3000/api/v1` for carousel and other public APIs.

---

## 1. Authentication (CMS)

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/auth/login` | No | Login with email/password. |
| POST | `/auth/logout` | No | No-op; client discards token. Return 200. |
| GET | `/auth/me` | JWT | Current user profile. |

**POST /auth/login**

- **Request body:** `{ "email": string, "password": string }`
- **Response (200):**
```json
{
  "accessToken": "<jwt-string>",
  "user": {
    "id": "uuid",
    "email": "string",
    "firstName": "string | null",
    "lastName": "string | null",
    "role": "ADMIN" | "EDITOR" | "MODERATOR" | "CUSTOMER"
  }
}
```
- **Error:** 401 with message (e.g. "Invalid credentials") if login fails.

**GET /auth/me**

- **Headers:** `Authorization: Bearer <accessToken>`
- **Response (200):** Same `user` object shape as in login (id, email, firstName, lastName, role).

---

## 2. Carousel

### 2.1 Public – Hero slides (Landing)

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/carousel/slides` | No | List active slides for the hero carousel. |

**GET /carousel/slides**

- **Response (200):**
```json
{
  "slides": [
    {
      "id": "string (optional)",
      "title": "string",
      "titleAr": "string | optional",
      "subTitle": "string | optional",
      "subTitleAr": "string | optional",
      "description": "string | optional",
      "descriptionAr": "string | optional",
      "primaryCtaText": "string | optional",
      "primaryCtaTextAr": "string | optional",
      "primaryCtaLink": "string | optional",
      "secondaryCtaText": "string | optional",
      "secondaryCtaTextAr": "string | optional",
      "secondaryCtaLink": "string | optional",
      "mediaType": "image" | "video",
      "mediaUrl": "string (full URL or path, e.g. /uploads/xxx.jpg)"
    }
  ]
}
```
- **Rules:**  
  - Return only **active** slides, ordered by display order.  
  - Each slide **must** have `mediaType` and `mediaUrl`; frontend skips invalid slides.  
  - Empty array `[]` is valid; frontend hides carousel.  
- **CORS:** Allow the landing origin and GET.

---

### 2.2 CMS – Manage slides

All require **JWT** and role **ADMIN** or **EDITOR**.

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/carousel` | List all slides (including inactive) for management. |
| POST | `/carousel/slides` | Create one slide. |
| PATCH | `/carousel/slides/:id` | Update one slide. |
| DELETE | `/carousel/slides/:id` | Delete one slide. |
| PUT | `/carousel/slides/reorder` | Reorder by array of ids. |

**GET /carousel**

- **Response (200):** Array of slide objects (same fields as public slide, plus):
  - `displayOrder: number`
  - `isActive: boolean`
  - `createdAt`, `updatedAt` (ISO strings optional).

**POST /carousel/slides**

- **Request body:**
```json
{
  "title": "string (required)",
  "titleAr": "string | optional",
  "subTitle": "string | optional",
  "subTitleAr": "string | optional",
  "description": "string | optional",
  "descriptionAr": "string | optional",
  "primaryCtaText": "string | optional",
  "primaryCtaTextAr": "string | optional",
  "primaryCtaLink": "string | optional",
  "secondaryCtaText": "string | optional",
  "secondaryCtaTextAr": "string | optional",
  "secondaryCtaLink": "string | optional",
  "mediaType": "image" | "video (required)",
  "mediaUrl": "string (required)",
  "displayOrder": "number | optional",
  "isActive": "boolean | optional, default true"
}
```
- **Response (201):** Created slide object (full management shape).

**PATCH /carousel/slides/:id**

- **Request body:** Same fields as create, all optional (partial update).
- **Response (200):** Updated slide object.
- **Error:** 404 if slide not found.

**DELETE /carousel/slides/:id**

- **Response (200):** `{ "message": "Carousel slide deleted" }` or 204.
- **Error:** 404 if not found.

**PUT /carousel/slides/reorder**

- **Request body:** `{ "orderedIds": string[] }` (array of slide ids in desired order).
- **Response (200):** Full list of slides in new order (same as GET /carousel).

---

## 3. Products (CMS + Public)

**CMS (JWT, ADMIN/EDITOR):**

- `GET /products` – List (support query: page, limit, categoryId, status, search, isFeatured). Response shape: array or `{ data: [], meta: { total, page, limit, totalPages } }`.
- `GET /products/:id` – Single product with relations (category, images, etc.).
- `POST /products` – Create; body per your product DTO.
- `PATCH /products/:id` – Update.
- `DELETE /products/:id` – Delete.

**Public (no auth):**

- `GET /products` – List products (pagination, filters). Same query params as above.
- `GET /products/:id` – Single product (public view).
- `GET /products/category/:categoryId` – Products by category.

---

## 4. Categories (CMS + Public)

**CMS (JWT, ADMIN/EDITOR):**

- `GET /categories` – List all (tree or flat as needed by CMS).
- `GET /categories/:id` – One category.
- `POST /categories` – Create.
- `PATCH /categories/:id` – Update.
- `DELETE /categories/:id` – Delete.
- `PUT /categories/reorder` – Reorder (body: e.g. `{ order: string[] }` or `{ orderedIds: string[] }`).

**Public (no auth):**

- `GET /categories` – List categories (e.g. for nav/filters).
- `GET /categories/:id` – One category.

---

## 5. Featured (CMS + Public)

- **GET /featured** (public): Return current featured product/config (hero). Shape used by landing if carousel is empty.
- **PUT /featured** (CMS, JWT, ADMIN/EDITOR): Body per your featured DTO (e.g. productId, heroImages, ctaButtonText, ctaButtonLink, isActive).

---

## 6. Settings (CMS + Public)

- **GET /settings** (public): Site settings (company name, contact, social, currency, etc.). Single object.
- **PUT /settings** (CMS, JWT, ADMIN): Update settings. Body per your settings DTO.

---

## 7. Translations (CMS + Public)

- **GET /translations** (public): List translations; optional query `section`. Response: array of `{ id, key, en, ar, section }` or similar.
- **POST /translations**, **PATCH /translations/:id**, **DELETE /translations/:id** (CMS, JWT).
- **GET /translations/export**, **POST /translations/import** (CMS, JWT).

---

## 8. Media (CMS only, JWT, ADMIN/EDITOR)

- **GET /media** – List with optional search, pagination. Response: `{ data: [], meta: { total, page, limit, totalPages } }`.
- **GET /media/:id** – One media record.
- **POST /media/upload** – Multipart form with field `file`. Response: media record including `url` (e.g. `/uploads/filename`) so CMS can build full URL for carousel/media.
- **DELETE /media/:id** – Delete.

---

## 9. Reviews (CMS + Public)

- **GET /reviews** (CMS, JWT): List all. Optional filter by status.
- **GET /reviews/pending** (CMS, JWT): Pending reviews only.
- **GET /reviews/:id** (CMS, JWT): One review.
- **PATCH /reviews/:id** (CMS, JWT): Update.
- **PUT /reviews/:id/approve**, **PUT /reviews/:id/reject** (CMS, JWT).
- **DELETE /reviews/:id** (CMS, JWT).
- **POST /reviews** (public): Create review (no auth). Body: productId, rating, customerName, title?, comment?.

---

## 10. Dashboard & Health

- **GET /dashboard/stats** (CMS, JWT): Stats for CMS dashboard (e.g. product count, category count, review count). Response: object with counts.
- **GET /health** (public): Health check. Response: `{ "status": "ok" }` or similar.

---

## Implementation checklist for any new or changed API

1. **Method and path** match the table (and existing `API_LIST.md`).
2. **Auth:** Public = no `Authorization`; CMS = JWT + role guard (ADMIN/EDITOR or MODERATOR as specified).
3. **Request:** Use DTOs (class-validator) for body/query; document required vs optional.
4. **Response:** Return the **exact shape** described above so CMS and landing do not need changes.
5. **Errors:** 400 validation message, 401 unauthorized, 404 not found, 500 server error. Prefer `{ "message": "string" }` for error body.
6. **CORS:** Allow frontend origins (e.g. CMS and landing URLs) for the methods you expose.

---

## Quick reference – Carousel response (public)

The landing page calls **GET /api/v1/carousel/slides** and expects:

```json
{
  "slides": [
    {
      "id": "optional-uuid",
      "title": "Premium Pro Series",
      "titleAr": "سلسلة برو المميزة",
      "subTitle": "Next-Generation Performance",
      "subTitleAr": "أداء الجيل القادم",
      "description": "Optional body text.",
      "descriptionAr": "نص عربي اختياري",
      "primaryCtaText": "Explore Product",
      "primaryCtaTextAr": "استكشف المنتج",
      "primaryCtaLink": "/catalogue",
      "secondaryCtaText": "Learn More",
      "secondaryCtaTextAr": "اعرف المزيد",
      "secondaryCtaLink": "/about",
      "mediaType": "image",
      "mediaUrl": "https://example.com/hero.jpg"
    }
  ]
}
```

Ensure **active slides only**, ordered by **display order**. Use this contract when implementing or modifying the carousel API.
