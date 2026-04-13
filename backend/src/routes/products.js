const { Router } = require('express');
const { v4: uuidv4 } = require('uuid');
const valkey = require('../db/valkey');

const router = Router();

const PRODUCTS_SET = 'products';

// GET /api/products — retrieve all products
router.get('/', async (req, res) => {
  try {
    const ids = await valkey.smembers(PRODUCTS_SET);
    if (ids.length === 0) return res.json([]);

    const pipeline = valkey.pipeline();
    ids.forEach((id) => pipeline.hgetall(`product:${id}`));
    const results = await pipeline.exec();

    const products = results
      .map(([err, data]) => (err || !data || Object.keys(data).length === 0 ? null : data))
      .filter(Boolean);

    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to retrieve products' });
  }
});

// POST /api/products — add a new product
router.post('/', async (req, res) => {
  try {
    const { name, price, description } = req.body;

    if (!name || price === undefined) {
      return res.status(400).json({ error: 'name and price are required' });
    }

    const id = uuidv4();
    const product = {
      id,
      name: String(name),
      price: String(price),
      description: description ? String(description) : '',
    };

    await valkey.pipeline()
      .hset(`product:${id}`, product)
      .sadd(PRODUCTS_SET, id)
      .exec();

    res.status(201).json(product);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add product' });
  }
});

// PUT /api/products/:id — update an existing product
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const exists = await valkey.sismember(PRODUCTS_SET, id);
    if (!exists) return res.status(404).json({ error: 'Product not found' });

    const { name, price, description } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = String(name);
    if (price !== undefined) updates.price = String(price);
    if (description !== undefined) updates.description = String(description);

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No fields provided to update' });
    }

    await valkey.hset(`product:${id}`, updates);
    const updated = await valkey.hgetall(`product:${id}`);
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// DELETE /api/products/:id — delete a product
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const exists = await valkey.sismember(PRODUCTS_SET, id);
    if (!exists) return res.status(404).json({ error: 'Product not found' });

    await valkey.pipeline()
      .del(`product:${id}`)
      .srem(PRODUCTS_SET, id)
      .exec();

    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

module.exports = router;
