const productsModel = require('../../models/products.model');
const categoriesModel = require('../../models/categories.model');
const httpError = require('../../utils/httpError');
const { pageNumber, idParam, text, amount } = require('../../utils/pageHelpers');

const PAGE_SIZE = 9;

// ?sort=... in the shop page -> what paginate() needs.
const SORTS = {
  newest: { sortBy: 'product_id', order: 'desc', label: 'Newest first' },
  price_asc: { sortBy: 'price', order: 'asc', label: 'Price: low to high' },
  price_desc: { sortBy: 'price', order: 'desc', label: 'Price: high to low' },
  name_asc: { sortBy: 'name', order: 'asc', label: 'Name: A to Z' },
};

// GET /
async function home(req, res) {
  const [bestSellers, categories] = await Promise.all([
    productsModel.findBestSellers(3),
    categoriesModel.findAllWithImage(),
  ]);
  res.render('home', { title: 'Phones, tablets and repairs', bestSellers, categories });
}

// GET /shop?category=&search=&sort=&minPrice=&maxPrice=&page=
async function shop(req, res) {
  const sort = SORTS[req.query.sort] ? req.query.sort : 'newest';
  const filters = {
    category: text(req.query.category),
    search: text(req.query.search),
    minPrice: amount(req.query.minPrice),
    maxPrice: amount(req.query.maxPrice),
  };

  const result = await productsModel.findAll(filters, {
    page: pageNumber(req.query.page),
    limit: PAGE_SIZE,
    sortBy: SORTS[sort].sortBy,
    order: SORTS[sort].order,
  });

  const heading = filters.category || (filters.search ? `Results for "${filters.search}"` : 'All products');

  res.render('shop', {
    title: heading,
    heading,
    result,
    filters,
    sort,
    sorts: SORTS,
    // Keeps the active filters in the pagination links.
    query: { category: filters.category, search: filters.search, sort: sort === 'newest' ? undefined : sort,
             minPrice: filters.minPrice, maxPrice: filters.maxPrice },
  });
}

// GET /products/:id
async function product(req, res) {
  const id = idParam(req.params.id);
  const item = id ? await productsModel.findById(id) : null;
  if (!item) throw httpError(404, 'We could not find that product.');

  const related = (await productsModel.findAll({ category: item.category }))
    .filter((other) => other.product_id !== item.product_id)
    .slice(0, 4);

  res.render('product', { title: item.name, item, related });
}

function about(req, res) {
  res.render('about', { title: 'About us' });
}

function contact(req, res) {
  res.render('contact', { title: 'Contact us' });
}

function faq(req, res) {
  res.render('faq', { title: 'Frequently asked questions' });
}

module.exports = { home, shop, product, about, contact, faq };
