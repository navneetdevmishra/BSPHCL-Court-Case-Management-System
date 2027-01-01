import { useState } from 'react';
import { AlertCircle, Plus, Power, Pencil, Check, X } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge.jsx';
import {
  createMasterItem,
  extractApiError,
  toggleMasterItemStatus,
  updateMasterItem,
} from '../services/api.js';

function MasterSection({ title, type, items, onChanged }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError('');
    try {
      await createMasterItem({
        type,
        name: name.trim(),
        code: code.trim(),
        description: description.trim(),
      });
      setName('');
      setCode('');
      setDescription('');
      onChanged(`${type === 'court' ? 'Court' : 'Category'} added to master data.`);
    } catch (err) {
      setError(extractApiError(err, 'Unable to add master item.'));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (id) => {
    if (!editName.trim()) return;
    setError('');
    try {
      await updateMasterItem(id, {
        name: editName.trim(),
        code: editCode.trim(),
        description: editDesc.trim(),
      });
      setEditingId(null);
      onChanged('Master record updated.');
    } catch (err) {
      setError(extractApiError(err, 'Unable to update master item.'));
    }
  };

  const handleToggle = async (item) => {
    setError('');
    try {
      await toggleMasterItemStatus(item._id, !item.isActive);
      onChanged(`${item.name} ${!item.isActive ? 'activated' : 'deactivated'}.`);
    } catch (err) {
      setError(extractApiError(err, 'Failed to toggle status.'));
    }
  };

  return (
    <section className="gov-card overflow-hidden">
      <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
        <h2 className="text-sm font-bold text-[#0F2A5C]">{title}</h2>
      </div>

      <form onSubmit={handleAdd} className="border-b border-[#E2E8F0] bg-white p-4">
        {error ? (
          <div role="alert" className="mb-3 flex items-center gap-2 rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
              Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={type === 'court' ? 'e.g., BERC Commission' : 'e.g., Vigilance'}
              className="ccms-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
              Code
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={type === 'court' ? 'BERC' : 'VIG'}
              className="ccms-input uppercase"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional scope description"
              className="ccms-input"
            />
          </div>
          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[38px] w-full items-center justify-center gap-1 rounded bg-[#0F2A5C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B1F44] disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </div>
      </form>

      <div className="table-wrapper">
        <table className="ccms-table">
          <thead>
            <tr>
              <th scope="col">Code</th>
              <th scope="col">Name</th>
              <th scope="col">Description</th>
              <th scope="col">Status</th>
              <th scope="col" className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const isEdit = editingId === item._id;
              return (
                <tr key={item._id}>
                  <td data-label="Code" className="whitespace-nowrap font-mono text-xs font-bold text-[#0F2A5C]">
                    {isEdit ? (
                      <input
                        type="text"
                        value={editCode}
                        onChange={(e) => setEditCode(e.target.value)}
                        className="ccms-input w-20 uppercase"
                      />
                    ) : (
                      item.code || '—'
                    )}
                  </td>
                  <td data-label="Name" className="font-semibold text-slate-900">
                    {isEdit ? (
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="ccms-input"
                      />
                    ) : (
                      item.name
                    )}
                  </td>
                  <td data-label="Description" className="text-slate-600">
                    {isEdit ? (
                      <input
                        type="text"
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        className="ccms-input"
                      />
                    ) : (
                      item.description || '—'
                    )}
                  </td>
                  <td data-label="Status" className="whitespace-nowrap">
                    <StatusBadge status={item.isActive ? 'Active' : 'Inactive'} />
                  </td>
                  <td data-label="Actions" className="whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      {isEdit ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(item._id)}
                            className="inline-flex min-h-8 items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Save</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="inline-flex min-h-8 items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(item._id);
                              setEditName(item.name);
                              setEditCode(item.code || '');
                              setEditDesc(item.description || '');
                            }}
                            className="inline-flex min-h-8 items-center gap-1 rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggle(item)}
                            className={`inline-flex min-h-8 items-center gap-1 rounded border px-2.5 py-1 text-xs font-semibold ${
                              item.isActive
                                ? 'border-red-300 bg-red-50 text-red-800 hover:bg-red-100'
                                : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                            }`}
                          >
                            <Power className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{item.isActive ? 'Disable' : 'Enable'}</span>
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function MasterDataPage({ courts, categories, onRefresh }) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0F2A5C]">Master Data Management</h1>
        <p className="mt-0.5 text-xs text-slate-600">
          Maintain official Judicial Forums / Courts and Litigation Categories available across the CCMS portal.
        </p>
      </div>

      <MasterSection
        title="Courts & Judicial Forums"
        type="court"
        items={courts}
        onChanged={onRefresh}
      />

      <MasterSection
        title="Case Categories"
        type="category"
        items={categories}
        onChanged={onRefresh}
      />
    </div>
  );
}
