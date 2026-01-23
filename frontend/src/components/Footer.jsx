import React from 'react';
import { Facebook, Instagram, Twitter, Youtube } from 'lucide-react';
import { FOOTER_LINKS } from '../data/mock';

const Footer = () => {
  return (
    <footer className="bg-[#141414] text-gray-500 px-4 md:px-12 py-12 mt-12">
      <div className="max-w-6xl mx-auto">
        {/* Social Icons */}
        <div className="flex items-center gap-6 mb-6">
          <a href="#" className="hover:text-white transition-colors">
            <Facebook className="w-6 h-6" />
          </a>
          <a href="#" className="hover:text-white transition-colors">
            <Instagram className="w-6 h-6" />
          </a>
          <a href="#" className="hover:text-white transition-colors">
            <Twitter className="w-6 h-6" />
          </a>
          <a href="#" className="hover:text-white transition-colors">
            <Youtube className="w-6 h-6" />
          </a>
        </div>

        {/* Links Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {FOOTER_LINKS.map((link) => (
            <a
              key={link}
              href="#"
              className="text-xs hover:underline transition-all"
            >
              {link}
            </a>
          ))}
        </div>

        {/* Service Code Button */}
        <button className="border border-gray-500 px-2 py-1 text-xs hover:text-white transition-colors mb-6">
          Service Code
        </button>

        {/* Copyright */}
        <p className="text-xs">
          © 1997-2025 Netflix Clone, Inc.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
