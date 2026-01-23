// Mock data fallback - will be replaced with TMDB API data

export const TMDB_API_KEY = 'c8dea14dc917687ac631a52620e4f7ad';
export const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
export const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

// TMDB API endpoints
export const TMDB_ENDPOINTS = {
  trending: '/trending/all/week',
  netflixOriginals: '/discover/tv?with_networks=213',
  topRated: '/movie/top_rated',
  actionMovies: '/discover/movie?with_genres=28',
  comedyMovies: '/discover/movie?with_genres=35',
  horrorMovies: '/discover/movie?with_genres=27',
  romanceMovies: '/discover/movie?with_genres=10749',
  documentaries: '/discover/movie?with_genres=99',
  popular: '/movie/popular',
  upcoming: '/movie/upcoming',
  nowPlaying: '/movie/now_playing',
  tvPopular: '/tv/popular',
  tvTopRated: '/tv/top_rated',
};

// Genres mapping
export const GENRES = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
};

// Navigation items
export const NAV_ITEMS = [
  { id: 1, label: 'Home', path: '/' },
  { id: 2, label: 'TV Shows', path: '/tv-shows' },
  { id: 3, label: 'Movies', path: '/movies' },
  { id: 4, label: 'New & Popular', path: '/new-popular' },
  { id: 5, label: 'My List', path: '/my-list' },
  { id: 6, label: 'Browse by Languages', path: '/browse' },
];

// Profile data - using simple colored avatars
export const PROFILES = [
  { id: 1, name: 'User 1', avatar: 'https://upload.wikimedia.org/wikipedia/commons/0/0b/Netflix-avatar.png', color: '#E50914' },
  { id: 2, name: 'User 2', avatar: 'https://i.pravatar.cc/300?img=33', color: '#1E90FF' },
  { id: 3, name: 'Kids', avatar: 'https://i.pravatar.cc/300?img=69', color: '#FFD700' },
  { id: 4, name: 'Add Profile', avatar: null, isAdd: true },
];

// Footer links
export const FOOTER_LINKS = [
  'Audio Description', 'Help Center', 'Gift Cards', 'Media Center',
  'Investor Relations', 'Jobs', 'Terms of Use', 'Privacy',
  'Legal Notices', 'Cookie Preferences', 'Corporate Information', 'Contact Us'
];
