# Source Asia Backend Assignment

This is the completed assignment for the Source Asia Backend Challenge. It is built using **Node.js, TypeScript, and Express**. 
Node.js was chosen because its single-threaded event loop inherently avoids race conditions when dealing with synchronous in-memory data structures. This elegantly satisfies the "correctness under concurrent requests" requirement of Part 1.

## How to Run

### Prerequisites
- Node.js (v14+ recommended)

### Setup & Start
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server (auto-reloads on changes):
   ```bash
   npm run dev
   ```
   Or start it normally:
   ```bash
   npm start
   ```

The server will be running at `http://localhost:3000`.

---

## Part 1: Rate-limited API

A sliding window rate limiting algorithm is used, which stores precise timestamps of the last 5 valid requests.

### `POST /request`
Validates input and limits users to 5 requests per minute.

```bash
curl -X POST http://localhost:3000/request \
  -H "Content-Type: application/json" \
  -d '{"user_id": "user123", "payload": {"foo": "bar"}}'
```
**Expected Response (201):** `{"status":"accepted","message":"Request successfully processed","user_id":"user123"}`
**Expected Response (429 - Too Many Requests):** `{"error":"Too Many Requests","message":"Maximum of 5 requests per minute exceeded."}`

### `GET /stats`
Returns current statistics (accepted in the current 1-minute window, and cumulative rejected requests).

```bash
curl http://localhost:3000/stats
```

---

## Part 2: Product Catalog with Media

### Data Model & Performance
- **Storage:** `products` are stored in an array to preserve insertion order (useful for pagination), and in a Map (`id -> Product`) for $O(1)$ detail lookups. We also maintain a `sku -> id` Map to enforce SKU uniqueness in $O(1)$ time.
- **Performance:** `GET /products` slices the main array to enforce limit/offset, and maps over the slice to only return `image_count` and `video_count` rather than serializing all 10,000+ media URLs, keeping the list endpoint extremely fast.

### `POST /products`
Creates a product.
```bash
curl -X POST http://localhost:3000/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Widget A",
    "sku": "SKU-001",
    "image_urls": ["https://cdn.example.com/products/sku-001/img-1.jpg"]
  }'
```

### `GET /products`
List view with pagination.
```bash
curl "http://localhost:3000/products?limit=10&offset=0"
```

### `GET /products/:id`
Detail view returning all media arrays.
```bash
# Replace {id} with actual ID
curl http://localhost:3000/products/{id}
```

### `POST /products/:id/media`
Append new media URLs to a product.
```bash
curl -X POST http://localhost:3000/products/{id}/media \
  -H "Content-Type: application/json" \
  -d '{
    "video_urls": ["https://cdn.example.com/products/sku-001/demo.mp4"]
  }'
```

---

## Production Limitations
Because this implementation uses purely in-memory data structures:
1. **Data Loss:** All rate-limiting state and product data will be lost when the application restarts.
2. **Multi-Instance:** If deployed across multiple instances (e.g., Kubernetes or PM2 cluster), each instance will have its own memory store. A user could hit 5 requests on Instance A and 5 requests on Instance B.
3. **Memory Leaks:** Over a long period with millions of products, Node.js could run out of heap memory.

**How to fix for Production:**
1. **Rate Limiting:** Use Redis to store rate-limiting counters. Redis provides built-in expiration and is accessible across all horizontal app instances.
2. **Storage:** Use a relational database like PostgreSQL. Products would be stored in a `products` table.
3. **Media Storage:** Media URLs would be stored in a `product_media` table with a foreign key to `products`. We'd then serve the actual files through an S3 bucket fronted by a CDN like Cloudflare or CloudFront.
