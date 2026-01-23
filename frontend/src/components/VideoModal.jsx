import React, { useEffect, useState, useRef } from 'react';
import { X, Play, Plus, ThumbsUp, Volume2, VolumeX, Volume1, Check, ExternalLink, Loader2, Tv, Star, Users, TrendingUp } from 'lucide-react';
import { tmdbService } from '../services/tmdb';
import { GENRES } from '../data/mock';

const VideoModal = ({ content, onClose, autoPlay = true }) => {
  const [details, setDetails] = useState(null);
  const [trailerKey, setTrailerKey] = useState(null);
  const [volume, setVolume] = useState(50);
  const [isMuted, setIsMuted] = useState(false);
  const [isInList, setIsInList] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [similarContent, setSimilarContent] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [watchProviders, setWatchProviders] = useState(null);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const [useYouTubeSearch, setUseYouTubeSearch] = useState(false);
  const playerRef = useRef(null);
  const iframeRef = useRef(null);

  const title = content.title || content.name || content.original_title || content.original_name;
  const type = content.media_type === 'tv' || content.first_air_date ? 'tv' : 'movie';

  // Load YouTube IFrame API
  useEffect(() => {
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
    }
  }, []);

  useEffect(() => {
    const fetchDetails = async () => {
      setLoading(true);
      try {
        const data = type === 'tv'
          ? await tmdbService.getTVDetails(content.id)
          : await tmdbService.getMovieDetails(content.id);
        
        setDetails(data);
        setSimilarContent(data.similar?.results?.slice(0, 12) || []);

        // Find trailer - try all video types
        const videos = data.videos?.results || [];
        const trailer = videos.find(v => v.type === 'Trailer' && v.site === 'YouTube')
          || videos.find(v => v.type === 'Teaser' && v.site === 'YouTube')
          || videos.find(v => v.type === 'Clip' && v.site === 'YouTube')
          || videos.find(v => v.type === 'Featurette' && v.site === 'YouTube')
          || videos.find(v => v.site === 'YouTube');
        
        if (trailer) {
          setTrailerKey(trailer.key);
          if (autoPlay) {
            setIsPlaying(true);
          }
        } else {
          setUseYouTubeSearch(true);
          if (autoPlay) {
            setIsPlaying(true);
          }
        }

        // Fetch watch providers
        const providers = await tmdbService.getWatchProviders(content.id, type);
        setWatchProviders(providers);
      } catch (error) {
        console.error('Error fetching details:', error);
        setUseYouTubeSearch(true);
        if (autoPlay) {
          setIsPlaying(true);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = 'auto'; };
  }, [content, autoPlay, type]);

  // Handle volume change
  const handleVolumeChange = (newVolume) => {
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  const getVolumeIcon = () => {
    if (isMuted || volume === 0) return <VolumeX className="w-5 h-5 text-white" />;
    if (volume < 50) return <Volume1 className="w-5 h-5 text-white" />;
    return <Volume2 className="w-5 h-5 text-white" />;
  };

  // Get rating color based on score
  const getRatingColor = (rating) => {
    if (rating >= 8) return 'text-green-400';
    if (rating >= 6) return 'text-yellow-400';
    if (rating >= 4) return 'text-orange-400';
    return 'text-red-400';
  };

  // Get recommendation text based on rating
  const getRecommendation = (rating) => {
    if (rating >= 8) return { text: 'Muy Recomendada', color: 'bg-green-500/20 text-green-400' };
    if (rating >= 7) return { text: 'Recomendada', color: 'bg-green-500/20 text-green-400' };
    if (rating >= 6) return { text: 'Buena', color: 'bg-yellow-500/20 text-yellow-400' };
    if (rating >= 5) return { text: 'Regular', color: 'bg-orange-500/20 text-orange-400' };
    return { text: 'No Recomendada', color: 'bg-red-500/20 text-red-400' };
  };

  // Format vote count
  const formatVotes = (count) => {
    if (!count) return '0';
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  const backdropUrl = tmdbService.getImageUrl(content.backdrop_path, 'original');
  const posterUrl = tmdbService.getImageUrl(content.poster_path, 'w500');
  const rating = details?.vote_average || content.vote_average || 0;
  const voteCount = details?.vote_count || content.vote_count || 0;
  const popularity = details?.popularity || content.popularity || 0;
  const year = (content.release_date || content.first_air_date || '').split('-')[0];
  const runtime = details?.runtime || details?.episode_run_time?.[0];
  const genres = details?.genres?.map(g => g.name) || content.genre_ids?.map(id => GENRES[id]).filter(Boolean);
  const recommendation = getRecommendation(rating);

  // YouTube search query for embedding
  const youtubeSearchQuery = encodeURIComponent(`${title} ${year} official trailer`);
  
  // Get watch providers
  const getProviders = () => {
    if (!watchProviders) return null;
    return watchProviders.US || watchProviders.GB || watchProviders.CA || watchProviders.MX || Object.values(watchProviders)[0];
  };

  const providers = getProviders();

  // Render video player
  const renderVideoPlayer = () => {
    if (trailerKey) {
      return (
        <iframe
          ref={iframeRef}
          src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&mute=${isMuted ? 1 : 0}&controls=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1`}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          title={title}
        />
      );
    } else if (useYouTubeSearch) {
      return (
        <iframe
          src={`https://www.youtube.com/embed?listType=search&list=${youtubeSearchQuery}`}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          title={`${title} trailer search`}
        />
      );
    }
    return null;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/90 py-4 md:py-8" onClick={onClose}>
      <div 
        className="relative w-full max-w-5xl bg-[#181818] rounded-lg shadow-2xl my-4 md:my-8 mx-2 md:mx-4 overflow-hidden animate-scaleIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-50 w-8 h-8 md:w-9 md:h-9 rounded-full bg-[#181818] flex items-center justify-center hover:bg-gray-700 transition-colors"
        >
          <X className="w-5 h-5 text-white" />
        </button>

        {/* Video/Image Section */}
        <div className="relative aspect-video bg-black">
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center bg-black">
              <Loader2 className="w-12 h-12 text-[#E50914] animate-spin" />
            </div>
          ) : isPlaying ? (
            renderVideoPlayer()
          ) : (
            <div className="relative w-full h-full">
              <img 
                src={backdropUrl || posterUrl} 
                alt={title} 
                className="w-full h-full object-cover" 
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50">
                <button
                  onClick={() => setIsPlaying(true)}
                  className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-white/90 hover:bg-white flex items-center justify-center transition-all hover:scale-110 mb-4"
                >
                  <Play className="w-8 h-8 md:w-10 md:h-10 text-black fill-black ml-1" />
                </button>
                <p className="text-white text-sm">Ver trailer</p>
              </div>
            </div>
          )}
          
          {/* Volume Control */}
          {isPlaying && (
            <div 
              className="absolute bottom-4 left-4 flex items-center gap-2"
              onMouseEnter={() => setShowVolumeSlider(true)}
              onMouseLeave={() => setShowVolumeSlider(false)}
            >
              <button 
                onClick={toggleMute}
                className="w-10 h-10 rounded-full border-2 border-white/70 flex items-center justify-center hover:border-white transition-colors bg-black/60"
              >
                {getVolumeIcon()}
              </button>
              
              <div className={`flex items-center gap-2 bg-black/80 rounded-full px-3 py-2 transition-all duration-300 ${showVolumeSlider ? 'opacity-100 w-36' : 'opacity-0 w-0 overflow-hidden'}`}>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(parseInt(e.target.value))}
                  className="w-full h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-[#E50914]"
                  style={{
                    background: `linear-gradient(to right, #E50914 0%, #E50914 ${isMuted ? 0 : volume}%, #4B5563 ${isMuted ? 0 : volume}%, #4B5563 100%)`
                  }}
                />
                <span className="text-white text-xs w-8 text-right">{isMuted ? 0 : volume}%</span>
              </div>
            </div>
          )}
        </div>

        {/* Title and Actions */}
        <div className="p-4 md:p-6 pb-0">
          <h1 className="text-xl md:text-3xl font-bold text-white mb-4">{title}</h1>
          
          <div className="flex flex-wrap items-center gap-2 md:gap-3 mb-4">
            {!isPlaying && (
              <button 
                onClick={() => setIsPlaying(true)}
                className="flex items-center gap-2 px-4 md:px-6 py-2 bg-white text-black font-semibold rounded hover:bg-white/80 transition-colors text-sm md:text-base"
              >
                <Play className="w-5 h-5 fill-black" />
                Ver Trailer
              </button>
            )}
            
            <button 
              onClick={() => setIsInList(!isInList)}
              className="w-9 h-9 md:w-10 md:h-10 rounded-full border-2 border-gray-400 flex items-center justify-center hover:border-white transition-colors bg-black/30"
            >
              {isInList ? <Check className="w-5 h-5 text-white" /> : <Plus className="w-5 h-5 text-white" />}
            </button>
            
            <button 
              onClick={() => setIsLiked(!isLiked)}
              className={`w-9 h-9 md:w-10 md:h-10 rounded-full border-2 flex items-center justify-center transition-colors bg-black/30 ${isLiked ? 'border-white' : 'border-gray-400 hover:border-white'}`}
            >
              <ThumbsUp className={`w-5 h-5 ${isLiked ? 'fill-white text-white' : 'text-white'}`} />
            </button>
          </div>
        </div>

        {/* Rating & Info Section - NEW DESIGN */}
        <div className="px-4 md:px-6 pb-4">
          <div className="bg-[#222] rounded-lg p-4">
            {/* Recommendation Badge */}
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <span className={`px-3 py-1 rounded-full text-sm font-semibold ${recommendation.color}`}>
                {recommendation.text}
              </span>
              {year && <span className="text-gray-400 text-sm">{year}</span>}
              <span className="border border-gray-500 px-2 py-0.5 text-xs text-gray-400 rounded">16+</span>
              {runtime && <span className="text-gray-400 text-sm">{runtime} min</span>}
              <span className="border border-gray-500 px-2 py-0.5 text-xs text-gray-400 rounded">HD</span>
            </div>

            {/* Rating Stats */}
            <div className="grid grid-cols-3 gap-4 mb-4">
              {/* User Rating */}
              <div className="bg-[#2a2a2a] rounded-lg p-3 text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                  <span className={`text-2xl font-bold ${getRatingColor(rating)}`}>
                    {rating.toFixed(1)}
                  </span>
                  <span className="text-gray-500 text-sm">/10</span>
                </div>
                <p className="text-gray-400 text-xs">Rating de usuarios</p>
              </div>

              {/* Vote Count */}
              <div className="bg-[#2a2a2a] rounded-lg p-3 text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Users className="w-5 h-5 text-blue-400" />
                  <span className="text-2xl font-bold text-white">
                    {formatVotes(voteCount)}
                  </span>
                </div>
                <p className="text-gray-400 text-xs">Personas la vieron</p>
              </div>

              {/* Popularity */}
              <div className="bg-[#2a2a2a] rounded-lg p-3 text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <TrendingUp className="w-5 h-5 text-green-400" />
                  <span className="text-2xl font-bold text-white">
                    #{Math.round(popularity / 100) || 1}
                  </span>
                </div>
                <p className="text-gray-400 text-xs">Popularidad</p>
              </div>
            </div>

            {/* Genres */}
            {genres && genres.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {genres.map((genre) => (
                  <span 
                    key={genre} 
                    className="px-3 py-1 bg-[#E50914]/20 text-[#E50914] rounded-full text-xs font-medium"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            )}

            {/* Description */}
            <p className="text-gray-300 text-sm leading-relaxed">
              {details?.overview || content.overview || 'No hay descripción disponible.'}
            </p>

            {/* Cast */}
            {details?.credits?.cast && details.credits.cast.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-700">
                <span className="text-gray-500 text-sm">Reparto: </span>
                <span className="text-gray-300 text-sm">
                  {details.credits.cast.slice(0, 5).map(c => c.name).join(', ')}
                </span>
              </div>
            )}

            {/* Tagline */}
            {details?.tagline && (
              <p className="mt-3 text-gray-400 italic text-sm">"{details.tagline}"</p>
            )}
          </div>
        </div>

        {/* Where to Watch Section */}
        {providers && (providers.flatrate || providers.rent || providers.buy) && (
          <div className="px-4 md:px-6 pb-4">
            <div className="bg-[#222] rounded-lg p-4">
              <div className="flex items-center gap-2 mb-4">
                <Tv className="w-5 h-5 text-[#E50914]" />
                <h3 className="text-lg font-semibold text-white">Dónde Ver</h3>
              </div>
              
              {/* Streaming */}
              {providers.flatrate && providers.flatrate.length > 0 && (
                <div className="mb-4">
                  <p className="text-gray-400 text-xs uppercase mb-2">Streaming</p>
                  <div className="flex flex-wrap gap-2">
                    {providers.flatrate.map((provider) => (
                      <a
                        key={provider.provider_id}
                        href={providers.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 bg-[#333] hover:bg-[#444] px-3 py-2 rounded-lg transition-colors"
                      >
                        <img 
                          src={`https://image.tmdb.org/t/p/w45${provider.logo_path}`} 
                          alt={provider.provider_name}
                          className="w-6 h-6 rounded"
                        />
                        <span className="text-white text-sm">{provider.provider_name}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Rent */}
              {providers.rent && providers.rent.length > 0 && (
                <div className="mb-4">
                  <p className="text-gray-400 text-xs uppercase mb-2">Rentar</p>
                  <div className="flex flex-wrap gap-2">
                    {providers.rent.slice(0, 5).map((provider) => (
                      <a
                        key={provider.provider_id}
                        href={providers.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 bg-[#333] hover:bg-[#444] px-3 py-2 rounded-lg transition-colors"
                      >
                        <img 
                          src={`https://image.tmdb.org/t/p/w45${provider.logo_path}`} 
                          alt={provider.provider_name}
                          className="w-6 h-6 rounded"
                        />
                        <span className="text-white text-sm">{provider.provider_name}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Buy */}
              {providers.buy && providers.buy.length > 0 && (
                <div>
                  <p className="text-gray-400 text-xs uppercase mb-2">Comprar</p>
                  <div className="flex flex-wrap gap-2">
                    {providers.buy.slice(0, 5).map((provider) => (
                      <a
                        key={provider.provider_id}
                        href={providers.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 bg-[#333] hover:bg-[#444] px-3 py-2 rounded-lg transition-colors"
                      >
                        <img 
                          src={`https://image.tmdb.org/t/p/w45${provider.logo_path}`} 
                          alt={provider.provider_name}
                          className="w-6 h-6 rounded"
                        />
                        <span className="text-white text-sm">{provider.provider_name}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Similar Content */}
        {similarContent.length > 0 && (
          <div className="px-4 md:px-6 pb-6 md:pb-8">
            <h3 className="text-lg md:text-xl font-semibold text-white mb-4">Más Como Esta</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
              {similarContent.slice(0, 8).map((item) => (
                <div key={item.id} className="relative group cursor-pointer">
                  <div className="aspect-video rounded overflow-hidden">
                    <img
                      src={tmdbService.getImageUrl(item.backdrop_path || item.poster_path, 'w500')}
                      alt={item.title || item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <Play className="w-8 h-8 md:w-10 md:h-10 text-white" />
                  </div>
                  <p className="text-xs md:text-sm text-gray-300 mt-2 line-clamp-1">{item.title || item.name}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VideoModal;
