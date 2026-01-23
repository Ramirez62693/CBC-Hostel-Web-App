import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  Users, Key, Shield, Copy, Check, Trash2, Ban, 
  UserCheck, RefreshCw, Plus, X, ChevronLeft,
  Activity, Clock, Globe, Mail
} from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api/auth`;

const AdminPanel = () => {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [inviteCodes, setInviteCodes] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState(null);
  const [showNewCodeModal, setShowNewCodeModal] = useState(false);
  const [newCodeMaxUses, setNewCodeMaxUses] = useState(1);
  const [newCodeExpiry, setNewCodeExpiry] = useState(7);
  const [creatingCode, setCreatingCode] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [usersRes, codesRes, statsRes] = await Promise.all([
        axios.get(`${API}/admin/users`),
        axios.get(`${API}/admin/invite-codes`),
        axios.get(`${API}/admin/stats`)
      ]);
      setUsers(usersRes.data);
      setInviteCodes(codesRes.data);
      setStats(statsRes.data);
    } catch (error) {
      console.error('Error fetching admin data:', error);
      if (error.response?.status === 403) {
        navigate('/');
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (!isAdmin) {
      navigate('/');
      return;
    }
    fetchData();
  }, [isAdmin, navigate, fetchData]);

  const createInviteCode = async () => {
    setCreatingCode(true);
    try {
      const response = await axios.post(`${API}/admin/invite-codes`, {
        max_uses: newCodeMaxUses,
        expires_in_days: newCodeExpiry
      });
      setInviteCodes([response.data, ...inviteCodes]);
      setShowNewCodeModal(false);
      setNewCodeMaxUses(1);
      setNewCodeExpiry(7);
    } catch (error) {
      console.error('Error creating invite code:', error);
    } finally {
      setCreatingCode(false);
    }
  };

  const deactivateCode = async (codeId) => {
    try {
      await axios.delete(`${API}/admin/invite-codes/${codeId}`);
      setInviteCodes(inviteCodes.map(c => 
        c.id === codeId ? { ...c, is_active: false } : c
      ));
    } catch (error) {
      console.error('Error deactivating code:', error);
    }
  };

  const updateUserStatus = async (userId, status) => {
    try {
      await axios.patch(`${API}/admin/users/${userId}/status`, { status });
      setUsers(users.map(u => 
        u.id === userId ? { ...u, status } : u
      ));
      fetchData(); // Refresh stats
    } catch (error) {
      console.error('Error updating user status:', error);
    }
  };

  const deleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await axios.delete(`${API}/admin/users/${userId}`);
      setUsers(users.filter(u => u.id !== userId));
      fetchData(); // Refresh stats
    } catch (error) {
      console.error('Error deleting user:', error);
    }
  };

  const copyInviteLink = (code) => {
    const link = `${window.location.origin}/auth?code=${code}`;
    navigator.clipboard.writeText(link);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Never';
    return new Date(dateStr).toLocaleString();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#141414] flex items-center justify-center">
        <RefreshCw className="w-8 h-8 text-[#E50914] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#141414] text-white">
      {/* Header */}
      <div className="bg-[#181818] border-b border-gray-800 px-6 py-4">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate('/')} className="text-gray-400 hover:text-white">
              <ChevronLeft className="w-6 h-6" />
            </button>
            <div className="flex items-center gap-2">
              <Shield className="w-6 h-6 text-[#E50914]" />
              <h1 className="text-xl font-bold">Admin Panel</h1>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-gray-400 text-sm">{user?.email}</span>
            <button 
              onClick={logout}
              className="text-gray-400 hover:text-white text-sm"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-[#181818] rounded-lg p-4 border border-gray-800">
              <div className="flex items-center gap-3">
                <Users className="w-8 h-8 text-blue-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.total_users}</p>
                  <p className="text-gray-400 text-sm">Total Users</p>
                </div>
              </div>
            </div>
            <div className="bg-[#181818] rounded-lg p-4 border border-gray-800">
              <div className="flex items-center gap-3">
                <Activity className="w-8 h-8 text-green-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.active_users}</p>
                  <p className="text-gray-400 text-sm">Active Users</p>
                </div>
              </div>
            </div>
            <div className="bg-[#181818] rounded-lg p-4 border border-gray-800">
              <div className="flex items-center gap-3">
                <Ban className="w-8 h-8 text-red-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.banned_users}</p>
                  <p className="text-gray-400 text-sm">Banned Users</p>
                </div>
              </div>
            </div>
            <div className="bg-[#181818] rounded-lg p-4 border border-gray-800">
              <div className="flex items-center gap-3">
                <Key className="w-8 h-8 text-yellow-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.active_invite_codes}</p>
                  <p className="text-gray-400 text-sm">Active Codes</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-4 mb-6 border-b border-gray-800">
          <button
            onClick={() => setActiveTab('users')}
            className={`pb-3 px-2 font-medium transition-colors flex items-center gap-2 ${
              activeTab === 'users' 
                ? 'text-white border-b-2 border-[#E50914]' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Users className="w-5 h-5" />
            Users ({users.length})
          </button>
          <button
            onClick={() => setActiveTab('codes')}
            className={`pb-3 px-2 font-medium transition-colors flex items-center gap-2 ${
              activeTab === 'codes' 
                ? 'text-white border-b-2 border-[#E50914]' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Key className="w-5 h-5" />
            Invite Codes ({inviteCodes.length})
          </button>
        </div>

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold">Manage Users</h2>
              <button onClick={fetchData} className="text-gray-400 hover:text-white">
                <RefreshCw className="w-5 h-5" />
              </button>
            </div>
            
            <div className="bg-[#181818] rounded-lg border border-gray-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-[#222]">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">User</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">IP Address</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Invite Code</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Last Login</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Status</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-[#222]">
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center">
                              {u.role === 'admin' ? (
                                <Shield className="w-5 h-5 text-[#E50914]" />
                              ) : (
                                <span className="text-lg">{u.email[0].toUpperCase()}</span>
                              )}
                            </div>
                            <div>
                              <p className="font-medium flex items-center gap-2">
                                {u.name || u.email.split('@')[0]}
                                {u.role === 'admin' && (
                                  <span className="text-xs bg-[#E50914] px-2 py-0.5 rounded">ADMIN</span>
                                )}
                              </p>
                              <p className="text-sm text-gray-400 flex items-center gap-1">
                                <Mail className="w-3 h-3" /> {u.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2 text-gray-300">
                            <Globe className="w-4 h-4 text-gray-500" />
                            <span className="font-mono text-sm">{u.ip_address || 'Unknown'}</span>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <span className="font-mono text-sm text-gray-400">
                            {u.invite_code_used || '-'}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2 text-gray-400 text-sm">
                            <Clock className="w-4 h-4" />
                            {formatDate(u.last_login)}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            u.status === 'active' ? 'bg-green-500/20 text-green-400' :
                            u.status === 'banned' ? 'bg-red-500/20 text-red-400' :
                            'bg-yellow-500/20 text-yellow-400'
                          }`}>
                            {u.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          {u.role !== 'admin' && (
                            <div className="flex items-center gap-2">
                              {u.status === 'banned' ? (
                                <button
                                  onClick={() => updateUserStatus(u.id, 'active')}
                                  className="p-2 text-green-400 hover:bg-green-500/20 rounded transition-colors"
                                  title="Unban User"
                                >
                                  <UserCheck className="w-4 h-4" />
                                </button>
                              ) : (
                                <button
                                  onClick={() => updateUserStatus(u.id, 'banned')}
                                  className="p-2 text-yellow-400 hover:bg-yellow-500/20 rounded transition-colors"
                                  title="Ban User"
                                >
                                  <Ban className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                onClick={() => deleteUser(u.id)}
                                className="p-2 text-red-400 hover:bg-red-500/20 rounded transition-colors"
                                title="Delete User"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Invite Codes Tab */}
        {activeTab === 'codes' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold">Manage Invite Codes</h2>
              <button
                onClick={() => setShowNewCodeModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-[#E50914] rounded hover:bg-[#F40612] transition-colors"
              >
                <Plus className="w-4 h-4" />
                Generate Code
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {inviteCodes.map((code) => (
                <div 
                  key={code.id} 
                  className={`bg-[#181818] rounded-lg border p-4 ${
                    code.is_active ? 'border-gray-800' : 'border-red-900/50 opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-xl font-bold text-white">{code.code}</span>
                    <span className={`px-2 py-1 rounded text-xs ${
                      code.is_active ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                    }`}>
                      {code.is_active ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                  </div>
                  
                  <div className="space-y-2 text-sm text-gray-400 mb-4">
                    <p>Uses: {code.used_count} / {code.max_uses}</p>
                    <p>Expires: {code.expires_at ? formatDate(code.expires_at) : 'Never'}</p>
                    {code.used_by.length > 0 && (
                      <p className="text-xs">Used by: {code.used_by.join(', ')}</p>
                    )}
                  </div>
                  
                  <div className="flex gap-2">
                    <button
                      onClick={() => copyInviteLink(code.code)}
                      className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-gray-700 rounded hover:bg-gray-600 transition-colors"
                    >
                      {copiedCode === code.code ? (
                        <><Check className="w-4 h-4 text-green-400" /> Copied!</>
                      ) : (
                        <><Copy className="w-4 h-4" /> Copy Link</>
                      )}
                    </button>
                    {code.is_active && (
                      <button
                        onClick={() => deactivateCode(code.id)}
                        className="p-2 text-red-400 hover:bg-red-500/20 rounded transition-colors"
                        title="Deactivate"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* New Code Modal */}
      {showNewCodeModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-[#181818] rounded-lg p-6 w-full max-w-md border border-gray-700">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold">Generate Invite Code</h3>
              <button onClick={() => setShowNewCodeModal(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Max Uses</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={newCodeMaxUses}
                  onChange={(e) => setNewCodeMaxUses(parseInt(e.target.value) || 1)}
                  className="w-full px-4 py-3 bg-[#333] rounded border border-transparent focus:border-white focus:outline-none"
                />
              </div>
              
              <div>
                <label className="block text-sm text-gray-400 mb-2">Expires in (days)</label>
                <input
                  type="number"
                  min="1"
                  max="365"
                  value={newCodeExpiry}
                  onChange={(e) => setNewCodeExpiry(parseInt(e.target.value) || 7)}
                  className="w-full px-4 py-3 bg-[#333] rounded border border-transparent focus:border-white focus:outline-none"
                />
              </div>
              
              <button
                onClick={createInviteCode}
                disabled={creatingCode}
                className="w-full py-3 bg-[#E50914] rounded font-semibold hover:bg-[#F40612] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {creatingCode ? (
                  <><RefreshCw className="w-5 h-5 animate-spin" /> Generating...</>
                ) : (
                  <><Key className="w-5 h-5" /> Generate Code</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
