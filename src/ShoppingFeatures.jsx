import React, { useRef, useState } from 'react';
import { Link2, ShoppingCart } from 'lucide-react';
import { money } from './data';
import { calculateCart } from './checkout';
import { toKopecks } from './product-functions';
import { reviewTimestamp } from './reviews';

function ProductShare({ product, notify }) {
  const dialog = useRef(null);
  const input = useRef(null);
  const link = new URL('#product/' + product.id, window.location.href).href;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      notify('Ссылка на товар скопирована');
    } catch {
      if (!dialog.current || dialog.current.open) return;
      dialog.current.showModal();
      input.current.select();
    }
  }

  return <>
    <button className="outline" type="button" onClick={copyLink}><Link2 size={18} aria-hidden="true"/> Копировать ссылку</button>
    <dialog className="search-dialog share-dialog" ref={dialog} aria-labelledby="share-title">
      <h2 id="share-title">Ссылка на товар</h2>
      <label>Скопируйте ссылку вручную
        <input ref={input} value={link} readOnly onFocus={event => event.target.select()}/>
      </label>
      <form method="dialog"><button className="outline">Закрыть</button></form>
    </dialog>
  </>;
}

export function ProductPurchase({ product, available, onAdd, notify }) {
  const [quantity, setQuantity] = useState('1');
  const count = Number(quantity);
  const valid = Number.isSafeInteger(count) && count >= 1 && count <= available;

  function submit(event) {
    event.preventDefault();
    if (!valid) return;
    onAdd(product, count);
    setQuantity('1');
  }

  return <div className="product-purchase">
    {available > 0 && <p className="purchase-total">Сумма за выбранное количество <strong>{valid ? money(toKopecks(product.price) * count / 100) : '—'}</strong></p>}
    <form className="row purchase-controls" onSubmit={submit}>
      <label>Количество, шт.
        <input type="number" min="1" max={available} step="1" inputMode="numeric" required
          value={available ? quantity : '0'} onChange={event => setQuantity(event.target.value)} disabled={!available}/>
      </label>
      <button className="primary" disabled={!valid}><ShoppingCart size={19} aria-hidden="true"/> В корзину</button>
    </form>
    {available === 0 && product.stock > 0 && <p className="muted">Сейчас больше единиц добавить нельзя.</p>}
    <ProductShare product={product} notify={notify}/>
  </div>;
}

const projectKits = [
  { title: 'Крепёж к дереву', items: [{id: 1, quantity: 1}, {id: 3, quantity: 1}, {id: 4, quantity: 1}] },
  { title: 'Подготовка к покраске', items: [{id: 5, quantity: 1}, {id: 4, quantity: 1}, {id: 8, quantity: 1}] },
  { title: 'Работа с цементом', items: [{id: 2, quantity: 2}, {id: 8, quantity: 1}, {id: 4, quantity: 1}] },
];

export function ProjectKits({ findProduct, available, onAdd }) {
  return <section className="block">
    <h2>Готовые наборы</h2>
    <div className="project-kits">
      {projectKits.map(({title, items}) => {
        const entries = items.map(({id, quantity}) => ({product: findProduct(id), quantity}));
        const canAdd = entries.every(({product, quantity}) => available(product) >= quantity);
        const {subtotal} = calculateCart(entries, 'pickup');
        return <article className="panel project-kit" key={title}>
          <h3>{title}</h3>
          <ul>{entries.map(({product, quantity}) => <li key={product.id}>
            <a href={'#product/' + product.id}>{product.name}</a> × {quantity}
          </li>)}</ul>
          <strong>{money(subtotal)}</strong>
          <button className="primary" disabled={!canAdd} onClick={() => onAdd(items)}>{canAdd ? 'Добавить набор' : 'Не хватает товаров для набора'}</button>
        </article>;
      })}
    </div>
  </section>;
}

const reviewDateFormat = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Moscow',
});

export function ReviewDetails({ review }) {
  const date = new Date(reviewTimestamp(review));
  return <div className="review-details">
    <span className="rating">
      <span className="review-stars" aria-hidden="true">{'★'.repeat(review.stars)}{'☆'.repeat(5 - review.stars)}</span>
      <span>{review.stars} из 5</span>
    </span>
    <time dateTime={date.toISOString()}>{reviewDateFormat.format(date)}</time>
  </div>;
}

export function ReviewList({ entries }) {
  const [rating, setRating] = useState('');
  const [sort, setSort] = useState('newest');
  if (!entries.length) return <p className="muted">Отзывов пока нет.</p>;

  const visible = entries.filter(entry => !rating || entry.stars === Number(rating));
  visible.sort((a, b) => {
    const newestFirst = reviewTimestamp(b) - reviewTimestamp(a);
    if (sort === 'oldest') return -newestFirst;
    if (sort === 'highest') return b.stars - a.stars || newestFirst;
    return newestFirst;
  });

  return <>
    <div className="review-tools">
      <label>Фильтр по оценке
        <select value={rating} onChange={event => setRating(event.target.value)}>
          <option value="">Все оценки</option>
          {[5, 4, 3, 2, 1].map(stars => <option key={stars} value={stars}>{stars} из 5</option>)}
        </select>
      </label>
      <label>Порядок отзывов
        <select value={sort} onChange={event => setSort(event.target.value)}>
          <option value="newest">Сначала новые</option>
          <option value="oldest">Сначала старые</option>
          <option value="highest">Сначала с высокой оценкой</option>
        </select>
      </label>
    </div>
    <p className="muted" role="status">{visible.length ? 'Показано отзывов: ' + visible.length : 'С такой оценкой отзывов нет.'}</p>
    {visible.map(entry => <article className="service-review" key={entry.id}>
      {entry.name && <strong>{entry.name}</strong>}
      <ReviewDetails review={entry}/>
      <p>{entry.body}</p>
    </article>)}
  </>;
}
