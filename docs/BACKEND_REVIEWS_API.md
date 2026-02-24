# Reviews API (CMS)

Reviews API for the CMS: list, create, update, approve, reject, and delete reviews.

**Base path:** `/api/v1/reviews` (or whatever `API_PREFIX` is set to). All endpoints require JWT and roles `ADMIN`, `EDITOR`, or `MODERATOR` unless noted.

---

## List reviews

**Request**

- **Method:** `GET`
- **Path:** `/reviews`
- **Query (all optional):**
  - `page` (number, default 1)
  - `limit` (number, default 10)
  - `search` (string) – search in customer name, title, comment
  - `status` – `PENDING` | `APPROVED` | `REJECTED`
  - `rating` – number 1–5
  - `productId` – filter by product ID
  - `dateFrom` – ISO 8601 date (inclusive)
  - `dateTo` – ISO 8601 date (inclusive)

**Response**

- **Status:** `200`
- **Body:**

```json
{
  "data": [
    {
      "id": "string",
      "productId": "string | null",
      "product": { "id": "string", "name": "string" } | null,
      "customerName": "string",
      "customerEmail": "string | null",
      "rating": 1,
      "title": "string | null",
      "comment": "string | null",
      "description": "string | null",
      "images": ["string"],
      "status": "PENDING | APPROVED | REJECTED",
      "createdAt": "ISO 8601 string",
      "updatedAt": "ISO 8601 string"
    }
  ],
  "meta": {
    "total": 0,
    "page": 1,
    "limit": 10,
    "totalPages": 0
  }
}
```

---

## Get one review

**Request**

- **Method:** `GET`
- **Path:** `/reviews/:id`

**Response**

- **Status:** `200`
- **Body:** Single review object (same shape as list items above).

---

## Create review

**Request**

- **Method:** `POST`
- **Path:** `/reviews`
- **Body (JSON):**
  - `productId` (optional)
  - `customerName` (required)
  - `customerEmail` (optional)
  - `rating` (required, 1–5)
  - `title` (optional)
  - `comment` (optional)
  - `description` (optional)
  - `images` (optional, array of strings)
  - `status` (optional; if omitted, defaults to `PENDING`)

**Response**

- **Status:** `201`
- **Body:** Created review object (same shape as list items).

---

## Update review

**Request**

- **Method:** `PATCH`
- **Path:** `/reviews/:id`
- **Body (JSON):** Same fields as create; all optional (partial update).

**Response**

- **Status:** `200`
- **Body:** Updated review object (same shape as list items).

---

## Approve review

**Request**

- **Method:** `PUT`
- **Path:** `/reviews/:id/approve`
- **Body:** Empty or `{}`

**Response**

- **Status:** `200`
- **Body:** Review object with `status: "APPROVED"`.

---

## Reject review

**Request**

- **Method:** `PUT`
- **Path:** `/reviews/:id/reject`
- **Body:** Empty or `{}`

**Response**

- **Status:** `200`
- **Body:** Review object with `status: "REJECTED"`.

---

## Delete review

**Request**

- **Method:** `DELETE`
- **Path:** `/reviews/:id`

**Response**

- **Status:** `204` (no body) or `200` with no body.

---

## Review object shape (shared)

Used in list, get one, create, update, approve, and reject responses:

```ts
{
  "id": "string",
  "productId": "string | null",
  "product": { "id": "string", "name": "string" } | null,
  "customerName": "string",
  "customerEmail": "string | null",
  "rating": 1,
  "title": "string | null",
  "comment": "string | null",
  "description": "string | null",
  "images": ["string"],
  "status": "PENDING | APPROVED | REJECTED",
  "createdAt": "ISO 8601 string",
  "updatedAt": "ISO 8601 string"
}
```
