process.env.NODE_ENV = 'test';

const models = require('../src/models');

const { sequelize, User, Category, Product, Order, OrderItem } = models;

function setupDatabase() {
  beforeEach(async () => {
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    await sequelize.close();
  });
}

let seq = 0;

const createUser = (data = {}) => {
  seq += 1;
  return User.create({ name: `User ${seq}`, email: `user${seq}@example.com`, ...data });
};

const createCategory = (data = {}) => {
  seq += 1;
  return Category.create({ name: `Category ${seq}`, slug: `category-${seq}`, ...data });
};

const createProduct = async (data = {}) => {
  const categoryId = data.categoryId ?? (await createCategory()).id;
  seq += 1;
  return Product.create({
    name: `Product ${seq}`,
    sku: `SKU-${seq}`,
    price: 100,
    stock: 10,
    ...data,
    categoryId,
  });
};

const createOrder = async (data = {}) => {
  const userId = data.userId ?? (await createUser()).id;
  return Order.create({ ...data, userId });
};

const createOrderItem = async (data = {}) => {
  const orderId = data.orderId ?? (await createOrder()).id;
  const productId = data.productId ?? (await createProduct()).id;
  return OrderItem.create({ quantity: 1, unitPrice: 100, ...data, orderId, productId });
};

module.exports = {
  ...models,
  setupDatabase,
  createUser,
  createCategory,
  createProduct,
  createOrder,
  createOrderItem,
};
