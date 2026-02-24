# Add product via cURL

Use these after the server is running and you have run the seed (`npm run prisma:seed`).

## 1. Login to get a JWT

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@crown-excel.com","password":"password123"}'
```

Copy the `accessToken` from the response.

## 2. Create a product

Replace `YOUR_JWT_TOKEN` with the token from step 1.  
Use a catalogue ID from seed: `seed-catalogue-power-tools` or `seed-catalogue-safety`.

```bash
curl -X POST http://localhost:3000/api/v1/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "name": "Wireless Impact Wrench IW-300",
    "sku": "IW-300-001",
    "price": 189.99,
    "catalogueId": "seed-catalogue-power-tools",
    "tagline": "High torque, cordless",
    "description": "Compact impact wrench for automotive and construction.",
    "discount": 5,
    "brand": "Crown Pro",
    "status": "DRAFT",
    "images": ["/uploads/placeholder.png"],
    "specs": ["Torque:350Nm", "Battery:20V"],
    "specifications": [
      {"label": "Max Torque", "value": "350 Nm", "order": 0},
      {"label": "Warranty", "value": "2 years", "order": 1}
    ]
  }'
```

## One-liner (login + create)

```bash
TOKEN=$(curl -s -X POST http://localhost:3000/api/v1/auth/login -H "Content-Type: application/json" -d '{"email":"admin@crown-excel.com","password":"password123"}' | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4) && \
curl -X POST http://localhost:3000/api/v1/products -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"name":"Test Product","sku":"TEST-SKU-001","price":99.99,"catalogueId":"seed-catalogue-power-tools"}'
```

## Run the seed (creates users, catalogues, and 3 sample products)

```bash
npm run prisma:seed
```

Or:

```bash
npx prisma db seed
```

Seed creates:
- **Users:** admin@crown-excel.com / password123 (ADMIN), editor@crown-excel.com (EDITOR)
- **Catalogue items:** `seed-catalogue-power-tools`, `seed-catalogue-safety`
- **Products:** 3 sample products in "Power Tools" catalogue
