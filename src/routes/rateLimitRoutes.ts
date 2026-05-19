import { Router, Request, Response } from 'express';
import { rateLimitStore } from '../store/memoryStore';

export const rateLimitRouter = Router();

const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS = 5;

rateLimitRouter.post('/request', (req: Request, res: Response): any => {
  const { user_id, payload } = req.body;

  if (!user_id || typeof user_id !== 'string' || user_id.trim() === '') {
    return res.status(400).json({ error: 'user_id is required and must be a non-empty string' });
  }

  if (payload === undefined) {
    return res.status(400).json({ error: 'payload is required' });
  }

  const now = Date.now();
  
  if (!rateLimitStore.has(user_id)) {
    rateLimitStore.set(user_id, { timestamps: [], rejectedCount: 0 });
  }
  
  const userData = rateLimitStore.get(user_id)!;
  
  // Filter out timestamps older than the window
  userData.timestamps = userData.timestamps.filter(ts => now - ts < WINDOW_MS);
  
  if (userData.timestamps.length >= MAX_REQUESTS) {
    userData.rejectedCount += 1;
    return res.status(429).json({ 
      error: 'Too Many Requests', 
      message: `Maximum of ${MAX_REQUESTS} requests per minute exceeded.` 
    });
  }
  
  // Accept the request
  userData.timestamps.push(now);
  
  return res.status(201).json({
    status: 'accepted',
    message: 'Request successfully processed',
    user_id
  });
});

rateLimitRouter.get('/stats', (req: Request, res: Response) => {
  const now = Date.now();
  const stats: Record<string, { accepted_in_window: number, cumulative_rejected: number }> = {};
  
  for (const [userId, data] of rateLimitStore.entries()) {
    // Optionally clean up the timestamps for an accurate read
    data.timestamps = data.timestamps.filter(ts => now - ts < WINDOW_MS);
    
    stats[userId] = {
      accepted_in_window: data.timestamps.length,
      cumulative_rejected: data.rejectedCount
    };
  }
  
  res.json({
    global_totals: {
      users_tracked: rateLimitStore.size
    },
    user_stats: stats
  });
});
