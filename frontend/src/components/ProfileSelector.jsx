import React from 'react';
import { Pencil, Plus } from 'lucide-react';
import { PROFILES } from '../data/mock';

const ProfileSelector = ({ onSelectProfile, showManage = false }) => {
  return (
    <div className="min-h-screen bg-[#141414] flex flex-col items-center justify-center px-4">
      {/* Netflix Logo */}
      <div className="absolute top-6 left-6">
        <svg viewBox="0 0 111 30" className="h-8 md:h-10 fill-[#E50914]">
          <path d="M105.062 14.28L111 30c-1.75-.25-3.499-.563-5.28-.845l-3.345-8.686-3.437 7.969c-1.687-.282-3.344-.376-5.031-.595l6.031-13.75L94.468 0h5.063l3.062 7.874L105.875 0h5.124l-5.937 14.28zM90.47 0h-4.594v27.25c1.5.094 3.062.156 4.594.343V0zm-8.563 26.937c-4.187-.281-8.375-.53-12.656-.625V0h4.687v21.875c2.688.062 5.375.28 7.969.405v4.657zM64.25 10.657v4.687h-6.406V26H53.22V0h13.125v4.687h-8.5v5.97h6.406zm-18.906-5.97V26.25c-1.563 0-3.156 0-4.688.062V4.687h-4.844V0h14.406v4.687h-4.874zM30.75 0v21.875c2.75.156 5.468.343 8.125.594v4.5L26.062 26V0h4.688zm-14.062 9.563L24.812 28.125c-1.658.178-3.303.39-4.937.626L14.125 14.78l-5.625 14.782C6.941 29.782 5.405 30 3.844 30L12 9.563V0h4.688v9.563zM4.687 4.687V23.5c-1.656.281-3.281.594-4.687.938V0h12.5v4.687H4.687z"></path>
        </svg>
      </div>

      <div className="text-center">
        <h1 className="text-3xl md:text-5xl text-white mb-8">Who's watching?</h1>
        
        <div className="flex flex-wrap justify-center gap-4 md:gap-6">
          {PROFILES.map((profile) => (
            <div
              key={profile.id}
              className="group cursor-pointer"
              onClick={() => !profile.isAdd && onSelectProfile && onSelectProfile(profile)}
            >
              <div className={`relative w-24 h-24 md:w-36 md:h-36 rounded overflow-hidden ${
                profile.isAdd ? 'bg-[#333] flex items-center justify-center' : ''
              } group-hover:ring-2 ring-white transition-all`}>
                {profile.isAdd ? (
                  <Plus className="w-12 h-12 md:w-16 md:h-16 text-gray-400 group-hover:text-white transition-colors" />
                ) : (
                  <>
                    <img
                      src={profile.avatar}
                      alt={profile.name}
                      className="w-full h-full object-cover"
                    />
                    {showManage && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Pencil className="w-8 h-8 text-white" />
                      </div>
                    )}
                  </>
                )}
              </div>
              <p className={`mt-3 text-sm md:text-base ${
                profile.isAdd ? 'text-gray-400' : 'text-gray-400 group-hover:text-white'
              } transition-colors`}>
                {profile.isAdd ? 'Add Profile' : profile.name}
              </p>
            </div>
          ))}
        </div>

        {/* Manage Profiles Button */}
        <button className="mt-12 px-6 py-2 border border-gray-500 text-gray-400 hover:text-white hover:border-white transition-colors">
          Manage Profiles
        </button>
      </div>
    </div>
  );
};

export default ProfileSelector;
