// Helpers the EJS views use to display data. app.js exposes this file to every
// view as `fmt` (e.g. <%= fmt.money(product.price) %>).

// The database stores UTC; shoppers see the store's local time.
const TIME_ZONE = process.env.STORE_TIMEZONE || 'Asia/Beirut';

const WHOLE_MONEY = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const CENTS_MONEY = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

// $1,580 for whole amounts, $1,580.50 otherwise.
function money(amount) {
  const value = Number(amount);
  if (Number.isNaN(value)) return '';
  return Number.isInteger(value) ? WHOLE_MONEY.format(value) : CENTS_MONEY.format(value);
}

const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TIME_ZONE });
const DATE_TIME = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TIME_ZONE,
});

function date(value) {
  return value ? DATE.format(new Date(value)) : '';
}

function dateTime(value) {
  return value ? DATE_TIME.format(new Date(value)) : '';
}

// 'in_repair' -> 'In repair', 'cash_on_delivery' -> 'Cash on delivery'
function label(value) {
  const text = String(value || '').replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Colour family of a status chip (.status-success, .status-warn ... in site.css).
const TONES = {
  // orders
  pending: 'warn', paid: 'info', processing: 'info', shipped: 'info', delivered: 'success', cancelled: 'danger',
  // repairs
  received: 'info', diagnosing: 'info', waiting_approval: 'warn', in_repair: 'info',
  ready_for_pickup: 'success', completed: 'success',
  // payments
  failed: 'danger', refunded: 'neutral',
  // stock movements
  restock: 'success', sale: 'info', return: 'warn', adjustment: 'neutral',
  // roles
  admin: 'info', customer: 'neutral',
};

function tone(status) {
  return TONES[status] || 'neutral';
}

// The description column holds one spec per line; the product page shows them as bullets.
function specLines(description) {
  return String(description || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

// Builds "?a=1&b=2" from an object, skipping empty values. Used by filters and pagination links.
function qs(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, value);
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

module.exports = { money, date, dateTime, label, tone, specLines, qs };
