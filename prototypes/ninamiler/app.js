(() => {
  'use strict';

  const assetBase = '../../assets/ninamiler/';
  const categories = [
    ['earrings', 'Earrings'], ['necklaces', 'Necklaces'], ['bracelets', 'Bracelets'],
    ['rings', 'Rings'], ['sets', 'Sets'],
  ];
  const originals = { home: 12048, catalog: 10269, product: 7020, navbar: 240, stores: 2203, about: 2451 };
  const nativeWidths = { stores: 1920, about: 1920 };
  const paths = {
    bag: 'M5 8h14l1 13H4L5 8Zm3 0V6a4 4 0 0 1 8 0v2',
    heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',
    user: 'M20 21a8 8 0 0 0-16 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
    menu: 'M3 6h18M3 12h18M3 18h18',
    diamond: 'm3 8 4-5h10l4 5-9 13L3 8Zm0 0h18M7 3l5 18L17 3',
    previous: 'm15 5-7 7 7 7',
    next: 'm9 5 7 7-7 7',
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    feed: 'M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z',
    chevron: 'm6 9 6 6 6-6',
  };
  const icon = name => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[name]}"/></svg>`;
  const escape = value => String(value).replace(/[&<>"']/g, char => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
  ));

  // Display original photography at its native proportions within a cropped view.
  function art(file, rect, label, className = '') {
    const [x, y, width, height] = rect;
    return `<span class="art ${className}" role="img" aria-label="${escape(label)}" style="aspect-ratio:${width}/${height}">
      <svg viewBox="${x} ${y} ${width} ${height}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <image href="${assetBase + file}.webp" width="${nativeWidths[file] ?? 4320}" height="${originals[file]}"/>
      </svg>
    </span>`;
  }

  const featured = [
    ['necklace', 'Sterling silver necklace', 'necklaces', [360, 5350, 810, 900]],
    ['ring', 'Sterling silver ring', 'rings', [1300, 5350, 810, 900]],
    ['pearls', 'Silver pearl earrings', 'earrings', [2230, 5350, 810, 900]],
    ['bracelet', 'Sterling silver bracelet', 'bracelets', [3165, 5350, 810, 900]],
    ['set', 'Silver jewellery set', 'sets', [3540, 3000, 780, 1370]],
  ].map(([id, name, category, rect]) => ({ id, name, category, rect, file: 'home', price: 150, available: true }));
  const earrings = Array.from({ length: 12 }, (_, index) => ({
    id: `earrings-${index + 1}`,
    name: 'Silver earrings',
    reference: `NM-${String(index + 1).padStart(3, '0')}`,
    category: 'earrings',
    file: 'catalog',
    rect: [[360, 1300, 2230, 3165][index % 4], [2050, 3615, 5180][Math.floor(index / 4)], 810, 760],
    price: 150,
    available: index % 4 !== 2,
  }));
  const products = [...featured, ...earrings];
  const catalogue = new Map(products.map(item => [item.id, item]));
  const money = amount => `${amount.toFixed(0)} $`;
  const main = document.querySelector('#main');
  const bagDialog = document.querySelector('#bag-dialog');
  const menuDialog = document.querySelector('#menu-dialog');

  function stored(key, fallback) {
    try { return JSON.parse(localStorage.getItem(`ninamiler-demo-${key}`)) ?? fallback; }
    catch { return fallback; }
  }

  let bag = Object.fromEntries(Object.entries(stored('bag', {})).filter(([id, amount]) =>
    catalogue.has(id) && Number.isInteger(amount) && amount >= 1 && amount <= 10
  ));
  const restoredFavourites = stored('favourites', []);
  const favourites = new Set(Array.isArray(restoredFavourites) ? restoredFavourites.filter(id => catalogue.has(id)) : []);
  const restoredOrders = stored('orders', []);
  let orders = Array.isArray(restoredOrders) ? restoredOrders.filter(order =>
    typeof order?.id === 'string' && order.id.startsWith('DEMO-') && Number.isFinite(order.total)
  ).slice(0, 10) : [];
  let delivery = 'flat';
  let payment = 'bank';
  let quantity = 1;
  let galleryIndex = 0;
  let layout = 'grid';
  let sort = 'recommended';
  let availableOnly = false;
  let messageTimer;

  const itemCount = () => Object.values(bag).reduce((total, amount) => total + amount, 0);
  const subtotal = () => Object.entries(bag).reduce((total, [id, amount]) => total + catalogue.get(id).price * amount, 0);
  const shippingCost = () => delivery === 'pickup' || subtotal() >= 200 ? 0 : 20;

  function save() {
    try {
      localStorage.setItem('ninamiler-demo-bag', JSON.stringify(bag));
      localStorage.setItem('ninamiler-demo-favourites', JSON.stringify([...favourites]));
      localStorage.setItem('ninamiler-demo-orders', JSON.stringify(orders));
    } catch { /* The current session remains usable when storage is disabled. */ }
  }

  function announce(message) {
    const status = document.querySelector('#status');
    status.textContent = message;
    status.classList.add('visible');
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => status.classList.remove('visible'), 2800);
  }

  const categoryLinks = () => categories.map(([id, name]) => `<a href="#/shop/${id}">${name}</a>`).join('');
  const brand = () => `<a class="brand" href="#/" aria-label="Nina Miler home">${art('navbar', [350, 55, 620, 130], 'Nina Miler')}</a>`;

  function renderNavigation() {
    document.querySelector('#header').innerHTML = `<div class="header-inner">
      <button class="icon-button menu-trigger" data-action="menu" aria-label="Open menu">${icon('menu')}</button>
      ${brand()}
      <nav class="desktop-nav" aria-label="Jewellery categories">${categoryLinks()}<a href="#/stores">Stores</a></nav>
      <div class="header-actions">
        <a class="icon-button desktop-action" href="#/orders" aria-label="My orders">${icon('user')}</a>
        <a class="icon-button desktop-action" href="#/favourites" aria-label="Favourites">${icon('heart')}</a>
        <button class="icon-button" data-action="bag" aria-label="Open shopping bag, ${itemCount()} items">${icon('bag')}<span class="cart-label">Cart</span><span>${itemCount()}</span></button>
      </div>
    </div>`;
    document.querySelector('#mobile-nav').innerHTML = `<a href="#/shop/earrings">${icon('diamond')}<span>Categories</span></a>
      <a href="#/favourites">${icon('heart')}<span>Favourites</span></a>
      <button data-action="bag">${icon('bag')}<span>Cart (${itemCount()})</span></button>
      <a href="#/orders">${icon('user')}<span>Orders</span></a>`;
  }

  document.querySelector('#menu-content').innerHTML = `${categoryLinks()}<a href="#/stores">Stores</a><a href="#/orders">My orders</a>`;
  document.querySelector('#footer').innerHTML = `<div class="footer-grid shell">
    <div><h2>Categories</h2>${categoryLinks()}</div>
    <div><h2>Information</h2><a href="#/about">About us</a><a href="#/stores">Stores</a><a href="#/delivery">Delivery information</a><a href="#/contact">Contact</a></div>
    <div><h2>Payment preview</h2><p>Card and bank transfer are shown as demo choices.</p></div>
    <div><h2>Explore the project</h2><a href="../../ninamiler.html" target="_top">Read the case study ↗</a><p>Original UI/UX design by Laya Abbasova.</p></div>
  </div><div class="footer-end">${brand()}<p>Interactive portfolio prototype</p></div>`;

  const ornament = () => `<div class="ornament" aria-hidden="true"><span></span>${icon('diamond')}<span></span></div>`;
  const heading = title => `<div class="page-heading"><h1>${title}</h1>${ornament()}</div>`;

  function favouriteButton(item, labelled = false) {
    const selected = favourites.has(item.id);
    const action = selected ? 'Remove from favourites' : 'Save to favourites';
    return `<button class="${labelled ? 'text-button' : 'favourite'}" data-action="favourite" data-id="${item.id}" aria-pressed="${selected}" aria-label="${action}: ${item.name}${item.reference ? ' ' + item.reference : ''}">${icon('heart')}${labelled ? (selected ? 'Saved' : 'Wishlist') : ''}</button>`;
  }

  function cards(items) {
    return items.map(item => `<article class="product-card">
      <div class="product-image">
        <a href="#/piece/${item.id}" aria-label="View ${item.name}${item.reference ? ' ' + item.reference : ''}">${art(item.file, item.rect, item.name)}</a>
        ${favouriteButton(item)}
      </div>
      <h3><a href="#/piece/${item.id}">${item.name}</a></h3>
      <p class="small muted">Materials: 925 Silver${item.reference ? ' · ' + item.reference : ''}</p>
      <div class="card-actions"><button class="button" data-action="add" data-id="${item.id}">Add to cart</button><span class="price">${money(item.price)}</span></div>
    </article>`).join('');
  }

  function collectionTiles() {
    const tiles = [
      ['bracelets', [0, 3000, 1200, 1370]], ['rings', [1200, 3000, 780, 1370]],
      ['necklaces', [1980, 3000, 780, 1370]], ['earrings', [2760, 3000, 780, 1370]],
      ['sets', [3540, 3000, 780, 1370]],
    ];
    return `<div class="collection-grid">${tiles.map(([id, rect]) => `<a href="#/shop/${id}" aria-label="Shop ${id}">${art('home', rect, id)}<span>Shop ${id}</span></a>`).join('')}</div>`;
  }

  function home() {
    return `<section class="hero">
      <div class="hero-copy"><p class="eyebrow">Nina Miler jewellery</p><h1>Powered by passion</h1>
        <p>The necklace is handmade<br>and each one is unique</p><a class="button light" href="#/shop/necklaces">Shop now <span aria-hidden="true">→</span></a>
      </div>
      ${art('home', [2400, 260, 1920, 2010], 'Silver jewellery styled with cherries on a burgundy backdrop', 'hero-art')}
      <a class="hero-down" href="#collections" aria-label="Explore jewellery collections">↓</a>
    </section>
    <section id="collections"><div class="section-heading"><h2>All jewellery collections</h2><p>Nina Miler jewellery that brings together flamboyant heritage and refined glamour</p>${ornament()}</div>${collectionTiles()}</section>
    <section class="bestsellers"><div class="section-heading"><h2>Bestsellers</h2>${ornament()}</div><div class="product-grid shell">${cards([...featured.slice(0, 4), ...earrings.slice(0, 8)])}</div></section>`;
  }

  function shop(category) {
    const name = categories.find(([id]) => id === category)?.[1] ?? 'All jewellery';
    const collection = products.filter(item => !category || item.category === category);
    const items = collection.filter(item => !availableOnly || item.available);
    if (sort === 'name') items.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'reverse') items.reverse();
    return `<section class="catalog-intro"><div><p class="eyebrow">Women’s silver jewellery</p><h1>${name}</h1><p>Explore the collection, take a closer look and save the pieces you love.</p></div>
      ${art('catalog', [2160, 240, 2160, 1310], 'Silver earring styling portrait')}</section>
      <section class="catalog-results"><div class="shop shell">
        <div class="shop-controls" role="group" aria-label="Filter and sort jewellery">
          <div class="shop-availability">
            <p>${items.length ? `Showing 1–${items.length} of ${collection.length}` : 'Showing 0 results'}</p>
            <label class="check"><input type="checkbox" id="availability" ${availableOnly ? 'checked' : ''}> Available in this demo</label>
          </div>
          <div class="shop-view">
            <div class="view-toggle" role="group" aria-label="Product layout">
              <button data-action="layout" data-value="grid" aria-pressed="${layout === 'grid'}">Grid ${icon('grid')}</button>
              <button data-action="layout" data-value="feed" aria-pressed="${layout === 'feed'}">Feed ${icon('feed')}</button>
            </div>
            <label class="sort">Sort by ${icon('chevron')}<select id="sort">
              <option value="recommended" ${sort === 'recommended' ? 'selected' : ''}>Recommended</option>
              <option value="name" ${sort === 'name' ? 'selected' : ''}>Name A–Z</option>
              <option value="reverse" ${sort === 'reverse' ? 'selected' : ''}>Reverse order</option>
            </select></label>
          </div>
        </div>
        <div class="product-grid ${layout}">${cards(items)}</div>
      </div></section>
      <section><div class="section-heading"><h2>Find the perfect gift</h2>${ornament()}</div>${collectionTiles()}</section>`;
  }

  function quantityButtons(item, amount, detail = false) {
    const prefix = detail ? 'detail-' : '';
    return `<div class="quantity" aria-label="Quantity">
      <button data-action="${prefix}minus" data-id="${item.id}" aria-label="Decrease quantity of ${item.name}" ${amount <= 1 ? 'disabled' : ''}>−</button>
      <output aria-label="Quantity">${amount}</output>
      <button data-action="${prefix}plus" data-id="${item.id}" aria-label="Increase quantity of ${item.name}" ${amount >= 10 ? 'disabled' : ''}>+</button>
    </div>`;
  }

  function empty(title, copy) {
    return `<section class="shell empty">${heading(title)}<p>${copy}</p><a class="button dark" href="#/shop/earrings">Explore the collection</a></section>`;
  }

  function galleryViews(item) {
    if (item.id === 'earrings-9') return [
      { file: 'product', rect: [511, 594, 1498, 1498], label: 'Front view' },
      { file: 'product', rect: [1093, 2179, 339, 339], label: 'Black display' },
      { file: 'product', rect: [1487, 2179, 335, 338], label: 'Worn view' },
    ];
    const [x, y, width, height] = item.rect;
    const closeUp = [x + width * .12, y + height * .12, width * .76, height * .76].map(Math.round);
    return [
      { file: item.file, rect: item.rect, label: 'Product view' },
      { file: item.file, rect: closeUp, label: 'Detail crop' },
    ];
  }

  function galleryPhoto(item, view) {
    return art(view.file, view.rect, `${item.name}, ${view.label.toLowerCase()}`);
  }

  function productGallery(item) {
    const views = galleryViews(item);
    return `<section class="product-gallery" aria-label="Product images">
      <div class="gallery-stage">
        <div class="gallery-photo" id="product-gallery-photo" aria-live="polite">${galleryPhoto(item, views[galleryIndex])}</div>
        <button type="button" class="gallery-arrow gallery-previous" data-action="gallery-step" data-id="${item.id}" data-value="-1" aria-label="Previous image" aria-controls="product-gallery-photo">${icon('previous')}</button>
        <button type="button" class="gallery-arrow gallery-next" data-action="gallery-step" data-id="${item.id}" data-value="1" aria-label="Next image" aria-controls="product-gallery-photo">${icon('next')}</button>
      </div>
      <div class="gallery-thumbnails" role="group" aria-label="Choose a product image">
        ${views.map((view, index) => `<button type="button" class="gallery-thumb" data-action="gallery-pick" data-id="${item.id}" data-value="${index}" aria-label="${view.label}" aria-pressed="${index === galleryIndex}" aria-controls="product-gallery-photo"><span aria-hidden="true">${galleryPhoto(item, view)}</span></button>`).join('')}
      </div>
    </section>`;
  }

  function selectGalleryPhoto(button, index) {
    const item = catalogue.get(button.dataset.id);
    const views = galleryViews(item);
    galleryIndex = (index + views.length) % views.length;
    const gallery = button.closest('.product-gallery');
    gallery.querySelector('.gallery-photo').innerHTML = galleryPhoto(item, views[galleryIndex]);
    for (const thumb of gallery.querySelectorAll('.gallery-thumb')) {
      thumb.setAttribute('aria-pressed', String(Number(thumb.dataset.value) === galleryIndex));
    }
  }

  function piece(id) {
    const item = catalogue.get(id);
    if (!item) return empty('Piece not found', 'Choose a piece from the collection.');
    return `<section class="shell page">
      <a class="back-link" href="#/shop/${item.category}">← Back to collection</a>
      <div class="product-detail">${productGallery(item)}<div>
        <div class="detail-top"><a href="#/about">Nina Miler</a>${favouriteButton(item, true)}</div>
        <h1>${item.name}</h1><p>Materials: 925 Silver</p>
        <p class="small muted">Sample reference: ${item.reference ?? 'NM-' + item.id.toUpperCase()}</p>
        <p class="detail-price">${money(item.price)}</p>
        <div class="quantity-row"><span>Quantity</span>${quantityButtons(item, quantity, true)}</div>
        <button class="button dark full" data-action="add-detail" data-id="${item.id}">Add to cart</button>
        <a class="button full" href="#/stores">Find the nearest store</a>
        <a class="delivery-link" href="#/delivery">Delivery information ↗</a>
      </div></div>
      <section class="description"><h2>Description &amp; details</h2>${ornament()}<p>The collection brings together necklaces, earrings, rings and bracelets. This design sample presents the material, product image, price and fulfilment options before the shopper continues.</p></section>
      <section><div class="section-heading"><h2>You may also like</h2>${ornament()}</div><div class="product-grid">${cards(featured.filter(other => other.id !== id).slice(0, 4))}</div></section>
    </section>`;
  }

  function bagRows() {
    return Object.entries(bag).map(([id, amount]) => {
      const item = catalogue.get(id);
      return `<article class="bag-row">
        <a href="#/piece/${id}" aria-label="View ${item.name}">${art(item.file, item.rect, item.name)}</a>
        <div><h3>${item.name}</h3><p class="small muted">Price: ${money(item.price)}</p>${quantityButtons(item, amount)}</div>
        <div class="bag-row-end"><button class="icon-button" data-action="remove" data-id="${id}" aria-label="Remove ${item.name}">×</button><strong>${money(item.price * amount)}</strong></div>
      </article>`;
    }).join('');
  }

  function orderSummary(checkout = false) {
    const row = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
    return `<aside class="summary"><h2>${checkout ? 'Order summary' : 'Summary'}</h2>
      <dl>${row('Subtotal', money(subtotal()))}${row('Delivery', shippingCost() ? money(shippingCost()) : 'Free')}</dl>
      <fieldset><legend>Shipping</legend><label><input type="radio" name="shipping" value="flat" ${delivery === 'flat' ? 'checked' : ''}> Flat rate</label>
        <label><input type="radio" name="shipping" value="pickup" ${delivery === 'pickup' ? 'checked' : ''}> Local pick up</label></fieldset>
      <p class="total"><span>Total</span><strong>${money(subtotal() + shippingCost())}</strong></p>
      ${checkout ? `<fieldset><legend>Payment method preview</legend>
        <label><input type="radio" name="payment" value="bank" ${payment === 'bank' ? 'checked' : ''}> Direct bank transfer</label>
        <label><input type="radio" name="payment" value="card" ${payment === 'card' ? 'checked' : ''}> Credit / Debit card</label>
      </fieldset><p class="small muted">The next step shows a simulated payment confirmation.</p>` : '<a class="button full" href="#/checkout">Checkout <span aria-hidden="true">→</span></a>'}
    </aside>`;
  }

  function cart() {
    if (!itemCount()) return empty('Your shopping bag is empty', 'Find a piece you like and add it to the bag.');
    const deliveryCopy = subtotal() >= 200 ? 'Your sample order qualifies for free delivery.' : `Add ${money(200 - subtotal())} to get free shipping.`;
    return `<section class="shell page"><a class="back-link" href="#/shop/earrings">← Continue shopping</a>${heading('Shopping cart')}
      <p class="small">${deliveryCopy}</p><div class="order-layout"><div><h2 class="sans-heading">Your order</h2>${bagRows()}</div><div id="summary">${orderSummary()}</div></div>
    </section>`;
  }

  function checkout() {
    if (!itemCount()) return cart();
    return `<section class="shell page"><a class="back-link" href="#/bag">← Shopping cart</a>${heading('Checkout')}
      <p class="demo-note">Try the flow with sample details. Payment and order confirmation are simulated.</p>
      <div class="order-layout">
        <form id="checkout-form">
          <div class="form-heading"><h2 class="sans-heading">Billing details</h2><button class="text-button" type="button" data-action="sample">Use sample details</button></div>
          <label>Full name<input name="name" autocomplete="off" required></label>
          <label>Country / Region<select name="country" required><option value="">Choose country / region</option><option>Azerbaijan</option><option>Other — demo</option></select></label>
          <label>Street address<input name="address" autocomplete="off" required></label>
          <div class="two-fields"><label>Town / City<input name="city" autocomplete="off" required></label><label>ZIP code<input name="zip" autocomplete="off" required></label></div>
          <h2 class="sans-heading">Gift options</h2>
          <label>Order notes (optional)<textarea name="notes" rows="3"></textarea></label>
          <label class="check"><input type="checkbox" required> I understand this is a demo order.</label>
          <button class="button dark full" type="submit">Confirm demo order <span aria-hidden="true">→</span></button>
        </form>
        <div id="summary">${orderSummary(true)}</div>
      </div>
    </section>`;
  }

  function orderPage(id) {
    const order = orders.find(entry => entry.id === id);
    if (!order) return empty('Demo order unavailable', 'Complete checkout to create a sample receipt.');
    return `<section class="shell confirmation">
      <span class="confirmation-mark" aria-hidden="true">✓</span>${heading('Thank you. Your demo is complete.')}
      <p>This confirmation demonstrates the end of the shopping flow.</p>
      <dl class="receipt"><div><dt>Demo reference</dt><dd>${escape(order.id)}</dd></div>
      <div><dt>Total</dt><dd>${money(order.total)}</dd></div><div><dt>Payment preview</dt><dd>${order.payment === 'card' ? 'Credit / Debit card' : 'Direct bank transfer'}</dd></div></dl>
      <a class="button dark" href="#/orders">View demo orders</a><a class="button" href="#/shop/earrings">Continue shopping</a>
    </section>`;
  }

  function orderHistory() {
    return `<section class="shell page">${heading('My orders')}${orders.length ?
      orders.map(order => `<article class="order-card"><div><strong>${escape(order.id)}</strong><p class="small muted">Demo confirmed</p></div><strong>${money(order.total)}</strong><a class="button" href="#/order/${encodeURIComponent(order.id)}">View receipt</a></article>`).join('') :
      '<p>Your completed demo orders will appear here.</p><a class="button dark" href="#/shop/earrings">Start shopping</a>'}</section>`;
  }

  function savedPieces() {
    const saved = products.filter(item => favourites.has(item.id));
    if (!saved.length) return empty('Your favourites are waiting', 'Save a piece to come back to it later.');
    return `<section class="shell page">${heading('Favourites')}<p class="muted">Your saved pieces stay in this browser.</p><div class="product-grid">${cards(saved)}</div></section>`;
  }

  function stores() {
    const address = 'Heydər Əliyev prospekti, Nərimanov, Bakı';
    const directions = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address);
    return `<section class="shell page store-directory">${heading('Stores')}
      <article class="store-card" aria-labelledby="store-name">
        ${art('stores', [202, 439, 432, 401], 'Jewellery displays inside the Nina Miler showroom')}
        <div class="store-details"><p class="eyebrow">LOCATION IN THE ORIGINAL DESIGN</p>
          <h2 id="store-name">Nərimanov, Bakı</h2><address>Heydər Əliyev prospekti</address>
          <a class="button dark" href="${directions}" target="_blank" rel="noopener noreferrer">Open in Maps <span aria-hidden="true">→</span></a>
        </div>
      </article>
      <a class="button" href="#/shop">Explore the collection</a></section>`;
  }

  function about() {
    return `<section class="about-page" aria-labelledby="about-title">
      ${art('about', [0, 108, 1920, 550], 'Jewellery cases inside the Nina Miler showroom', 'about-banner')}
      <header class="section-heading"><h1 id="about-title">About Us</h1>${ornament()}</header>
      <div class="about-story shell">
        ${art('about', [162, 918, 717, 717], 'A model wearing a silver crown pendant')}
        <div class="about-copy">
          <p>Nina Miler is a high-end jewellery brand. Our aim is to harmonise traditional bead and charm bracelets with modern gold and silver moulding techniques. Today, Nina Miler is staying loyal to its original ideas and reinterpreting the world of high-end jewellery.</p>
          <p>At Nina Miler, we strive to create uniquely designed jewellery and accessories that set themselves apart from the norm. The high-quality materials we use, combined with the research that goes into constructing our pieces, make our collections durable and long lasting. Our design team and hand sculptors give our designs a look that is instantly recognisable as Nina Miler creations.</p>
        </div>
      </div>
    </section>`;
  }

  function information(route) {
    const pages = {
      contact: ['Contact', 'The original contact-page design is shown below.'],
      delivery: ['Delivery information', 'The demo uses a 20 $ flat delivery fee. Orders of 200 $ or more qualify for free delivery. Local pick up is also available.'],
    };
    if (!Object.hasOwn(pages, route)) return about();
    const [name, copy] = pages[route];
    const showOriginal = route === 'contact';
    return `<section class="shell page information">${heading(name)}<p>${copy}</p>
      ${showOriginal ? `<figure><img src="${assetBase + route}.webp" alt="Original Nina Miler ${name.toLowerCase()} page design" loading="lazy"><figcaption>Original design export</figcaption></figure>` : ''}
      <a class="button" href="#/shop/earrings">Explore the collection</a></section>`;
  }

  const route = () => location.hash.startsWith('#/') ? location.hash.slice(2).split('/') : [''];
  const routes = { '': home, shop, about, stores, piece, bag: cart, checkout, order: orderPage, orders: orderHistory, favourites: savedPieces };

  function render({ scroll = true, focus = false } = {}) {
    const [page, id] = route();
    if (bagDialog.open) bagDialog.close();
    if (menuDialog.open) menuDialog.close();
    renderNavigation();
    const view = Object.hasOwn(routes, page) ? routes[page] : () => information(page);
    main.innerHTML = view(id);
    document.title = `${main.querySelector('h1')?.textContent ?? 'Nina Miler'} — Nina Miler prototype`;
    if (scroll) window.scrollTo(0, 0);
    if (focus) main.focus({ preventScroll: true });
  }

  function renderDrawer() {
    document.querySelector('#bag-content').innerHTML = `<div class="dialog-heading"><h2 id="bag-title">Shopping bag (${itemCount()})</h2>
      <button class="icon-button" data-action="close-bag" aria-label="Close shopping bag">×</button></div>
      ${itemCount() ? `<div class="drawer-items">${bagRows()}</div><p class="total"><span>Subtotal</span><strong>${money(subtotal())}</strong></p>
        <a class="button dark full" href="#/bag">View shopping cart</a><a class="button full" href="#/checkout">Checkout</a>` : '<p>Your bag is empty.</p><a class="button dark full" href="#/shop/earrings">Explore the collection</a>'}
      <button class="text-button continue" data-action="close-bag">Continue shopping</button>`;
  }

  function openBag() {
    renderDrawer();
    if (!bagDialog.open) bagDialog.showModal();
  }

  function restoreFocus(action, id, scope = document) {
    const target = [...scope.querySelectorAll(`[data-action="${action}"]`)].find(button => button.dataset.id === id);
    const fallback = scope === bagDialog ? bagDialog.querySelector('[data-action="close-bag"]') : main;
    (target && !target.disabled ? target : fallback)?.focus({ preventScroll: true });
  }

  function updateBag(id, delta) {
    const amount = Math.min(10, Math.max(0, (bag[id] ?? 0) + delta));
    if (amount) bag[id] = amount;
    else delete bag[id];
    save();
  }

  const actions = {
    menu: () => menuDialog.showModal(),
    'close-menu': () => menuDialog.close(),
    bag: openBag,
    'close-bag': () => bagDialog.close(),
    'gallery-step': button => selectGalleryPhoto(button, galleryIndex + Number(button.dataset.value)),
    'gallery-pick': button => selectGalleryPhoto(button, Number(button.dataset.value)),
    add: button => {
      updateBag(button.dataset.id, 1);
      renderNavigation();
      openBag();
    },
    'add-detail': button => {
      updateBag(button.dataset.id, quantity);
      renderNavigation();
      openBag();
    },
    favourite: button => {
      const { id } = button.dataset;
      if (favourites.has(id)) favourites.delete(id);
      else favourites.add(id);
      save();
      render({ scroll: false });
      restoreFocus('favourite', id);
      announce(favourites.has(id) ? 'Saved to favourites.' : 'Removed from favourites.');
    },
    layout: button => {
      layout = button.dataset.value;
      render({ scroll: false });
      document.querySelector(`[data-action="layout"][data-value="${layout}"]`)?.focus({ preventScroll: true });
    },
    sample: () => {
      const values = { name: 'Demo Customer', country: 'Azerbaijan', address: 'Sample address', city: 'Demo City', zip: '0000' };
      const form = document.querySelector('#checkout-form');
      for (const [key, value] of Object.entries(values)) form.elements.namedItem(key).value = value;
      announce('Sample details filled.');
    },
  };

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const { action, id } = button.dataset;
    if (Object.hasOwn(actions, action)) {
      actions[action](button);
      return;
    }
    if (action === 'detail-plus' || action === 'detail-minus') {
      quantity = Math.min(10, Math.max(1, quantity + (action === 'detail-plus' ? 1 : -1)));
      render({ scroll: false });
      restoreFocus(action, id);
      return;
    }
    if (!['plus', 'minus', 'remove'].includes(action)) return;
    const inDrawer = bagDialog.open;
    updateBag(id, action === 'remove' ? -bag[id] : action === 'plus' ? 1 : -1);
    if (inDrawer) {
      renderNavigation();
      renderDrawer();
    } else render({ scroll: false });
    restoreFocus(action, id, inDrawer ? bagDialog : document);
  });

  document.addEventListener('change', event => {
    const control = event.target;
    if (control.id === 'sort' || control.id === 'availability') {
      if (control.id === 'sort') sort = control.value;
      else availableOnly = control.checked;
      render({ scroll: false });
      document.getElementById(control.id)?.focus({ preventScroll: true });
    }
    if (control.name === 'shipping' || control.name === 'payment') {
      if (control.name === 'shipping') delivery = control.value;
      else payment = control.value;
      document.querySelector('#summary').innerHTML = orderSummary(route()[0] === 'checkout');
      document.querySelector(`input[name="${control.name}"][value="${control.value}"]`)?.focus({ preventScroll: true });
    }
  });

  document.addEventListener('submit', event => {
    if (event.target.id !== 'checkout-form') return;
    event.preventDefault();
    if (!itemCount() || !event.target.reportValidity()) return;
    const order = { id: `DEMO-${Date.now().toString(36).toUpperCase()}`, total: subtotal() + shippingCost(), payment };
    orders = [order, ...orders].slice(0, 10);
    bag = {};
    save();
    location.hash = `/order/${order.id}`;
  });

  for (const dialog of [bagDialog, menuDialog]) {
    dialog.addEventListener('click', event => {
      if (event.target === dialog || event.target.closest('a[href^="#/"]')) dialog.close();
    });
  }
  window.addEventListener('hashchange', () => {
    if (['#main', '#collections'].includes(location.hash)) return;
    quantity = 1;
    galleryIndex = 0;
    render({ focus: true });
  });
  render();
})();
