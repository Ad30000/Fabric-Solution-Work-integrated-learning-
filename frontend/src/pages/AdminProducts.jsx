import React, { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout'

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/products', { credentials: 'include' });
      const data = await res.json();
      // Handle both `[...]` and `{ products: [...] }` shapes
      setProducts(Array.isArray(data) ? data : data.products || []);
    } catch (err) {
      console.error('Failed to load products', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchProducts();
  }, []);

  const handleDelete = async (id) => {
    if (!confirm('Delete this product?')) return;
    try {
      await fetch(`/api/products/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      fetchProducts();
    } catch (err) {
      console.error('Delete failed', err);
    }
  };

  const handleAddClick = () => {
    setEditingProduct(null);
    setShowModal(true);
  };

  const handleEditClick = (product) => {
    setEditingProduct(product);
    setShowModal(true);
  };

  // formData is a FormData object built by the modal (it may contain a file)
  const handleSave = async (formData) => {
    const url = editingProduct
      ? `/api/products/${editingProduct.product_id}`
      : '/api/products';
    const method = editingProduct ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      credentials: 'include', // no Content-Type: the browser sets the multipart boundary
      body: formData,
    });

    if (res.status === 401 || res.status === 403) {
      // Keep the form (and photos) open so nothing has to be re-entered
      throw new Error(
        'Your admin session has expired. Log in again in a new tab (Admin Login), then come back and click Save again - your changes are still here.'
      );
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const detail = Array.isArray(err.errors) ? `: ${err.errors.join(', ')}` : '';
      throw new Error((err.message || 'Save failed') + detail);
    }

    setShowModal(false);
    fetchProducts();
  };

  return (
    <AdminLayout>
          <div className="mb-6 flex items-start justify-between">
            <div>
              <h1 className="mb-1 text-2xl font-bold text-gray-900">Product Management</h1>
              <p className="text-sm text-gray-500">Manage your product inventory</p>
            </div>
            <button
              onClick={handleAddClick}
              className="flex items-center gap-2 rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-700"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Add Product
            </button>
          </div>

          {loading ? (
            <p className="text-sm text-gray-500">Loading products...</p>
          ) : products.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 bg-white p-12 text-center">
              <p className="text-sm text-gray-500">No products yet. Click &quot;Add Product&quot; to create one.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((p) => (
                <ProductCard
                  key={p.product_id}
                  product={p}
                  onEdit={() => handleEditClick(p)}
                  onDelete={() => handleDelete(p.product_id)}
                />
              ))}
            </div>
          )}

      {showModal && (
        <ProductModal
          product={editingProduct}
          onClose={() => setShowModal(false)}
          onSave={handleSave}
        />
      )}
    </AdminLayout>
  );
};

export default AdminProducts;

/* ============ Product Card ============ */
const ProductCard = ({ product, onEdit, onDelete }) => {
  const onSale = product.on_sale && Number(product.sale_price) > 0;
  const price = Number(onSale ? product.sale_price : product.price);
  const original = onSale ? Number(product.price) : null;

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="relative h-44 w-full overflow-hidden bg-gray-100">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-gray-400 text-sm">
            No image
          </div>
        )}
        {product.on_sale && (
          <span className="absolute left-3 top-3 rounded bg-red-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
            Sale
          </span>
        )}
      </div>

      <div className="p-4">
        <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
          {product.Category?.name || product.category || 'Uncategorised'}
        </p>
        <h3 className="mb-2 text-sm font-semibold text-gray-900">{product.name}</h3>

        <p className="mb-3 flex items-center gap-1 text-xs text-gray-500">
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
          Stock: {product.stock_quantity}
          {product.variants?.length > 0 && ` · ${product.variants.length} colour${product.variants.length === 1 ? '' : 's'}`}
        </p>

        <div className="mb-3 flex items-baseline gap-2">
          <span className="text-base font-bold text-red-600">
            R{price.toFixed(2)}
          </span>
          {original && (
            <span className="text-xs text-gray-400 line-through">
              R{original.toFixed(2)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onEdit}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Edit
          </button>
          <button
            onClick={onDelete}
            className="rounded-md border border-gray-300 bg-white p-1.5 text-gray-500 hover:bg-red-50 hover:text-red-600"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M1 7h22M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============ Product Modal ============ */
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const ProductModal = ({ product, onClose, onSave }) => {
  const isEdit = Boolean(product);

  const [form, setForm] = useState({
    name: product?.name || '',
    category_id: product?.category_id ? String(product.category_id) : '',
    stock_quantity: product?.stock_quantity ?? 0,
    description: product?.description || '',
    image_url: product?.image_url || '',
    price: product?.price ?? '',
    sale_price: Number(product?.sale_price) > 0 ? product.sale_price : '',
    featured: Boolean(product?.featured),
    on_sale: Boolean(product?.on_sale),
  });
  const [categories, setCategories] = useState([]);
  // Colours: each has its own stock and optional photo. `key` is only for React.
  const [colours, setColours] = useState(() =>
    (product?.variants || []).map((v, i) => ({
      key: `v${v.variant_id ?? i}`,
      variant_id: v.variant_id,
      color_name: v.color_name || '',
      color_hex: v.color_hex || '#cccccc',
      stock_quantity: v.stock_quantity ?? 0,
      image_url: v.image_url || '',
      file: null,
      preview: '',
    }))
  );
  const hadColours = (product?.variants || []).length > 0;
  const colourStockTotal = colours.reduce((sum, c) => sum + (Number(c.stock_quantity) || 0), 0);

  const addColour = () =>
    setColours((prev) => [
      ...prev,
      { key: `new${Date.now()}${prev.length}`, variant_id: null, color_name: '', color_hex: '#cccccc', stock_quantity: 0, image_url: '', file: null, preview: '' },
    ]);
  const updateColour = (key, field, value) =>
    setColours((prev) => prev.map((c) => (c.key === key ? { ...c, [field]: value } : c)));
  const removeColour = (key) => setColours((prev) => prev.filter((c) => c.key !== key));
  const chooseColourPhoto = (key, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_BYTES) {
      setError('Colour photos must be JPG, PNG or WebP and up to 5 MB.');
      e.target.value = '';
      return;
    }
    setError('');
    setColours((prev) =>
      prev.map((c) => (c.key === key ? { ...c, file, preview: URL.createObjectURL(file) } : c))
    );
  };
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Real categories from the database (so the product lands in the right
  // section of the shop)
  useEffect(() => {
    let cancelled = false;
    fetch('/api/categories')
      .then((res) => (res.ok ? res.json() : []))
      .then((list) => {
        if (!cancelled) setCategories(Array.isArray(list) ? list : []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Free the preview's memory when it changes or the modal closes
  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const update = (field) => (e) => {
    const value =
      e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      setError('Please choose a JPG, PNG or WebP image.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('That image is larger than 5 MB. Please choose a smaller one.');
      e.target.value = '';
      return;
    }
    setError('');
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearFile = () => {
    setImageFile(null);
    setPreviewUrl('');
  };

  const shownImage = previewUrl || form.image_url;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.on_sale && !(Number(form.sale_price) > 0)) {
      setError('Enter a sale price, or untick "On Sale".');
      return;
    }
    if (Number(form.sale_price) > Number(form.price)) {
      setError('The sale price cannot be more than the normal price.');
      return;
    }
    const names = colours.map((c) => c.color_name.trim().toLowerCase());
    if (names.some((n) => !n)) {
      setError('Every colour needs a name (e.g. Navy).');
      return;
    }
    if (new Set(names).size !== names.length) {
      setError('Two colours have the same name.');
      return;
    }

    const data = new FormData();
    data.append('name', form.name.trim());
    data.append('description', form.description);
    data.append('price', String(form.price));
    data.append('sale_price', form.sale_price === '' ? '' : String(form.sale_price));
    data.append('stock_quantity', String(colours.length ? colourStockTotal : form.stock_quantity));
    data.append('category_id', form.category_id);
    data.append('featured', String(form.featured));
    data.append('on_sale', String(form.on_sale));
    // Colours (sent when there are any, or to remove ones the product had)
    if (colours.length || hadColours) {
      data.append(
        'variants',
        JSON.stringify(
          colours.map((c, i) => ({
            variant_id: c.variant_id,
            color_name: c.color_name.trim(),
            color_hex: c.color_hex,
            stock_quantity: Number(c.stock_quantity) || 0,
            image_url: c.file ? null : c.image_url || null,
            upload: c.file ? String(i) : null,
          }))
        )
      );
      colours.forEach((c, i) => {
        if (c.file) data.append(`variant_image_${i}`, c.file);
      });
    }
    if (imageFile) data.append('image', imageFile);
    else data.append('image_url', form.image_url.trim());

    setSaving(true);
    try {
      await onSave(data);
    } catch (err) {
      setError(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h2 className="text-base font-semibold text-gray-900">
            {isEdit ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <Field label="Product Name" required>
            <input
              type="text"
              required
              value={form.name}
              onChange={update('name')}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Category" required>
              <select
                required
                aria-label="Category"
                value={form.category_id}
                onChange={update('category_id')}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
              >
                <option value="">Choose...</option>
                {categories.map((c) => (
                  <option key={c.category_id} value={String(c.category_id)}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label={colours.length ? 'Stock (total of colours)' : 'Stock Quantity'} required>
              <input
                type="number"
                min="0"
                required
                aria-label="Stock Quantity"
                disabled={colours.length > 0}
                value={colours.length ? colourStockTotal : form.stock_quantity}
                onChange={update('stock_quantity')}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
              />
            </Field>
          </div>

          <Field label="Description" required>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={update('description')}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
            />
          </Field>

          <Field label="Product Image">
            <div className="flex items-start gap-4">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-md border border-gray-200 bg-gray-50">
                {shownImage ? (
                  <img src={shownImage} alt="Product preview" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-xs text-gray-400">No image</span>
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <label className="inline-flex cursor-pointer items-center rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                  {imageFile ? 'Choose a different photo' : 'Upload photo'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFile}
                    aria-label="Upload product photo"
                    className="sr-only"
                  />
                </label>
                {imageFile ? (
                  <p className="text-xs text-gray-500">
                    {imageFile.name}{' '}
                    <button type="button" onClick={clearFile} className="text-red-600 underline">
                      remove
                    </button>
                  </p>
                ) : (
                  <p className="text-xs text-gray-500">JPG, PNG or WebP, up to 5 MB</p>
                )}
                {!imageFile && (
                  <input
                    type="url"
                    aria-label="Image link"
                    placeholder="...or paste an image link (https://)"
                    value={form.image_url}
                    onChange={update('image_url')}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
                  />
                )}
              </div>
            </div>
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Price (R)" required>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.price}
                onChange={update('price')}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
              />
            </Field>

            <Field label="Sale Price (R)">
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="Only if on sale"
                value={form.sale_price}
                onChange={update('sale_price')}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
              />
            </Field>
          </div>

          <div className="rounded-md border border-gray-200 p-3">
            <div className="mb-2 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-gray-700">Colours</p>
                <p className="text-xs text-gray-500">
                  Optional. Add colours if this product comes in more than one. Each colour has its own stock.
                </p>
              </div>
              <button
                type="button"
                onClick={addColour}
                className="shrink-0 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                + Add colour
              </button>
            </div>

            {colours.length > 0 && (
              <ul className="space-y-2">
                {colours.map((c, index) => (
                  <li key={c.key} className="flex flex-wrap items-center gap-2 rounded-md bg-gray-50 p-2">
                    <input
                      type="color"
                      aria-label={`Swatch colour ${index + 1}`}
                      value={c.color_hex}
                      onChange={(e) => updateColour(c.key, 'color_hex', e.target.value)}
                      className="h-9 w-9 shrink-0 cursor-pointer rounded border border-gray-300 bg-white p-0.5"
                    />
                    <input
                      type="text"
                      aria-label={`Colour name ${index + 1}`}
                      placeholder="Colour name, e.g. Navy"
                      value={c.color_name}
                      maxLength={60}
                      onChange={(e) => updateColour(c.key, 'color_name', e.target.value)}
                      className="min-w-[8rem] flex-1 rounded-md border border-gray-300 px-2 py-1.5 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
                    />
                    <input
                      type="number"
                      min="0"
                      step="1"
                      aria-label={`Stock for colour ${index + 1}`}
                      value={c.stock_quantity}
                      onChange={(e) => updateColour(c.key, 'stock_quantity', e.target.value)}
                      className="w-20 rounded-md border border-gray-300 px-2 py-1.5 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
                    />
                    <label className="flex cursor-pointer items-center gap-1.5 rounded-md border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-700 hover:bg-gray-50">
                      {c.preview || c.image_url ? (
                        <img src={c.preview || c.image_url} alt="" className="h-6 w-6 rounded object-cover" />
                      ) : null}
                      {c.preview || c.image_url ? 'Change photo' : 'Photo'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        aria-label={`Photo for colour ${index + 1}`}
                        onChange={(e) => chooseColourPhoto(c.key, e)}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => removeColour(c.key)}
                      aria-label={`Remove colour ${c.color_name || index + 1}`}
                      className="rounded-md px-2 py-1.5 text-xs text-red-600 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {hadColours && colours.length === 0 && (
              <p className="mt-2 text-xs text-orange-700">
                All colours removed - the product will use the single stock number above.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={update('featured')}
                className="h-4 w-4 rounded border-gray-300 text-red-600 focus:ring-red-500"
              />
              Featured Product
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={form.on_sale}
                onChange={update('on_sale')}
                className="h-4 w-4 rounded border-gray-300 text-red-600 focus:ring-red-500"
              />
              On Sale
            </label>
          </div>

          {error && (
            <div className="rounded-md border border-red-100 bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-md bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:bg-red-300"
            >
              {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Product'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const Field = ({ label, required, children }) => (
  <div>
    <label className="mb-1.5 block text-sm font-medium text-gray-700">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
  </div>
);

// References (Sprint 4 updates)
//
// Title: FormData - Web APIs | MDN
// Author: MDN contributors
// Date: (N/A)
// Version: (N/A)
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/FormData
//
// Title: URL: createObjectURL() static method - Web APIs | MDN
// Author: MDN contributors
// Date: (N/A)
// Version: (N/A)
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/URL/createObjectURL_static
//
// Title: <input type="color"> - HTML | MDN
// Author: MDN contributors
// Date: (N/A)
// Version: (N/A)
// Availability: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/color
//
// Title: useEffect – React
// Author: Meta Platforms, Inc.
// Date: (N/A)
// Version: React 19.2.7
// Availability: https://react.dev/reference/react/useEffect
//
// Title: useState – React
// Author: Meta Platforms, Inc.
// Date: (N/A)
// Version: React 19.2.7
// Availability: https://react.dev/reference/react/useState
