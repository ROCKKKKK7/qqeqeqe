const {
  User, Category, Product, OrderItem,
  setupDatabase, createCategory, createProduct, createOrder,
} = require('./test.init');

setupDatabase();

describe('Уровень 1. Ограничения моделей', () => {
  test('1. создаёт пользователя с валидными данными и возвращает id', async () => {
    const user = await User.create({ name: 'Анна', email: 'anna@example.com' });

    expect(user.id).toEqual(expect.any(Number));
    expect(user.role).toBe('customer');
  });

  test('2. отклоняет создание пользователя с невалидным email', async () => {
    await expect(User.create({ name: 'Анна', email: 'not-an-email' }))
      .rejects.toMatchObject({
        name: 'SequelizeValidationError',
        errors: [expect.objectContaining({ path: 'email' })],
      });
  });

  test('3. отклоняет создание пользователя с дублирующимся email', async () => {
    await User.create({ name: 'Анна', email: 'anna@example.com' });

    await expect(User.create({ name: 'Борис', email: 'anna@example.com' }))
      .rejects.toMatchObject({ name: 'SequelizeUniqueConstraintError' });
    expect(await User.count()).toBe(1);
  });

  test('4. создаёт категорию и отклоняет дубликаты по slug и по name', async () => {
    const category = await Category.create({ name: 'Книги', slug: 'books' });
    expect(category.id).toEqual(expect.any(Number));

    // тот же slug, другое name
    await expect(Category.create({ name: 'Другое имя', slug: 'books' }))
      .rejects.toMatchObject({
        name: 'SequelizeUniqueConstraintError',
        errors: [expect.objectContaining({ path: 'slug' })],
      });

    // то же name, другой slug
    await expect(Category.create({ name: 'Книги', slug: 'other-slug' }))
      .rejects.toMatchObject({
        name: 'SequelizeUniqueConstraintError',
        errors: [expect.objectContaining({ path: 'name' })],
      });

    expect(await Category.count()).toBe(1);
  });

  test('5. отклоняет создание продукта с отрицательной ценой', async () => {
    await expect(createProduct({ price: -10 })).rejects.toMatchObject({
      name: 'SequelizeValidationError',
      errors: [expect.objectContaining({ path: 'price', validatorKey: 'min' })],
    });
  });

  test('6. отклоняет создание продукта с отрицательным stock', async () => {
    await expect(createProduct({ stock: -5 })).rejects.toMatchObject({
      name: 'SequelizeValidationError',
      errors: [expect.objectContaining({ path: 'stock', validatorKey: 'min' })],
    });
  });

  test('7. создаёт продукт с валидной категорией и корректно связывает', async () => {
    const category = await createCategory();
    const product = await createProduct({ categoryId: category.id });

    expect(product.categoryId).toBe(category.id);
    const loaded = await Product.findByPk(product.id, { include: 'category' });
    expect(loaded.category.id).toBe(category.id);
  });

  test('8. отклоняет создание продукта с несуществующим categoryId', async () => {
    await expect(createProduct({ categoryId: 9999 }))
      .rejects.toMatchObject({ name: 'SequelizeForeignKeyConstraintError' });
    expect(await Product.count()).toBe(0);
  });

  test('9. отклоняет создание OrderItem с quantity = 0', async () => {
    const order = await createOrder();
    const product = await createProduct();

    await expect(OrderItem.create({
      orderId: order.id, productId: product.id, quantity: 0, unitPrice: 100,
    })).rejects.toMatchObject({
      name: 'SequelizeValidationError',
      errors: [expect.objectContaining({ path: 'quantity', validatorKey: 'min' })],
    });
  });

  test('10. отклоняет создание OrderItem с несуществующим productId', async () => {
    const order = await createOrder();

    await expect(OrderItem.create({
      orderId: order.id, productId: 9999, quantity: 1, unitPrice: 100,
    })).rejects.toMatchObject({ name: 'SequelizeForeignKeyConstraintError' });
    expect(await OrderItem.count()).toBe(0);
  });
});
