/**
 * AddProduct — Professional product creation form
 * Supports image selection from available assets, branch assignment
 */
import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import productService from '../../services/productService';
import branchService from '../../services/branchService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';
import { useAuth } from '../../hooks/useAuth';

// Available product images in public/assets
const PRODUCT_IMAGES = [
  { path: '/assets/milk.jpg.jpeg', label: 'Fresh Milk' },
  { path: '/assets/ghee.jpeg', label: 'Pure Ghee' },
  { path: '/assets/desi butter.jpg.jpeg', label: 'Desi Butter' },
  { path: '/assets/cottage cheese.jpeg', label: 'Cottage Cheese' },
];

const CATEGORIES = ['milk', 'butter', 'cheese', 'yogurt', 'cream', 'ghee', 'other'];
const UNITS = ['liter', 'kg', 'pack'];
const DELIVERY_TIMES = ['Same Day Delivery', '1-2 Business Days', '2-3 Business Days', '3-5 Business Days', 'Pre-order (7+ Days)'];

const AddProduct = () => {
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: { isAvailable: true, stock: 0 }
  });
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const { adminUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [branches, setBranches] = useState([]);
  const [selectedImage, setSelectedImage] = useState('');
  const [customImage, setCustomImage] = useState('');
  const isManager = adminUser?.role === 'manager';
  const assignedBranch = branches[0];

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const data = await branchService.getAll();
        setBranches(data);
      } catch {
        // Branches are optional
      }
    };
    fetchBranches();
  }, []);

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const finalImage = selectedImage || customImage;
      await productService.create({ ...data, image: finalImage || undefined });
      navigate(`${prefix}/products`);
    } catch (e) {
      alert(e.response?.data?.message || e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
      {/* Header */}
      <div>
        <Link to={`${prefix}/products`} className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-primary-600 transition-colors mb-4">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Products
        </Link>
        <h1 className="text-2xl font-bold text-surface-800 flex items-center gap-2">
          ➕ Add New Product
        </h1>
        <p className="text-surface-500 text-sm mt-1">Add a new dairy product to your catalog</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Product Details Card */}
        <div className="bg-white rounded-xl border border-surface-200 p-6 shadow-sm">
          <h2 className="text-md font-semibold text-surface-700 mb-4 flex items-center gap-2">
            📋 Product Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Product Name *</label>
              <input
                type="text"
                placeholder="e.g. Fresh Farm Milk"
                className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                {...register('name', { required: 'Product name is required' })}
              />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Category *</label>
              <select
                className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                {...register('category', { required: 'Category is required' })}
              >
                <option value="">Select category</option>
                {CATEGORIES.map(c => (
                  <option key={c} value={c} className="capitalize">{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
              {errors.category && <p className="text-red-500 text-xs mt-1">{errors.category.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Unit *</label>
              <select
                className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                {...register('unit', { required: 'Unit is required' })}
              >
                <option value="">Select unit</option>
                {UNITS.map(u => (
                  <option key={u} value={u} className="capitalize">{u.charAt(0).toUpperCase() + u.slice(1)}</option>
                ))}
              </select>
              {errors.unit && <p className="text-red-500 text-xs mt-1">{errors.unit.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Price (Rs) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                {...register('price', { required: 'Price is required', min: { value: 0, message: 'Price must be positive' } })}
              />
              {errors.price && <p className="text-red-500 text-xs mt-1">{errors.price.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Stock Quantity</label>
              <input
                type="number"
                min="0"
                placeholder="0"
                className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                {...register('stock', { min: { value: 0, message: 'Stock cannot be negative' } })}
              />
              {errors.stock && <p className="text-red-500 text-xs mt-1">{errors.stock.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Delivery Time</label>
              <select
                className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                {...register('deliveryTime')}
              >
                {DELIVERY_TIMES.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Description</label>
              <textarea
                rows={3}
                placeholder="Describe your product..."
                className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 resize-none"
                {...register('description')}
              />
            </div>
          </div>
        </div>

        {/* Product Image Card */}
        <div className="bg-white rounded-xl border border-surface-200 p-6 shadow-sm">
          <h2 className="text-md font-semibold text-surface-700 mb-4 flex items-center gap-2">
            🖼️ Product Image
          </h2>
          <p className="text-xs text-surface-400 mb-4">Select one of the available images or enter a custom image path</p>
          
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            {PRODUCT_IMAGES.map((img) => (
              <motion.button
                key={img.path}
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => { setSelectedImage(img.path); setCustomImage(''); }}
                className={`relative rounded-xl overflow-hidden border-2 transition-all aspect-square ${
                  selectedImage === img.path
                    ? 'border-primary-500 ring-2 ring-primary-500/20'
                    : 'border-surface-200 hover:border-surface-300'
                }`}
              >
                <img src={img.path} alt={img.label} className="w-full h-full object-cover" />
                <div className={`absolute inset-0 flex items-end p-2 bg-gradient-to-t from-black/60 to-transparent ${selectedImage === img.path ? '' : 'opacity-0 hover:opacity-100'} transition-opacity`}>
                  <span className="text-white text-xs font-medium">{img.label}</span>
                </div>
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

          <div className="flex items-center gap-3 text-xs text-surface-400 mb-3">
            <div className="flex-1 h-px bg-surface-200" />
            <span>or enter custom path</span>
            <div className="flex-1 h-px bg-surface-200" />
          </div>

          <input
            type="text"
            placeholder="/assets/your-image.jpg"
            value={customImage}
            onChange={(e) => { setCustomImage(e.target.value); setSelectedImage(''); }}
            className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-sm"
          />
          <p className="text-[10px] text-surface-400 mt-1.5">Place your image in <code className="bg-surface-100 px-1 py-0.5 rounded text-primary-600">frontend/public/assets/</code> and type <code className="bg-surface-100 px-1 py-0.5 rounded text-primary-600">/assets/filename.jpg</code></p>

          {/* Live Image Preview */}
          {(selectedImage || customImage) && (
            <div className="mt-4 p-3 bg-surface-50 rounded-xl border border-surface-200">
              <p className="text-xs font-medium text-surface-600 mb-2">📷 Image Preview</p>
              <div className="w-full h-40 rounded-lg overflow-hidden bg-white border border-surface-200 flex items-center justify-center">
                <img
                  src={selectedImage || customImage}
                  alt="Preview"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
                <div className="hidden flex-col items-center justify-center text-center p-4" style={{display: 'none'}}>
                  <span className="text-3xl mb-2">⚠️</span>
                  <p className="text-xs text-red-500 font-medium">Image not found</p>
                  <p className="text-[10px] text-surface-400 mt-1">Check the file path and make sure the file exists</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Branch & Status Card */}
        <div className="bg-white rounded-xl border border-surface-200 p-6 shadow-sm">
          <h2 className="text-md font-semibold text-surface-700 mb-4 flex items-center gap-2">
            🏢 Branch & Status
          </h2>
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
                <select
                  className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                  {...register('branch')}
                >
                  <option value="">No branch (all branches)</option>
                  {branches.filter((b) => b.isActive !== false).map(b => (
                    <option key={b._id} value={b._id}>{b.name} - {b.location || 'No location'}</option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Availability</label>
              <label className="flex items-center gap-3 mt-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-5 h-5 rounded-md border-surface-300 text-primary-600 focus:ring-primary-500"
                  {...register('isAvailable')}
                />
                <span className="text-sm text-surface-600">Product is available for ordering</span>
              </label>
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center gap-3 justify-end">
          <Link to={`${prefix}/products`} className="px-5 py-2.5 rounded-xl border border-surface-200 text-sm font-medium text-surface-600 hover:bg-surface-50 transition-colors">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-xl text-sm font-semibold hover:from-primary-700 hover:to-primary-800 transition-all shadow-lg shadow-primary-600/25 disabled:opacity-60"
          >
            {loading ? <LoadingSpinner size="sm" /> : null}
            {loading ? 'Creating...' : 'Create Product'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddProduct;
