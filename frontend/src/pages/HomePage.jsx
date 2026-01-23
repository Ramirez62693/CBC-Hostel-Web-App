import React, { useState, useEffect, useCallback } from 'react';
import { tmdbService } from '../services/tmdb';
import Navbar from '../components/Navbar';
import HeroBanner from '../components/HeroBanner';
import ContentRow from '../components/ContentRow';
import TopTenRow from '../components/TopTenRow';
import Footer from '../components/Footer';
import VideoModal from '../components/VideoModal';

const REFRESH_INTERVAL = 5 * 60 * 1000; // 5 minutes

const HomePage = () => {
  const [selectedContent, setSelectedContent] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Auto-refresh every 5 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      setRefreshKey(prev => prev + 1);
    }, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, []);

  const handleItemClick = useCallback((item) => {
    setSelectedContent(item);
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectedContent(null);
  }, []);

  return (
    <div className="min-h-screen bg-[#141414]">
      <Navbar onItemClick={handleItemClick} />
      
      <HeroBanner 
        key={`hero-${refreshKey}`}
        onPlayClick={handleItemClick}
        onInfoClick={handleItemClick}
      />

      <div className="relative -mt-32 z-10">
        <ContentRow
          key={`trending-${refreshKey}`}
          title="Trending Now"
          fetchData={tmdbService.getTrending}
          onCardClick={handleItemClick}
          onPlayClick={handleItemClick}
        />

        <TopTenRow
          key={`top10-movies-${refreshKey}`}
          title="in Movies Today"
          fetchData={tmdbService.getPopular}
          onCardClick={handleItemClick}
          onPlayClick={handleItemClick}
        />

        <ContentRow
          key={`originals-${refreshKey}`}
          title="Netflix Originals"
          fetchData={tmdbService.getNetflixOriginals}
          isLargeRow={true}
          onCardClick={handleItemClick}
          onPlayClick={handleItemClick}
        />

        <ContentRow
          key={`popular-${refreshKey}`}
          title="Popular on Netflix"
          fetchData={tmdbService.getPopular}
          onCardClick={handleItemClick}
          onPlayClick={handleItemClick}
        />

        <TopTenRow
          key={`top10-tv-${refreshKey}`}
          title="in TV Shows Today"
          fetchData={tmdbService.getTVPopular}
          onCardClick={handleItemClick}
          onPlayClick={handleItemClick}
        />

        <ContentRow
          key={`action-${refreshKey}`}
          title="Action Movies"
          fetchData={tmdbService.getActionMovies}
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

export default HomePage;
