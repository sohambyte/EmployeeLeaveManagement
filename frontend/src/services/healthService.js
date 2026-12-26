import api from '../api';

export const HEALTH_POLL_INTERVAL_MS = 30000;

/**
 * Checks backend health via Spring Boot Actuator's GET /actuator/health endpoint.
 * Reuses the existing Axios instance and never throws or exposes technical error details.
 *
 * @param {Object} [options]
 * @param {AbortSignal} [options.signal] - Optional abort signal for request cancellation.
 * @returns {Promise<{ connected: boolean | null, status: 'UP' | 'DOWN' | 'ABORTED' }>}
 */
export const checkBackendHealth = async ({ signal } = {}) => {
  try {
    const response = await api.get('/actuator/health', {
      signal,
      timeout: 10000
    });

    const isUp =
      response?.status >= 200 &&
      response?.status < 300 &&
      response?.data?.status === 'UP';

    return {
      connected: isUp,
      status: isUp ? 'UP' : 'DOWN'
    };
  } catch (error) {
    if (
      error?.code === 'ERR_CANCELED' ||
      error?.name === 'CanceledError' ||
      error?.name === 'AbortError'
    ) {
      return {
        connected: null,
        status: 'ABORTED'
      };
    }

    // Handle HTTP errors (500, 503, etc.), timeouts, and network failures gracefully
    return {
      connected: false,
      status: 'DOWN'
    };
  }
};
