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
          {/* Netflix Logo */}
          <div className="flex items-center">
            <svg viewBox="0 0 111 30" className="h-6 md:h-7 fill-[#E50914]">
              <path d="M105.062 14.28L111 30c-1.75-.25-3.499-.563-5.28-.845l-3.345-8.686-3.437 7.969c-1.687-.282-3.344-.376-5.031-.595l6.031-13.75L94.468 0h5.063l3.062 7.874L105.875 0h5.124l-5.937 14.28zM90.47 0h-4.594v27.25c1.5.094 3.062.156 4.594.343V0zm-8.563 26.937c-4.187-.281-8.375-.53-12.656-.625V0h4.687v21.875c2.688.062 5.375.28 7.969.405v4.657zM64.25 10.657v4.687h-6.406V26H53.22V0h13.125v4.687h-8.5v5.97h6.406zm-18.906-5.97V26.25c-1.563 0-3.156 0-4.688.062V4.687h-4.844V0h14.406v4.687h-4.874zM30.75 0v21.875c2.75.156 5.468.343 8.125.594v4.5L26.062 26V0h4.688zm-14.062 9.563L24.812 28.125c-1.658.178-3.303.39-4.937.626L14.125 14.78l-5.625 14.782C6.941 29.782 5.405 30 3.844 30L12 9.563V0h4.688v9.563zM4.687 4.687V23.5c-1.656.281-3.281.594-4.687.938V0h12.5v4.687H4.687z"></path>
            </svg>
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
