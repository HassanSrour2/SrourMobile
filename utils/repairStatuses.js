// Must match the `status` ENUM on repair_requests / repair_updates in schema.sql.
const REPAIR_STATUSES = [
  'received',
  'diagnosing',
  'waiting_approval',
  'in_repair',
  'ready_for_pickup',
  'completed',
  'cancelled',
];

module.exports = { REPAIR_STATUSES };
