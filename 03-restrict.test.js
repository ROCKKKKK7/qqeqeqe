const {
  Category, Product, OrderItem,
  setupDatabase, createCategory, createProduct, createOrder, createOrderItem,
} = require('./test.init');

setupDatabase();

const FK_ERROR = { name: 'SequelizeForeignKeyConstraintError' };

describe('Уровень 3. Ограничения RESTRICT', () => {
  test('16. нельзя удалить категорию, в которой есть товары', async () => {
    const category = await createCategory();
    await createProduct({ categoryId: category.id });

    await expect(category.destroy()).rejects.toMatchObject(FK_ERROR);
    expect(await Category.count()).toBe(1);
    expect(await Product.count()).toBe(1);
  });

  test('17. можно удалить категорию после удаления всех её товаров', async () => {
    const category = await createCategory();
    await createProduct({ categoryId: category.id });
    await createProduct({ categoryId: category.id });

    await Product.destroy({ where: { categoryId: category.id } });
    await category.destroy();

    expect(await Category.count()).toBe(0);
  });

  test('18. нельзя удалить товар, который присутствует в заказе', async () => {
    const product = await createProduct();
    await createOrderItem({ productId: product.id });

    await expect(product.destroy()).rejects.toMatchObject(FK_ERROR);
    expect(await Product.count()).toBe(1);
    expect(await OrderItem.count()).toBe(1);
  });

  test('19. можно удалить товар, который не входит ни в один заказ', async () => {
    const product = await createProduct();

    await product.destroy();

    expect(await Product.count()).toBe(0);
  });

  test('20. удаление заказа снимает RESTRICT с товара', async () => {
    const product = await createProduct();
    const order = await createOrder();
    await createOrderItem({ orderId: order.id, productId: product.id });
    await expect(product.destroy()).rejects.toMatchObject(FK_ERROR);

    await order.destroy();
    await product.destroy();

    expect(await Product.count()).toBe(0);
  });
});
