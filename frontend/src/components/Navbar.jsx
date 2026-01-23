import React, { useState, useEffect, useRef } from 'react';
import { Search, Bell, ChevronDown, X, Settings, LogOut, Play, TrendingUp, Star } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { NAV_ITEMS } from '../data/mock';
import { useAuth } from '../context/AuthContext';
import { tmdbService } from '../services/tmdb';

const Navbar = ({ onSearch, onItemClick }) => {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  
  const [isScrolled, setIsScrolled] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [searching, setSearching] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [trendingMovies, setTrendingMovies] = useState([]);
  const searchRef = useRef(null);
  const searchTimeout = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 0);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Fetch trending for notifications
  useEffect(() => {
    const fetchTrending = async () => {
      try {
        const data = await tmdbService.getTrending();
        setTrendingMovies(data.slice(0, 5));
      } catch (error) {
        console.error('Error fetching trending:', error);
      }
    };
    fetchTrending();
  }, []);

  // Close search when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSearchResults(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Live search as user types
  useEffect(() => {
    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
    }

    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    setSearching(true);
    searchTimeout.current = setTimeout(async () => {
      try {
        const results = await tmdbService.search(searchQuery);
        setSearchResults(results.filter(item => item.media_type !== 'person').slice(0, 8));
        setShowSearchResults(true);
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => {
      if (searchTimeout.current) {
        clearTimeout(searchTimeout.current);
      }
    };
  }, [searchQuery]);

  const handleResultClick = (item) => {
    setShowSearchResults(false);
    setSearchQuery('');
    setShowSearch(false);
    if (onItemClick) {
      onItemClick(item);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        isScrolled ? 'bg-[#141414]' : 'bg-gradient-to-b from-black/80 to-transparent'
      }`}
    >
      <div className="flex items-center justify-between px-4 md:px-12 py-3">
        {/* Left Section */}
        <div className="flex items-center gap-6">
          {/* Netflix Clone Logo */}
          <div className="flex items-center gap-1 cursor-pointer" onClick={() => navigate('/')}>
            <span className="text-[#E50914] font-bold text-xl md:text-2xl tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              NETFLIX
            </span>
            <span className="text-white text-xs md:text-sm font-light">clone</span>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-5">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={item.path}
                className="text-sm text-gray-300 hover:text-white transition-colors duration-300"
              >
                {item.label}
              </a>
            ))}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden flex items-center gap-1 text-sm"
            onClick={() => setShowMobileMenu(!showMobileMenu)}
          >
            <span>Browse</span>
            <ChevronDown className={`w-4 h-4 transition-transform ${showMobileMenu ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-4">
          {/* Search */}
          <div className="relative" ref={searchRef}>
            {showSearch ? (
              <div className="relative">
                <div className="flex items-center bg-black/90 border border-white px-2 py-1">
                  <Search className="w-5 h-5 text-white" />
                  <input
                    type="text"
                    placeholder="Titles, people, genres"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-transparent text-white text-sm px-2 py-1 w-48 md:w-64 focus:outline-none placeholder-gray-400"
                    autoFocus
                  />
                  {searchQuery && (
                    <button onClick={() => setSearchQuery('')}>
                      <X className="w-4 h-4 text-gray-400 hover:text-white" />
                    </button>
                  )}
                  <button onClick={() => { setShowSearch(false); setSearchQuery(''); setShowSearchResults(false); }}>
                    <X className="w-4 h-4 text-gray-400 hover:text-white ml-2" />
                  </button>
                </div>

                {/* Search Results Dropdown */}
                {showSearchResults && searchResults.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-[#141414] border border-gray-700 rounded-lg shadow-2xl max-h-96 overflow-y-auto">
                    {searchResults.map((item) => {
                      const title = item.title || item.name;
                      const year = (item.release_date || item.first_air_date || '').split('-')[0];
                      const imageUrl = tmdbService.getImageUrl(item.poster_path, 'w92');
                      
                      return (
                        <button
                          key={item.id}
                          onClick={() => handleResultClick(item)}
                          className="w-full flex items-center gap-3 p-3 hover:bg-[#222] transition-colors text-left"
                        >
                          <img 
                            src={imageUrl} 
                            alt={title}
                            className="w-12 h-16 object-cover rounded"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-white font-medium truncate">{title}</p>
                            <p className="text-gray-400 text-sm">
                              {item.media_type === 'tv' ? 'TV Series' : 'Movie'} • {year}
                            </p>
                          </div>
                          <Play className="w-5 h-5 text-gray-400" />
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Searching indicator */}
                {searching && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-[#141414] border border-gray-700 rounded-lg p-4 text-center">
                    <p className="text-gray-400">Searching...</p>
                  </div>
                )}

                {/* No results */}
                {showSearchResults && searchResults.length === 0 && searchQuery.length >= 2 && !searching && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-[#141414] border border-gray-700 rounded-lg p-4 text-center">
                    <p className="text-gray-400">No results found</p>
                  </div>
                )}
              </div>
            ) : (
              <button onClick={() => setShowSearch(true)}>
                <Search className="w-5 h-5 text-white hover:text-gray-300 transition-colors" />
              </button>
            )}
          </div>

          {/* Notifications */}
          <div 
            className="relative hidden sm:block"
            onMouseEnter={() => setShowNotifications(true)}
            onMouseLeave={() => setShowNotifications(false)}
          >
            <button className="relative">
              <Bell className="w-5 h-5 text-white hover:text-gray-300 transition-colors" />
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#E50914] text-[10px] flex items-center justify-center rounded-full">
                {trendingMovies.length}
              </span>
            </button>

            {/* Notifications Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 top-8 w-80 md:w-96 bg-black/95 border border-gray-700 rounded shadow-2xl">
                <div className="p-3 border-b border-gray-700 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-[#E50914]" />
                  <span className="font-semibold text-white">Trending Now</span>
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {trendingMovies.map((item, index) => {
                    const title = item.title || item.name;
                    const imageUrl = tmdbService.getImageUrl(item.backdrop_path, 'w300');
                    const rating = item.vote_average?.toFixed(1);
                    
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setShowNotifications(false);
                          if (onItemClick) onItemClick(item);
                        }}
                        className="w-full flex items-center gap-3 p-3 hover:bg-[#222] transition-colors text-left border-b border-gray-800 last:border-0"
                      >
                        <div className="relative w-24 h-14 flex-shrink-0">
                          <img 
                            src={imageUrl} 
                            alt={title}
                            className="w-full h-full object-cover rounded"
                          />
                          <div className="absolute top-1 left-1 w-5 h-5 bg-[#E50914] rounded-full flex items-center justify-center text-xs font-bold">
                            {index + 1}
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-white font-medium text-sm truncate">{title}</p>
                          <div className="flex items-center gap-2 text-xs text-gray-400">
                            <span className="flex items-center gap-1">
                              <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                              {rating}
                            </span>
                            <span>{item.media_type === 'tv' ? 'TV' : 'Movie'}</span>
                          </div>
                        </div>
                        <Play className="w-5 h-5 text-white" />
                      </button>
                    );
                  })}
                </div>
                <button 
                  onClick={() => {
                    setShowNotifications(false);
                    navigate('/what-to-watch');
                  }}
                  className="w-full p-3 text-center text-[#E50914] text-sm hover:bg-[#222] transition-colors"
                >
                  See All Trending →
                </button>
              </div>
            )}
          </div>

          {/* Profile */}
          <div
            className="relative"
            onMouseEnter={() => setShowProfileMenu(true)}
            onMouseLeave={() => setShowProfileMenu(false)}
          >
            <button className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-gradient-to-br from-[#E50914] to-[#B20710] flex items-center justify-center text-white font-bold">
                {user?.email?.[0]?.toUpperCase() || 'U'}
              </div>
              <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${showProfileMenu ? 'rotate-180' : ''}`} />
            </button>

            {/* Profile Dropdown */}
            {showProfileMenu && (
              <div className="absolute right-0 top-10 w-56 bg-black/95 border border-gray-700 rounded shadow-lg py-2">
                {/* User Info */}
                <div className="px-4 py-3 border-b border-gray-700">
                  <p className="text-white font-medium">{user?.name || user?.email?.split('@')[0]}</p>
                  <p className="text-gray-400 text-sm truncate">{user?.email}</p>
                  {isAdmin && (
                    <span className="inline-block mt-1 text-xs bg-[#E50914] px-2 py-0.5 rounded">ADMIN</span>
                  )}
                </div>
                
                {/* Admin Link */}
                {isAdmin && (
                  <button
                    onClick={() => navigate('/admin')}
                    className="w-full flex items-center gap-3 px-4 py-3 text-gray-300 hover:bg-gray-800 transition-colors"
                  >
                    <Settings className="w-5 h-5" />
                    <span className="text-sm">Admin Panel</span>
                  </button>
                )}
                
                <button className="w-full flex items-center gap-3 px-4 py-3 text-gray-300 hover:bg-gray-800 transition-colors">
                  <span className="text-sm">Account</span>
                </button>
                
                <button className="w-full flex items-center gap-3 px-4 py-3 text-gray-300 hover:bg-gray-800 transition-colors">
                  <span className="text-sm">Help Center</span>
                </button>
                
                {/* Sign Out */}
                <div className="border-t border-gray-700 mt-2 pt-2">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 text-gray-300 hover:bg-gray-800 transition-colors"
                  >
                    <LogOut className="w-5 h-5" />
                    <span className="text-sm">Sign out of Netflix</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {showMobileMenu && (
        <div className="md:hidden absolute top-full left-0 right-0 bg-black/95 border-t border-gray-800 py-4">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={item.path}
              className="block px-6 py-3 text-gray-300 hover:bg-gray-800 transition-colors"
            >
              {item.label}
            </a>
          ))}
          {isAdmin && (
            <button
              onClick={() => navigate('/admin')}
              className="w-full text-left px-6 py-3 text-[#E50914] hover:bg-gray-800 transition-colors flex items-center gap-2"
            >
              <Settings className="w-4 h-4" />
              Admin Panel
            </button>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
