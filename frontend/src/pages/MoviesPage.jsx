import React, { useState, useEffect, useCallback } from 'react';
import { Film, Star } from 'lucide-react';
import { tmdbService } from '../services/tmdb';
import Navbar from '../components/Navbar';
import ContentRow from '../components/ContentRow';
import TopTenRow from '../components/TopTenRow';
import Footer from '../components/Footer';
import VideoModal from '../components/VideoModal';

const REFRESH_INTERVAL = 5 * 60 * 1000; // 5 minutes

const MoviesPage = () => {
  const [selectedContent, setSelectedContent] = useState(null);
  const [featuredMovie, setFeaturedMovie] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Fetch featured movie
  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const movies = await tmdbService.getNowPlaying();
        if (movies.length > 0) {
          const randomIndex = Math.floor(Math.random() * Math.min(5, movies.length));
          setFeaturedMovie({ ...movies[randomIndex], media_type: 'movie' });
        }
      } catch (error) {
        console.error('Error fetching featured movie:', error);
      }
    };
    fetchFeatured();
  }, [refreshKey]);

  // Auto-refresh every 5 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      setRefreshKey(prev => prev + 1);
    }, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, []);

  const handleItemClick = useCallback((item) => {
    setSelectedContent({ ...item, media_type: 'movie' });
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectedContent(null);
  }, []);

  const backdropUrl = featuredMovie ? tmdbService.getImageUrl(featuredMovie.backdrop_path, 'original') : '';

  return (
    <div className="min-h-screen bg-[#141414]">
      <Navbar onItemClick={handleItemClick} />
      
      {/* Movies Hero */}
      <div className="relative h-[70vh] md:h-[80vh] overflow-hidden">
        {featuredMovie && (
          <>
            <div className="absolute inset-0">
              <img src={backdropUrl} alt={featuredMovie.title} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-transparent to-transparent" />
            </div>
            
            <div className="relative z-10 h-full flex flex-col justify-center px-4 md:px-12 pt-20">
              <div className="max-w-2xl space-y-4">
                <div className="flex items-center gap-2">
                  <Film className="w-6 h-6 text-[#E50914]" />
                  <span className="text-[#E50914] font-semibold">MOVIES</span>
                </div>
                
                <h1 className="text-4xl md:text-6xl font-bold text-white">{featuredMovie.title}</h1>
                
                <div className="flex items-center gap-3 text-sm">
                  <span className="flex items-center gap-1 text-yellow-500">
                    <Star className="w-4 h-4 fill-yellow-500" />
                    {featuredMovie.vote_average?.toFixed(1)}
                  </span>
                  <span className="text-gray-300">{featuredMovie.release_date?.split('-')[0]}</span>
                </div>
                
                <p className="text-gray-200 line-clamp-3">{featuredMovie.overview}</p>
                
                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => handleItemClick(featuredMovie)}
                    className="px-8 py-3 bg-white text-black font-semibold rounded hover:bg-white/80 transition-colors"
                  >
                    ▶ Play
                  </button>
                  <button
                    onClick={() => handleItemClick(featuredMovie)}
                    className="px-8 py-3 bg-gray-500/70 text-white font-semibold rounded hover:bg-gray-500/50 transition-colors"
                  >
                    ⓘ More Info
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="relative -mt-20 z-10">
        <TopTenRow
          key={`top-movies-${refreshKey}`}
          title="in Movies Today"
          fetchData={tmdbService.getPopular}
          onCardClick={handleItemClick}
          onPlayClick={handleItemClick}
        />

        <ContentRow
          key={`now-playing-${refreshKey}`}
          title="Now Playing in Theaters"
          fetchData={tmdbService.getNowPlaying}
          onCardClick={handleItemClick}
          onPlayClick={handleItemClick}
        />

        <ContentRow
          key={`popular-movies-${refreshKey}`}
          title="Popular Movies"
          fetchData={tmdbService.getPopular}
          onCardClick={handleItemClick}
          onPlayClick={handleItemClick}
        />

        <ContentRow
          key={`top-rated-movies-${refreshKey}`}
          title="Top Rated Movies"
          fetchData={tmdbService.getTopRated}
          onCardClick={handleItemClick}
          onPlayClick={handleItemClick}
        />

        <ContentRow
          key={`action-${refreshKey}`}
          title="Action & Adventure"
          fetchData={tmdbService.getActionMovies}
          onCardClick={handleItemClick}
          onPlayClick={handleItemClick}
        />

        <ContentRow
          key={`comedy-${refreshKey}`}
          title="Comedy Movies"
          fetchData={tmdbService.getComedyMovies}
          onCardClick={handleItemClick}
          onPlayClick={handleItemClick}
        />

        <ContentRow
          key={`horror-${refreshKey}`}
          title="Horror Movies"
          fetchData={tmdbService.getHorrorMovies}
          onCardClick={handleItemClick}
          onPlayClick={handleItemClick}
        />

        <ContentRow
          key={`romance-${refreshKey}`}
          title="Romance Movies"
          fetchData={tmdbService.getRomanceMovies}
          onCardClick={handleItemClick}
          onPlayClick={handleItemClick}
        />

        <ContentRow
          key={`upcoming-${refreshKey}`}
          title="Coming Soon"
          fetchData={tmdbService.getUpcoming}
          onCardClick={handleItemClick}
          onPlayClick={handleItemClick}
        />

        <ContentRow
          key={`docs-${refreshKey}`}
          title="Documentaries"
          fetchData={tmdbService.getDocumentaries}
          onCardClick={handleItemClick}
          onPlayClick={handleItemClick}
        />
      </div>

      <Footer />

      {selectedContent && (
        <VideoModal
          content={selectedContent}
          onClose={handleCloseModal}
          autoPlay={true}
        />
      )}
    </div>
  );
};

export default MoviesPage;
