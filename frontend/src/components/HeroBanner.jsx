import React, { useState, useEffect } from 'react';
import { Play, Info, VolumeX, Volume2 } from 'lucide-react';
import { tmdbService } from '../services/tmdb';
import { GENRES } from '../data/mock';

const HeroBanner = ({ onPlayClick, onInfoClick }) => {
  const [featuredContent, setFeaturedContent] = useState(null);
  const [isMuted, setIsMuted] = useState(true);
  const [showVideo, setShowVideo] = useState(false);
  const [trailerKey, setTrailerKey] = useState(null);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const trending = await tmdbService.getTrending();
        if (trending.length > 0) {
          const randomIndex = Math.floor(Math.random() * Math.min(5, trending.length));
          const featured = trending[randomIndex];
          setFeaturedContent(featured);

          // Fetch trailer
          const type = featured.media_type || 'movie';
          const videos = await tmdbService.getVideos(featured.id, type);
          const trailer = videos.find(v => v.type === 'Trailer' && v.site === 'YouTube')
            || videos.find(v => v.type === 'Teaser' && v.site === 'YouTube');
          if (trailer) {
            setTrailerKey(trailer.key);
            // Don't auto-play video in hero - let user click play
          }
        }
      } catch (error) {
        console.error('Error fetching featured content:', error);
      }
    };
    fetchFeatured();
  }, []);

  if (!featuredContent) {
    return (
      <div className="relative h-[80vh] md:h-[95vh] bg-[#141414] flex items-center justify-center">
        <div className="animate-pulse w-full h-full bg-gray-800"></div>
      </div>
    );
  }

  const title = featuredContent.title || featuredContent.name || featuredContent.original_title;
  const description = featuredContent.overview;
  const backdropUrl = tmdbService.getImageUrl(featuredContent.backdrop_path, 'original');
  const genres = featuredContent.genre_ids?.map(id => GENRES[id]).filter(Boolean).slice(0, 3);

  return (
    <div className="relative h-[80vh] md:h-[95vh] overflow-hidden">
      {/* Background Image/Video */}
      <div className="absolute inset-0">
        {showVideo && trailerKey ? (
          <iframe
            src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&mute=${isMuted ? 1 : 0}&controls=0&loop=1&playlist=${trailerKey}&showinfo=0&rel=0&modestbranding=1&playsinline=1`}
            className="w-full h-full object-cover scale-125"
            style={{ pointerEvents: 'none' }}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title="Trailer"
          />
        ) : (
          <img
            src={backdropUrl}
            alt={title}
            className="w-full h-full object-cover"
          />
        )}
        {/* Gradient Overlays */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-transparent to-transparent" />
      </div>

      {/* Content */}
      <div className="relative z-10 h-full flex flex-col justify-center px-4 md:px-12 pt-20">
        <div className="max-w-2xl space-y-4">
          {/* Netflix Series Badge */}
          {featuredContent.media_type === 'tv' && (
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[#E50914] font-bold text-lg tracking-widest">N</span>
              <span className="text-gray-300 text-sm tracking-widest uppercase">S E R I E S</span>
            </div>
          )}

          {/* Title */}
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white drop-shadow-lg">
            {title}
          </h1>

          {/* Genres */}
          {genres && genres.length > 0 && (
            <div className="flex items-center gap-2 text-sm text-gray-300">
              {genres.map((genre, index) => (
                <span key={genre}>
                  {genre}
                  {index < genres.length - 1 && <span className="mx-2">•</span>}
                </span>
              ))}
            </div>
          )}

          {/* Description */}
          <p className="text-sm md:text-lg text-gray-200 line-clamp-3 max-w-xl drop-shadow">
            {description}
          </p>

          {/* Buttons */}
          <div className="flex items-center gap-3 pt-4">
            <button
              onClick={() => onPlayClick && onPlayClick(featuredContent)}
              className="flex items-center gap-2 px-6 md:px-8 py-2 md:py-3 bg-white text-black font-semibold rounded hover:bg-white/80 transition-all duration-300 text-sm md:text-lg"
            >
              <Play className="w-5 h-5 md:w-7 md:h-7 fill-black" />
              Play
            </button>
            <button
              onClick={() => onInfoClick && onInfoClick(featuredContent)}
              className="flex items-center gap-2 px-6 md:px-8 py-2 md:py-3 bg-gray-500/70 text-white font-semibold rounded hover:bg-gray-500/50 transition-all duration-300 text-sm md:text-lg"
            >
              <Info className="w-5 h-5 md:w-6 md:h-6" />
              More Info
            </button>
          </div>
        </div>
      </div>

      {/* Mute Button & Age Rating */}
      <div className="absolute bottom-32 md:bottom-40 right-4 md:right-12 flex items-center gap-4 z-20">
        {trailerKey && (
          <button
            onClick={() => {
              if (!showVideo) {
                setShowVideo(true);
                setIsMuted(false);
              } else {
                setIsMuted(!isMuted);
              }
            }}
            className="w-10 h-10 rounded-full border border-white/50 flex items-center justify-center hover:border-white transition-colors bg-black/30"
          >
            {isMuted || !showVideo ? (
              <VolumeX className="w-5 h-5 text-white" />
            ) : (
              <Volume2 className="w-5 h-5 text-white" />
            )}
          </button>
        )}
        <div className="flex items-center bg-gray-800/80 border-l-4 border-white/50 px-4 py-1">
          <span className="text-white text-sm">16+</span>
        </div>
      </div>
    </div>
  );
};

export default HeroBanner;
