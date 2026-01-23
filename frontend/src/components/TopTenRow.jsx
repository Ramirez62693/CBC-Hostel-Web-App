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

  const imageUrl = tmdbService.getImageUrl(item.poster_path, 'w500');
  const title = item.title || item.name;
  const rating = Math.round((item.vote_average || 0) * 10);
  const year = (item.release_date || item.first_air_date || '').split('-')[0];
  const genres = item.genre_ids?.slice(0, 2).map(id => GENRES[id]).filter(Boolean);

  return (
    <div
      className={`relative flex-shrink-0 transition-all duration-300 cursor-pointer w-[200px] md:w-[260px] ${
        isHovered ? 'z-30 scale-110' : 'z-10'
      }`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ transformOrigin: rank === 1 ? 'left center' : 'center center' }}
    >
      <div className="flex items-end">
        {/* Rank Number */}
        <div className="relative flex-shrink-0 w-[80px] md:w-[100px] -mr-4">
          <span
            className="text-[120px] md:text-[160px] font-black leading-none"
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
        <div className="relative aspect-[2/3] w-[120px] md:w-[160px] rounded overflow-hidden">
          <img
            src={imageUrl}
            alt={title}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </div>
      </div>

      {/* Hover Card */}
      {isHovered && (
        <div className="absolute top-full left-0 right-0 bg-[#181818] rounded-b-md shadow-2xl p-3 -mt-1 animate-fadeIn z-40" style={{ marginLeft: '60px' }}>
          {/* Action Buttons */}
          <div className="flex items-center gap-2 mb-2">
            <button
              onClick={(e) => { e.stopPropagation(); onPlayClick && onPlayClick(item); }}
              className="w-8 h-8 rounded-full bg-white flex items-center justify-center hover:bg-white/80 transition-colors"
            >
              <Play className="w-4 h-4 fill-black text-black" />
            </button>
            <button className="w-8 h-8 rounded-full border-2 border-gray-400 flex items-center justify-center hover:border-white transition-colors">
              <Plus className="w-4 h-4 text-white" />
            </button>
            <button className="w-8 h-8 rounded-full border-2 border-gray-400 flex items-center justify-center hover:border-white transition-colors">
              <ThumbsUp className="w-4 h-4 text-white" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onCardClick && onCardClick(item); }}
              className="w-8 h-8 rounded-full border-2 border-gray-400 flex items-center justify-center hover:border-white transition-colors ml-auto"
            >
              <ChevronDown className="w-4 h-4 text-white" />
            </button>
          </div>

          {/* Info */}
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-green-500 font-semibold">{rating}% Match</span>
              <span className="border border-gray-500 px-1 text-gray-400">16+</span>
              {year && <span className="text-gray-400">{year}</span>}
            </div>
            {genres && genres.length > 0 && (
              <div className="flex items-center gap-1 text-xs text-white">
                {genres.map((genre, i) => (
                  <span key={genre}>
                    {genre}{i < genres.length - 1 && <span className="mx-1 text-gray-500">•</span>}
                  </span>
                ))}
              </div>
            )}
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
    <div className="relative py-4 md:py-6 group/row">
      {/* Title */}
      <h2 className="text-lg md:text-xl font-semibold text-white mb-2 px-4 md:px-12 flex items-center gap-2 group">
        <span className="flex items-center gap-2">
          <span className="text-[#E50914] font-bold">TOP</span>
          <span className="text-[#E50914] font-bold">10</span>
        </span>
        <span>{title}</span>
        <span className="text-[#54b9c5] text-sm opacity-0 group-hover:opacity-100 transition-opacity flex items-center">
          Explore All <ChevronRight className="w-4 h-4" />
        </span>
      </h2>

      {/* Slider Container */}
      <div className="relative">
        {/* Left Arrow */}
        {showLeftArrow && (
          <button
            onClick={() => handleScroll('left')}
            className="absolute left-0 top-0 bottom-0 z-20 w-12 md:w-16 bg-black/50 flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-opacity hover:bg-black/70"
          >
            <ChevronLeft className="w-8 h-8 text-white" />
          </button>
        )}

        {/* Content */}
        <div
          ref={rowRef}
          onScroll={handleScrollEvent}
          className="flex gap-2 overflow-x-scroll scrollbar-hide px-4 md:px-12 pb-24"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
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
            style={{ bottom: '96px' }}
          >
            <ChevronRight className="w-8 h-8 text-white" />
          </button>
        )}
      </div>
    </div>
  );
};

export default TopTenRow;
