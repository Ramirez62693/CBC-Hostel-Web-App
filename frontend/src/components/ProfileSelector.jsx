import React from 'react';
import { Pencil, Plus } from 'lucide-react';
import { PROFILES } from '../data/mock';

const ProfileSelector = ({ onSelectProfile, showManage = false }) => {
  return (
    <div className="min-h-screen bg-[#141414] flex flex-col items-center justify-center px-4">
      {/* Netflix Clone Logo */}
      <div className="absolute top-6 left-6">
        <div className="flex items-center gap-1">
          <span className="text-[#E50914] font-bold text-2xl md:text-3xl tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
            NETFLIX
          </span>
          <span className="text-white text-sm md:text-base font-light">clone</span>
        </div>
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
