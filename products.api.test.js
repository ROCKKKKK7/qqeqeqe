const request = require('supertest');
const {
  Product,
  setupDatabase, createCategory, createProduct,
} = require('./test.init');
const app = require('../src/app');

setupDatabase();

describe('API товаров', () => {
  test('GET /api/products?active=false возвращает только неактивные товары', async () => {
    await createProduct({ active: true });
    const hidden = await createProduct({ active: false });

    const res = await request(app).get('/api/products?active=false');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].id).toBe(hidden.id);
    expect(res.body.data[0].active).toBe(false);
  });

  test('GET /api/products?category=slug возвращает только товары категории', async () => {
    const books = await createCategory({ slug: 'books' });
    const games = await createCategory({ slug: 'games' });
    await createProduct({ categoryId: books.id });
    await createProduct({ categoryId: books.id });
    await createProduct({ categoryId: games.id });

    const res = await request(app).get('/api/products?category=books');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    res.body.data.forEach((product) => {
      expect(product.category.slug).toBe('books');
    });
  });

  test('GET /api/products/:id возвращает товар с вложенной категорией', async () => {
    const category = await createCategory({ name: 'Электроника' });
    const product = await createProduct({ categoryId: category.id });

    const res = await request(app).get(`/api/products/${product.id}`);

    expect(res.status).toBe(200);
    expect(res.body.data.category.name).toBe('Электроника');
  });

  test('GET /api/products/:id возвращает 404 для несуществующего id', async () => {
    const res = await request(app).get('/api/products/99999');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/products возвращает 409 при дубликате SKU', async () => {
    const category = await createCategory();
    const body = { name: 'Мышь', sku: 'MOUSE-1', price: 500, categoryId: category.id };

    const first = await request(app).post('/api/products').send(body);
    const second = await request(app).post('/api/products').send(body);

    expect(first.status).toBe(201);
    expect(second.status).toBe(409);
    expect(second.body.success).toBe(false);
    expect(await Product.count()).toBe(1);
  });
});
