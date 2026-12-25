import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Edit3, Trash2, Search, Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import { formatINR, getImageUrl } from '../../utils/format';
import { Badge, Card, ConfirmDialog, LoadingState, PageHeader } from '../../components/UI';

export default function AdminMenuPage() {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    categoryId: '',
    stationId: '',
    isAvailable: true,
    isVegetarian: true,
    isFeatured: false,
    imageUrl: '',
  });
  const [imageFile, setImageFile] = useState(null);

  const { data: menuItems = [], isLoading, refetch } = useQuery({
    queryKey: ['admin-menu', search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      return (await api.get(`/menu?${params.toString()}`)).data.data;
    },
  });

  const { data: categories = [], refetch: refetchCategories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/menu/categories')).data.data,
  });

  const { data: stations = [] } = useQuery({
    queryKey: ['stations'],
    queryFn: async () => (await api.get('/menu/stations')).data.data,
  });

  const openCreateModal = () => {
    setEditingItem(null);
    setImageFile(null);
    setForm({
      name: '',
      description: '',
      price: '',
      categoryId: categories[0]?.id || '',
      stationId: stations.find((s) => !s.name.includes('Billing') && !s.name.includes('Pickup'))?.id || stations[0]?.id || '',
      isAvailable: true,
      isVegetarian: true,
      isFeatured: false,
      imageUrl: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setImageFile(null);
    setForm({
      name: item.name,
      description: item.description || '',
      price: String(item.price),
      categoryId: item.categoryId,
      stationId: item.stationId,
      isAvailable: item.isAvailable,
      isVegetarian: item.isVegetarian,
      isFeatured: item.isFeatured,
      imageUrl: item.imageUrl || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || Number(form.price) <= 0) {
      toast.error('Please enter a valid dish name and positive price.');
      return;
    }

    setSaving(true);
    try {
      const payload = new FormData();
      payload.append('name', form.name.trim());
      payload.append('description', form.description.trim());
      payload.append('price', form.price);
      payload.append('categoryId', form.categoryId);
      payload.append('stationId', form.stationId);
      payload.append('isAvailable', String(form.isAvailable));
      payload.append('isVegetarian', String(form.isVegetarian));
      payload.append('isFeatured', String(form.isFeatured));
      if (imageFile) {
        payload.append('image', imageFile);
      } else if (form.imageUrl) {
        payload.append('imageUrl', form.imageUrl);
      }

      if (editingItem) {
        await api.put(`/menu/${editingItem.id}`, payload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success(`Updated '${form.name}'`);
      } else {
        await api.post('/menu', payload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success(`Added '${form.name}' to menu!`);
      }
      setModalOpen(false);
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (item) => {
    try {
      await api.put(`/menu/${item.id}`, { isAvailable: !item.isAvailable });
      toast.success(`${item.name} marked ${!item.isAvailable ? 'Available' : 'Unavailable'}`);
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.delete(`/menu/${deleteTarget.id}`);
      toast.success(`Deleted '${deleteTarget.name}'`);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setSaving(true);
    try {
      await api.post('/menu/categories', { name: newCatName.trim(), description: newCatDesc.trim() });
      toast.success(`Category '${newCatName.trim()}' created!`);
      setNewCatName('');
      setNewCatDesc('');
      setCatModalOpen(false);
      refetchCategories();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Menu Catalog Management"
        badge={`${menuItems.length} Dishes`}
        subtitle="Add, edit, upload studio photos, organize categories, and control real-time availability"
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCatModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:border-[#FF7139] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Plus className="h-4 w-4 text-[#FF7139]" /> Add Category
            </button>
            <button
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF7139] to-[#F6B94A] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-95"
            >
              <Plus className="h-4 w-4" /> Add Food Item
            </button>
          </div>
        }
      />

      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Categories:</span>
          {categories.map((cat) => (
            <span
              key={cat.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#F8F5EF] px-3 py-1 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-[#181A20] dark:text-slate-200"
            >
              {cat.name}
              <span className="text-[10px] font-mono text-[#FF7139]">({cat._count?.foodItems ?? 0})</span>
            </span>
          ))}
        </div>
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menu items..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-10 pr-4 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
      </Card>

      {isLoading ? (
        <LoadingState message="Loading menu catalog..." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70">
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <th className="py-3 px-4">Item</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Prep Station</th>
                  <th className="py-3 px-4">Price</th>
                  <th className="py-3 px-4">Availability</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {menuItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={getImageUrl(item.imageUrl)}
                          alt={item.name}
                          className="h-11 w-14 rounded-lg object-cover bg-slate-100"
                        />
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">
                            #{item.foodCode} · {item.name}
                          </p>
                          <p className="text-[11px] text-slate-400 line-clamp-1 max-w-xs">{item.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium">{item.category?.name}</td>
                    <td className="py-3 px-4 text-slate-500">{item.station?.name}</td>
                    <td className="py-3 px-4 font-extrabold text-orange-600">{formatINR(item.price)}</td>
                    <td className="py-3 px-4">
                      <button onClick={() => handleToggleAvailability(item)}>
                        <Badge
                          className={
                            item.isAvailable
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300'
                          }
                        >
                          {item.isAvailable ? 'Available' : 'Unavailable'}
                        </Badge>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => openEditModal(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        onClick={() => setDeleteTarget(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {editingItem ? `Edit #${editingItem.foodCode}` : 'Add New Food Item'}
              </h3>
              <button onClick={() => setModalOpen(false)}><X className="h-5 w-5" /></button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Item Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500">Price (INR) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500">Category *</label>
                  <select
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Preparation Station *</label>
                <select
                  value={form.stationId}
                  onChange={(e) => setForm({ ...form, stationId: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                >
                  {stations.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Upload Image (Optional)</label>
                <label className="flex items-center gap-2 cursor-pointer rounded-xl border border-dashed border-slate-300 px-4 py-2.5 text-xs text-slate-500 hover:border-orange-500 dark:border-slate-700">
                  <Upload className="h-4 w-4 text-orange-500" />
                  <span>{imageFile ? imageFile.name : 'Choose JPG, PNG, WEBP, or SVG (max 3MB)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={form.isAvailable} onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })} />
                  Available
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={form.isVegetarian} onChange={(e) => setForm({ ...form, isVegetarian: e.target.checked })} />
                  Vegetarian
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} />
                  Featured on Home
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border px-4 py-2 text-xs font-semibold">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-orange-600 px-5 py-2 text-xs font-bold text-white hover:bg-orange-700"
                >
                  {saving ? 'Saving...' : 'Save Dish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete '${deleteTarget?.name}'?`}
        message="This will remove the item from the active menu. Existing historical order receipts will remain completely intact."
        confirmLabel="Delete Item"
        danger
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-[#181A20]">
            <div className="flex items-center justify-between border-b pb-3 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Create Menu Category</h3>
              <button type="button" onClick={() => setCatModalOpen(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleCreateCategory} className="mt-4 space-y-3 text-sm">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Category Name *</label>
                <input
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="e.g. Artisanal Wraps"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Description</label>
                <input
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  placeholder="Short editorial subtitle..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCatModalOpen(false)} className="rounded-xl border px-4 py-2 text-xs font-semibold">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#FF7139] px-5 py-2 text-xs font-bold text-white"
                >
                  {saving ? 'Saving...' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
