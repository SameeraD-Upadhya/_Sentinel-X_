// Asset Inventory & Management per SPEC §11 and §14
import React, { useState, useEffect } from "react";
import { Server, Plus, Search, Edit2, Trash2, RefreshCw } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { SeverityChip } from "../components/common/SeverityChip";
import { TimeCell } from "../components/common/TimeCell";
import { DataTable } from "../components/common/DataTable";
import { Skeleton } from "../components/common/Skeleton";
import { ErrorState } from "../components/common/ErrorState";
import { EmptyState } from "../components/common/EmptyState";
import { ConfirmDialog } from "../components/common/ConfirmDialog";

export default function Assets() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    kind: "service",
    address: "",
    criticality: "medium",
  });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchAssets = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getAssets();
      setAssets(data.assets || []);
    } catch (err) {
      setError(err.message || "Failed to load assets");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const openCreateModal = () => {
    setEditingAsset(null);
    setFormData({ name: "", kind: "service", address: "", criticality: "medium" });
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (asset) => {
    setEditingAsset(asset);
    setFormData({
      name: asset.name,
      kind: asset.kind,
      address: asset.address,
      criticality: asset.criticality,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormSubmitting(true);
    setFormError(null);

    try {
      if (editingAsset) {
        await api.updateAsset(editingAsset.asset_id, formData);
      } else {
        await api.createAsset(formData);
      }
      setModalOpen(false);
      await fetchAssets();
    } catch (err) {
      setFormError(err.message || "Failed to save asset");
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await api.deleteAsset(deleteTarget.asset_id);
      setDeleteTarget(null);
      await fetchAssets();
    } catch (err) {
      alert("Failed to delete asset: " + err.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  const filteredAssets = assets.filter((a) => {
    const q = search.toLowerCase();
    return (
      !search ||
      a.name.toLowerCase().includes(q) ||
      a.asset_id.toLowerCase().includes(q) ||
      a.address.toLowerCase().includes(q) ||
      a.kind.toLowerCase().includes(q)
    );
  });

  const columns = [
    {
      header: "Asset ID / Name",
      field: "asset_id",
      accessor: "asset_id",
      render: (val, row) => (
        <div>
          <div className="font-semibold text-text">{row.name}</div>
          <div className="font-mono text-[11px] text-muted">{val}</div>
        </div>
      ),
    },
    {
      header: "Kind",
      field: "kind",
      accessor: "kind",
      render: (val) => (
        <span className="font-mono text-xs uppercase px-2 py-0.5 rounded bg-raised border border-border text-muted">
          {val}
        </span>
      ),
    },
    {
      header: "Address / Host",
      field: "address",
      accessor: "address",
      render: (val) => <span className="font-mono text-xs text-text">{val}</span>,
    },
    {
      header: "Criticality",
      field: "criticality",
      accessor: "criticality",
      render: (val) => <SeverityChip severity={val} />,
    },
    {
      header: "Created",
      field: "created_at",
      accessor: "created_at",
      render: (val, row) => (
        <div>
          <TimeCell isoTime={val} />
          <div className="text-[10px] text-muted">by {row.created_by || "system"}</div>
        </div>
      ),
    },
    ...(isAdmin
      ? [
          {
            header: "Actions",
            field: "actions",
            accessor: "actions",
            render: (_, row) => (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openEditModal(row)}
                  className="p-1.5 hover:bg-raised text-muted hover:text-text rounded transition-colors"
                  title="Edit Asset"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setDeleteTarget(row)}
                  className="p-1.5 hover:bg-raised text-critical/80 hover:text-critical rounded transition-colors"
                  title="Delete Asset"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-text flex items-center gap-2">
            <Server className="w-5 h-5 text-accent" />
            Asset Inventory
          </h1>
          <p className="text-xs text-muted mt-1">
            Registered network hosts, services, and critical infrastructure monitored by Sentinel-X
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchAssets}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-raised hover:bg-border border border-border text-xs text-text font-medium rounded transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-accent" : "text-muted"}`} />
            Refresh
          </button>
          {isAdmin && (
            <button
              onClick={openCreateModal}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-accent hover:bg-accent/90 text-bg text-xs font-semibold rounded transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Asset
            </button>
          )}
        </div>
      </div>

      {/* Search / Filters */}
      <div className="flex items-center gap-3 bg-surface p-3 rounded border border-border">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search assets by name, ID, kind, or address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-raised border border-border rounded pl-9 pr-3 py-1.5 text-xs text-text placeholder-muted focus:outline-none focus:border-accent"
          />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchAssets} />
      ) : filteredAssets.length === 0 ? (
        <EmptyState
          title="No assets found"
          message={
            search
              ? "No assets match your search criteria."
              : "No assets have been registered yet. Add critical network assets to establish monitoring baseline."
          }
        />
      ) : (
        <DataTable columns={columns} data={filteredAssets} />
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-bg/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-lg max-w-md w-full p-5 shadow-xl space-y-4">
            <h2 className="text-sm font-bold text-text">
              {editingAsset ? "Edit Asset" : "Register New Asset"}
            </h2>
            {formError && (
              <div className="p-2.5 bg-critical/10 border border-critical/30 rounded text-xs text-critical">
                {formError}
              </div>
            )}
            <form onSubmit={handleFormSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Asset Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Primary Auth Service"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-raised border border-border rounded px-3 py-1.5 text-xs text-text focus:outline-none focus:border-accent"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">Kind</label>
                  <select
                    value={formData.kind}
                    onChange={(e) => setFormData({ ...formData, kind: e.target.value })}
                    className="w-full bg-raised border border-border rounded px-2.5 py-1.5 text-xs text-text focus:outline-none focus:border-accent"
                  >
                    <option value="service">Service</option>
                    <option value="host">Host</option>
                    <option value="database">Database</option>
                    <option value="gateway">Gateway</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">Criticality</label>
                  <select
                    value={formData.criticality}
                    onChange={(e) => setFormData({ ...formData, criticality: e.target.value })}
                    className="w-full bg-raised border border-border rounded px-2.5 py-1.5 text-xs text-text focus:outline-none focus:border-accent"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted mb-1">Address / IP / Hostname</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 10.0.0.5 or auth.internal"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full bg-raised border border-border rounded px-3 py-1.5 text-xs text-text font-mono focus:outline-none focus:border-accent"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={formSubmitting}
                  className="px-3 py-1.5 rounded text-xs text-muted hover:text-text hover:bg-raised transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-3 py-1.5 rounded text-xs bg-accent hover:bg-accent/90 text-bg font-semibold transition-colors disabled:opacity-50"
                >
                  {formSubmitting ? "Saving..." : editingAsset ? "Update Asset" : "Create Asset"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Asset"
        message={`Are you sure you want to delete asset "${deleteTarget?.name}" (${deleteTarget?.asset_id})? This cannot be undone.`}
        confirmText="DELETE"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleteLoading}
      />
    </div>
  );
}
