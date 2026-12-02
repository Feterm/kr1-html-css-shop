import React, { useState } from 'react';
import { Banknote, CreditCard } from 'lucide-react';
import { deliveryFee, freeDeliveryFrom, paymentLabels } from './checkout';
import { formatPrice, toKopecks } from './product-functions';

export function DeliverySelect({ value, onChange }) {
  return <label>Способ получения
    <select name="delivery" value={value} onChange={event => onChange(event.target.value)}>
      <option value="pickup">Самовывоз</option>
      <option value="delivery">Доставка</option>
    </select>
  </label>;
}

export function CheckoutForm({
  name, email, delivery, changeDelivery, selectedDate, selectedSlot,
  changeDate, changeSlot, payment, changePayment, earliestDate, slots, available, total, error, clearError, onSubmit,
}) {
  const [cash, setCash] = useState('');
  const change = cash && Number.isFinite(Number(cash)) && Number(cash) <= 1_000_000_000 && Number(cash) >= total
    ? (toKopecks(Number(cash)) - toKopecks(total)) / 100
    : null;
  return <form className="panel checkout-form" id="checkout-form" onSubmit={onSubmit} onChange={clearError}>
    <fieldset>
      <legend>Контакты получателя</legend>
      <div className="checkout-fields">
        <label className="field-wide">Имя
          <input name="name" autoComplete="name" defaultValue={name} minLength={2} maxLength={100} required/>
        </label>
        <label>Электронная почта
          <input name="email" autoComplete="email" type="email" defaultValue={email} required/>
        </label>
        <label>Телефон
          <input name="phone" autoComplete="tel" type="tel" placeholder="+7 900 123-45-67"
            pattern="[+0-9 \(\)\-]{7,20}" title="Введите номер телефона: от 7 до 15 цифр" required/>
        </label>
      </div>
    </fieldset>

    <fieldset>
      <legend>Получение заказа</legend>
      <div className="checkout-fields">
        <div className="field-wide"><DeliverySelect value={delivery} onChange={changeDelivery}/></div>
        <label>Дата
          <input type="date" name="fulfillment-date" min={earliestDate} value={selectedDate}
            onChange={event => changeDate(event.target.value)} required/>
        </label>
        <label>Интервал
          <select name="fulfillment-slot" value={selectedSlot} onChange={event => changeSlot(event.target.value)}
            disabled={!selectedDate} required>
            <option value="">{selectedDate ? 'Выберите время' : 'Сначала выберите дату'}</option>
            {slots.map(slot => <option key={slot} disabled={!available(slot)}>{slot}</option>)}
          </select>
        </label>
        {delivery === 'delivery' && <label className="field-wide">Адрес доставки
          <input name="address" autoComplete="street-address" placeholder="Улица, дом, квартира или офис" required/>
        </label>}
      </div>
      <a className="text-button" href="#schedule">Посмотреть график получения</a>
    </fieldset>

    <fieldset>
      <legend>Оплата при получении</legend>
      <div className="payment-options">
        {Object.entries(paymentLabels).map(([method, label]) => {
          const Icon = method === 'card' ? CreditCard : Banknote;
          return <label className="payment-option" key={method}>
            <input type="radio" name="payment" value={method} checked={payment === method}
              onChange={() => changePayment(method)}/>
            <Icon size={20} aria-hidden="true"/>
            <span>{label}</span>
          </label>;
        })}
      </div>
      {payment === 'card' && <p className="payment-hint">Оплатите заказ картой на терминале при получении.</p>}
      {payment === 'cash' && <div className="payment-cash">
        <label>С какой суммы подготовить сдачу, ₽
          <input type="number" name="cash" inputMode="decimal" step="0.01" min={total} max={1_000_000_000}
            placeholder={String(total)} value={cash} onChange={event => setCash(event.target.value)}
            aria-describedby="cash-hint"/>
        </label>
        <p className="payment-hint" id="cash-hint">Поле можно оставить пустым, если оплачиваете без сдачи.</p>
        {change !== null && <p role="status">Сдача <strong>{formatPrice(change)}</strong></p>}
      </div>}
    </fieldset>
    {error && <p className="checkout-error" role="alert">{error}</p>}
  </form>;
}

export function OrderSummary({ amounts, delivery, changeDelivery, checkout, canOrder, openCheckout }) {
  return <aside className="panel summary order-summary">
    <h2>Ваш заказ</h2>
    {!checkout && <DeliverySelect value={delivery} onChange={changeDelivery}/>}
    <dl className="order-breakdown">
      {checkout && amounts.items.map(({ product, quantity, lineTotal }) => <div className="order-line" key={product.id}>
        <dt>{product.name} × {quantity}</dt>
        <dd>{formatPrice(lineTotal)}</dd>
      </div>)}
      <div><dt>{amounts.discount ? 'Товары до скидки' : 'Товары'} ({amounts.count})</dt><dd>{formatPrice(amounts.original)}</dd></div>
      {amounts.discount > 0 && <div className="order-discount">
        <dt>Скидка</dt><dd>−{formatPrice(amounts.discount)}</dd>
      </div>}
      <div><dt>{delivery === 'pickup' ? 'Самовывоз' : 'Доставка'}</dt>
        <dd>{amounts.shipping ? formatPrice(amounts.shipping) : 'Бесплатно'}</dd>
      </div>
    </dl>
    {delivery === 'delivery' && amounts.shipping > 0 && <p className="payment-hint">
      Доставка {formatPrice(deliveryFee)}, бесплатная от {formatPrice(freeDeliveryFrom)}.
    </p>}
    <p className="total" role="status">Итого к оплате <b>{formatPrice(amounts.total)}</b></p>
    {checkout ? <button className="primary" disabled={!canOrder} form="checkout-form">Подтвердить заказ</button>
      : <button className="primary" disabled={!canOrder} onClick={openCheckout}>Оформить заказ</button>}
    {!canOrder && <p className="checkout-error">Количество некоторых товаров превышает остаток.</p>}
  </aside>;
}

export function Notifications({ notice, dismiss, onAction }) {
  return <div className={notice ? 'toast toast-' + notice.kind : 'visually-hidden'}>
    <div role="status" aria-atomic="true">
      {notice && <span key={notice.id}>{notice.message}</span>}
    </div>
    {notice?.action && <button className="toast-action" type="button" onClick={onAction}>{notice.action.label}</button>}
    {notice && <button type="button" aria-label="Закрыть уведомление" onClick={dismiss}>×</button>}
  </div>;
}

