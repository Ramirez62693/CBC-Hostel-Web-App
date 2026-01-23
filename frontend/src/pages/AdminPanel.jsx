import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  Users, Link as LinkIcon, Shield, Copy, Check, Trash2, Ban, 
  UserCheck, RefreshCw, Plus, X, ChevronLeft,
  Activity, Clock, Globe, Mail, ExternalLink
} from 'lucide-react';
import '../App.css';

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
  const [copiedLink, setCopiedLink] = useState(null);
  const [creatingLink, setCreatingLink] = useState(false);

  // Force dark background
  useEffect(() => {
    document.body.style.backgroundColor = '#141414';
    return () => {
      document.body.style.backgroundColor = '';
    };
  }, []);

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

  // Create a new invite link (single use, 7 days expiry)
  const createInviteLink = async () => {
    setCreatingLink(true);
    try {
      const response = await axios.post(`${API}/admin/invite-codes`, {
        max_uses: 1,
        expires_in_days: 7
      });
      const newCode = response.data;
      setInviteCodes([newCode, ...inviteCodes]);
      
      // Auto-copy the new link
      const link = `${window.location.origin}/auth?code=${newCode.code}`;
      navigator.clipboard.writeText(link);
      setCopiedLink(newCode.code);
      setTimeout(() => setCopiedLink(null), 3000);
    } catch (error) {
      console.error('Error creating invite link:', error);
    } finally {
      setCreatingLink(false);
    }
  };

  const deactivateLink = async (codeId) => {
    try {
      await axios.delete(`${API}/admin/invite-codes/${codeId}`);
      setInviteCodes(inviteCodes.map(c => 
        c.id === codeId ? { ...c, is_active: false } : c
      ));
    } catch (error) {
      console.error('Error deactivating link:', error);
    }
  };

  const updateUserStatus = async (userId, status) => {
    try {
      await axios.patch(`${API}/admin/users/${userId}/status`, { status });
      setUsers(users.map(u => 
        u.id === userId ? { ...u, status } : u
      ));
      fetchData();
    } catch (error) {
      console.error('Error updating user status:', error);
    }
  };

  const deleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to remove this user?')) return;
    try {
      await axios.delete(`${API}/admin/users/${userId}`);
      setUsers(users.filter(u => u.id !== userId));
      fetchData();
    } catch (error) {
      console.error('Error deleting user:', error);
    }
  };

  const copyInviteLink = (code) => {
    const link = `${window.location.origin}/auth?code=${code}`;
    navigator.clipboard.writeText(link);
    setCopiedLink(code);
    setTimeout(() => setCopiedLink(null), 2000);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Never';
    return new Date(dateStr).toLocaleString();
  };

  const getActiveLinksCount = () => {
    return inviteCodes.filter(c => c.is_active && c.used_count < c.max_uses).length;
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
            <span className="text-gray-400 text-sm hidden sm:block">{user?.email}</span>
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
                <LinkIcon className="w-8 h-8 text-yellow-500" />
                <div>
                  <p className="text-2xl font-bold">{getActiveLinksCount()}</p>
                  <p className="text-gray-400 text-sm">Active Links</p>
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
            onClick={() => setActiveTab('invites')}
            className={`pb-3 px-2 font-medium transition-colors flex items-center gap-2 ${
              activeTab === 'invites' 
                ? 'text-white border-b-2 border-[#E50914]' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <LinkIcon className="w-5 h-5" />
            Invite Links ({inviteCodes.length})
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
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#E50914] to-[#B20710] flex items-center justify-center">
                              {u.role === 'admin' ? (
                                <Shield className="w-5 h-5 text-white" />
                              ) : (
                                <span className="text-lg font-bold text-white">{u.email[0].toUpperCase()}</span>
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
                                title="Remove User"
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

        {/* Invite Links Tab */}
        {activeTab === 'invites' && (
          <div className="space-y-6">
            {/* Create New Invite Link - Big Button */}
            <div className="bg-gradient-to-r from-[#E50914]/20 to-[#B20710]/20 border border-[#E50914]/30 rounded-lg p-6">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl font-bold mb-1">Invite Someone</h3>
                  <p className="text-gray-400 text-sm">Generate a one-time invite link. Just click and share!</p>
                </div>
                <button
                  onClick={createInviteLink}
                  disabled={creatingLink}
                  className="flex items-center gap-2 px-6 py-3 bg-[#E50914] rounded-lg hover:bg-[#F40612] transition-colors font-semibold whitespace-nowrap disabled:opacity-50"
                >
                  {creatingLink ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus className="w-5 h-5" />
                      Create Invite Link
                    </>
                  )}
                </button>
              </div>
              
              {/* Show success message when link is created and copied */}
              {copiedLink && inviteCodes[0]?.code === copiedLink && (
                <div className="mt-4 flex items-center gap-2 text-green-400 bg-green-500/10 px-4 py-2 rounded">
                  <Check className="w-5 h-5" />
                  <span>Link created and copied to clipboard! Share it with your friend.</span>
                </div>
              )}
            </div>

            {/* Existing Links */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Your Invite Links</h3>
              
              {inviteCodes.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <LinkIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No invite links yet. Create one above!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {inviteCodes.map((code) => {
                    const isUsed = code.used_count >= code.max_uses;
                    const isExpired = code.expires_at && new Date(code.expires_at) < new Date();
                    const isInactive = !code.is_active || isUsed || isExpired;
                    
                    return (
                      <div 
                        key={code.id} 
                        className={`bg-[#181818] rounded-lg border p-4 flex items-center justify-between gap-4 ${
                          isInactive ? 'border-gray-800 opacity-60' : 'border-gray-700'
                        }`}
                      >
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            isInactive ? 'bg-gray-700' : 'bg-[#E50914]/20'
                          }`}>
                            <LinkIcon className={`w-5 h-5 ${isInactive ? 'text-gray-500' : 'text-[#E50914]'}`} />
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                                isUsed ? 'bg-blue-500/20 text-blue-400' :
                                isExpired ? 'bg-yellow-500/20 text-yellow-400' :
                                !code.is_active ? 'bg-red-500/20 text-red-400' :
                                'bg-green-500/20 text-green-400'
                              }`}>
                                {isUsed ? 'USED' : isExpired ? 'EXPIRED' : !code.is_active ? 'DISABLED' : 'ACTIVE'}
                              </span>
                              {code.used_by.length > 0 && (
                                <span className="text-xs text-gray-500">
                                  Used by: {code.used_by.join(', ')}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-gray-500">
                              Created {formatDate(code.created_at)} • Expires {formatDate(code.expires_at)}
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          {!isInactive && (
                            <>
                              <button
                                onClick={() => copyInviteLink(code.code)}
                                className="flex items-center gap-2 px-4 py-2 bg-gray-700 rounded hover:bg-gray-600 transition-colors text-sm"
                              >
                                {copiedLink === code.code ? (
                                  <>
                                    <Check className="w-4 h-4 text-green-400" />
                                    Copied!
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-4 h-4" />
                                    Copy Link
                                  </>
                                )}
                              </button>
                              <button
                                onClick={() => deactivateLink(code.id)}
                                className="p-2 text-red-400 hover:bg-red-500/20 rounded transition-colors"
                                title="Disable Link"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPanel;
