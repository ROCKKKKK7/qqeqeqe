const {
  User, Product, Order, OrderItem, Category,
  setupDatabase, createUser, createCategory, createProduct, createOrder, createOrderItem,
} = require('./test.init');

setupDatabase();

describe('Уровень 4. Ассоциации и агрегаты', () => {
  test('21. Order.findAll с include items и product возвращает полную структуру заказа', async () => {
    const product = await createProduct({ name: 'Клавиатура' });
    const order = await createOrder();
    await createOrderItem({ orderId: order.id, productId: product.id, quantity: 3 });

    const orders = await Order.findAll({
      include: [{ model: OrderItem, as: 'items', include: [{ model: Product, as: 'product' }] }],
    });

    expect(orders).toHaveLength(1);
    expect(orders[0].items).toHaveLength(1);
    expect(orders[0].items[0].product.name).toBe('Клавиатура');
    expect(orders[0].items[0].quantity).toBe(3);
  });

  test('22. User.findByPk с include orders и items возвращает все заказы пользователя', async () => {
    const user = await createUser();
    const first = await createOrder({ userId: user.id });
    const second = await createOrder({ userId: user.id });
    await createOrderItem({ orderId: first.id });
    await createOrderItem({ orderId: first.id });
    await createOrderItem({ orderId: second.id });
    await createOrderItem(); // чужой заказ не должен попасть в результат

    const loaded = await User.findByPk(user.id, {
      include: [{ model: Order, as: 'orders', include: [{ model: OrderItem, as: 'items' }] }],
      order: [[{ model: Order, as: 'orders' }, 'id', 'ASC']],
    });

    expect(loaded.orders).toHaveLength(2);
    expect(loaded.orders[0].items).toHaveLength(2);
    expect(loaded.orders[1].items).toHaveLength(1);
  });

  test('23. Product.findAll с include category и where по slug возвращает только товары категории', async () => {
    const books = await createCategory({ slug: 'books' });
    const games = await createCategory({ slug: 'games' });
    const first = await createProduct({ categoryId: books.id });
    const second = await createProduct({ categoryId: books.id });
    await createProduct({ categoryId: games.id });

    const products = await Product.findAll({
      include: [{ model: Category, as: 'category', where: { slug: 'books' } }],
      order: [['id', 'ASC']],
    });

    expect(products.map((p) => p.id)).toEqual([first.id, second.id]);
    expect(products.every((p) => p.category.slug === 'books')).toBe(true);
  });

  test('24. Product.findAll с active: false возвращает только неактивные товары', async () => {
    await createProduct({ active: true });
    await createProduct();
    const first = await createProduct({ active: false });
    const second = await createProduct({ active: false });

    const products = await Product.findAll({ where: { active: false }, order: [['id', 'ASC']] });

    expect(products.map((p) => p.id)).toEqual([first.id, second.id]);
    expect(products.every((p) => p.active === false)).toBe(true);
  });
});
