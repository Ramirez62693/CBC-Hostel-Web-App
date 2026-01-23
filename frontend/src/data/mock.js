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

// Profile data
export const PROFILES = [
  { id: 1, name: 'User 1', avatar: 'https://occ-0-2851-2164.1.nflxso.net/dnm/api/v6/K6hjPJd6cR6FpVELC5Pd6ovHRSk/AAAABdpkabKqQAxyWzo6QW_ZnPz1IZLqlmNfK-t4L1VIeV1DY00JhLo_LMVFp936keDxj-V5UELAVJrU--iUUY2MaDxQSSO-0qw.png?r=e6e' },
  { id: 2, name: 'User 2', avatar: 'https://occ-0-2851-2164.1.nflxso.net/dnm/api/v6/K6hjPJd6cR6FpVELC5Pd6ovHRSk/AAAABfNXUMVXGhnCZwPI1SghnGpmUgqS_J-owMff-jig42xPF7vozQS1ge5xTgPTzH7ttfNYQXnsYs4vrMBaadh4E6Q4xzEj.png?r=1d4' },
  { id: 3, name: 'Children', avatar: 'https://occ-0-2851-2164.1.nflxso.net/dnm/api/v6/K6hjPJd6cR6FpVELC5Pd6ovHRSk/AAAABdi2UKoKZcXjGpVbKCTIcOJZ--VzH-u6wLR8UFfKL-1WYY0G5w0NNgqt8tNHqE-27_TuXsY1TIIm8FiwmEY4N5a8aB0K.png?r=bd7' },
  { id: 4, name: 'Add Profile', avatar: null, isAdd: true },
];

// Footer links
export const FOOTER_LINKS = [
  'Audio Description', 'Help Center', 'Gift Cards', 'Media Center',
  'Investor Relations', 'Jobs', 'Terms of Use', 'Privacy',
  'Legal Notices', 'Cookie Preferences', 'Corporate Information', 'Contact Us'
];
