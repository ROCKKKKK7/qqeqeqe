const request = require('supertest');
const {
  Product, Order, OrderItem,
  setupDatabase, createUser, createProduct, createOrder, createOrderItem,
} = require('./test.init');
const app = require('../src/app');

setupDatabase();

const postOrder = (body) => request(app).post('/api/orders').send(body);

const expectNoOrders = async () => {
  expect(await Order.count()).toBe(0);
  expect(await OrderItem.count()).toBe(0);
};

describe('API заказов', () => {
  test('POST /api/orders создаёт заказ, уменьшает stock и считает totalAmount', async () => {
    const user = await createUser();
    const product = await createProduct({ price: 100, stock: 10 });

    const res = await postOrder({
      userId: user.id,
      items: [{ productId: product.id, quantity: 3 }],
    });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('pending');
    expect(Number(res.body.data.totalAmount)).toBe(300);
    expect(res.body.data.items).toHaveLength(1);

    await product.reload();
    expect(product.stock).toBe(7);
  });

  test('POST /api/orders с несуществующим userId возвращает 400 и не создаёт заказ', async () => {
    const product = await createProduct();

    const res = await postOrder({
      userId: 99999,
      items: [{ productId: product.id, quantity: 1 }],
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    await expectNoOrders();
  });

  test('POST /api/orders с несуществующим productId возвращает 400 и откатывает всё', async () => {
    const user = await createUser();
    const product = await createProduct({ stock: 10 });

    const res = await postOrder({
      userId: user.id,
      items: [
        { productId: product.id, quantity: 2 },
        { productId: 99999, quantity: 1 },
      ],
    });

    expect(res.status).toBe(400);
    await expectNoOrders();
    await product.reload();
    expect(product.stock).toBe(10);
  });

  test('GET /api/orders/:id возвращает заказ с пользователем, позициями и товарами', async () => {
    const user = await createUser({ email: 'buyer@example.com' });
    const product = await createProduct({ name: 'Клавиатура', sku: 'KB-1' });
    const order = await createOrder({ userId: user.id });
    await createOrderItem({ orderId: order.id, productId: product.id });

    const res = await request(app).get(`/api/orders/${order.id}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('buyer@example.com');
    expect(res.body.data.items[0].product.sku).toBe('KB-1');
    expect(res.body.data.items[0].product.name).toBe('Клавиатура');
  });

  test('DELETE /api/orders/:id возвращает 204 и каскадно удаляет позиции', async () => {
    const order = await createOrder();
    const product = await createProduct();
    await createOrderItem({ orderId: order.id, productId: product.id });

    const res = await request(app).delete(`/api/orders/${order.id}`);

    expect(res.status).toBe(204);
    await expectNoOrders();
    expect(await Product.count()).toBe(1);
  });

  test('POST /api/orders без userId возвращает 400', async () => {
    const product = await createProduct();

    const res = await postOrder({ items: [{ productId: product.id, quantity: 1 }] });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    await expectNoOrders();
  });

  test('POST /api/orders не изменяет stock, если заказ не создан из-за ошибки', async () => {
    const user = await createUser();
    const product = await createProduct({ stock: 5 });

    const res = await postOrder({
      userId: user.id,
      items: [{ productId: product.id, quantity: 10 }],
    });

    expect(res.status).toBe(400);
    await product.reload();
    expect(product.stock).toBe(5);
    expect(await Order.count()).toBe(0);
  });
});
