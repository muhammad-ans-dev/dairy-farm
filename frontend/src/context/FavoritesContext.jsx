/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { useAuth } from '../hooks/useAuth';
import customerProfileService from '../services/customerProfileService';

const FavoritesContext = createContext(null);

const getProductId = (product) => String(product?._id || product || '');

const uniqueProducts = (products) => {
  const seen = new Set();
  return products.filter((product) => {
    const id = getProductId(product);
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
};

export const FavoritesProvider = ({ children }) => {
  const { user } = useAuth();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(false);

  const canUseFavorites = user?.role === 'customer';

  const refreshFavorites = useCallback(async () => {
    if (!canUseFavorites) {
      setFavorites([]);
      return [];
    }

    setLoading(true);
    try {
      const data = await customerProfileService.getFavorites();
      const next = uniqueProducts(data || []);
      setFavorites(next);
      return next;
    } catch {
      setFavorites([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, [canUseFavorites]);

  useEffect(() => {
    refreshFavorites();
  }, [refreshFavorites]);

  const favoriteIds = useMemo(
    () => new Set(favorites.map((product) => getProductId(product))),
    [favorites]
  );

  const isFavorite = useCallback(
    (productId) => favoriteIds.has(String(productId || '')),
    [favoriteIds]
  );

  const toggleFavorite = useCallback(
    async (product) => {
      const productId = getProductId(product);
      if (!productId) return false;

      if (!canUseFavorites) {
        toast.info('Please login as a customer to save favorites.');
        return false;
      }

      const alreadyFavorite = isFavorite(productId);
      const previous = favorites;

      setFavorites((current) => (
        alreadyFavorite
          ? current.filter((item) => getProductId(item) !== productId)
          : uniqueProducts([product, ...current])
      ));

      try {
        const updated = alreadyFavorite
          ? await customerProfileService.removeFavorite(productId)
          : await customerProfileService.addFavorite(productId);

        setFavorites(uniqueProducts(updated || []));
        toast.success(alreadyFavorite ? 'Removed from favorites.' : 'Added to favorites.');
        return !alreadyFavorite;
      } catch (error) {
        setFavorites(previous);
        toast.error(error.response?.data?.message || 'Could not update favorites.');
        return alreadyFavorite;
      }
    },
    [canUseFavorites, favorites, isFavorite]
  );

  const value = {
    favorites,
    favoriteIds,
    loading,
    isFavorite,
    refreshFavorites,
    toggleFavorite,
  };

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
};

export const useFavorites = () => {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error('useFavorites must be used inside FavoritesProvider');
  return context;
};

export default FavoritesContext;
