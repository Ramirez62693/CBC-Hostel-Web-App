import React, { useState, useEffect } from 'react';
import { Search, Bell, ChevronDown, Menu, X } from 'lucide-react';
import { NAV_ITEMS, PROFILES } from '../data/mock';

const Navbar = ({ onSearch, onProfileClick }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 0);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim() && onSearch) {
      onSearch(searchQuery);
    }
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
          <div className="flex items-center gap-1">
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
          <div className="relative">
            {showSearch ? (
              <form onSubmit={handleSearchSubmit} className="flex items-center">
                <div className="flex items-center bg-black/80 border border-white px-2 py-1">
                  <Search className="w-5 h-5 text-white" />
                  <input
                    type="text"
                    placeholder="Titles, people, genres"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-transparent text-white text-sm px-2 py-1 w-48 focus:outline-none placeholder-gray-400"
                    autoFocus
                  />
                  <button type="button" onClick={() => { setShowSearch(false); setSearchQuery(''); }}>
                    <X className="w-4 h-4 text-gray-400 hover:text-white" />
                  </button>
                </div>
              </form>
            ) : (
              <button onClick={() => setShowSearch(true)}>
                <Search className="w-5 h-5 text-white hover:text-gray-300 transition-colors" />
              </button>
            )}
          </div>

          {/* Notifications */}
          <button className="relative hidden sm:block">
            <Bell className="w-5 h-5 text-white hover:text-gray-300 transition-colors" />
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#E50914] text-[10px] flex items-center justify-center rounded-full">
              3
            </span>
          </button>

          {/* Profile */}
          <div
            className="relative"
            onMouseEnter={() => setShowProfileMenu(true)}
            onMouseLeave={() => setShowProfileMenu(false)}
          >
            <button className="flex items-center gap-2">
              <img
                src={PROFILES[0].avatar}
                alt="Profile"
                className="w-8 h-8 rounded"
              />
              <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${showProfileMenu ? 'rotate-180' : ''}`} />
            </button>

            {/* Profile Dropdown */}
            {showProfileMenu && (
              <div className="absolute right-0 top-10 w-56 bg-black/95 border border-gray-700 rounded shadow-lg py-2">
                {PROFILES.filter(p => !p.isAdd).map((profile) => (
                  <button
                    key={profile.id}
                    className="w-full flex items-center gap-3 px-4 py-2 hover:underline"
                    onClick={() => onProfileClick && onProfileClick(profile)}
                  >
                    <img src={profile.avatar} alt={profile.name} className="w-8 h-8 rounded" />
                    <span className="text-sm text-gray-300">{profile.name}</span>
                  </button>
                ))}
                <div className="border-t border-gray-700 mt-2 pt-2">
                  <button className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:underline">
                    Manage Profiles
                  </button>
                  <button className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:underline">
                    Account
                  </button>
                  <button className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:underline">
                    Help Center
                  </button>
                  <div className="border-t border-gray-700 mt-2 pt-2">
                    <button className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:underline">
                      Sign out of Netflix
                    </button>
                  </div>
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
        </div>
      )}
    </nav>
  );
};

export default Navbar;
