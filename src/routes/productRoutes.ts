import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { productStore, productStoreMap, productSkuMap } from '../store/memoryStore';
import { Product } from '../types';

export const productRouter = Router();

const MAX_URLS = 20;

// Validation schemas
const urlSchema = z.string().url().max(2048).refine(url => url.startsWith('http://') || url.startsWith('https://'), {
  message: 'URL must start with http:// or https://'
});

const createProductSchema = z.object({
  name: z.string().min(1, "Name is required"),
  sku: z.string().min(1, "SKU is required"),
  image_urls: z.array(urlSchema).max(MAX_URLS, `Max ${MAX_URLS} image URLs allowed`).optional().default([]),
  video_urls: z.array(urlSchema).max(MAX_URLS, `Max ${MAX_URLS} video URLs allowed`).optional().default([])
});

const appendMediaSchema = z.object({
  image_urls: z.array(urlSchema).max(MAX_URLS, `Max ${MAX_URLS} image URLs allowed`).optional().default([]),
  video_urls: z.array(urlSchema).max(MAX_URLS, `Max ${MAX_URLS} video URLs allowed`).optional().default([])
}).refine(data => data.image_urls.length > 0 || data.video_urls.length > 0, {
  message: 'At least one of image_urls or video_urls must be provided and non-empty'
});

productRouter.post('/', (req: Request, res: Response): any => {
  const result = createProductSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: 'Validation failed', details: result.error.issues || result.error });
  }

  const { name, sku, image_urls, video_urls } = result.data;

  if (productSkuMap.has(sku)) {
    return res.status(409).json({ error: 'Conflict', message: `Product with SKU ${sku} already exists` });
  }

  const id = uuidv4();
  const newProduct: Product = {
    id,
    name,
    sku,
    image_urls,
    video_urls,
    created_at: new Date().toISOString()
  };

  productStore.push(newProduct);
  productStoreMap.set(id, newProduct);
  productSkuMap.set(sku, id);

  return res.status(201).json(newProduct);
});

productRouter.get('/', (req: Request, res: Response): any => {
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const offset = parseInt(req.query.offset as string) || 0;

  if (offset < 0 || limit < 1) {
    return res.status(400).json({ error: 'Invalid pagination parameters' });
  }

  const paginatedProducts = productStore.slice(offset, offset + limit);
  
  // Transform to list view
  const listItems = paginatedProducts.map(p => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    image_count: p.image_urls.length,
    video_count: p.video_urls.length,
    created_at: p.created_at
  }));

  return res.json({
    data: listItems,
    pagination: {
      total: productStore.length,
      limit,
      offset
    }
  });
});

productRouter.get('/:id', (req: Request, res: Response): any => {
  const product = productStoreMap.get(req.params.id as string);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }
  return res.json(product);
});

productRouter.post('/:id/media', (req: Request, res: Response): any => {
  const product = productStoreMap.get(req.params.id as string);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const result = appendMediaSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: 'Validation failed', details: result.error.issues || result.error });
  }

  const { image_urls, video_urls } = result.data;

  // Append new media
  product.image_urls.push(...image_urls);
  product.video_urls.push(...video_urls);

  return res.json({
    message: 'Media appended successfully',
    product: {
      id: product.id,
      image_count: product.image_urls.length,
      video_count: product.video_urls.length
    }
  });
});
