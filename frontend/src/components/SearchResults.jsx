import React, { useState, useEffect } from 'react';
import { Play, Plus, ThumbsUp, ChevronDown, X } from 'lucide-react';
import { tmdbService } from '../services/tmdb';
import { GENRES } from '../data/mock';

const SearchResults = ({ query, onClose, onItemClick, onPlayClick }) => {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const search = async () => {
      setLoading(true);
      try {
        const data = await tmdbService.search(query);
        setResults(data.filter(item => item.media_type !== 'person'));
      } catch (error) {
        console.error('Search error:', error);
      }
      setLoading(false);
    };

    if (query) search();
  }, [query]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#141414] pt-24 px-4 md:px-12">
        <div className="animate-pulse grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="aspect-[2/3] bg-gray-800 rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#141414] pt-24 px-4 md:px-12">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-xl md:text-2xl text-white">
          Search results for: <span className="font-semibold">"{query}"</span>
        </h1>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Results Grid */}
      {results.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {results.map((item) => {
            const imageUrl = tmdbService.getImageUrl(item.poster_path, 'w500');
            const title = item.title || item.name;
            const rating = Math.round((item.vote_average || 0) * 10);
            const year = (item.release_date || item.first_air_date || '').split('-')[0];
            const genres = item.genre_ids?.slice(0, 2).map(id => GENRES[id]).filter(Boolean);

            return (
              <div
                key={item.id}
                className="group cursor-pointer"
                onClick={() => onItemClick && onItemClick(item)}
              >
                <div className="relative aspect-[2/3] rounded overflow-hidden mb-2">
                  <img
                    src={imageUrl}
                    alt={title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-colors flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); onPlayClick && onPlayClick(item); }}
                        className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:bg-white/80 transition-colors"
                      >
                        <Play className="w-5 h-5 fill-black text-black" />
                      </button>
                      <button className="w-10 h-10 rounded-full border-2 border-white flex items-center justify-center hover:bg-white/20 transition-colors">
                        <Plus className="w-5 h-5 text-white" />
                      </button>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-1">
                  <h3 className="text-sm text-white font-medium line-clamp-1 group-hover:text-gray-300">
                    {title}
                  </h3>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-green-500">{rating}%</span>
                    {year && <span className="text-gray-500">{year}</span>}
                  </div>
                  {genres && (
                    <p className="text-xs text-gray-500 line-clamp-1">
                      {genres.join(' • ')}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-20">
          <p className="text-gray-400 text-lg">No results found for "{query}"</p>
          <p className="text-gray-500 mt-2">Try different keywords or check your spelling</p>
        </div>
      )}
    </div>
  );
};

export default SearchResults;
