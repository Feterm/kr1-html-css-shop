import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Boxes, Cable, Check, ChevronRight, Drill, GitCompareArrows, Hammer, HardHat, Heart, MapPin, Menu, MessageCircle, Moon, PaintRoller, Package, Search, Send, ShoppingCart, Star, Sun, Truck, UserRound, X } from 'lucide-react';
import { categories, products, money, matches, normalize } from './data';
import { About, address, Contacts, ExtraHome, LocalAccount, RequestDialog, ReviewStats, Schedule, Services, SiteFooter, StoreClock, dayKey, isPastSlot, services, slots, timeLeft } from './StoreExtras';
import { AccountTools, CatalogCategories, ComparisonGuide, DeliveryGuide, FavoritesCollections, MaterialCalculator, ProductGuide } from './ShoppingLayouts';
import { RouteChapters } from './RouteChapters';
import { createProductSummary, getProductStatus, toKopecks } from './product-functions';
import { calculateCart, deliveryFee, freeDeliveryFrom, paymentLabels } from './checkout';
import { CheckoutForm, Notifications, OrderSummary } from './OrderCheckout.jsx';
import { ProductPurchase, ProjectKits, ReviewList } from './ShoppingFeatures';
import { getProductReviewExamples } from './review-examples';
import { averageReviewRating, formatReviewRating } from './reviews';
import './style.css';
import './practice-console';

const categoryIcons = [Drill, Boxes, Hammer, HardHat, PaintRoller, Cable];
const sections = {home:'Главная', catalog:'Каталог', schedule:'График получения', services:'Услуги', about:'О магазине', contacts:'Контакты', favorites:'Избранное', compare:'Сравнение', account:'Личный кабинет', cart:'Корзина', checkout:'Оформление заказа'};
const tips = ['Подобрать товар', 'Условия доставки', 'Проверить наличие'];
const asset = name => import.meta.env.BASE_URL + 'store-assets/' + name;
const route = () => location.hash.slice(1) || 'home';
const go = page => { location.hash = page; };
const byId = id => products.find(product => product.id === Number(id));

function useStored(key, initial) {
  const [value, set] = useState(() => {
    try { return JSON.parse(localStorage.getItem('stroybaza-' + key)) ?? initial; }
    catch { return initial; }
  });
  useEffect(() => {
    try { localStorage.setItem('stroybaza-' + key, JSON.stringify(value)); } catch {}
  }, [key, value]);
  return [value, set];
}

function ProductImage({ product }) {
  return <img src={asset('responsive/product-' + product.id + '-480.webp')}
    srcSet={asset('responsive/product-' + product.id + '-240.webp') + ' 240w, ' +
      asset('responsive/product-' + product.id + '-480.webp') + ' 480w'}
    sizes="(max-width: 420px) 45vw, (max-width: 760px) 48vw, (max-width: 1000px) 30vw, 280px"
    width="480" height="480" alt={product.name} loading="lazy" />;
}

