/**
 * EditProduct — Edit an existing product (pre-fills form)
 */
import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import productService from '../../services/productService';
import branchService from '../../services/branchService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';
import { useAuth } from '../../hooks/useAuth';

const PRODUCT_IMAGES = [
  { path: '/assets/milk.jpg.jpeg', label: 'Fresh Milk' },
  { path: '/assets/ghee.jpeg', label: 'Pure Ghee' },
  { path: '/assets/desi butter.jpg.jpeg', label: 'Desi Butter' },
  { path: '/assets/cottage cheese.jpeg', label: 'Cottage Cheese' },
];

const CATEGORIES = ['milk', 'butter', 'cheese', 'yogurt', 'cream', 'ghee', 'other'];
const UNITS = ['liter', 'kg', 'pack'];
const DELIVERY_TIMES = ['Same Day Delivery', '1-2 Business Days', '2-3 Business Days', '3-5 Business Days', 'Pre-order (7+ Days)'];

const EditProduct = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const { adminUser } = useAuth();
  const { register, handleSubmit, formState: { errors }, reset } = useForm();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [branches, setBranches] = useState([]);
  const [selectedImage, setSelectedImage] = useState('');
  const [customImage, setCustomImage] = useState('');
  const isManager = adminUser?.role === 'manager';
  const assignedBranch = branches[0];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [product, branchData] = await Promise.all([
          productService.getById(id),
          branchService.getAll().catch(() => []),
        ]);
        setBranches(branchData);
        reset({
          name: product.name,
          category: product.category,
          price: product.price,
          stock: product.stock,
          unit: product.unit,
          description: product.description || '',
          deliveryTime: product.deliveryTime || 'Same Day Delivery',
          isAvailable: product.isAvailable,
          branch: product.branch?._id || product.branch || '',
        });
        // Set image
        if (product.image) {
          const isPreset = PRODUCT_IMAGES.find(i => i.path === product.image);
          if (isPreset) {
            setSelectedImage(product.image);
          } else {
            setCustomImage(product.image);
          }
        }
      } catch {
        alert('Product not found');
        navigate(`${prefix}/products`);
      } finally {
        setFetching(false);
      }
    };
    fetchData();
  }, [id, navigate, reset, prefix]);

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const finalImage = selectedImage || customImage;
      await productService.update(id, { ...data, image: finalImage || undefined });
      navigate(`${prefix}/products`);
    } catch (e) {
      alert(e.response?.data?.message || e.message);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
      <div>
        <Link to={`${prefix}/products`} className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-primary-600 transition-colors mb-4">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Products
        </Link>
        <h1 className="text-2xl font-bold text-surface-800 flex items-center gap-2">
          ✏️ Edit Product
        </h1>
        <p className="text-surface-500 text-sm mt-1">Update product details and availability</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Product Details */}
        <div className="bg-white rounded-xl border border-surface-200 p-6 shadow-sm">
          <h2 className="text-md font-semibold text-surface-700 mb-4">📋 Product Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Product Name *</label>
              <input
                type="text"
                className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                {...register('name', { required: 'Product name is required' })}
              />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Category *</label>
              <select className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('category', { required: 'Required' })}>
                <option value="">Select</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
              </select>
              {errors.category && <p className="text-red-500 text-xs mt-1">{errors.category.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Unit *</label>
              <select className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('unit', { required: 'Required' })}>
                <option value="">Select</option>
                {UNITS.map(u => <option key={u} value={u}>{u.charAt(0).toUpperCase() + u.slice(1)}</option>)}
              </select>
              {errors.unit && <p className="text-red-500 text-xs mt-1">{errors.unit.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Price (Rs) *</label>
              <input type="number" step="0.01" min="0" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('price', { required: 'Required', min: { value: 0, message: 'Positive' } })} />
              {errors.price && <p className="text-red-500 text-xs mt-1">{errors.price.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Stock</label>
              <input type="number" min="0" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('stock', { min: { value: 0, message: 'Cannot be negative' } })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Delivery Time</label>
              <select className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('deliveryTime')}>
                {DELIVERY_TIMES.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Description</label>
              <textarea rows={3} className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 resize-none" {...register('description')} />
            </div>
          </div>
        </div>

        {/* Image Selection */}
        <div className="bg-white rounded-xl border border-surface-200 p-6 shadow-sm">
          <h2 className="text-md font-semibold text-surface-700 mb-4">🖼️ Product Image</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            {PRODUCT_IMAGES.map((img) => (
              <motion.button
                key={img.path}
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => { setSelectedImage(img.path); setCustomImage(''); }}
                className={`relative rounded-xl overflow-hidden border-2 transition-all aspect-square ${
                  selectedImage === img.path ? 'border-primary-500 ring-2 ring-primary-500/20' : 'border-surface-200 hover:border-surface-300'
                }`}
              >
                <img src={img.path} alt={img.label} className="w-full h-full object-cover" />
                {selectedImage === img.path && (
                  <div className="absolute top-2 right-2 w-6 h-6 bg-primary-500 rounded-full flex items-center justify-center">
                    <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                )}
              </motion.button>
            ))}
          </div>
          <input
            type="text"
            placeholder="/assets/custom-image.jpg"
            value={customImage}
            onChange={(e) => { setCustomImage(e.target.value); setSelectedImage(''); }}
            className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
          />
        </div>

        {/* Branch & Status */}
        <div className="bg-white rounded-xl border border-surface-200 p-6 shadow-sm">
          <h2 className="text-md font-semibold text-surface-700 mb-4">🏢 Branch & Status</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Branch</label>
              {isManager ? (
                <input
                  type="text"
                  readOnly
                  value={assignedBranch ? `${assignedBranch.name}${assignedBranch.location ? ` - ${assignedBranch.location}` : ''}` : 'No branch assigned'}
                  className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-surface-50 text-surface-600 focus:outline-none"
                />
              ) : (
                <select className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('branch')}>
                  <option value="">No branch</option>
                  {branches.filter((b) => b.isActive !== false).map(b => <option key={b._id} value={b._id}>{b.name}</option>)}
                </select>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Availability</label>
              <label className="flex items-center gap-3 mt-2 cursor-pointer">
                <input type="checkbox" className="w-5 h-5 rounded-md border-surface-300 text-primary-600 focus:ring-primary-500" {...register('isAvailable')} />
                <span className="text-sm text-surface-600">Available for ordering</span>
              </label>
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center gap-3 justify-end">
          <Link to={`${prefix}/products`} className="px-5 py-2.5 rounded-xl border border-surface-200 text-sm font-medium text-surface-600 hover:bg-surface-50 transition-colors">Cancel</Link>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-xl text-sm font-semibold hover:from-primary-700 hover:to-primary-800 transition-all shadow-lg shadow-primary-600/25 disabled:opacity-60"
          >
            {loading ? <LoadingSpinner size="sm" /> : null}
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditProduct;
