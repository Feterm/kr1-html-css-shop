const priceFormatter = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 0,
});

const fractionalPriceFormatter = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function toKopecks(price) {
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) {
    throw new RangeError('Цена должна быть конечным неотрицательным числом');
  }
  const kopecks = Math.round(price * 100);
  if (!Number.isSafeInteger(kopecks)) throw new RangeError('Цена выходит за допустимый диапазон');
  return kopecks;
}

export function formatPrice(price) {
  const kopecks = toKopecks(price);
  const formatter = kopecks % 100 ? fractionalPriceFormatter : priceFormatter;
  return formatter.format(kopecks / 100);
}

export function calculateDiscount(price, discountPercent) {
  const kopecks = toKopecks(price);
  if (typeof discountPercent !== 'number' || !Number.isFinite(discountPercent) ||
      discountPercent < 0 || discountPercent > 100) {
    throw new RangeError('Скидка должна быть числом от 0 до 100');
  }
  return Math.round(kopecks * discountPercent / 100) / 100;
}

export function calculateFinalPrice(price, discountPercent) {
  return (toKopecks(price) - toKopecks(calculateDiscount(price, discountPercent))) / 100;
}

export function getProductStatus(product, availableStock = product.stock) {
  return product.isAvailable && availableStock > 0 ? 'В наличии' : 'Нет в наличии';
}

export function createProductSummary(product, availableStock = product.stock) {
  const initialPrice = product.oldPrice > 0 ? product.oldPrice : product.price;
  const price = calculateFinalPrice(initialPrice, product.discountPercent);
  return `${product.name}: ${formatPrice(price)}. Статус: ${getProductStatus(product, availableStock)}.`;
}