function App() {
  const [serverCalculation, setServerCalculation] = useState(null);
  const [calculationError, setCalculationError] = useState('');
  const [page, setPage] = useState(route);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dark, setDark] = useStored('dark', false);
  const [favorites, setFavorites] = useStored('favorites', []);
  const [comparison, setComparison] = useStored('comparison', []);
  const [recent, setRecent] = useStored('recent', []);
  const [cart, setCart] = useStored('cart', {});
  const [orders, setOrders] = useStored('orders', []);
  const [users, setUsers] = useStored('users', []);
  const [session, setSession] = useStored('session', '');
  const [requests, setRequests] = useStored('requests', []);
  const [subscriptions, setSubscriptions] = useStored('subscriptions', []);
  const [serviceReviews, setServiceReviews] = useStored('service-reviews', {});
  const [checkoutDraft, setCheckoutDraft] = useStored('checkout-draft', {});
  const [request, setRequest] = useState(null);
  const [requestError, setRequestError] = useState('');
  const [themePulse, setThemePulse] = useState(0);
  const requestDialog = useRef(null);
  const [profile, setProfile] = useStored('profile', '');
  const [reviews, setReviews] = useStored('reviews', {});
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sort, setSort] = useState('popular');
  const [notice, setNotice] = useState(null);
  const [orderError, setOrderError] = useState('');
  const delivery = checkoutDraft.delivery === 'delivery' ? 'delivery' : 'pickup';
  const selectedDate = /^\d{4}-\d{2}-\d{2}$/.test(checkoutDraft.date) && checkoutDraft.date >= dayKey() ? checkoutDraft.date : '';
  const selectedSlot = fulfillmentAvailable(delivery, selectedDate, checkoutDraft.slot) ? checkoutDraft.slot : '';
  const payment = checkoutDraft.payment === 'cash' ? 'cash' : 'card';
  const [chatOpen, setChatOpen] = useState(false);
  const [chat, setChat] = useStored('chat', []);
  const [message, setMessage] = useState('');
  const [globalSearch, setGlobalSearch] = useState('');
  const searchDialog = useRef(null);
  const chatLog = useRef(null);
  const [section, rawId] = page.split('/');
  const user = users.find(entry => entry.email === session);
  const accountOrders = orders.filter(order => user ? !order.email || order.email === user.email : !order.email);
  const accountRequests = requests.filter(entry => user ? !entry.email || entry.email === user.email : !entry.email);
  const activeProduct = section === 'product' ? byId(rawId) : undefined;
  const productFeedback = useMemo(() => Object.fromEntries(products.map(({id}) => {
    const entries = [...(reviews[id] || []), ...getProductReviewExamples(id)];
    return [id, {entries, rating: averageReviewRating(entries)}];
  })), [reviews]);

  useEffect(() => {
    function syncRoute() {
      searchDialog.current?.close();
      setPage(route());
      setMenuOpen(false);
      window.scrollTo(0, 0);
    }
    addEventListener('hashchange', syncRoute);
    return () => removeEventListener('hashchange', syncRoute);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);
  useEffect(() => {
    document.title = (activeProduct?.name || sections[section] || 'Страница не найдена') + ' — СтройБаза';
    if (activeProduct) setRecent(list => [activeProduct.id, ...list.filter(id => id !== activeProduct.id)].slice(0, 4));
  }, [section, activeProduct, setRecent]);
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('entered');
        observer.unobserve(entry.target);
      });
    }, {threshold:.13});
    document.querySelectorAll('main .block, main .product-card').forEach(node => {
      if (!node.classList.contains('entered') && node.getBoundingClientRect().top > innerHeight) observer.observe(node);
    });
    return () => observer.disconnect();
  }, [page, category, query, minPrice, maxPrice, availableOnly, sort]);
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(null), notice.action ? 12000 : 4600);
    return () => clearTimeout(timeout);
  }, [notice]);
  useEffect(() => {
    if (chatLog.current) chatLog.current.scrollTop = chatLog.current.scrollHeight;
  }, [chat, chatOpen]);

  function stock(product) {
    const sold = orders.reduce((sum, order) => sum + order.items.reduce((n, item) => n + (item.id === product.id ? item.quantity : 0), 0), 0);
    return Math.max(0, product.stock - sold);
  }
  const remainingForActive = activeProduct ? stock(activeProduct) : 0;
  useEffect(() => {
    if (!activeProduct || !import.meta.env.VITE_API_URL) return;
    const controller = new AbortController();
    setCalculationError('');
    fetch(import.meta.env.VITE_API_URL.replace(/\/$/, '') + '/calculate', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      signal: controller.signal,
      body: JSON.stringify({
        name: activeProduct.name,
        price: activeProduct.oldPrice || activeProduct.price,
        discountPercent: activeProduct.discountPercent,
        stock: remainingForActive,
        isAvailable: activeProduct.isAvailable,
      }),
    }).then(async response => {
      if (!response.ok) throw new Error('Calculation failed');
      const data = await response.json();
      if (typeof data.summary !== 'string') throw new Error('Invalid response');
      if (!controller.signal.aborted) setServerCalculation({id: activeProduct.id, stock: remainingForActive, summary: data.summary});
    }).catch(error => {
      if (error.name !== 'AbortError') setCalculationError('Расчёт временно недоступен.');
    });
    return () => controller.abort();
  }, [activeProduct, remainingForActive]);
  const entries = Object.entries(cart).flatMap(([id, quantity]) => {
    const product = byId(id);
    return product && Number.isSafeInteger(quantity) && quantity > 0 ? [{product, quantity}] : [];
  });
  const amounts = calculateCart(entries, delivery);
  const { items: cartItems, count: cartCount, subtotal } = amounts;
  const canOrder = cartItems.length > 0 && cartItems.every(({product, quantity}) => quantity <= stock(product));

  function notify(message, kind = 'success', action) {
    setNotice(previous => ({message, kind, action, id: (previous?.id || 0) + 1}));
  }

  function changeDelivery(method) {
    if (delivery !== method) setCheckoutDraft(current => ({...current, delivery: method, slot: ''}));
  }

  function changeDate(date) {
    setCheckoutDraft(current => ({...current, date, slot: ''}));
  }

  function availableToAdd(product, current = cart) {
    return Math.max(0, stock(product) - (current[product.id] || 0));
  }

  function planAdditions(items, current) {
    const next = {...current};
    let added = 0;
    let complete = true;
    for (const {id, quantity} of items) {
      const product = byId(id);
      const count = product && Number.isSafeInteger(quantity) && quantity > 0
        ? Math.min(quantity, availableToAdd(product, next))
        : 0;
      if (count > 0) {
        next[id] = (next[id] || 0) + count;
        added += count;
      }
      if (count !== quantity) complete = false;
    }
    return {next, added, complete};
  }

  function add(product, quantity = 1) {
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > availableToAdd(product)) {
      notify('Проверьте количество и доступный остаток', 'error');
      return;
    }
    setCart(current => planAdditions([{id: product.id, quantity}], current).next);
    notify(quantity === 1 ? 'Товар добавлен в корзину' : 'В корзину добавлено ' + quantity + ' шт.');
  }

  function changeQuantity(product, delta) {
    if (delta > 0) return add(product);
    if (cart[product.id] === 1) return removeFromCart(product);
    setCart(current => ({...current, [product.id]: current[product.id] - 1}));
  }

  function removeFromCart(product) {
    const {id} = product;
    const quantity = cart[id];
    setCart(current => {
      const next = {...current};
      delete next[id];
      return next;
    });
    notify('Товар удалён из корзины', 'info', {
      label: 'Отменить',
      id,
      quantity,
    });
  }

  function restoreItem(id, quantity) {
    const {next, added, complete} = planAdditions([{id, quantity}], cart);
    if (!added) return notify('Товара больше нет в доступном остатке', 'error');
    setCart(next);
    notify(complete ? 'Товар возвращён в корзину' : 'Возвращено с учётом остатка: ' + added + ' шт.');
  }

  function addKit(items) {
    const {next, complete} = planAdditions(items, cart);
    if (!complete) return notify('Для набора не хватает товаров на складе', 'error');
    setCart(next);
    notify('Набор добавлен в корзину');
  }

  function repeatOrder(order) {
    const {next, added, complete} = planAdditions(order.items, cart);
    if (!added) return notify('Товары из заказа сейчас недоступны', 'error');
    setCart(next);
    go('cart');
    notify(complete ? 'Товары из заказа добавлены в корзину' : 'Доступные товары из заказа добавлены в корзину');
  }

  function toggleFavorite(product) {
    const wasFavorite = favorites.includes(product.id);
    setFavorites(list => list.includes(product.id) ? list.filter(id => id !== product.id) : [...list, product.id]);
    notify(wasFavorite ? 'Товар удалён из избранного' : 'Товар добавлен в избранное');
  }

  function toggleCompare(product) {
    const wasSelected = comparison.includes(product.id);
    if (!wasSelected && comparison.length >= 3) {
      notify('Можно сравнить до трёх товаров', 'error');
      return;
    }
    setComparison(list => list.includes(product.id) ? list.filter(id => id !== product.id) : [...list, product.id]);
    notify(wasSelected ? 'Товар убран из сравнения' : 'Товар добавлен в сравнение');
  }
  function openCatalog(chosen = '') {
    setCategory(chosen); setQuery(''); setMinPrice(''); setMaxPrice(''); setAvailableOnly(false); setSort('popular'); go('catalog');
  }
  function submitOrder(event) {
    event.preventDefault();
    if (!canOrder) return setOrderError('Проверьте остатки в корзине.');
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name')).trim();
    const phone = String(form.get('phone')).replace(/\D/g, '');
    if (name.length < 2) return setOrderError('Введите имя получателя.');
    if (phone.length < 7 || phone.length > 15) return setOrderError('Введите корректный номер телефона.');
    if (delivery === 'delivery' && !String(form.get('address')).trim()) {
      return setOrderError('Укажите адрес доставки.');
    }
    if (!fulfillmentAvailable(delivery, selectedDate, selectedSlot)) {
      return setOrderError('Выберите доступный интервал получения.');
    }
    const paymentMethod = form.get('payment');
    if (!Object.hasOwn(paymentLabels, paymentMethod)) return setOrderError('Выберите способ оплаты.');
    const cashValue = form.get('cash');
    const cash = paymentMethod === 'cash' && cashValue ? Number(cashValue) : null;
    if (cash !== null && (!Number.isFinite(cash) || cash < amounts.total || cash > 1_000_000_000)) {
      return setOrderError('Сумма наличных должна покрывать стоимость заказа.');
    }
    const order = {
      id: Date.now(),
      date: new Date().toLocaleString('ru-RU'),
      items: cartItems.map(({product, quantity}) => ({id: product.id, name: product.name, quantity, price: product.price})),
      total: amounts.total,
      delivery,
      email: user?.email,
      fulfillmentDate: selectedDate,
      fulfillmentSlot: selectedSlot,
      paymentMethod,
      changeDue: cash === null ? null : (toKopecks(cash) - toKopecks(amounts.total)) / 100,
    };
    setOrders(list => [order, ...list]);
    setProfile(name);
    setCart({});
    setCheckoutDraft({});
    setOrderError('');
    go('account');
    notify('Заказ оформлен. Итоговая сумма — ' + money(order.total));
  }
  function fulfillmentAvailable(method, date, slot) {
    return Boolean(date && slot && date >= dayKey() && slots.includes(slot) && !isPastSlot(date,slot) && timeLeft(orders,method,date,slot));
  }

  function chooseSlot(method, date, slot) {
    setCheckoutDraft(current => ({...current, delivery: method, date, slot}));
    if (cartCount) go('checkout');
    else { go('catalog'); notify('Интервал выбран. Добавьте товары в корзину'); }
  }

  function openRequest(item, kind) {
    setRequest({id:item.id, name:item.name ?? item.title, kind});
    setRequestError('');
    requestDialog.current.showModal();
  }

  function submitRequest(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name')).trim();
    if (name.length < 2) return setRequestError('Укажите имя.');
    const id = Date.now();
    if (request.kind === 'product') {
      const product = byId(request.id);
      const quantity = Number(form.get('quantity'));
      const date = form.get('date');
      const slot = form.get('slot');
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > stock(product)) return setRequestError('Проверьте доступное количество.');
      if (!fulfillmentAvailable('pickup',date,slot)) return setRequestError('Выберите свободный интервал самовывоза.');
      setOrders(list => [{id, date:new Date().toLocaleString('ru-RU'), email:user?.email, items:[{id:product.id,name:product.name,quantity,price:product.price}], total:product.price*quantity, delivery:'pickup', fulfillmentDate:date, fulfillmentSlot:slot}, ...list]);
    } else {
      const comment = String(form.get('comment')).trim();
      if (!comment) return setRequestError('Опишите, какая помощь нужна.');
      setRequests(list => [{id, title:request.name, name, comment, email:user?.email}, ...list]);
    }
    requestDialog.current.close();
    go('account');
    notify(request.kind === 'product' ? 'Товар забронирован' : 'Заявка сохранена в кабинете');
  }

  function subscribe(event) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get('email')).trim().toLowerCase();
    if (subscriptions.includes(email)) return notify('Этот адрес уже сохранён', 'info');
    setSubscriptions(list => [...list,email]);
    event.currentTarget.reset();
    notify('Адрес для предложений сохранён в браузере');
  }

  function submitReview(event, serviceId) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = String(form.get('body')).trim();
    const stars = Number(form.get('stars'));
    if (!body || !Number.isInteger(stars) || stars < 1 || stars > 5) return;
    const publishedAt = Date.now();
    const entry = {
      name: String(form.get('author')).trim() || 'Покупатель',
      stars,
      body,
      id: publishedAt,
      publishedAt,
    };
    const id = serviceId ?? activeProduct.id;
    const save = serviceId ? setServiceReviews : setReviews;
    save(all => ({...all, [id]: [...(all[id] || []), entry]}));
    event.currentTarget.reset();
    notify('Отзыв добавлен');
  }
  function replyTo(text) {
    const cleaned = normalize(text);
    if (/достав|самовывоз/.test(cleaned)) return 'Самовывоз бесплатный. Доставка — ' + money(deliveryFee) + ', при покупке от ' + money(freeDeliveryFrom) + ' бесплатно. Способ можно выбрать в корзине.';
    const words = cleaned.match(/[а-яa-z0-9]{3,}/g) || [];
    const suggested = products.filter(p => words.some(word => normalize(p.name + ' ' + p.category).includes(word))).slice(0, 3);
    if (suggested.length) return suggested.map(p => p.name + ' — ' + money(p.price) + ', в наличии ' + stock(p) + ' шт.').join('\n');
    if (/налич/.test(cleaned)) return 'Напишите название товара, например «цемент» или «дрель». Я проверю текущий остаток.';
    return 'Напишите название товара или задачу. Например: «саморезы», «краска для стен» или «доставка».';
  }
  function send(text) {
    if (!text.trim()) return;
    const question = text.trim();
    setChat(list => [...list.slice(-49), {question, answer: replyTo(question)}]);
    setMessage('');
  }

  const invalidPriceRange = minPrice !== '' && maxPrice !== '' && Number(minPrice) > Number(maxPrice);
  const listed = products.filter(p => !invalidPriceRange && (!category || p.category === category) && matches(p, query) &&
    (!minPrice || p.price >= Number(minPrice)) && (!maxPrice || p.price <= Number(maxPrice)) && (!availableOnly || stock(p) > 0));
  if (sort === 'low') listed.sort((a,b) => a.price - b.price);
  if (sort === 'high') listed.sort((a,b) => b.price - a.price);
  if (sort === 'rating') listed.sort((a,b) => (productFeedback[b.id].rating ?? 0) - (productFeedback[a.id].rating ?? 0));
  if (sort === 'stock') listed.sort((a,b) => stock(b) - stock(a));

  function card(product) {
    const remaining = stock(product);
    return <article className="product-card" key={product.id}>
      <div className="product-media">
        <a href={'#product/' + product.id} aria-label={product.name}><ProductImage product={product}/></a>
        {product.oldPrice > product.price && <span className="sale">−{Math.round((1-product.price/product.oldPrice)*100)}%</span>}
        <button className={'wish ' + (favorites.includes(product.id) ? 'selected' : '')} aria-label={'Избранное: ' + product.name} aria-pressed={favorites.includes(product.id)} onClick={() => toggleFavorite(product)}><Heart size={19}/></button>
      </div>
      <div className="product-info">
        <div className="product-meta"><span>{product.category}</span><span><Star size={14} fill="currentColor" aria-hidden="true"/> {formatReviewRating(productFeedback[product.id].rating)}</span></div>
        <a className="product-title" href={'#product/' + product.id}>{product.name}</a>
        <small>{product.spec}</small>
        <div className="price">{money(product.price)} {product.oldPrice > 0 && <del>{money(product.oldPrice)}</del>}</div>
        <span className={'stock ' + (remaining ? '' : 'soldout')}>{getProductStatus(product, remaining)}{remaining > 0 && ': ' + remaining + ' шт.'}</span>
        <div className="card-actions"><button className="primary" disabled={!remaining} onClick={() => add(product)}><ShoppingCart size={17}/> В корзину</button><button className={'outline ' + (comparison.includes(product.id) ? 'selected' : '')} aria-label={'Сравнить: ' + product.name} aria-pressed={comparison.includes(product.id)} onClick={() => toggleCompare(product)}><GitCompareArrows size={18}/></button></div>
        {section === 'catalog' && <button className="text-button" disabled={!remaining} onClick={() => openRequest(product,'product')}>Быстрый резерв</button>}
      </div>
    </article>;
  }
  const grid = list => <div className="product-grid">{list.map(card)}</div>;
  const empty = (text) => <div className="empty"><Package size={34}/><p>{text}</p><button className="primary" onClick={() => openCatalog()}>Открыть каталог</button></div>;
  const home = section === 'home';

  return <>
    <a className="skip" href="#main" onClick={event => {event.preventDefault(); document.getElementById('main').focus();}}>К содержимому</a>
    <div className="utility"><div className="wrap utility-inner"><span><MapPin size={14}/> Москва</span><StoreClock/><a href="#contacts">Доставка и самовывоз</a><a href="#contacts" className="utility-right">Контакты магазина</a></div></div>
    <header>
      <div className="wrap bar">
        <a className="brand" href="#home"><span className="brand-icon"><Hammer size={23}/></span><span>СТРОЙ<span>БАЗА</span><small>СТРОИТЕЛЬНЫЙ МАГАЗИН</small></span></a>
        <button className="catalog-button primary" onClick={() => openCatalog()}><Menu size={19}/> Каталог</button>
        <button className="search-launch" onClick={() => searchDialog.current.showModal()}><Search size={20}/><span>Поиск по товарам и сайту</span><span className="search-key">Найти</span></button>
        <div className="header-actions">
          <button className="icon-button theme-button" aria-label={dark ? 'Светлая тема' : 'Тёмная тема'} aria-pressed={dark} onClick={() => {setDark(!dark); setThemePulse(value => value + 1);}}>
            <Sun className="theme-sun" size={22}/><Moon className="theme-moon" size={22}/>
          </button>
          <a className="icon-button" href="#compare" aria-label={'Сравнение: ' + comparison.length}><GitCompareArrows size={22}/>{comparison.length > 0 && <b>{comparison.length}</b>}</a>
          <a className="icon-button" href="#favorites" aria-label={'Избранное: ' + favorites.length}><Heart size={22}/>{favorites.length > 0 && <b>{favorites.length}</b>}</a>
          <a className="icon-button" href="#account" aria-label="Личный кабинет"><UserRound size={22}/></a>
          <a className="icon-button" href="#cart" aria-label={'Корзина: ' + cartCount}><ShoppingCart size={22}/>{cartCount > 0 && <b>{cartCount}</b>}</a>
          <button className="icon-button mobile-menu" aria-label="Меню" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><Menu size={22}/></button>
        </div>
      </div>
      <nav className={'wrap nav ' + (menuOpen ? 'nav-open' : '')} aria-label="Основное меню">
        {['home','schedule','catalog','services','about','contacts'].map(key => <a key={key} href={'#' + key} aria-current={section === key ? 'page' : undefined}>{sections[key]}</a>)}
        <button className="nav-chat" onClick={() => setChatOpen(true)}><MessageCircle size={16}/> Консультация</button>
      </nav>
    </header>
    <main key={page} className="wrap page-enter" id="main" data-route={page} tabIndex="-1">
      {home && <>
        <section className="hero">
          <div className="hero-copy"><span className="eyebrow">ДЛЯ РЕМОНТА И СТРОЙКИ</span><h1>Всё для ремонта<br/>и стройки</h1><p>Инструменты, крепёж и материалы<br className="wide-only"/> для работ дома и на объекте.</p><button className="primary" onClick={() => openCatalog()}>Перейти в каталог</button></div>
        </section>
        <div className="benefits">
          <div><Truck/><span><b>Доставка</b><small>Бесплатно от 10 000 ₽</small></span></div>
          <div><Package/><span><b>Самовывоз</b><small>Бесплатно со склада</small></span></div>
          <div><Check/><span><b>Остатки в каталоге</b><small>Видно до оформления</small></span></div>
          <button onClick={() => setChatOpen(true)}><MessageCircle/><span><b>Помощь с выбором</b><small>Задайте вопрос в чате</small></span></button>
        </div>
        <section className="block"><div className="heading"><h2>Категории</h2><button className="text-button" onClick={() => openCatalog()}>Весь каталог</button></div><div className="categories">{categories.map((name,i) => {
          const Icon = categoryIcons[i];
          return <button key={name} onClick={() => openCatalog(name)}><Icon size={26}/><strong>{name}</strong><small>{products.filter(p => p.category === name).length} в каталоге</small></button>;
        })}</div></section>
        <section className="block"><div className="heading"><h2>Популярные товары</h2><button className="text-button" onClick={() => openCatalog()}>Все товары</button></div>{grid(products.slice(0,4))}</section>
        {recent.length > 0 && <section className="block"><div className="heading"><h2>Недавно смотрели</h2><button className="text-button" onClick={() => setRecent([])}>Очистить</button></div>{grid(recent.map(byId).filter(Boolean))}</section>}
        <ExtraHome reviews={{...reviews,...serviceReviews}} subscribe={subscribe}/>
      </>}
      {!home && <div className="breadcrumbs"><a href="#home">Главная</a><ChevronRight size={15}/><span>{activeProduct ? <a href="#catalog">Каталог</a> : sections[section] || 'Страница не найдена'}</span>{activeProduct && <><ChevronRight size={15}/><span>{activeProduct.name}</span></>}</div>}
      {section === 'catalog' && <section><h1>Каталог товаров</h1><CatalogCategories selected={category} choose={setCategory}/>{recent.length > 0 && <section className="block catalog-recent"><div className="heading"><h2>Недавно смотрели</h2><button className="text-button" onClick={() => setRecent([])}>Очистить</button></div>{grid(recent.map(byId).filter(Boolean))}</section>}<div className="catalog-layout">
        <aside className="panel filters" aria-label="Фильтры"><h2>Фильтры</h2><label>Категория<select value={category} onChange={e => setCategory(e.target.value)}><option value="">Все категории</option>{categories.map(name => <option key={name}>{name}</option>)}</select></label>
          <div className="price-range">
            <label>Цена от, ₽<input type="number" min="0" step="0.01" value={minPrice} onChange={e => setMinPrice(e.target.value)} placeholder="От 0"/></label>
            <label>Цена до, ₽<input type="number" min="0" step="0.01" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} placeholder="Любая"/></label>
          </div>
          {invalidPriceRange && <p role="status">Минимальная цена выше максимальной.</p>}
          <label className="check"><input type="checkbox" checked={availableOnly} onChange={e => setAvailableOnly(e.target.checked)}/> Только в наличии</label>
          <button className="outline" onClick={() => openCatalog()}>Сбросить фильтры</button>
        </aside>
        <div><div className="catalog-tools"><label>Поиск товаров<input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Например, цемент"/></label><label>Сортировка<select value={sort} onChange={e => setSort(e.target.value)}><option value="popular">По популярности</option><option value="low">Сначала дешевле</option><option value="high">Сначала дороже</option><option value="rating">По рейтингу</option><option value="stock">По наличию</option></select></label></div>
          <p className="muted" role="status">Товаров: {listed.length}</p>{listed.length ? grid(listed) : <div className="panel">По этим условиям ничего не найдено.</div>}</div>
      </div><ProjectKits findProduct={byId} available={availableToAdd} onAdd={addKit}/></section>}
      {activeProduct && <section key={activeProduct.id}><div className="detail">
        <div className="detail-photo"><ProductImage product={activeProduct}/></div>
        <div><span className="eyebrow">{activeProduct.category}</span><h1>{activeProduct.name}</h1><p>{activeProduct.description}</p><p className="product-summary">{serverCalculation?.id === activeProduct.id && serverCalculation.stock === remainingForActive ? serverCalculation.summary : createProductSummary(activeProduct, remainingForActive)}</p><p className="price">{money(activeProduct.price)}</p>{calculationError && <p role="status">{calculationError}</p>}<p className="stock">{stock(activeProduct)} шт. в наличии</p>
          <ProductPurchase product={activeProduct} available={availableToAdd(activeProduct)} onAdd={add} notify={notify}/>
          <div className="row"><button className="outline" aria-pressed={favorites.includes(activeProduct.id)} onClick={() => toggleFavorite(activeProduct)}><Heart size={19}/> Избранное</button><button className="outline" aria-pressed={comparison.includes(activeProduct.id)} onClick={() => toggleCompare(activeProduct)}><GitCompareArrows size={19}/> Сравнить</button></div>
          <button className="text-button quick-detail" disabled={!stock(activeProduct)} onClick={() => openRequest(activeProduct,'product')}>Быстро забронировать для самовывоза</button><h2>Характеристики</h2><dl className="specs"><dt>Категория</dt><dd>{activeProduct.category}</dd><dt>Параметры</dt><dd>{activeProduct.spec}</dd><dt>Артикул</dt><dd>СБ-{String(activeProduct.id).padStart(4,'0')}</dd></dl></div>
      </div><div className="panel block reviews"><h2>Отзывы о товаре</h2><ReviewStats entries={productFeedback[activeProduct.id].entries}/>
        <ReviewList entries={productFeedback[activeProduct.id].entries}/>
        <form className="form" onSubmit={event => submitReview(event)}><h3>Оставить отзыв</h3><label>Имя<input name="author" maxLength={60} required/></label><label>Оценка<select name="stars" defaultValue="5">{[5,4,3,2,1].map(n => <option key={n}>{n}</option>)}</select></label><label>Отзыв<textarea name="body" maxLength={800} required/></label><button className="primary">Добавить отзыв</button></form>
      </div></section>}
      {section === 'favorites' && <section><h1>Избранное</h1>{favorites.length ? grid(favorites.map(byId).filter(Boolean)) : empty('Здесь появятся товары, отмеченные сердечком.')}</section>}
      {section === 'compare' && <section><h1>Сравнение товаров</h1>{comparison.length ? <div className="panel table-scroll" tabIndex="0" role="region" aria-label="Таблица сравнения">
        <table><thead><tr><th scope="col">Параметр</th>{comparison.map(id => <th key={id} scope="col"><a href={'#product/' + id}>{byId(id).name}</a><button className="text-button" onClick={() => toggleCompare(byId(id))}>Убрать</button></th>)}</tr></thead><tbody>
          {[['Цена',p => money(p.price)],['Категория',p => p.category],['Характеристики',p => p.spec],['Рейтинг',p => formatReviewRating(productFeedback[p.id].rating)],['Остаток',p => stock(p) + ' шт.']].map(([label, value]) => <tr key={label}><th scope="row">{label}</th>{comparison.map(id => <td key={id}>{value(byId(id))}</td>)}</tr>)}
        </tbody></table></div> : empty('Выберите до трёх товаров в каталоге.')}</section>}
      {(section === 'cart' || section === 'checkout') && <section key={section}>
        <h1>{sections[section]}</h1>
        {cartItems.length ? <div className="checkout-layout">
          {section === 'cart' ? <div className="panel cart-list">
            {cartItems.map(({product, quantity, lineTotal}) => <article key={product.id}>
              <div className="cart-photo"><ProductImage product={product}/></div>
              <div>
                <a href={'#product/' + product.id}><strong>{product.name}</strong></a>
                <p>{money(product.price)} за шт. · осталось {stock(product)} шт.</p>
                <div className="row quantity">
                  <button className="outline" aria-label={'Уменьшить количество: ' + product.name} onClick={() => changeQuantity(product, -1)}>−</button>
                  <span>{quantity} шт.</span>
                  <button className="outline" aria-label={'Увеличить количество: ' + product.name} disabled={quantity >= stock(product)} onClick={() => changeQuantity(product, 1)}>+</button>
                  <button className="text-button" aria-label={'Удалить: ' + product.name} onClick={() => removeFromCart(product)}>Удалить</button>
                </div>
              </div>
              <strong className="cart-line-total">{money(lineTotal)}</strong>
            </article>)}
          </div> : <CheckoutForm name={user?.name || profile} email={user?.email} delivery={delivery}
            changeDelivery={changeDelivery} selectedDate={selectedDate} selectedSlot={selectedSlot}
            changeDate={changeDate} changeSlot={slot => setCheckoutDraft(current => ({...current, slot}))}
            payment={payment} changePayment={method => setCheckoutDraft(current => ({...current, payment: method}))}
            earliestDate={dayKey()} slots={slots}
            available={slot => fulfillmentAvailable(delivery, selectedDate, slot)} total={amounts.total}
            error={orderError} clearError={() => setOrderError('')} onSubmit={submitOrder}/>}
          <OrderSummary amounts={amounts} delivery={delivery} changeDelivery={changeDelivery}
            checkout={section === 'checkout'} canOrder={canOrder}
            openCheckout={() => { setOrderError(''); go('checkout'); }}/>
        </div> : empty('Ваша корзина пуста.')}
      </section>}
      {section === 'account' && <section><h1>Личный кабинет</h1><p>{user ? 'Здравствуйте, ' + user.name + '!' : profile ? 'Здравствуйте, ' + profile + '!' : 'Оформите заказ, чтобы он появился здесь.'}</p><div className="account-links"><a className="panel" href="#favorites"><Heart/>Избранное <strong>{favorites.length}</strong></a><a className="panel" href="#compare"><GitCompareArrows/>Сравнение <strong>{comparison.length}</strong></a><a className="panel" href="#cart"><ShoppingCart/>Корзина <strong>{cartCount}</strong></a></div><LocalAccount users={users} setUsers={setUsers} session={session} setSession={setSession} notify={notify}/><h2 className="block">История заказов</h2>
        {accountOrders.length ? accountOrders.map(order => <details className="panel order" key={order.id}><summary>Заказ №{String(order.id).slice(-8)} · {order.date} · {money(order.total)}</summary><p>{order.delivery === 'delivery' ? 'Доставка' : 'Самовывоз'}{order.fulfillmentDate && ' · ' + order.fulfillmentDate.split('-').reverse().join('.') + ' · ' + order.fulfillmentSlot}</p>
          {Object.hasOwn(paymentLabels, order.paymentMethod) && <p>
            {paymentLabels[order.paymentMethod]}{order.changeDue > 0 && ' · Сдача ' + money(order.changeDue)}
          </p>}
          <ul>{order.items.map(item => <li key={item.id}><a href={'#product/' + item.id}>{item.name}</a> — {item.quantity} шт.</li>)}</ul>
          <button className="outline" onClick={() => repeatOrder(order)}>Повторить заказ</button></details>) : <p className="muted">Заказов пока нет.</p>}
        <section className="block"><h2>Заявки на услуги</h2>{accountRequests.length ? accountRequests.map(entry => <details className="panel order" key={entry.id}><summary>Заявка №{String(entry.id).slice(-8)} · {entry.title}</summary><p>{entry.comment}</p></details>) : <p className="muted">Заявок пока нет. <a className="text-button" href="#services">Посмотреть услуги</a></p>}</section>
        {favorites.length > 0 && <section className="block"><h2>Избранные товары</h2>{grid(favorites.map(byId).filter(Boolean))}</section>}
        {recent.length > 0 && <section className="block"><div className="heading"><h2>Недавно смотрели</h2><button className="text-button" onClick={() => setRecent([])}>Очистить</button></div>{grid(recent.map(byId).filter(Boolean))}</section>}
      </section>}
      {section === 'about' && <About openChat={() => setChatOpen(true)}/>}
      {section === 'contacts' && <Contacts openChat={() => setChatOpen(true)}/>}
      {section === 'schedule' && <Schedule orders={orders} onSlot={chooseSlot}/>}
      {section === 'services' && <Services selected={rawId} openRequest={service => openRequest(service,'service')} reviews={serviceReviews} saveReview={submitReview}/>}
      {activeProduct && <ProductGuide product={activeProduct}
        related={products.filter(product => product.id !== activeProduct.id && product.category === activeProduct.category).slice(0,3)}
        renderCard={card} reserve={stock(activeProduct) ? () => openRequest(activeProduct,'product') : undefined}/>}
      {section === 'favorites' && <FavoritesCollections favorites={favorites} choose={openCatalog}/>}
      {section === 'compare' && <ComparisonGuide count={comparison.length} choose={openCatalog}/>}
      {(section === 'cart' || section === 'checkout') && <DeliveryGuide checkout={section === 'checkout'} subtotal={subtotal} address={address}/>}
      {section === 'account' && <AccountTools orders={accountOrders} requests={accountRequests} recent={recent}/>}
      {section === 'services' && (!rawId || rawId === 'estimate') && <MaterialCalculator/>}
      <RouteChapters section={section} detail={rawId} product={activeProduct} remaining={activeProduct ? stock(activeProduct) : 0}/>
      {!sections[section] && !activeProduct && <section><h1>Страница не найдена</h1>{empty('Попробуйте вернуться к покупкам.')}</section>}
    </main>
    <SiteFooter openChat={() => setChatOpen(true)}/>
    <RequestDialog dialog={requestDialog} request={request} submit={submitRequest} max={request?.kind === 'product' ? stock(byId(request.id)) : 0} error={requestError}/>
    {themePulse > 0 && <div className="theme-pulse" key={themePulse} aria-hidden="true" onAnimationEnd={() => setThemePulse(0)}/>}
    <dialog ref={searchDialog} className="search-dialog" aria-labelledby="search-title"><div className="heading"><h2 id="search-title">Поиск по сайту</h2><button className="icon-button" onClick={() => searchDialog.current.close()} aria-label="Закрыть поиск"><X/></button></div><label>Поисковый запрос<input type="search" value={globalSearch} onChange={e => setGlobalSearch(e.target.value)} placeholder="Название товара или раздела" autoFocus/></label>
      <div className="search-results">{globalSearch.trim() && <>
        {products.filter(p => matches(p,globalSearch)).map(p => <a key={p.id} href={'#product/' + p.id} onClick={() => searchDialog.current.close()}>{p.name}<strong>{money(p.price)}</strong></a>)}
        {Object.entries(sections).filter(([,label]) => normalize(label).includes(normalize(globalSearch))).map(([key,label]) => <a key={key} href={'#' + key} onClick={() => searchDialog.current.close()}>{label}<small>Раздел</small></a>)}
        {services.filter(item => normalize(item.title + ' ' + item.detail).includes(normalize(globalSearch))).map(item => <a key={item.id} href={'#services/' + item.id} onClick={() => searchDialog.current.close()}>{item.title}<small>Услуга</small></a>)}
        {!products.some(p => matches(p,globalSearch)) && !Object.values(sections).some(label => normalize(label).includes(normalize(globalSearch))) && !services.some(item => normalize(item.title + ' ' + item.detail).includes(normalize(globalSearch))) && <p className="muted">Ничего не найдено.</p>}
      </>}</div>
    </dialog>
    {chatOpen && <aside className="chat" aria-label="Чат с консультантом"><div className="chat-head"><div><strong>Консультант СтройБазы</strong><small>Автоматический помощник</small></div><button className="icon-button" aria-label="Закрыть чат" onClick={() => setChatOpen(false)}><X size={22}/></button></div><div className="chat-log" ref={chatLog} role="log"><p>Здравствуйте! Помогу найти товар, уточнить остатки и условия доставки.</p>{chat.map((entry,i) => <React.Fragment key={i}><p className="my-message">{entry.question}</p><p>{entry.answer}</p></React.Fragment>)}</div><div className="chat-tips">{tips.map(tip => <button className="outline" key={tip} onClick={() => send(tip)}>{tip}</button>)}</div><form className="chat-form" onSubmit={e => {e.preventDefault();send(message);}}><input aria-label="Сообщение" value={message} onChange={e => setMessage(e.target.value)} placeholder="Напишите вопрос" maxLength={350}/><button className="primary" aria-label="Отправить" disabled={!message.trim()}><Send size={18}/></button></form></aside>}
    {!chatOpen && <button className="chat-toggle primary" onClick={() => setChatOpen(true)} aria-label="Открыть чат с консультантом"><MessageCircle size={23}/><span>Чат</span></button>}
    <Notifications notice={notice} dismiss={() => setNotice(null)}
      onAction={() => restoreItem(notice.action.id, notice.action.quantity)}/>
  </>;
}

createRoot(document.getElementById('root')).render(<App/>);

