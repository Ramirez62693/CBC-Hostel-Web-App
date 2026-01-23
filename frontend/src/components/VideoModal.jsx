import React, { useEffect, useState } from 'react';
import { X, Play, Plus, ThumbsUp, Volume2, VolumeX, Check } from 'lucide-react';
import { tmdbService } from '../services/tmdb';
import { GENRES } from '../data/mock';

const VideoModal = ({ content, onClose, autoPlay = true }) => {
  const [details, setDetails] = useState(null);
  const [trailerKey, setTrailerKey] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isInList, setIsInList] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [similarContent, setSimilarContent] = useState([]);
  const [isPlaying, setIsPlaying] = useState(autoPlay);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        const type = content.media_type === 'tv' || content.first_air_date ? 'tv' : 'movie';
        const data = type === 'tv'
          ? await tmdbService.getTVDetails(content.id)
          : await tmdbService.getMovieDetails(content.id);
        
        setDetails(data);
        setSimilarContent(data.similar?.results?.slice(0, 12) || []);

        // Find trailer
        const videos = data.videos?.results || [];
        const trailer = videos.find(v => v.type === 'Trailer' && v.site === 'YouTube')
          || videos.find(v => v.type === 'Teaser' && v.site === 'YouTube')
          || videos.find(v => v.site === 'YouTube');
        if (trailer) setTrailerKey(trailer.key);
      } catch (error) {
        console.error('Error fetching details:', error);
      }
    };

    fetchDetails();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = 'auto'; };
  }, [content]);

  const title = content.title || content.name;
  const backdropUrl = tmdbService.getImageUrl(content.backdrop_path, 'original');
  const rating = Math.round((content.vote_average || 0) * 10);
  const year = (content.release_date || content.first_air_date || '').split('-')[0];
  const runtime = details?.runtime || details?.episode_run_time?.[0];
  const genres = details?.genres?.map(g => g.name) || content.genre_ids?.map(id => GENRES[id]).filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/90 py-8" onClick={onClose}>
      <div 
        className="relative w-full max-w-5xl bg-[#181818] rounded-lg shadow-2xl my-8 mx-4 overflow-hidden animate-scaleIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-50 w-9 h-9 rounded-full bg-[#181818] flex items-center justify-center hover:bg-gray-700 transition-colors"
        >
          <X className="w-5 h-5 text-white" />
        </button>

        {/* Video/Image Section */}
        <div className="relative aspect-video bg-black">
          {trailerKey && isPlaying ? (
            <iframe
              src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&mute=${isMuted ? 1 : 0}&controls=1&rel=0&modestbranding=1&playsinline=1`}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              title={title}
            />
          ) : (
            <div className="relative w-full h-full">
              <img src={backdropUrl} alt={title} className="w-full h-full object-cover" />
              {/* Play Button Overlay */}
              <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                {trailerKey ? (
                  <button
                    onClick={() => setIsPlaying(true)}
                    className="w-20 h-20 rounded-full bg-white/90 hover:bg-white flex items-center justify-center transition-all hover:scale-110"
                  >
                    <Play className="w-10 h-10 text-black fill-black ml-1" />
                  </button>
                ) : (
                  <div className="text-center">
                    <p className="text-white text-lg">No trailer available</p>
                    <p className="text-gray-400 text-sm mt-2">Try searching on YouTube</p>
                  </div>
                )}
              </div>
            </div>
          )}
          
          {/* Gradient Overlay - only when not playing */}
          {!isPlaying && <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-transparent to-transparent pointer-events-none" />}
          
          {/* Bottom Content - only when playing */}
          {isPlaying && trailerKey && (
            <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-[#181818] to-transparent">
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setIsMuted(!isMuted)}
                  className="w-10 h-10 rounded-full border-2 border-white/70 flex items-center justify-center hover:border-white transition-colors bg-black/50"
                >
                  {isMuted ? <VolumeX className="w-5 h-5 text-white" /> : <Volume2 className="w-5 h-5 text-white" />}
                </button>
                <span className="text-white text-sm">
                  {isMuted ? 'Click to unmute' : 'Sound on'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Title and Actions */}
        <div className="p-6 pb-0">
          <h1 className="text-2xl md:text-3xl font-bold text-white mb-4">{title}</h1>
          
          <div className="flex items-center gap-3 mb-4">
            {trailerKey && (
              <button 
                onClick={() => setIsPlaying(true)}
                className="flex items-center gap-2 px-6 py-2 bg-white text-black font-semibold rounded hover:bg-white/80 transition-colors"
              >
                <Play className="w-5 h-5 fill-black" />
                Play Trailer
              </button>
            )}
            
            <button 
              onClick={() => setIsInList(!isInList)}
              className="w-10 h-10 rounded-full border-2 border-gray-400 flex items-center justify-center hover:border-white transition-colors bg-black/30"
            >
              {isInList ? <Check className="w-5 h-5 text-white" /> : <Plus className="w-5 h-5 text-white" />}
            </button>
            
            <button 
              onClick={() => setIsLiked(!isLiked)}
              className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-colors bg-black/30 ${isLiked ? 'border-white' : 'border-gray-400 hover:border-white'}`}
            >
              <ThumbsUp className={`w-5 h-5 ${isLiked ? 'fill-white text-white' : 'text-white'}`} />
            </button>
          </div>
        </div>

        {/* Info Section */}
        <div className="p-6 pt-2 grid md:grid-cols-3 gap-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-3 mb-4 text-sm flex-wrap">
              <span className="text-green-500 font-semibold">{rating}% Match</span>
              {year && <span className="text-gray-400">{year}</span>}
              <span className="border border-gray-500 px-1.5 py-0.5 text-xs text-gray-400">16+</span>
              {runtime && <span className="text-gray-400">{runtime}m</span>}
              <span className="border border-gray-500 px-1.5 py-0.5 text-xs text-gray-400">HD</span>
            </div>
            
            <p className="text-gray-300 text-sm leading-relaxed">
              {details?.overview || content.overview}
            </p>
          </div>
          
          <div className="space-y-3 text-sm">
            {details?.credits?.cast && (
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

        {/* Similar Content */}
        {similarContent.length > 0 && (
          <div className="px-6 pb-8">
            <h3 className="text-xl font-semibold text-white mb-4">More Like This</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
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
                    <Play className="w-10 h-10 text-white" />
                  </div>
                  <p className="text-sm text-gray-300 mt-2 line-clamp-1">{item.title || item.name}</p>
                  <p className="text-xs text-gray-500">{(item.release_date || item.first_air_date || '').split('-')[0]}</p>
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
