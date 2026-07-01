/* eslint-disable react-refresh/only-export-components */
/**
 * CartContext — Shopping cart state management with localStorage persistence
 */
import { createContext, useState, useContext, useEffect } from 'react';
import orderService from '../services/orderService';

const CartContext = createContext(null);

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
};

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => {
    try {
      const stored = localStorage.getItem('dairy_cart');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem('dairy_cart', JSON.stringify(items));
  }, [items]);

  const addItem = (product, qty = 1) => {
    setItems((prev) => {
      const requestedQty = Math.max(1, qty);
      const maxStock = Number.isFinite(Number(product.stock)) ? Number(product.stock) : Infinity;
      if (maxStock <= 0 || product.isAvailable === false) return prev;
      const existing = prev.find((i) => i._id === product._id);
      if (existing) {
        return prev.map((i) =>
          i._id === product._id ? { ...i, qty: Math.min(i.qty + requestedQty, maxStock) } : i
        );
      }
      const nextQty = Math.min(requestedQty, maxStock);
      return [
        ...prev,
        {
          _id: product._id,
          name: product.name,
          nameUrdu: product.nameUrdu,
          price: product.price,
          unit: product.unit,
          image: product.image,
          category: product.category,
          stock: product.stock,
          isAvailable: product.isAvailable,
          deliveryTime: product.deliveryTime,
          descriptionUrdu: product.descriptionUrdu,
          deliveryTimeUrdu: product.deliveryTimeUrdu,
          qty: nextQty,
        },
      ];
    });
  };

  const removeItem = (productId) => {
    setItems((prev) => prev.filter((i) => i._id !== productId));
  };

  const updateQty = (productId, qty) => {
    if (qty <= 0) {
      removeItem(productId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => {
        if (i._id !== productId) return i;
        const maxStock = Number.isFinite(Number(i.stock)) ? Number(i.stock) : Infinity;
        if (maxStock <= 0) return null;
        return { ...i, qty: Math.min(qty, maxStock) };
      }).filter(Boolean)
    );
  };

  const clearCart = () => setItems([]);

  const refreshCart = async () => {
    const products = await orderService.getPublicProducts();
    const productMap = new Map(products.map((product) => [String(product._id), product]));
    const changes = [];
    const nextItems = [];

    for (const item of items) {
      const latest = productMap.get(String(item._id));

      if (!latest || !latest.isAvailable || latest.stock <= 0) {
        changes.push({
          type: 'removed',
          name: item.name,
          message: `${item.name} is no longer available and was removed from your cart.`,
        });
        continue;
      }

      const nextQty = Math.min(item.qty, latest.stock);
      if (nextQty < item.qty) {
        changes.push({
          type: 'quantity',
          name: latest.name,
          message: `${latest.name} quantity was reduced to ${nextQty} because only ${latest.stock} ${latest.unit} is in stock.`,
        });
      }

      if (Number(item.price) !== Number(latest.price)) {
        changes.push({
          type: 'price',
          name: latest.name,
          message: `${latest.name} price was updated from PKR ${Number(item.price).toLocaleString()} to PKR ${Number(latest.price).toLocaleString()}.`,
        });
      }

      nextItems.push({
        ...item,
        _id: latest._id,
        name: latest.name,
        nameUrdu: latest.nameUrdu,
        price: latest.price,
        unit: latest.unit,
        image: latest.image,
        category: latest.category,
        stock: latest.stock,
        isAvailable: latest.isAvailable,
        deliveryTime: latest.deliveryTime,
        descriptionUrdu: latest.descriptionUrdu,
        deliveryTimeUrdu: latest.deliveryTimeUrdu,
        qty: nextQty,
      });
    }

    const changed = changes.length > 0;
    setItems(nextItems);

    return {
      changed,
      changes,
      items: nextItems,
      total: nextItems.reduce((sum, item) => sum + item.price * item.qty, 0),
      removedCount: changes.filter((change) => change.type === 'removed').length,
      priceChangedCount: changes.filter((change) => change.type === 'price').length,
      quantityChangedCount: changes.filter((change) => change.type === 'quantity').length,
    };
  };

  const getTotal = () =>
    items.reduce((sum, i) => sum + i.price * i.qty, 0);

  const getItemCount = () =>
    items.reduce((sum, i) => sum + i.qty, 0);

  return (
    <CartContext.Provider
      value={{ items, addItem, removeItem, updateQty, clearCart, refreshCart, getTotal, getItemCount }}
    >
      {children}
    </CartContext.Provider>
  );
};

export default CartContext;
