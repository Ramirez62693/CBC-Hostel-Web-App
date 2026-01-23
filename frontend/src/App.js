import React, { useState, useCallback } from 'react';
import "./App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Navbar from './components/Navbar';
import HeroBanner from './components/HeroBanner';
import ContentRow from './components/ContentRow';
import TopTenRow from './components/TopTenRow';
import VideoModal from './components/VideoModal';
import Footer from './components/Footer';
import SearchResults from './components/SearchResults';
import { tmdbService } from './services/tmdb';
import { AuthProvider, useAuth } from './context/AuthContext';
import AuthPage from './pages/AuthPage';
import AdminPanel from './pages/AdminPanel';
import WhatToWatchPage from './pages/WhatToWatchPage';
import { Loader2 } from 'lucide-react';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#141414] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#E50914] animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }

  return children;
};

// Admin Route Component
const AdminRoute = ({ children }) => {
  const { isAuthenticated, isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#141414] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#E50914] animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
};

const HomePage = ({ onItemClick, onPlayClick }) => {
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

const MainApp = () => {
  const { isAdmin, logout } = useAuth();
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

  return (
    <div className="bg-[#141414] text-white">
      <Navbar 
        onSearch={handleSearch}
        onItemClick={handleItemClick}
        isAdmin={isAdmin}
        onLogout={logout}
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

      {/* Main Content */}
      {!searchQuery && (
        <HomePage
          onItemClick={handleItemClick}
          onPlayClick={handlePlayClick}
        />
      )}
    </div>
  );
};

function App() {
  return (
    <div className="App">
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Auth Page */}
            <Route path="/auth" element={<AuthPage />} />
            
            {/* Admin Panel */}
            <Route 
              path="/admin" 
              element={
                <AdminRoute>
                  <AdminPanel />
                </AdminRoute>
              } 
            />
            
            {/* What to Watch Page */}
            <Route 
              path="/what-to-watch" 
              element={
                <ProtectedRoute>
                  <WhatToWatchPage />
                </ProtectedRoute>
              } 
            />
            
            {/* Protected Main App */}
            <Route 
              path="/*" 
              element={
                <ProtectedRoute>
                  <MainApp />
                </ProtectedRoute>
              } 
            />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </div>
  );
}

export default App;
