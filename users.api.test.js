const request = require('supertest');
const {
  User,
  setupDatabase, createUser, createOrder, createOrderItem,
} = require('./test.init');
const app = require('../src/app');

setupDatabase();

describe('API пользователей', () => {
  test('POST /api/users по умолчанию присваивает роль customer', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Анна', email: 'anna@example.com' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.role).toBe('customer');
  });

  test('POST /api/users сохраняет явно заданную роль admin', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Борис', email: 'boris@example.com', role: 'admin' });

    expect(res.status).toBe(201);
    expect(res.body.data.role).toBe('admin');

    const saved = await User.findByPk(res.body.data.id);
    expect(saved.role).toBe('admin');
  });

  test('GET /api/users/:id возвращает пользователя с заказами и позициями', async () => {
    const user = await createUser();
    const order = await createOrder({ userId: user.id });
    await createOrderItem({ orderId: order.id });
    await createOrderItem({ orderId: order.id });

    const res = await request(app).get(`/api/users/${user.id}`);

    expect(res.status).toBe(200);
    expect(res.body.data.orders).toHaveLength(1);
    expect(res.body.data.orders[0].items).toHaveLength(2);
  });

  test('GET /api/users/:id возвращает 404 для несуществующего id', async () => {
    const res = await request(app).get('/api/users/99999');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('DELETE /api/users/:id возвращает 204 и удаляет запись', async () => {
    const user = await createUser();

    const res = await request(app).delete(`/api/users/${user.id}`);

    expect(res.status).toBe(204);
    expect(await User.findByPk(user.id)).toBeNull();
  });
});
