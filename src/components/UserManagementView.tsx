import { useCallback, useEffect, useState } from 'react';
import { Link2, Shield, Unlink } from 'lucide-react';
import { apiFetch } from '../lib/api.ts';
import type {
  AdminUsersResponse,
  AppRole,
  AuditLogEntry,
} from '../types.ts';

interface UserManagementViewProps {
  currentUserUid: string;
  onRefreshGlobal: () => void;
}

export function UserManagementView({
  currentUserUid,
  onRefreshGlobal,
}: UserManagementViewProps) {
  const [data, setData] = useState<AdminUsersResponse | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [selectedBeneficiaryByUid, setSelectedBeneficiaryByUid] = useState<
    Record<string, string>
  >({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [usersRes, logsRes] = await Promise.all([
        apiFetch<AdminUsersResponse>('/api/admin/users'),
        apiFetch<AuditLogEntry[]>('/api/admin/audit-logs?limit=25'),
      ]);
      setData(usersRes);
      setAuditLogs(logsRes);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to load user accounts.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRoleChange = async (
    uid: string,
    role: AppRole,
    accountStatus: 'Active' | 'Suspended'
  ) => {
    setBusyUid(uid);
    setError(null);
    setStatusMsg(null);
    try {
      await apiFetch(`/api/admin/users/${encodeURIComponent(uid)}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role, accountStatus }),
      });
      setStatusMsg(`Updated account access to ${role} (${accountStatus}).`);
      await loadData();
      onRefreshGlobal();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update role.');
    } finally {
      setBusyUid(null);
    }
  };

  const handleLinkBeneficiary = async (uid: string) => {
    const beneficiaryId = Number(selectedBeneficiaryByUid[uid]);
    if (!beneficiaryId) return;
    setBusyUid(uid);
    setError(null);
    setStatusMsg(null);
    try {
      await apiFetch(`/api/admin/beneficiaries/${beneficiaryId}/link-user`, {
        method: 'PATCH',
        body: JSON.stringify({ uid }),
      });
      setStatusMsg('Beneficiary record linked to user account.');
      await loadData();
      onRefreshGlobal();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to link beneficiary.'
      );
    } finally {
      setBusyUid(null);
    }
  };

  const handleUnlinkBeneficiary = async (
    uid: string,
    beneficiaryId: number
  ) => {
    setBusyUid(uid);
    setError(null);
    setStatusMsg(null);
    try {
      await apiFetch(`/api/admin/beneficiaries/${beneficiaryId}/link-user`, {
        method: 'PATCH',
        body: JSON.stringify({ uid: null }),
      });
      setStatusMsg('Unlinked beneficiary record from user account.');
      await loadData();
      onRefreshGlobal();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to unlink beneficiary.'
      );
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {error}
        </div>
      )}
      {statusMsg && (
        <div className="text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
          {statusMsg}
        </div>
      )}

      <div className="bg-white/95 border border-[#D4E2DA] rounded-xl overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-[#D4E2DA] bg-[#F5FAF7] flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-[#092E26] flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-800" aria-hidden="true" />
              <span>User Roles &amp; Beneficiary Account Mapping</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Assign ADMIN, REGISTRY, or BENEFICIARY access and link verified Firebase accounts to Nirmaan beneficiary profiles.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-600 tabular-nums">
            {data?.users.length ?? 0} accounts
          </span>
        </div>

        {loading || !data ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-14 bg-slate-100 rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#D4E2DA] bg-[#F1F7F4] text-[#355246] font-medium">
                  <th className="py-3 px-4">User Account</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Linked Beneficiary Record</th>
                  <th className="py-3 px-4">Last Assigned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4EFE9]">
                {data.users.map((u) => {
                  const isSelf = u.uid === currentUserUid;
                  return (
                    <tr key={u.uid} className="hover:bg-[#F4FAF6]">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">
                          {u.name || u.email}
                          {isSelf && (
                            <span className="ml-2 text-[10px] font-mono bg-emerald-100 text-emerald-900 px-1.5 py-0.5 rounded">
                              YOU
                            </span>
                          )}
                        </p>
                        <p className="text-slate-500">{u.email}</p>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label={`Role for ${u.email}`}
                          value={u.role}
                          disabled={busyUid === u.uid}
                          onChange={(e) =>
                            handleRoleChange(
                              u.uid,
                              e.target.value as AppRole,
                              u.accountStatus
                            )
                          }
                          className="px-2.5 py-1.5 text-xs font-medium border border-[#C8DBD0] rounded-md bg-white text-[#092E26]"
                        >
                          <option value="ADMIN">ADMIN</option>
                          <option value="REGISTRY">REGISTRY</option>
                          <option value="BENEFICIARY">BENEFICIARY</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label={`Account status for ${u.email}`}
                          value={u.accountStatus}
                          disabled={busyUid === u.uid}
                          onChange={(e) =>
                            handleRoleChange(
                              u.uid,
                              u.role,
                              e.target.value as 'Active' | 'Suspended'
                            )
                          }
                          className="px-2.5 py-1.5 text-xs font-medium border border-[#C8DBD0] rounded-md bg-white text-[#092E26]"
                        >
                          <option value="Active">Active</option>
                          <option value="Suspended">Suspended</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        {u.linkedBeneficiary ? (
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-slate-700">
                              {u.linkedBeneficiary.nirmaanId}
                            </span>
                            <span className="text-slate-900 font-medium">
                              {u.linkedBeneficiary.fullName}
                            </span>
                            <button
                              type="button"
                              disabled={busyUid === u.uid}
                              onClick={() =>
                                handleUnlinkBeneficiary(
                                  u.uid,
                                  u.linkedBeneficiary!.id
                                )
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-red-700 border border-red-200 hover:bg-red-50 rounded cursor-pointer"
                            >
                              <Unlink className="w-3 h-3" aria-hidden="true" />
                              <span>Unlink</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <select
                              aria-label={`Select beneficiary to link to ${u.email}`}
                              value={selectedBeneficiaryByUid[u.uid] || ''}
                              onChange={(e) =>
                                setSelectedBeneficiaryByUid((prev) => ({
                                  ...prev,
                                  [u.uid]: e.target.value,
                                }))
                              }
                              className="px-2 py-1 text-xs border border-[#C8DBD0] rounded-md bg-white max-w-[220px]"
                            >
                              <option value="">Select beneficiary...</option>
                              {data.unlinkedBeneficiaries.map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.nirmaanId} — {b.fullName} ({b.district})
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={
                                busyUid === u.uid ||
                                !selectedBeneficiaryByUid[u.uid]
                              }
                              onClick={() => handleLinkBeneficiary(u.uid)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-[#092E26] hover:bg-[#0D4035] disabled:opacity-45 rounded cursor-pointer"
                            >
                              <Link2 className="w-3 h-3" aria-hidden="true" />
                              <span>Link</span>
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {u.roleAssignedBy || 'Default'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Security & Lifecycle Audit Log */}
      <div className="bg-white/95 border border-[#D4E2DA] rounded-xl overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-[#D4E2DA] bg-[#F5FAF7]">
          <h3 className="font-display text-sm font-semibold text-[#092E26]">
            Administrative Audit Trail
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Recent role updates, account linkings, registrations, enrollments, and transition approvals
          </p>
        </div>
        {auditLogs.length === 0 ? (
          <div className="p-6 text-xs text-slate-500">
            No administrative audit records yet.
          </div>
        ) : (
          <div className="divide-y divide-[#E4EFE9]">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-mono font-semibold text-[#092E26] mr-2">
                    {log.action}
                  </span>
                  <span className="text-slate-700">{log.details}</span>
                </div>
                <div className="text-slate-500 shrink-0">
                  {log.actorEmail} ({log.actorRole})
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
