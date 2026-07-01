/**
 * ProductList - Admin product management table.
 * Owner and manager users can view, add, edit, and delete products.
 */
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import productService from '../../services/productService';
import { useAuth } from '../../hooks/useAuth';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const categoryColors = {
  milk: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  butter: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  cheese: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
  yogurt: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  cream: { bg: 'bg-pink-50', text: 'text-pink-700', border: 'border-pink-200' },
  ghee: { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200' },
  other: { bg: 'bg-surface-50', text: 'text-surface-700', border: 'border-surface-200' },
};

const ProductImage = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="w-10 h-10 rounded-lg bg-surface-100 flex items-center justify-center text-xs font-bold text-surface-500">
        DF
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className="w-10 h-10 rounded-lg object-cover border border-surface-200"
      onError={() => setFailed(true)}
    />
  );
};

const ProductList = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [deleteId, setDeleteId] = useState(null);
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const { adminUser } = useAuth();

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const data = await productService.getAll();
        setProducts(data);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const handleDelete = async (id) => {
    try {
      await productService.delete(id);
      setProducts((prev) => prev.filter((p) => p._id !== id));
      setDeleteId(null);
    } catch (e) {
      alert(e.message);
    }
  };

  const categories = ['all', 'milk', 'butter', 'cheese', 'yogurt', 'cream', 'ghee', 'other'];

  const filtered = products.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = filterCategory === 'all' || product.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const stats = {
    total: products.length,
    inStock: products.filter((product) => product.stock > 0).length,
    outOfStock: products.filter((product) => product.stock === 0).length,
    categories: [...new Set(products.map((product) => product.category))].length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-800 flex items-center gap-2">
            Product Management
          </h1>
          <p className="text-surface-500 text-sm mt-1">Add, edit, and manage your dairy product catalog</p>
        </div>
        <Link
          to={`${prefix}/products/add`}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-xl text-sm font-semibold hover:from-primary-700 hover:to-primary-800 transition-all shadow-lg shadow-primary-600/25"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Product
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Products', value: stats.total, icon: 'T', color: 'from-blue-500 to-blue-600' },
          { label: 'In Stock', value: stats.inStock, icon: 'IN', color: 'from-emerald-500 to-emerald-600' },
          { label: 'Out of Stock', value: stats.outOfStock, icon: 'OUT', color: 'from-red-500 to-red-600' },
          { label: 'Categories', value: stats.categories, icon: 'CAT', color: 'from-purple-500 to-purple-600' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-surface-500 font-medium">{stat.label}</p>
                <p className="text-2xl font-bold text-surface-800 mt-1">{stat.value}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center text-white text-[10px] font-bold`}>
                {stat.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-surface-200 bg-surface-50 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setFilterCategory(category)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${
                  filterCategory === category
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl border border-surface-200 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="text-center py-16 px-4">
            <span className="text-3xl font-bold text-surface-300 block mb-4">DF</span>
            <h3 className="text-lg font-semibold text-surface-700 mb-1">No products found</h3>
            <p className="text-surface-500 text-sm mb-6">
              {products.length === 0 ? 'Start by adding your first dairy product' : 'Try adjusting your search or filter'}
            </p>
            {products.length === 0 && (
              <Link
                to={`${prefix}/products/add`}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 transition-colors"
              >
                Add Your First Product
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-surface-50 border-b border-surface-200">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-surface-500 uppercase tracking-wider">Product</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-surface-500 uppercase tracking-wider">Category</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-surface-500 uppercase tracking-wider">Price</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-surface-500 uppercase tracking-wider">Stock</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-surface-500 uppercase tracking-wider">Unit</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-surface-500 uppercase tracking-wider">Status</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-surface-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100">
                <AnimatePresence>
                  {filtered.map((product, index) => {
                    const catStyle = categoryColors[product.category] || categoryColors.other;
                    return (
                      <motion.tr
                        key={product._id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ delay: index * 0.03 }}
                        className="hover:bg-surface-50/50 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <ProductImage src={product.image} alt={product.name} />
                            <div>
                              <p className="text-sm font-semibold text-surface-800">{product.name}</p>
                              {product.description && (
                                <p className="text-xs text-surface-400 truncate max-w-[200px]">{product.description}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-medium capitalize ${catStyle.bg} ${catStyle.text} border ${catStyle.border}`}>
                            {product.category}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-surface-700">Rs {product.price}</td>
                        <td className="px-4 py-3">
                          <span className={`text-sm font-medium ${product.stock === 0 ? 'text-red-600' : product.stock < 10 ? 'text-amber-600' : 'text-emerald-600'}`}>
                            {product.stock}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-surface-500 capitalize">{product.unit}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                            product.isAvailable ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                          }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${product.isAvailable ? 'bg-emerald-500' : 'bg-red-500'}`} />
                            {product.isAvailable ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 justify-end">
                            <button
                              type="button"
                              onClick={() => navigate(`${prefix}/products/edit/${product._id}`)}
                              className="px-3 py-1.5 text-xs rounded-lg bg-accent-50 text-accent-600 hover:bg-accent-100 font-medium transition-colors"
                            >
                              Edit
                            </button>
                            {adminUser?.role === 'owner' && (
                              <button
                                type="button"
                                onClick={() => setDeleteId(product._id)}
                                className="px-3 py-1.5 text-xs rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-medium transition-colors"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AnimatePresence>
        {deleteId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
            onClick={() => setDeleteId(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl"
            >
              <div className="text-center">
                <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
                  <svg className="w-7 h-7 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-surface-800 mb-1">Delete Product?</h3>
                <p className="text-sm text-surface-500 mb-6">This action cannot be undone. The product will be permanently removed.</p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setDeleteId(null)}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-surface-200 text-sm font-medium text-surface-600 hover:bg-surface-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(deleteId)}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ProductList;
