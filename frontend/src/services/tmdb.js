import { TMDB_API_KEY, TMDB_BASE_URL, TMDB_IMAGE_BASE, TMDB_ENDPOINTS } from '../data/mock';

const API_KEY = TMDB_API_KEY;
const BACKUP_KEY = '3cb41ecea3bf606c56552db3d17adefd';

let currentKey = API_KEY;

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

export const tmdbService = {
  getImageUrl: (path, size = 'original') => {
    if (!path) return 'https://via.placeholder.com/500x750/141414/E50914?text=No+Image';
    return `${TMDB_IMAGE_BASE}/${size}${path}`;
  },

  getTrending: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}${TMDB_ENDPOINTS.trending}?api_key=${currentKey}`);
    return data.results || [];
  },

  getNetflixOriginals: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}${TMDB_ENDPOINTS.netflixOriginals}&api_key=${currentKey}`);
    return data.results || [];
  },

  getTopRated: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}${TMDB_ENDPOINTS.topRated}?api_key=${currentKey}`);
    return data.results || [];
  },

  getActionMovies: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}${TMDB_ENDPOINTS.actionMovies}&api_key=${currentKey}`);
    return data.results || [];
  },

  getComedyMovies: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}${TMDB_ENDPOINTS.comedyMovies}&api_key=${currentKey}`);
    return data.results || [];
  },

  getHorrorMovies: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}${TMDB_ENDPOINTS.horrorMovies}&api_key=${currentKey}`);
    return data.results || [];
  },

  getRomanceMovies: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}${TMDB_ENDPOINTS.romanceMovies}&api_key=${currentKey}`);
    return data.results || [];
  },

  getDocumentaries: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}${TMDB_ENDPOINTS.documentaries}&api_key=${currentKey}`);
    return data.results || [];
  },

  getPopular: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}${TMDB_ENDPOINTS.popular}?api_key=${currentKey}`);
    return data.results || [];
  },

  getUpcoming: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}${TMDB_ENDPOINTS.upcoming}?api_key=${currentKey}`);
    return data.results || [];
  },

  getNowPlaying: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}${TMDB_ENDPOINTS.nowPlaying}?api_key=${currentKey}`);
    return data.results || [];
  },

  getTVPopular: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}${TMDB_ENDPOINTS.tvPopular}?api_key=${currentKey}`);
    return data.results || [];
  },

  getTVTopRated: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}${TMDB_ENDPOINTS.tvTopRated}?api_key=${currentKey}`);
    return data.results || [];
  },

  getMovieDetails: async (id) => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/movie/${id}?api_key=${currentKey}&append_to_response=videos,credits,similar`);
    return data;
  },

  getTVDetails: async (id) => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/tv/${id}?api_key=${currentKey}&append_to_response=videos,credits,similar`);
    return data;
  },

  getVideos: async (id, type = 'movie') => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/${type}/${id}/videos?api_key=${currentKey}`);
    return data.results || [];
  },

  search: async (query) => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/search/multi?api_key=${currentKey}&query=${encodeURIComponent(query)}`);
    return data.results || [];
  },

  getGenreMovies: async (genreId) => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/discover/movie?api_key=${currentKey}&with_genres=${genreId}`);
    return data.results || [];
  },

  getWatchProviders: async (id, type = 'movie') => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/${type}/${id}/watch/providers?api_key=${currentKey}`);
    return data.results || {};
  },

  getTopRatedMovies: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/movie/top_rated?api_key=${currentKey}`);
    return data.results || [];
  },

  getTopRatedTV: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/tv/top_rated?api_key=${currentKey}`);
    return data.results || [];
  },

  getTrendingMovies: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/trending/movie/week?api_key=${currentKey}`);
    return data.results || [];
  },

  getTrendingTV: async () => {
    const data = await fetchWithRetry(`${TMDB_BASE_URL}/trending/tv/week?api_key=${currentKey}`);
    return data.results || [];
  },
};

export default tmdbService;
