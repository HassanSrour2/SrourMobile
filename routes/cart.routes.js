// Every route here needs a logged-in customer; the cart is found from
// the session (req.user.id), never from the URL.
const express = require('express');
const requireAuth = require('../middlewares/requireAuth');
const validateId = require('../middlewares/validateId');
const cartController = require('../controllers/cart.controller');

const router = express.Router();

router.use(requireAuth);

router.get('/', cartController.getCart);
router.post('/items', cartController.addItem);
router.patch('/items/:id', validateId(), cartController.updateItem);
router.delete('/items/:id', validateId(), cartController.removeItem);
router.delete('/', cartController.clearCart);

module.exports = router;
