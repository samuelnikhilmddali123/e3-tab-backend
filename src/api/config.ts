/**
 * Central API Configuration
 *
 * Uses VITE_API_URL if provided, otherwise defaults to the production Vercel backend.
 */

const envApiUrl = import.meta.env.VITE_API_URL;

// Default production server endpoint
const PRODUCTION_BACKEND = 'https://e3-tab-backend.vercel.app';

export const API_URL = envApiUrl || PRODUCTION_BACKEND;

export const IMAGE_URL = '/images';

export default API_URL;
