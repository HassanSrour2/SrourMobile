// Must match the `status` ENUM on orders in schema.sql.
const ORDER_STATUSES = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled'];

module.exports = { ORDER_STATUSES };
