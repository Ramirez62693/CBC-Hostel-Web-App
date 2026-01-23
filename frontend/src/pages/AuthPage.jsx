import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';

const AuthPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login, register, validateInviteCode, isAuthenticated } = useAuth();
  
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [inviteCode, setInviteCode] = useState(searchParams.get('code') || '');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [codeValid, setCodeValid] = useState(null);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  // If invite code in URL, switch to register mode
  useEffect(() => {
    if (searchParams.get('code')) {
      setIsLogin(false);
      validateCode(searchParams.get('code'));
    }
  }, [searchParams]);

  const validateCode = async (code) => {
    if (!code) {
      setCodeValid(null);
      return;
    }
    try {
      const result = await validateInviteCode(code);
      setCodeValid(result.valid);
      if (!result.valid) {
        setError(result.message);
      } else {
        setError('');
      }
    } catch (err) {
      setCodeValid(false);
      setError('Invalid invite code');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        if (!inviteCode) {
          setError('Invite code is required');
          setLoading(false);
          return;
        }
        await register(email, password, name, inviteCode);
      }
      navigate('/');
    } catch (err) {
      const message = err.response?.data?.detail || 'An error occurred';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#141414] flex items-center justify-center px-4 relative">
      {/* Background Image */}
      <div 
        className="absolute inset-0 bg-cover bg-center opacity-40"
        style={{ 
          backgroundImage: 'url(https://assets.nflxext.com/ffe/siteui/vlv3/f272782d-cf96-4988-a675-6db2afd165e0/web/IN-en-20241008-TRIFECTA-perspective_b28b640f-cee0-426b-ac3a-7c000d3b41b3_large.jpg)'
        }}
      />
      <div className="absolute inset-0 bg-black/60" />

      {/* Logo */}
      <div className="absolute top-6 left-6 z-10">
        <div className="flex items-center gap-1">
          <span className="text-[#E50914] font-bold text-2xl md:text-3xl tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
            NETFLIX
          </span>
          <span className="text-white text-sm md:text-base font-light">clone</span>
        </div>
      </div>

      {/* Form Container */}
      <div className="relative z-10 w-full max-w-md bg-black/75 rounded-lg p-8 md:p-12">
        <h1 className="text-3xl font-bold text-white mb-8">
          {isLogin ? 'Sign In' : 'Sign Up'}
        </h1>

        {error && (
          <div className="bg-[#E87C03] text-white text-sm p-4 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Invite Code (only for register) */}
          {!isLogin && (
            <div>
              <input
                type="text"
                placeholder="Invite Code"
                value={inviteCode}
                onChange={(e) => {
                  setInviteCode(e.target.value.toUpperCase());
                  validateCode(e.target.value);
                }}
                className={`w-full px-4 py-4 bg-[#333] text-white rounded border ${
                  codeValid === true ? 'border-green-500' : 
                  codeValid === false ? 'border-red-500' : 'border-transparent'
                } focus:outline-none focus:border-white transition-colors`}
                required
              />
              {codeValid === true && (
                <p className="text-green-500 text-xs mt-1">✓ Valid invite code</p>
              )}
            </div>
          )}

          {/* Name (only for register) */}
          {!isLogin && (
            <input
              type="text"
              placeholder="Name (optional)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-4 bg-[#333] text-white rounded border border-transparent focus:outline-none focus:border-white transition-colors"
            />
          )}

          {/* Email */}
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-4 bg-[#333] text-white rounded border border-transparent focus:outline-none focus:border-white transition-colors"
            required
          />

          {/* Password */}
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-4 bg-[#333] text-white rounded border border-transparent focus:outline-none focus:border-white transition-colors pr-12"
              required
              minLength={6}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading || (!isLogin && codeValid === false)}
            className="w-full py-3 bg-[#E50914] text-white font-semibold rounded hover:bg-[#F40612] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-5 h-5 animate-spin" />}
            {isLogin ? 'Sign In' : 'Sign Up'}
          </button>
        </form>

        {/* Toggle Login/Register */}
        <div className="mt-8 text-gray-500">
          {isLogin ? (
            <p>
              New to Netflix Clone?{' '}
              <button
                onClick={() => setIsLogin(false)}
                className="text-white hover:underline"
              >
                Sign up now
              </button>
            </p>
          ) : (
            <p>
              Already have an account?{' '}
              <button
                onClick={() => setIsLogin(true)}
                className="text-white hover:underline"
              >
                Sign in
              </button>
            </p>
          )}
        </div>

        {/* Help text for registration */}
        {!isLogin && (
          <p className="mt-4 text-gray-500 text-sm">
            You need an invite code to register. Contact the admin to get one.
          </p>
        )}
      </div>
    </div>
  );
};

export default AuthPage;
