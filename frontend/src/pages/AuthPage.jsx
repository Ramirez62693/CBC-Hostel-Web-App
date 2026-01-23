import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, CheckCircle } from 'lucide-react';

const AuthPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login, register, validateInviteCode, isAuthenticated } = useAuth();
  
  // Check if there's an invite code in URL
  const inviteCodeFromUrl = searchParams.get('code');
  const hasInviteCode = !!inviteCodeFromUrl;
  
  const [isLogin, setIsLogin] = useState(!hasInviteCode); // Show register if invite code present
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [codeValid, setCodeValid] = useState(null);
  const [validatingCode, setValidatingCode] = useState(hasInviteCode);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  // Validate invite code from URL automatically
  useEffect(() => {
    const validateCodeFromUrl = async () => {
      if (inviteCodeFromUrl) {
        setValidatingCode(true);
        try {
          const result = await validateInviteCode(inviteCodeFromUrl);
          setCodeValid(result.valid);
          if (!result.valid) {
            setError(result.message || 'This invite link is invalid or expired');
          }
        } catch (err) {
          setCodeValid(false);
          setError('This invite link is invalid or expired');
        } finally {
          setValidatingCode(false);
        }
      }
    };
    validateCodeFromUrl();
  }, [inviteCodeFromUrl, validateInviteCode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        if (!inviteCodeFromUrl) {
          setError('You need an invite link to register');
          setLoading(false);
          return;
        }
        await register(email, password, name, inviteCodeFromUrl);
      }
      navigate('/');
    } catch (err) {
      const message = err.response?.data?.detail || 'An error occurred';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  // Show loading while validating invite code
  if (validatingCode) {
    return (
      <div className="min-h-screen bg-[#141414] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-[#E50914] animate-spin mx-auto mb-4" />
          <p className="text-white">Validating invite link...</p>
        </div>
      </div>
    );
  }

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
        {/* Show invite badge when registering with invite link */}
        {hasInviteCode && !isLogin && codeValid && (
          <div className="flex items-center gap-2 bg-green-500/20 text-green-400 px-4 py-3 rounded mb-6">
            <CheckCircle className="w-5 h-5" />
            <span className="text-sm">You've been invited! Create your account below.</span>
          </div>
        )}

        <h1 className="text-3xl font-bold text-white mb-8">
          {isLogin ? 'Sign In' : 'Create Account'}
        </h1>

        {error && (
          <div className="bg-[#E87C03] text-white text-sm p-4 rounded mb-4">
            {error}
          </div>
        )}

        {/* Invalid invite link message */}
        {hasInviteCode && codeValid === false && (
          <div className="text-center py-8">
            <p className="text-gray-400 mb-4">This invite link is no longer valid.</p>
            <button
              onClick={() => setIsLogin(true)}
              className="text-white hover:underline"
            >
              Sign in instead
            </button>
          </div>
        )}

        {/* Show form only if login OR valid invite code */}
        {(isLogin || (hasInviteCode && codeValid)) && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name (only for register) */}
            {!isLogin && (
              <input
                type="text"
                placeholder="Your Name"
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
              disabled={loading}
              className="w-full py-3 bg-[#E50914] text-white font-semibold rounded hover:bg-[#F40612] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-5 h-5 animate-spin" />}
              {isLogin ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        )}

        {/* Toggle Login/Register */}
        <div className="mt-8 text-gray-500">
          {isLogin ? (
            <p>
              Have an invite link?{' '}
              <span className="text-gray-400">
                Click it to create your account
              </span>
            </p>
          ) : hasInviteCode && codeValid ? (
            <p>
              Already have an account?{' '}
              <button
                onClick={() => setIsLogin(true)}
                className="text-white hover:underline"
              >
                Sign in
              </button>
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
