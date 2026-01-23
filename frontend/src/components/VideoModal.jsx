import React, { useEffect, useState, useRef } from 'react';
import { X, Play, Plus, ThumbsUp, Volume2, VolumeX, Volume1, Check, ExternalLink, Loader2, Tv } from 'lucide-react';
import { tmdbService } from '../services/tmdb';
import { GENRES } from '../data/mock';

const VideoModal = ({ content, onClose, autoPlay = true }) => {
  const [details, setDetails] = useState(null);
  const [trailerKey, setTrailerKey] = useState(null);
  const [volume, setVolume] = useState(50); // Default 50%
  const [isMuted, setIsMuted] = useState(false);
  const [isInList, setIsInList] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [similarContent, setSimilarContent] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [watchProviders, setWatchProviders] = useState(null);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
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

        // Find trailer
        const videos = data.videos?.results || [];
        const trailer = videos.find(v => v.type === 'Trailer' && v.site === 'YouTube')
          || videos.find(v => v.type === 'Teaser' && v.site === 'YouTube')
          || videos.find(v => v.type === 'Clip' && v.site === 'YouTube')
          || videos.find(v => v.site === 'YouTube');
        
        if (trailer) {
          setTrailerKey(trailer.key);
          if (autoPlay) {
            setIsPlaying(true);
          }
        }

        // Fetch watch providers
        const providers = await tmdbService.getWatchProviders(content.id, type);
        setWatchProviders(providers);
      } catch (error) {
        console.error('Error fetching details:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = 'auto'; };
  }, [content, autoPlay, type]);

  // Initialize YouTube player when playing
  useEffect(() => {
    if (isPlaying && trailerKey && window.YT && window.YT.Player) {
      // Small delay to ensure iframe is rendered
      const timer = setTimeout(() => {
        try {
          playerRef.current = new window.YT.Player(iframeRef.current, {
            events: {
              onReady: (event) => {
                event.target.setVolume(volume);
                if (isMuted) {
                  event.target.mute();
                }
              }
            }
          });
        } catch (e) {
          console.log('YouTube player init:', e);
        }
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [isPlaying, trailerKey, volume, isMuted]);

  // Handle volume change
  const handleVolumeChange = (newVolume) => {
    setVolume(newVolume);
    if (newVolume === 0) {
      setIsMuted(true);
    } else {
      setIsMuted(false);
    }
    
    // Try to update YouTube player volume
    try {
      if (playerRef.current && playerRef.current.setVolume) {
        playerRef.current.setVolume(newVolume);
        if (newVolume === 0) {
          playerRef.current.mute();
        } else {
          playerRef.current.unMute();
        }
      }
    } catch (e) {
      console.log('Volume control:', e);
    }
  };

  // Toggle mute
  const toggleMute = () => {
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    
    try {
      if (playerRef.current) {
        if (newMuted) {
          playerRef.current.mute();
        } else {
          playerRef.current.unMute();
          playerRef.current.setVolume(volume || 50);
        }
      }
    } catch (e) {
      console.log('Mute toggle:', e);
    }
  };

  const getVolumeIcon = () => {
    if (isMuted || volume === 0) return <VolumeX className="w-5 h-5 text-white" />;
    if (volume < 50) return <Volume1 className="w-5 h-5 text-white" />;
    return <Volume2 className="w-5 h-5 text-white" />;
  };

  const backdropUrl = tmdbService.getImageUrl(content.backdrop_path, 'original');
  const posterUrl = tmdbService.getImageUrl(content.poster_path, 'w500');
  const rating = Math.round((content.vote_average || 0) * 10);
  const year = (content.release_date || content.first_air_date || '').split('-')[0];
  const runtime = details?.runtime || details?.episode_run_time?.[0];
  const genres = details?.genres?.map(g => g.name) || content.genre_ids?.map(id => GENRES[id]).filter(Boolean);

  // YouTube search URL as fallback
  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(title + ' trailer')}`;

  // Get watch providers for US (or first available region)
  const getProviders = () => {
    if (!watchProviders) return null;
    return watchProviders.US || watchProviders.GB || watchProviders.CA || Object.values(watchProviders)[0];
  };

  const providers = getProviders();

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
          ) : trailerKey && isPlaying ? (
            <iframe
              ref={iframeRef}
              id={`youtube-player-${trailerKey}`}
              src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&mute=${isMuted ? 1 : 0}&controls=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1&origin=${window.location.origin}`}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              title={title}
            />
          ) : (
            <div className="relative w-full h-full">
              <img 
                src={backdropUrl || posterUrl} 
                alt={title} 
                className="w-full h-full object-cover" 
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50">
                {trailerKey ? (
                  <button
                    onClick={() => setIsPlaying(true)}
                    className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-white/90 hover:bg-white flex items-center justify-center transition-all hover:scale-110 mb-4"
                  >
                    <Play className="w-8 h-8 md:w-10 md:h-10 text-black fill-black ml-1" />
                  </button>
                ) : (
                  <div className="text-center px-4">
                    <p className="text-white text-lg md:text-xl mb-2">No trailer in database</p>
                    <a
                      href={youtubeSearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-6 py-3 bg-[#E50914] text-white rounded-lg hover:bg-[#F40612] transition-colors"
                    >
                      <Play className="w-5 h-5 fill-white" />
                      Watch on YouTube
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}
          
          {/* Volume Control - only when playing */}
          {isPlaying && trailerKey && (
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
              
              {/* Volume Slider */}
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
            {trailerKey && !isPlaying && (
              <button 
                onClick={() => setIsPlaying(true)}
                className="flex items-center gap-2 px-4 md:px-6 py-2 bg-white text-black font-semibold rounded hover:bg-white/80 transition-colors text-sm md:text-base"
              >
                <Play className="w-5 h-5 fill-black" />
                Play Trailer
              </button>
            )}
            
            {!trailerKey && (
              <a
                href={youtubeSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 md:px-6 py-2 bg-[#E50914] text-white font-semibold rounded hover:bg-[#F40612] transition-colors text-sm md:text-base"
              >
                <Play className="w-5 h-5 fill-white" />
                Find on YouTube
                <ExternalLink className="w-4 h-4" />
              </a>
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

        {/* Info Section */}
        <div className="p-4 md:p-6 pt-2 grid md:grid-cols-3 gap-6 md:gap-8">
          <div className="md:col-span-2">
            <div className="flex flex-wrap items-center gap-2 md:gap-3 mb-4 text-xs md:text-sm">
              <span className="text-green-500 font-semibold">{rating}% Match</span>
              {year && <span className="text-gray-400">{year}</span>}
              <span className="border border-gray-500 px-1.5 py-0.5 text-xs text-gray-400">16+</span>
              {runtime && <span className="text-gray-400">{runtime}m</span>}
              <span className="border border-gray-500 px-1.5 py-0.5 text-xs text-gray-400">HD</span>
            </div>
            
            <p className="text-gray-300 text-sm leading-relaxed">
              {details?.overview || content.overview || 'No description available.'}
            </p>
          </div>
          
          <div className="space-y-3 text-sm">
            {details?.credits?.cast && details.credits.cast.length > 0 && (
              <div>
                <span className="text-gray-500">Cast: </span>
                <span className="text-gray-300">
                  {details.credits.cast.slice(0, 4).map(c => c.name).join(', ')}
                </span>
              </div>
            )}
            {genres && genres.length > 0 && (
              <div>
                <span className="text-gray-500">Genres: </span>
                <span className="text-gray-300">{genres.join(', ')}</span>
              </div>
            )}
            {details?.tagline && (
              <div className="text-gray-300 italic">"{details.tagline}"</div>
            )}
          </div>
        </div>

        {/* Where to Watch Section */}
        {providers && (providers.flatrate || providers.rent || providers.buy) && (
          <div className="px-4 md:px-6 pb-4">
            <div className="bg-[#222] rounded-lg p-4">
              <div className="flex items-center gap-2 mb-4">
                <Tv className="w-5 h-5 text-[#E50914]" />
                <h3 className="text-lg font-semibold text-white">Where to Watch</h3>
              </div>
              
              {/* Streaming */}
              {providers.flatrate && providers.flatrate.length > 0 && (
                <div className="mb-4">
                  <p className="text-gray-400 text-xs uppercase mb-2">Stream</p>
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
                        <ExternalLink className="w-3 h-3 text-gray-400" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Rent */}
              {providers.rent && providers.rent.length > 0 && (
                <div className="mb-4">
                  <p className="text-gray-400 text-xs uppercase mb-2">Rent</p>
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
                        <ExternalLink className="w-3 h-3 text-gray-400" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Buy */}
              {providers.buy && providers.buy.length > 0 && (
                <div>
                  <p className="text-gray-400 text-xs uppercase mb-2">Buy</p>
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
                        <ExternalLink className="w-3 h-3 text-gray-400" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-gray-500 text-xs mt-3">
                Powered by JustWatch • Click to view on streaming service
              </p>
            </div>
          </div>
        )}

        {/* Similar Content */}
        {similarContent.length > 0 && (
          <div className="px-4 md:px-6 pb-6 md:pb-8">
            <h3 className="text-lg md:text-xl font-semibold text-white mb-4">More Like This</h3>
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
