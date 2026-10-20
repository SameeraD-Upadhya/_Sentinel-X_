// User Management Page (Admin Only) per SPEC §11
import React, { useState, useEffect } from "react";
import { Users as UsersIcon, UserPlus, Shield, CheckCircle, XCircle, RefreshCw, KeyRound } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { TimeCell } from "../components/common/TimeCell";
import { DataTable } from "../components/common/DataTable";
import { Skeleton } from "../components/common/Skeleton";
import { ErrorState } from "../components/common/ErrorState";
import { EmptyState } from "../components/common/EmptyState";
import { ConfirmDialog } from "../components/common/ConfirmDialog";

export default function Users() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Create User modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState("analyst");
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [createError, setCreateError] = useState(null);

  // Edit / Password modal
  const [pwdModalUser, setPwdModalUser] = useState(null);
  const [resetPassword, setResetPassword] = useState("");
  const [pwdSubmitting, setPwdSubmitting] = useState(false);
  const [pwdError, setPwdError] = useState(null);

  // Toggle active confirmation
  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggleLoading, setToggleLoading] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getUsers();
      setUsers(data.users || []);
    } catch (err) {
      setError(err.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (newPassword.length < 12) {
      setCreateError("Password must be at least 12 characters long.");
      return;
    }
    setCreateSubmitting(true);
    setCreateError(null);
    try {
      await api.createUser({
        username: newUsername.trim(),
        password: newPassword,
        role: newRole,
      });
      setCreateModalOpen(false);
      setNewUsername("");
      setNewPassword("");
      setNewRole("analyst");
      await fetchUsers();
    } catch (err) {
      setCreateError(err.message || "Failed to create user");
    } finally {
      setCreateSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (resetPassword.length < 12) {
      setPwdError("Password must be at least 12 characters long.");
      return;
    }
    setPwdSubmitting(true);
    setPwdError(null);
    try {
      await api.updateUser(pwdModalUser.username, { password: resetPassword });
      setPwdModalUser(null);
      setResetPassword("");
    } catch (err) {
      setPwdError(err.message || "Failed to reset password");
    } finally {
      setPwdSubmitting(false);
    }
  };

  const handleToggleActive = async () => {
    if (!toggleTarget) return;
    setToggleLoading(true);
    try {
      await api.updateUser(toggleTarget.username, { active: !toggleTarget.active });
      setToggleTarget(null);
      await fetchUsers();
    } catch (err) {
      alert("Failed to update user status: " + err.message);
    } finally {
      setToggleLoading(false);
    }
  };

  const handleRoleChange = async (targetUsername, newRoleVal) => {
    try {
      await api.updateUser(targetUsername, { role: newRoleVal });
      await fetchUsers();
    } catch (err) {
      alert("Failed to update user role: " + err.message);
    }
  };

  const columns = [
    {
      header: "Username",
      field: "username",
      accessor: "username",
      render: (val, row) => {
        const uname = val || row?.username || "";
        const initials = uname.length >= 2 ? uname.slice(0, 2).toUpperCase() : uname.toUpperCase() || "OP";
        return (
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-raised border border-border flex items-center justify-center font-mono text-xs font-bold text-accent">
              {initials}
            </div>
            <div>
              <div className="font-semibold text-text flex items-center gap-1.5">
                {uname}
                {uname === currentUser?.username && (
                  <span className="text-[10px] bg-accent/20 text-accent px-1.5 py-0.2 rounded font-mono">
                    You
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      header: "Role",
      field: "role",
      accessor: "role",
      render: (val, row) => (
        <select
          value={val || row?.role || "analyst"}
          onChange={(e) => handleRoleChange(row.username, e.target.value)}
          disabled={row.username === currentUser?.username}
          className="bg-raised border border-border rounded px-2 py-1 text-xs text-text focus:outline-none focus:border-accent disabled:opacity-60"
        >
          <option value="analyst">Analyst</option>
          <option value="admin">Admin</option>
        </select>
      ),
    },
    {
      header: "Status",
      field: "active",
      accessor: "active",
      render: (val, row) => {
        const isActive = val ?? row?.active ?? true;
        return (
          <button
            onClick={() => setToggleTarget(row)}
            disabled={row.username === currentUser?.username && isActive}
            className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium border transition-colors ${
              isActive
                ? "bg-accent/10 border-accent/30 text-accent hover:bg-accent/20"
                : "bg-critical/10 border-critical/30 text-critical hover:bg-critical/20"
            } disabled:opacity-50`}
          >
            {isActive ? (
              <>
                <CheckCircle className="w-3.5 h-3.5" /> Active
              </>
            ) : (
              <>
                <XCircle className="w-3.5 h-3.5" /> Deactivated
              </>
            )}
          </button>
        );
      },
    },
    {
      header: "Last Login",
      field: "last_login_at",
      accessor: "last_login_at",
      render: (val, row) => {
        const timeVal = val || row?.last_login_at;
        return timeVal ? <TimeCell isoTime={timeVal} /> : <span className="text-muted text-xs italic">Never</span>;
      },
    },
    {
      header: "Created",
      field: "created_at",
      accessor: "created_at",
      render: (val, row) => <TimeCell isoTime={val || row?.created_at} />,
    },
    {
      header: "Actions",
      field: "actions",
      accessor: "actions",
      render: (_, row) => (
        <button
          onClick={() => {
            setPwdModalUser(row);
            setResetPassword("");
            setPwdError(null);
          }}
          className="flex items-center gap-1 px-2 py-1 rounded bg-raised hover:bg-border border border-border text-xs text-muted hover:text-text transition-colors"
          title="Reset Password"
        >
          <KeyRound className="w-3 h-3 text-accent" />
          <span>Reset Pwd</span>
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-text flex items-center gap-2">
            <UsersIcon className="w-5 h-5 text-accent" />
            Operator User Management
          </h1>
          <p className="text-xs text-muted mt-1">
            Manage administrative and analyst credentials, active session statuses, and access permissions
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchUsers}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-raised hover:bg-border border border-border text-xs text-text font-medium rounded transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-accent" : "text-muted"}`} />
            Refresh
          </button>
          <button
            onClick={() => {
              setCreateModalOpen(true);
              setCreateError(null);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-accent hover:bg-accent/90 text-bg text-xs font-semibold rounded transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            Add Operator
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchUsers} />
      ) : users.length === 0 ? (
        <EmptyState title="No users found" message="No operator accounts exist." />
      ) : (
        <DataTable columns={columns} data={users} keyField="username" />
      )}

      {/* Create User Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 bg-bg/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-lg max-w-md w-full p-5 shadow-xl space-y-4">
            <h2 className="text-sm font-bold text-text">Create Operator Account</h2>
            {createError && (
              <div className="p-2.5 bg-critical/10 border border-critical/30 rounded text-xs text-critical">
                {createError}
              </div>
            )}
            <form onSubmit={handleCreateUser} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Username</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. jdoe_soc"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  className="w-full bg-raised border border-border rounded px-3 py-1.5 text-xs text-text focus:outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-muted mb-1">
                  Initial Password (min 12 characters)
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-raised border border-border rounded px-3 py-1.5 text-xs text-text font-mono focus:outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-muted mb-1">Role</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  className="w-full bg-raised border border-border rounded px-2.5 py-1.5 text-xs text-text focus:outline-none focus:border-accent"
                >
                  <option value="analyst">Analyst (SOC operations, incident triage, response)</option>
                  <option value="admin">Admin (Full administrative control, maintenance, user mgmt)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  disabled={createSubmitting}
                  className="px-3 py-1.5 rounded text-xs text-muted hover:text-text hover:bg-raised transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createSubmitting}
                  className="px-3 py-1.5 rounded text-xs bg-accent hover:bg-accent/90 text-bg font-semibold transition-colors disabled:opacity-50"
                >
                  {createSubmitting ? "Creating..." : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {pwdModalUser && (
        <div className="fixed inset-0 bg-bg/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-lg max-w-md w-full p-5 shadow-xl space-y-4">
            <h2 className="text-sm font-bold text-text">
              Reset Password for {pwdModalUser.username}
            </h2>
            {pwdError && (
              <div className="p-2.5 bg-critical/10 border border-critical/30 rounded text-xs text-critical">
                {pwdError}
              </div>
            )}
            <form onSubmit={handleResetPassword} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-muted mb-1">
                  New Password (min 12 characters)
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••••••"
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                  className="w-full bg-raised border border-border rounded px-3 py-1.5 text-xs text-text font-mono focus:outline-none focus:border-accent"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setPwdModalUser(null)}
                  disabled={pwdSubmitting}
                  className="px-3 py-1.5 rounded text-xs text-muted hover:text-text hover:bg-raised transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pwdSubmitting}
                  className="px-3 py-1.5 rounded text-xs bg-accent hover:bg-accent/90 text-bg font-semibold transition-colors disabled:opacity-50"
                >
                  {pwdSubmitting ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toggle Active Confirmation */}
      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={toggleTarget?.active ? "Deactivate User" : "Activate User"}
        message={`Are you sure you want to ${
          toggleTarget?.active ? "deactivate" : "activate"
        } account "${toggleTarget?.username}"? ${
          toggleTarget?.active ? "They will be immediately barred from logging in." : ""
        }`}
        confirmText="CONFIRM"
        onConfirm={handleToggleActive}
        onCancel={() => setToggleTarget(null)}
        loading={toggleLoading}
      />
    </div>
  );
}
