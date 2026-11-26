import React, { createContext, useContext, useMemo, useState } from 'react';
import { products as seedProducts } from '../data/products.js';
import { demoOrders } from '../data/demoOrders.js';
import { readStore, writeStore } from '../utils/storage.js';

const Ctx = createContext(null);
const CATALOG_VERSION = '4';

function loadCatalog() {
  const saved = readStore('sk_products', null);
  const version = localStorage.getItem('sk_catalog_version');
  if (!Array.isArray(saved) || version !== CATALOG_VERSION) {
    if (version !== CATALOG_VERSION) { writeStore('sk_cart', []); writeStore('sk_wishlist', []); }
    const extras = Array.isArray(saved) ? saved.filter(p => !seedProducts.some(seed => seed.id === p.id)) : [];
    const migrated = [...seedProducts, ...extras];
    writeStore('sk_products', migrated);
    localStorage.setItem('sk_catalog_version', CATALOG_VERSION);
    return migrated;
  }
  return saved;
}

export function AppProvider({ children }) {
  const [catalog, setCatalog] = useState(loadCatalog);
  const [cart, setCart] = useState(() => readStore('sk_cart', []));
  const [wishlist, setWishlist] = useState(() => readStore('sk_wishlist', []));
  const [user, setUser] = useState(() => readStore('sk_user', null));
  const [orders, setOrders] = useState(() => readStore('sk_orders', demoOrders));
  const [reviews, setReviews] = useState(() => readStore('sk_reviews', {}));
  const persist = (key, value, setter) => { setter(value); writeStore(key, value); };

  const addCart = (id, qty = 1) => setCart(old => {
    const next = old.some(x => x.id === id)
      ? old.map(x => x.id === id ? { ...x, qty: x.qty + qty } : x)
      : [...old, { id, qty }];
    writeStore('sk_cart', next); return next;
  });
  const updateQty = (id, qty) => setCart(old => {
    const next = qty <= 0 ? old.filter(x => x.id !== id) : old.map(x => x.id === id ? { ...x, qty } : x);
    writeStore('sk_cart', next); return next;
  });
  const removeCart = id => updateQty(id, 0);
  const toggleWish = id => setWishlist(old => {
    const next = old.includes(id) ? old.filter(x => x !== id) : [...old, id];
    writeStore('sk_wishlist', next); return next;
  });
  const addOrder = order => setOrders(old => { const next = [order, ...old]; writeStore('sk_orders', next); return next; });
  const updateOrder = (id, changes) => setOrders(old => {
    const next = old.map(order => order.id === id ? { ...order, ...changes } : order);
    writeStore('sk_orders', next); return next;
  });
  const saveProduct = product => setCatalog(old => {
    const exists = old.some(item => item.id === product.id);
    const next = exists ? old.map(item => item.id === product.id ? { ...item, ...product } : item)
      : [{ ...product, id: Math.max(0, ...old.map(item => Number(item.id) || 0)) + 1 }, ...old];
    writeStore('sk_products', next); return next;
  });
  const deleteProduct = id => setCatalog(old => {
    const next = old.filter(item => item.id !== id); writeStore('sk_products', next); return next;
  });

  const value = useMemo(() => ({
    catalog, cart, wishlist, user, orders, reviews, setReviews,
    addCart, updateQty, removeCart, toggleWish, addOrder, updateOrder,
    saveProduct, deleteProduct,
    signIn: u => persist('sk_user', u, setUser),
    signOut: () => persist('sk_user', null, setUser),
    register: u => persist('sk_user', u, setUser),
  }), [catalog, cart, wishlist, user, orders, reviews]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useShop = () => useContext(Ctx);
