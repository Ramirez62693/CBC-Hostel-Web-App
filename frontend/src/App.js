import React, { useState, useCallback } from 'react';
import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from './components/Navbar';
import HeroBanner from './components/HeroBanner';
import ContentRow from './components/ContentRow';
import TopTenRow from './components/TopTenRow';
import VideoModal from './components/VideoModal';
import Footer from './components/Footer';
import SearchResults from './components/SearchResults';
import ProfileSelector from './components/ProfileSelector';
import { tmdbService } from './services/tmdb';

const HomePage = ({ onSearch, onItemClick, onPlayClick }) => {
  return (
    <div className="min-h-screen bg-[#141414]">
      {/* Hero Banner */}
      <HeroBanner 
        onPlayClick={onPlayClick}
        onInfoClick={onItemClick}
      />

      {/* Content Rows */}
      <div className="relative -mt-32 z-10">
        <ContentRow
          title="Trending Now"
          fetchData={tmdbService.getTrending}
          onCardClick={onItemClick}
          onPlayClick={onPlayClick}
        />

        <TopTenRow
          title="in Movies Today"
          fetchData={tmdbService.getPopular}
          onCardClick={onItemClick}
          onPlayClick={onPlayClick}
        />

        <ContentRow
          title="Netflix Originals"
          fetchData={tmdbService.getNetflixOriginals}
          isLargeRow={true}
          onCardClick={onItemClick}
          onPlayClick={onPlayClick}
        />

        <ContentRow
          title="Popular on Netflix"
          fetchData={tmdbService.getPopular}
          onCardClick={onItemClick}
          onPlayClick={onPlayClick}
        />

        <TopTenRow
          title="in TV Shows Today"
          fetchData={tmdbService.getTVPopular}
          onCardClick={onItemClick}
          onPlayClick={onPlayClick}
        />

        <ContentRow
          title="Action Movies"
          fetchData={tmdbService.getActionMovies}
          onCardClick={onItemClick}
          onPlayClick={onPlayClick}
        />

        <ContentRow
          title="Comedy Movies"
          fetchData={tmdbService.getComedyMovies}
          onCardClick={onItemClick}
          onPlayClick={onPlayClick}
        />

        <ContentRow
          title="Top Rated"
          fetchData={tmdbService.getTopRated}
          onCardClick={onItemClick}
          onPlayClick={onPlayClick}
        />

        <ContentRow
          title="Horror Movies"
          fetchData={tmdbService.getHorrorMovies}
          onCardClick={onItemClick}
          onPlayClick={onPlayClick}
        />

        <ContentRow
          title="Romance Movies"
          fetchData={tmdbService.getRomanceMovies}
          onCardClick={onItemClick}
          onPlayClick={onPlayClick}
        />

        <ContentRow
          title="Documentaries"
          fetchData={tmdbService.getDocumentaries}
          onCardClick={onItemClick}
          onPlayClick={onPlayClick}
        />

        <ContentRow
          title="Coming Soon"
          fetchData={tmdbService.getUpcoming}
          onCardClick={onItemClick}
          onPlayClick={onPlayClick}
        />

        <ContentRow
          title="Now Playing in Theaters"
          fetchData={tmdbService.getNowPlaying}
          onCardClick={onItemClick}
          onPlayClick={onPlayClick}
        />
      </div>

      <Footer />
    </div>
  );
};

function App() {
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedContent, setSelectedContent] = useState(null);
  const [playContent, setPlayContent] = useState(null);

  const handleSearch = useCallback((query) => {
    setSearchQuery(query);
  }, []);

  const handleItemClick = useCallback((item) => {
    setSelectedContent(item);
  }, []);

  const handlePlayClick = useCallback((item) => {
    setPlayContent(item);
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectedContent(null);
    setPlayContent(null);
  }, []);

  const handleCloseSearch = useCallback(() => {
    setSearchQuery('');
  }, []);

  // Show Profile Selector if no profile selected
  if (!selectedProfile) {
    return <ProfileSelector onSelectProfile={setSelectedProfile} />;
  }

  return (
    <div className="App bg-[#141414] text-white">
      <BrowserRouter>
        <Navbar 
          onSearch={handleSearch}
          onProfileClick={() => setSelectedProfile(null)}
        />

        {/* Search Results Overlay */}
        {searchQuery && (
          <SearchResults
            query={searchQuery}
            onClose={handleCloseSearch}
            onItemClick={handleItemClick}
            onPlayClick={handlePlayClick}
          />
        )}

        {/* Video/Info Modal */}
        {(selectedContent || playContent) && (
          <VideoModal
            content={selectedContent || playContent}
            onClose={handleCloseModal}
            autoPlay={!!playContent}
          />
        )}

        {/* Main Routes */}
        {!searchQuery && (
          <Routes>
            <Route
              path="/"
              element={
                <HomePage
                  onSearch={handleSearch}
                  onItemClick={handleItemClick}
                  onPlayClick={handlePlayClick}
                />
              }
            />
            <Route
              path="/tv-shows"
              element={
                <HomePage
                  onSearch={handleSearch}
                  onItemClick={handleItemClick}
                  onPlayClick={handlePlayClick}
                />
              }
            />
            <Route
              path="/movies"
              element={
                <HomePage
                  onSearch={handleSearch}
                  onItemClick={handleItemClick}
                  onPlayClick={handlePlayClick}
                />
              }
            />
            <Route
              path="/new-popular"
              element={
                <HomePage
                  onSearch={handleSearch}
                  onItemClick={handleItemClick}
                  onPlayClick={handlePlayClick}
                />
              }
            />
            <Route
              path="/my-list"
              element={
                <HomePage
                  onSearch={handleSearch}
                  onItemClick={handleItemClick}
                  onPlayClick={handlePlayClick}
                />
              }
            />
            <Route
              path="/browse"
              element={
                <HomePage
                  onSearch={handleSearch}
                  onItemClick={handleItemClick}
                  onPlayClick={handlePlayClick}
                />
              }
            />
          </Routes>
        )}
      </BrowserRouter>
    </div>
  );
}

export default App;
