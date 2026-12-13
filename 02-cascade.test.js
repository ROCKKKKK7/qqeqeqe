const {
  Category, Product, Order, OrderItem,
  setupDatabase, createUser, createProduct, createOrder, createOrderItem,
} = require('./test.init');

setupDatabase();

describe('Уровень 2. Каскады (CASCADE)', () => {
  test('11. удаление пользователя каскадно удаляет его заказы', async () => {
    const user = await createUser();
    await createOrder({ userId: user.id });
    await createOrder({ userId: user.id });
    expect(await Order.count({ where: { userId: user.id } })).toBe(2);

    await user.destroy();

    expect(await Order.count({ where: { userId: user.id } })).toBe(0);
  });

  test('12. удаление пользователя каскадно удаляет заказы и их позиции', async () => {
    const user = await createUser();
    const order = await createOrder({ userId: user.id });
    await createOrderItem({ orderId: order.id });
    await createOrderItem({ orderId: order.id });
    expect(await OrderItem.count()).toBe(2);

    await user.destroy();

    expect(await Order.count()).toBe(0);
    expect(await OrderItem.count()).toBe(0);
  });

  test('13. удаление заказа каскадно удаляет его позиции', async () => {
    const order = await createOrder();
    const otherOrder = await createOrder();
    for (let i = 0; i < 3; i += 1) {
      await createOrderItem({ orderId: order.id });
    }
    await createOrderItem({ orderId: otherOrder.id });
    expect(await OrderItem.count({ where: { orderId: order.id } })).toBe(3);

    await order.destroy();

    expect(await OrderItem.count({ where: { orderId: order.id } })).toBe(0);
    expect(await OrderItem.count({ where: { orderId: otherOrder.id } })).toBe(1);
  });

  test('14. удаление пользователя не затрагивает товары и категории', async () => {
    const user = await createUser();
    const order = await createOrder({ userId: user.id });
    const product = await createProduct();
    await createOrderItem({ orderId: order.id, productId: product.id });
    const productsBefore = await Product.count();
    const categoriesBefore = await Category.count();

    await user.destroy();

    expect(await Product.count()).toBe(productsBefore);
    expect(await Category.count()).toBe(categoriesBefore);
  });

  test('15. удаление заказа одного пользователя не затрагивает заказы другого', async () => {
    const first = await createUser();
    const second = await createUser();
    const firstOrder = await createOrder({ userId: first.id });
    const secondOrder = await createOrder({ userId: second.id });
    await createOrderItem({ orderId: firstOrder.id });
    await createOrderItem({ orderId: secondOrder.id });

    await firstOrder.destroy();

    expect(await Order.count({ where: { userId: first.id } })).toBe(0);
    expect(await Order.count({ where: { userId: second.id } })).toBe(1);
    expect(await Order.findByPk(secondOrder.id)).not.toBeNull();
    expect(await OrderItem.count({ where: { orderId: secondOrder.id } })).toBe(1);
  });
});
