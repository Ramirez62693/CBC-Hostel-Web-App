import { TMDB_API_KEY, TMDB_BASE_URL, TMDB_IMAGE_BASE } from '../data/mock';

const API_KEY = TMDB_API_KEY;
const BACKUP_KEY = '3cb41ecea3bf606c56552db3d17adefd';

let currentKey = API_KEY;

// Minimum year for content (2005+)
const MIN_YEAR = 2005;
const MIN_DATE = `${MIN_YEAR}-01-01`;

const fetchWithRetry = async (url) => {
  try {
    const response = await fetch(url.replace(API_KEY, currentKey));
    if (response.status === 429) {
      currentKey = currentKey === API_KEY ? BACKUP_KEY : API_KEY;
      const retryResponse = await fetch(url.replace(API_KEY, currentKey));
      return retryResponse.json();
    }
    return response.json();
  } catch (error) {
    console.error('TMDB API Error:', error);
    throw error;
  }
};

// Filter results to only include content from 2005+
const filterByYear = (results) => {
  if (!results) return [];
  return results.filter(item => {
    const date = item.release_date || item.first_air_date;
    if (!date) return false;
    const year = parseInt(date.split('-')[0]);
    return year >= MIN_YEAR;
  });
};

export const tmdbService = {
  getImageUrl: (path, size = 'original') => {
    if (!path) return 'https://via.placeholder.com/500x750/141414/E50914?text=No+Image';
    return `${TMDB_IMAGE_BASE}/${size}${path}`;
  },

  getTrending: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/trending/all/week?api_key=${currentKey}`);
    return filterByYear(data.results || []);
  },

  getNetflixOriginals: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/discover/tv?with_networks=213&first_air_date.gte=${MIN_DATE}&sort_by=popularity.desc&api_key=${currentKey}`);
    return data.results || [];
  },

  getTopRated: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/movie/top_rated?api_key=${currentKey}`);
    return filterByYear(data.results || []);
  },

  getActionMovies: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/discover/movie?with_genres=28&primary_release_date.gte=${MIN_DATE}&sort_by=popularity.desc&api_key=${currentKey}`);
    return data.results || [];
  },

  getComedyMovies: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/discover/movie?with_genres=35&primary_release_date.gte=${MIN_DATE}&sort_by=popularity.desc&api_key=${currentKey}`);
    return data.results || [];
  },

  getHorrorMovies: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/discover/movie?with_genres=27&primary_release_date.gte=${MIN_DATE}&sort_by=popularity.desc&api_key=${currentKey}`);
    return data.results || [];
  },

  getRomanceMovies: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/discover/movie?with_genres=10749&primary_release_date.gte=${MIN_DATE}&sort_by=popularity.desc&api_key=${currentKey}`);
    return data.results || [];
  },

  getDocumentaries: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/discover/movie?with_genres=99&primary_release_date.gte=${MIN_DATE}&sort_by=popularity.desc&api_key=${currentKey}`);
    return data.results || [];
  },

  getPopular: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/discover/movie?sort_by=popularity.desc&primary_release_date.gte=${MIN_DATE}&vote_count.gte=100&api_key=${currentKey}`);
    return data.results || [];
  },

  getUpcoming: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/movie/upcoming?api_key=${currentKey}`);
    return data.results || [];
  },

  getNowPlaying: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/movie/now_playing?api_key=${currentKey}`);
    return data.results || [];
  },

  getTVPopular: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/discover/tv?sort_by=popularity.desc&first_air_date.gte=${MIN_DATE}&vote_count.gte=50&api_key=${currentKey}`);
    return data.results || [];
  },

  getTVTopRated: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/discover/tv?sort_by=vote_average.desc&first_air_date.gte=${MIN_DATE}&vote_count.gte=100&api_key=${currentKey}`);
    return data.results || [];
  },

  getMovieDetails: async (id) => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/movie/${id}?api_key=${currentKey}&append_to_response=videos,credits,similar`);
    // Filter similar movies by year
    if (data.similar && data.similar.results) {
      data.similar.results = filterByYear(data.similar.results);
    }
    return data;
  },

  getTVDetails: async (id) => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/tv/${id}?api_key=${currentKey}&append_to_response=videos,credits,similar`);
    // Filter similar shows by year
    if (data.similar && data.similar.results) {
      data.similar.results = filterByYear(data.similar.results);
    }
    return data;
  },

  getVideos: async (id, type = 'movie') => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/${type}/${id}/videos?api_key=${currentKey}`);
    return data.results || [];
  },

  search: async (query) => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/search/multi?api_key=${currentKey}&query=${encodeURIComponent(query)}`);
    // Filter search results by year (exclude old content)
    const filtered = (data.results || []).filter(item => {
      if (item.media_type === 'person') return false;
      const date = item.release_date || item.first_air_date;
      if (!date) return true; // Include if no date (might be upcoming)
      const year = parseInt(date.split('-')[0]);
      return year >= MIN_YEAR;
    });
    return filtered;
  },

  getGenreMovies: async (genreId) => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/discover/movie?api_key=${currentKey}&with_genres=${genreId}&primary_release_date.gte=${MIN_DATE}&sort_by=popularity.desc`);
    return data.results || [];
  },

  getWatchProviders: async (id, type = 'movie') => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/${type}/${id}/watch/providers?api_key=${currentKey}`);
    return data.results || {};
  },

  getTopRatedMovies: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/discover/movie?sort_by=vote_average.desc&primary_release_date.gte=${MIN_DATE}&vote_count.gte=500&api_key=${currentKey}`);
    return data.results || [];
  },

  getTopRatedTV: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/discover/tv?sort_by=vote_average.desc&first_air_date.gte=${MIN_DATE}&vote_count.gte=200&api_key=${currentKey}`);
    return data.results || [];
  },

  getTrendingMovies: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/trending/movie/week?api_key=${currentKey}`);
    return filterByYear(data.results || []);
  },

  getTrendingTV: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/trending/tv/week?api_key=${currentKey}`);
    return filterByYear(data.results || []);
  },

  // Mexican Telenovelas
  getMexicanTelenovelas: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/discover/tv?with_origin_country=MX&with_genres=10766&sort_by=popularity.desc&first_air_date.gte=${MIN_DATE}&api_key=${currentKey}`);
    return data.results || [];
  },

  // Popular Mexican TV Shows
  getMexicanTV: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/discover/tv?with_origin_country=MX&sort_by=popularity.desc&first_air_date.gte=${MIN_DATE}&vote_count.gte=10&api_key=${currentKey}`);
    return data.results || [];
  },

  // Spanish Language Content (Latin America)
  getLatinContent: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/discover/tv?with_original_language=es&sort_by=popularity.desc&first_air_date.gte=${MIN_DATE}&vote_count.gte=20&api_key=${currentKey}`);
    return data.results || [];
  },

  // Mexican Movies
  getMexicanMovies: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/discover/movie?with_origin_country=MX&sort_by=popularity.desc&primary_release_date.gte=${MIN_DATE}&vote_count.gte=10&api_key=${currentKey}`);
    return data.results || [];
  },
};

export default tmdbService;
