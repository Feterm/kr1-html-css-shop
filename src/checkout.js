import { toKopecks } from './product-functions.js';

export const deliveryFee = 490;
export const freeDeliveryFrom = 10_000;
export const paymentLabels = {
  card: 'Картой при получении',
  cash: 'Наличными при получении',
};

export function calculateCart(entries, delivery) {
  let original = 0;
  let subtotal = 0;
  let count = 0;
  const items = entries.map(({ product, quantity }) => {
    const price = toKopecks(product.price);
    const oldPrice = product.oldPrice > product.price ? toKopecks(product.oldPrice) : price;
    const lineTotal = price * quantity;
    count += quantity;
    subtotal += lineTotal;
    original += oldPrice * quantity;
    return { product, quantity, lineTotal: lineTotal / 100 };
  });

  const shipping = count > 0 && delivery === 'delivery' && subtotal < toKopecks(freeDeliveryFrom)
    ? toKopecks(deliveryFee)
    : 0;
  return {
    items,
    count,
    original: original / 100,
    discount: (original - subtotal) / 100,
    subtotal: subtotal / 100,
    shipping: shipping / 100,
    total: (subtotal + shipping) / 100,
  };
}

