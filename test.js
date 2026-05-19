(async () => {
  console.log("Testing POST /request (Rate Limit)");
  for(let i=0; i<6; i++) {
    const res = await fetch('http://localhost:3000/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: 'test-user', payload: { a: i } })
    });
    console.log(`Req ${i+1}:`, res.status, await res.text());
  }

  console.log("\nTesting GET /stats");
  const statsRes = await fetch('http://localhost:3000/stats');
  console.log(await statsRes.json());

  console.log("\nTesting POST /products");
  const prodRes = await fetch('http://localhost:3000/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Test Product',
      sku: 'SKU-001',
      image_urls: ['http://example.com/1.jpg']
    })
  });
  const product = await prodRes.json();
  console.log('Created product:', product);

  console.log("\nTesting GET /products");
  const listRes = await fetch('http://localhost:3000/products');
  console.log(await listRes.json());
})();
