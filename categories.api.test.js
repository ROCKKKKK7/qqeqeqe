const request = require('supertest');
const {
  Category,
  setupDatabase, createCategory, createProduct,
} = require('./test.init');
const app = require('../src/app');

setupDatabase();

describe('API категорий', () => {
  test('POST /api/categories создаёт категорию и возвращает 201 с data', async () => {
    const res = await request(app)
      .post('/api/categories')
      .send({ name: 'Книги', slug: 'books' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toEqual(expect.any(Number));
    expect(res.body.data.slug).toBe('books');
  });

  test('POST /api/categories возвращает 409 при дубликате slug с другим именем', async () => {
    await createCategory({ name: 'Книги', slug: 'books' });

    const res = await request(app)
      .post('/api/categories')
      .send({ name: 'Журналы', slug: 'books' });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(await Category.count()).toBe(1);
  });

  test('DELETE /api/categories/:id возвращает 404 для несуществующего id', async () => {
    const res = await request(app).delete('/api/categories/99999');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('DELETE /api/categories/:id возвращает 409, если в категории есть товары', async () => {
    const category = await createCategory();
    await createProduct({ categoryId: category.id });

    const res = await request(app).delete(`/api/categories/${category.id}`);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/products/i);
    expect(await Category.findByPk(category.id)).not.toBeNull();
  });
});
