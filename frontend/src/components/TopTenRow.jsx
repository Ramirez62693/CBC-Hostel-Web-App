import React, { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Play, Plus, ThumbsUp, ChevronDown } from 'lucide-react';
import { tmdbService } from '../services/tmdb';
import { GENRES } from '../data/mock';

const TopTenCard = ({ item, rank, onCardClick, onPlayClick }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [hoverTimeout, setHoverTimeout] = useState(null);

  const handleMouseEnter = () => {
    const timeout = setTimeout(() => setIsHovered(true), 300);
    setHoverTimeout(timeout);
  };

  const handleMouseLeave = () => {
    if (hoverTimeout) clearTimeout(hoverTimeout);
    setIsHovered(false);
  };

  const handleClick = () => {
    if (onCardClick) {
      onCardClick(item);
    }
  };

  const handlePlayClick = (e) => {
    e.stopPropagation();
    if (onPlayClick) {
      onPlayClick(item);
    }
  };

  const imageUrl = tmdbService.getImageUrl(item.poster_path, 'w500');
  const title = item.title || item.name;
  const rating = Math.round((item.vote_average || 0) * 10);
  const year = (item.release_date || item.first_air_date || '').split('-')[0];
  const genres = item.genre_ids?.slice(0, 2).map(id => GENRES[id]).filter(Boolean);

  return (
    <div
      className={`relative flex-shrink-0 transition-all duration-300 cursor-pointer w-[180px] md:w-[220px] ${
        isHovered ? 'z-50' : 'z-10'
      }`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      style={{ transformOrigin: rank === 1 ? 'left center' : 'center center' }}
    >
      <div className="flex items-end">
        {/* Rank Number */}
        <div className="relative flex-shrink-0 w-[60px] md:w-[80px] -mr-2">
          <span
            className="text-[100px] md:text-[140px] font-black leading-none"
            style={{
              color: 'transparent',
              WebkitTextStroke: '4px #595959',
              textShadow: 'none'
            }}
          >
            {rank}
          </span>
        </div>

        {/* Poster */}
        <div className="relative aspect-[2/3] w-[100px] md:w-[140px] rounded overflow-hidden">
          <img
            src={imageUrl}
            alt={title}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </div>
      </div>

      {/* Hover Card - Positioned ABOVE */}
      {isHovered && (
        <div 
          className="absolute bottom-full left-0 right-0 bg-[#181818] rounded-lg shadow-2xl p-4 mb-2 animate-fadeIn"
          style={{ 
            minWidth: '280px',
            marginLeft: '40px',
            zIndex: 100
          }}
        >
          {/* Preview Image */}
          <div className="relative aspect-video rounded-lg overflow-hidden mb-3">
            <img 
              src={tmdbService.getImageUrl(item.backdrop_path || item.poster_path, 'w500')}
              alt={title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#181818] to-transparent" />
            <h3 className="absolute bottom-2 left-3 text-white font-bold text-lg">{title}</h3>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 mb-3">
            <button
              onClick={handlePlayClick}
              className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:bg-white/80 transition-colors"
            >
              <Play className="w-5 h-5 fill-black text-black" />
            </button>
            <button className="w-10 h-10 rounded-full border-2 border-gray-400 flex items-center justify-center hover:border-white transition-colors">
              <Plus className="w-5 h-5 text-white" />
            </button>
            <button className="w-10 h-10 rounded-full border-2 border-gray-400 flex items-center justify-center hover:border-white transition-colors">
              <ThumbsUp className="w-5 h-5 text-white" />
            </button>
            <button
              onClick={handlePlayClick}
              className="w-10 h-10 rounded-full border-2 border-gray-400 flex items-center justify-center hover:border-white transition-colors ml-auto"
            >
              <ChevronDown className="w-5 h-5 text-white" />
            </button>
          </div>

          {/* Info */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-green-500 font-semibold">{rating}% Match</span>
              <span className="border border-gray-500 px-1.5 py-0.5 text-xs text-gray-400">16+</span>
              {year && <span className="text-gray-400">{year}</span>}
            </div>
            {genres && genres.length > 0 && (
              <div className="flex items-center gap-1 text-sm text-white">
                {genres.map((genre, i) => (
                  <span key={genre}>
                    {genre}{i < genres.length - 1 && <span className="mx-1 text-gray-500">•</span>}
                  </span>
                ))}
              </div>
            )}
            <p className="text-gray-400 text-xs line-clamp-2">{item.overview}</p>
          </div>
        </div>
      )}
    </div>
  );
};

const TopTenRow = ({ title, fetchData, onCardClick, onPlayClick }) => {
  const [items, setItems] = useState([]);
  const [scrollPosition, setScrollPosition] = useState(0);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(true);
  const rowRef = useRef(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await fetchData();
        setItems(data.slice(0, 10));
      } catch (error) {
        console.error(`Error loading ${title}:`, error);
      }
    };
    loadData();
  }, [fetchData, title]);

  const handleScroll = (direction) => {
    const container = rowRef.current;
    if (!container) return;

    const scrollAmount = container.clientWidth * 0.8;
    const newPosition = direction === 'left'
      ? scrollPosition - scrollAmount
      : scrollPosition + scrollAmount;

    container.scrollTo({ left: newPosition, behavior: 'smooth' });
    setScrollPosition(newPosition);
  };

  const handleScrollEvent = () => {
    const container = rowRef.current;
    if (!container) return;

    setShowLeftArrow(container.scrollLeft > 0);
    setShowRightArrow(container.scrollLeft < container.scrollWidth - container.clientWidth - 10);
    setScrollPosition(container.scrollLeft);
  };

  if (items.length === 0) return null;

  return (
    <div className="relative py-4 md:py-6 group/row" style={{ overflow: 'visible' }}>
      {/* Title */}
      <h2 className="text-lg md:text-xl font-semibold text-white mb-2 px-4 md:px-12 flex items-center gap-2 group">
        <span className="flex items-center gap-1">
          <span className="text-[#E50914] font-bold">TOP</span>
          <span className="text-[#E50914] font-bold">10</span>
        </span>
        <span>{title}</span>
        <span className="text-[#54b9c5] text-sm opacity-0 group-hover:opacity-100 transition-opacity flex items-center">
          Explore All <ChevronRight className="w-4 h-4" />
        </span>
      </h2>

      {/* Slider Container */}
      <div className="relative" style={{ overflow: 'visible' }}>
        {/* Left Arrow */}
        {showLeftArrow && (
          <button
            onClick={() => handleScroll('left')}
            className="absolute left-0 top-0 bottom-0 z-20 w-12 md:w-16 bg-black/50 flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-opacity hover:bg-black/70"
            style={{ height: '200px' }}
          >
            <ChevronLeft className="w-8 h-8 text-white" />
          </button>
        )}

        {/* Content */}
        <div
          ref={rowRef}
          onScroll={handleScrollEvent}
          className="flex gap-2 px-4 md:px-12 pt-4 pb-8"
          style={{ 
            overflowX: 'auto', 
            overflowY: 'visible',
            scrollbarWidth: 'none', 
            msOverflowStyle: 'none' 
          }}
        >
          {items.map((item, index) => (
            <TopTenCard
              key={item.id}
              item={item}
              rank={index + 1}
              onCardClick={onCardClick}
              onPlayClick={onPlayClick}
            />
          ))}
        </div>

        {/* Right Arrow */}
        {showRightArrow && (
          <button
            onClick={() => handleScroll('right')}
            className="absolute right-0 top-0 z-20 w-12 md:w-16 bg-black/50 flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-opacity hover:bg-black/70"
            style={{ height: '200px' }}
          >
            <ChevronRight className="w-8 h-8 text-white" />
          </button>
        )}
      </div>
    </div>
  );
};

export default TopTenRow;
