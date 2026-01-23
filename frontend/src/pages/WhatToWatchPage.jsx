import React, { useState, useEffect } from 'react';
import { Play, Info, Star, TrendingUp, Award, Tv, Film } from 'lucide-react';
import { tmdbService } from '../services/tmdb';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import VideoModal from '../components/VideoModal';

const WhatToWatchPage = () => {
  const [topMovies, setTopMovies] = useState([]);
  const [topTV, setTopTV] = useState([]);
  const [trendingMovies, setTrendingMovies] = useState([]);
  const [trendingTV, setTrendingTV] = useState([]);
  const [selectedContent, setSelectedContent] = useState(null);
  const [activeTab, setActiveTab] = useState('top-movies');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [topMoviesData, topTVData, trendingMoviesData, trendingTVData] = await Promise.all([
          tmdbService.getTopRatedMovies(),
          tmdbService.getTopRatedTV(),
          tmdbService.getTrendingMovies(),
          tmdbService.getTrendingTV(),
        ]);
        setTopMovies(topMoviesData);
        setTopTV(topTVData);
        setTrendingMovies(trendingMoviesData);
        setTrendingTV(trendingTVData);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const getCurrentList = () => {
    switch (activeTab) {
      case 'top-movies': return topMovies;
      case 'top-tv': return topTV;
      case 'trending-movies': return trendingMovies;
      case 'trending-tv': return trendingTV;
      default: return topMovies;
    }
  };

  const getTabTitle = () => {
    switch (activeTab) {
      case 'top-movies': return 'Top Rated Movies';
      case 'top-tv': return 'Top Rated TV Shows';
      case 'trending-movies': return 'Trending Movies This Week';
      case 'trending-tv': return 'Trending TV Shows This Week';
      default: return 'Top Movies';
    }
  };

  const handleItemClick = (item) => {
    // Add media_type if not present
    const itemWithType = {
      ...item,
      media_type: activeTab.includes('tv') ? 'tv' : 'movie'
    };
    setSelectedContent(itemWithType);
  };

  return (
    <div className="min-h-screen bg-[#141414]">
      <Navbar />
      
      {/* Hero Section */}
      <div className="relative pt-20 pb-8 px-4 md:px-12 bg-gradient-to-b from-[#1a1a1a] to-[#141414]">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <Award className="w-8 h-8 text-[#E50914]" />
            <h1 className="text-3xl md:text-5xl font-bold text-white">What to Watch</h1>
          </div>
          <p className="text-gray-400 text-lg max-w-2xl">
            Discover the best movies and TV shows. See where to stream, rent, or buy them legally.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="sticky top-16 z-40 bg-[#141414] border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 md:px-12">
          <div className="flex gap-2 overflow-x-auto py-4 scrollbar-hide">
            <button
              onClick={() => setActiveTab('top-movies')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap transition-colors ${
                activeTab === 'top-movies' 
                  ? 'bg-white text-black' 
                  : 'bg-[#333] text-white hover:bg-[#444]'
              }`}
            >
              <Award className="w-4 h-4" />
              Top Movies
            </button>
            <button
              onClick={() => setActiveTab('top-tv')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap transition-colors ${
                activeTab === 'top-tv' 
                  ? 'bg-white text-black' 
                  : 'bg-[#333] text-white hover:bg-[#444]'
              }`}
            >
              <Tv className="w-4 h-4" />
              Top TV Shows
            </button>
            <button
              onClick={() => setActiveTab('trending-movies')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap transition-colors ${
                activeTab === 'trending-movies' 
                  ? 'bg-white text-black' 
                  : 'bg-[#333] text-white hover:bg-[#444]'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              Trending Movies
            </button>
            <button
              onClick={() => setActiveTab('trending-tv')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap transition-colors ${
                activeTab === 'trending-tv' 
                  ? 'bg-white text-black' 
                  : 'bg-[#333] text-white hover:bg-[#444]'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              Trending TV
            </button>
          </div>
        </div>
      </div>

      {/* Content Grid */}
      <div className="max-w-7xl mx-auto px-4 md:px-12 py-8">
        <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
          {activeTab.includes('top') ? <Star className="w-6 h-6 text-yellow-500" /> : <TrendingUp className="w-6 h-6 text-[#E50914]" />}
          {getTabTitle()}
        </h2>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(9)].map((_, i) => (
              <div key={i} className="animate-pulse bg-[#222] rounded-lg h-48"></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {getCurrentList().map((item, index) => {
              const title = item.title || item.name;
              const year = (item.release_date || item.first_air_date || '').split('-')[0];
              const rating = item.vote_average?.toFixed(1);
              const posterUrl = tmdbService.getImageUrl(item.poster_path, 'w500');
              const backdropUrl = tmdbService.getImageUrl(item.backdrop_path, 'w780');

              return (
                <div 
                  key={item.id}
                  onClick={() => handleItemClick(item)}
                  className="group bg-[#181818] rounded-lg overflow-hidden cursor-pointer hover:scale-105 transition-transform duration-300 hover:shadow-2xl hover:shadow-black/50"
                >
                  {/* Backdrop Image */}
                  <div className="relative aspect-video">
                    <img 
                      src={backdropUrl || posterUrl} 
                      alt={title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-transparent to-transparent" />
                    
                    {/* Rank Badge */}
                    <div className="absolute top-3 left-3 w-8 h-8 bg-[#E50914] rounded-full flex items-center justify-center font-bold text-white">
                      {index + 1}
                    </div>

                    {/* Rating Badge */}
                    <div className="absolute top-3 right-3 flex items-center gap-1 bg-black/70 px-2 py-1 rounded">
                      <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                      <span className="text-white text-sm font-semibold">{rating}</span>
                    </div>

                    {/* Play Button Overlay */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center">
                        <Play className="w-7 h-7 text-black fill-black ml-1" />
                      </div>
                    </div>
                  </div>

                  {/* Info */}
                  <div className="p-4">
                    <h3 className="text-white font-semibold text-lg mb-1 line-clamp-1">{title}</h3>
                    <div className="flex items-center gap-3 text-sm text-gray-400 mb-3">
                      {year && <span>{year}</span>}
                      <span className="flex items-center gap-1">
                        {activeTab.includes('tv') ? <Tv className="w-4 h-4" /> : <Film className="w-4 h-4" />}
                        {activeTab.includes('tv') ? 'TV Series' : 'Movie'}
                      </span>
                    </div>
                    <p className="text-gray-400 text-sm line-clamp-2">{item.overview}</p>
                    
                    {/* Action Buttons */}
                    <div className="flex gap-2 mt-4">
                      <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-white text-black font-semibold rounded hover:bg-white/80 transition-colors text-sm">
                        <Play className="w-4 h-4 fill-black" />
                        Watch
                      </button>
                      <button className="flex items-center justify-center px-4 py-2 bg-[#333] text-white rounded hover:bg-[#444] transition-colors text-sm">
                        <Info className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Footer />

      {/* Video Modal */}
      {selectedContent && (
        <VideoModal
          content={selectedContent}
          onClose={() => setSelectedContent(null)}
          autoPlay={true}
        />
      )}
    </div>
  );
};

export default WhatToWatchPage;
