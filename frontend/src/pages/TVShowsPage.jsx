import React, { useState, useEffect, useCallback } from 'react';
import { Tv, Star } from 'lucide-react';
import { tmdbService } from '../services/tmdb';
import Navbar from '../components/Navbar';
import ContentRow from '../components/ContentRow';
import TopTenRow from '../components/TopTenRow';
import Footer from '../components/Footer';
import VideoModal from '../components/VideoModal';

const REFRESH_INTERVAL = 5 * 60 * 1000; // 5 minutes

const TVShowsPage = () => {
  const [selectedContent, setSelectedContent] = useState(null);
  const [featuredShow, setFeaturedShow] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Fetch featured TV show
  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const shows = await tmdbService.getTVPopular();
        if (shows.length > 0) {
          const randomIndex = Math.floor(Math.random() * Math.min(5, shows.length));
          setFeaturedShow({ ...shows[randomIndex], media_type: 'tv' });
        }
      } catch (error) {
        console.error('Error fetching featured show:', error);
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
    setSelectedContent({ ...item, media_type: 'tv' });
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectedContent(null);
  }, []);

  const backdropUrl = featuredShow ? tmdbService.getImageUrl(featuredShow.backdrop_path, 'original') : '';

  return (
    <div className="min-h-screen bg-[#141414]">
      <Navbar onItemClick={handleItemClick} />
      
      {/* TV Shows Hero */}
      <div className="relative h-[70vh] md:h-[80vh] overflow-hidden">
        {featuredShow && (
          <>
            <div className="absolute inset-0">
              <img src={backdropUrl} alt={featuredShow.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-transparent to-transparent" />
            </div>
            
            <div className="relative z-10 h-full flex flex-col justify-center px-4 md:px-12 pt-20">
              <div className="max-w-2xl space-y-4">
                <div className="flex items-center gap-2">
                  <Tv className="w-6 h-6 text-[#E50914]" />
                  <span className="text-[#E50914] font-semibold">TV SHOWS</span>
                </div>
                
                <h1 className="text-4xl md:text-6xl font-bold text-white">{featuredShow.name}</h1>
                
                <div className="flex items-center gap-3 text-sm">
                  <span className="flex items-center gap-1 text-yellow-500">
                    <Star className="w-4 h-4 fill-yellow-500" />
                    {featuredShow.vote_average?.toFixed(1)}
                  </span>
                  <span className="text-gray-300">{featuredShow.first_air_date?.split('-')[0]}</span>
                </div>
                
                <p className="text-gray-200 line-clamp-3">{featuredShow.overview}</p>
                
                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => handleItemClick(featuredShow)}
                    className="px-8 py-3 bg-white text-black font-semibold rounded hover:bg-white/80 transition-colors"
                  >
                    ▶ Play
                  </button>
                  <button
                    onClick={() => handleItemClick(featuredShow)}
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
          key={`top-tv-${refreshKey}`}
          title="in TV Shows Today"
          fetchData={tmdbService.getTVPopular}
          onCardClick={handleItemClick}
          onPlayClick={handleItemClick}
        />

        <ContentRow
          key={`popular-tv-${refreshKey}`}
          title="Popular TV Shows"
          fetchData={tmdbService.getTVPopular}
          onCardClick={handleItemClick}
          onPlayClick={handleItemClick}
        />

        <ContentRow
          key={`top-rated-tv-${refreshKey}`}
          title="Top Rated TV Shows"
          fetchData={tmdbService.getTVTopRated}
          onCardClick={handleItemClick}
          onPlayClick={handleItemClick}
        />

        <ContentRow
          key={`netflix-tv-${refreshKey}`}
          title="Netflix Original Series"
          fetchData={tmdbService.getNetflixOriginals}
          isLargeRow={true}
          onCardClick={handleItemClick}
          onPlayClick={handleItemClick}
        />

        <ContentRow
          key={`trending-tv-${refreshKey}`}
          title="Trending TV This Week"
          fetchData={tmdbService.getTrendingTV}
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

export default TVShowsPage;
