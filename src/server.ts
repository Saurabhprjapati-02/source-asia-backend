import express from 'express';
import cors from 'cors';
import { rateLimitRouter } from './routes/rateLimitRoutes';
import { productRouter } from './routes/productRoutes';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Part 1: Rate Limiting
app.use('/', rateLimitRouter);

// Part 2: Product Catalog
app.use('/products', productRouter);

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
