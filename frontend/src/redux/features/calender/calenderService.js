import apiService from "../../../services/api";

const eventRequestCache = new Map();
const eventRequestInFlight = new Map();
const EVENT_CACHE_TTL_MS = 5_000;

const buildEventRequestKey = (params) =>
  JSON.stringify(
    Object.entries(params)
      .filter(([key, value]) => key !== "_forceRefresh" && value != null)
      .sort(([keyA], [keyB]) => keyA.localeCompare(keyB)),
  );

// ============================================
// CALENDAR EVENTS API SERVICE
// ============================================

const calendarService = {
  // ============================================
  // CALENDAR EVENTS
  // ============================================

  /**
   * Create a new calendar event
   * @param {Object} eventData - Event data
   * @returns {Promise} Response data
   */
  createEvent: async (eventData) => {
    return apiService.post("/calendar/events", eventData);
  },

  /**
   * Get all calendar events with filters
   * @param {Object} params - Query parameters
   * @returns {Promise} Response data
   */
  getAllEvents: async (params = {}) => {
    const forceRefresh = Boolean(params._forceRefresh);
    const requestParams = Object.fromEntries(
      Object.entries(params).filter(([key]) => key !== "_forceRefresh"),
    );
    const queryString = new URLSearchParams(
      Object.entries(requestParams).filter(([_, v]) => v != null),
    ).toString();
    const requestKey = buildEventRequestKey(requestParams);
    const now = Date.now();
    const cached = eventRequestCache.get(requestKey);

    if (!forceRefresh && cached && now - cached.createdAt < EVENT_CACHE_TTL_MS) {
      return cached.response;
    }

    if (!forceRefresh) {
      const inFlight = eventRequestInFlight.get(requestKey);
      if (inFlight) return inFlight;
    }

    const request = apiService
      .get(`/calendar/events?${queryString}`)
      .then((response) => {
        eventRequestCache.set(requestKey, {
          createdAt: Date.now(),
          response,
        });
        return response;
      })
      .finally(() => {
        eventRequestInFlight.delete(requestKey);
      });

    eventRequestInFlight.set(requestKey, request);
    return request;
  },

  /**
   * Get single event by ID
   * @param {string} eventId - Event ID
   * @returns {Promise} Response data
   */
  getEvent: async (eventId) => {
    return apiService.get(`/calendar/events/${eventId}`);
  },

  /**
   * Update calendar event
   * @param {string} eventId - Event ID
   * @param {Object} updateData - Update data
   * @returns {Promise} Response data
   */
  updateEvent: async (eventId, updateData) => {
    return apiService.patch(`/calendar/events/${eventId}`, updateData);
  },

  /**
   * Delete (soft delete) calendar event
   * @param {string} eventId - Event ID
   * @returns {Promise} Response data
   */
  deleteEvent: async (eventId) => {
    return apiService.delete(`/calendar/events/${eventId}`);
  },

  /**
   * Restore deleted event
   * @param {string} eventId - Event ID
   * @returns {Promise} Response data
   */
  restoreEvent: async (eventId) => {
    return apiService.patch(`/calendar/events/${eventId}/restore`);
  },

  /**
   * Update event status
   * @param {string} eventId - Event ID
   * @param {Object} statusData - Status update data
   * @returns {Promise} Response data
   */
  updateEventStatus: async (eventId, statusData) => {
    return apiService.patch(`/calendar/events/${eventId}/status`, statusData);
  },

  /**
   * Respond to event invitation
   * @param {string} eventId - Event ID
   * @param {Object} responseData - Response data
   * @returns {Promise} Response data
   */
  respondToInvitation: async (eventId, responseData) => {
    return apiService.patch(
      `/calendar/events/${eventId}/respond`,
      responseData,
    );
  },

  /**
   * Get my calendar events
   * @param {Object} params - Query parameters
   * @returns {Promise} Response data
   */
  getMyCalendar: async (params = {}) => {
    const queryString = new URLSearchParams(
      Object.entries(params).filter(([_, v]) => v != null),
    ).toString();
    return apiService.get(`/calendar/my-calendar?${queryString}`);
  },

  /**
   * Get upcoming events
   * @param {Object} params - Query parameters
   * @returns {Promise} Response data
   */
  getUpcomingEvents: async (params = {}) => {
    const queryString = new URLSearchParams(
      Object.entries(params).filter(([_, v]) => v != null),
    ).toString();
    return apiService.get(`/calendar/upcoming?${queryString}`);
  },

  /**
   * Get events by matter
   * @param {string} matterId - Matter ID
   * @returns {Promise} Response data
   */
  getEventsByMatter: async (matterId) => {
    return apiService.get(`/calendar/matter/${matterId}`);
  },

  /**
   * Get calendar statistics
   * @returns {Promise} Response data
   */
  getCalendarStats: async () => {
    return apiService.get("/calendar/stats");
  },

  // ============================================
  // BLOCKED DATES
  // ============================================

  /**
   * Create a blocked date
   * @param {Object} blockData - Block data
   * @returns {Promise} Response data
   */
  createBlockedDate: async (blockData) => {
    return apiService.post("/calendar/blocked-dates", blockData);
  },

  /**
   * Get all blocked dates
   * @param {Object} params - Query parameters
   * @returns {Promise} Response data
   */
  getAllBlockedDates: async (params = {}) => {
    const queryString = new URLSearchParams(
      Object.entries(params).filter(([_, v]) => v != null),
    ).toString();
    return apiService.get(`/calendar/blocked-dates?${queryString}`);
  },

  /**
   * Get single blocked date by ID
   * @param {string} blockId - Block ID
   * @returns {Promise} Response data
   */
  getBlockedDate: async (blockId) => {
    return apiService.get(`/calendar/blocked-dates/${blockId}`);
  },

  /**
   * Update blocked date
   * @param {string} blockId - Block ID
   * @param {Object} updateData - Update data
   * @returns {Promise} Response data
   */
  updateBlockedDate: async (blockId, updateData) => {
    return apiService.patch(`/calendar/blocked-dates/${blockId}`, updateData);
  },

  /**
   * Delete blocked date
   * @param {string} blockId - Block ID
   * @returns {Promise} Response data
   */
  deleteBlockedDate: async (blockId) => {
    return apiService.delete(`/calendar/blocked-dates/${blockId}`);
  },

  /**
   * Restore deleted blocked date
   * @param {string} blockId - Block ID
   * @returns {Promise} Response data
   */
  restoreBlockedDate: async (blockId) => {
    return apiService.patch(`/calendar/blocked-dates/${blockId}/restore`);
  },

  /**
   * Grant exception to user
   * @param {string} blockId - Block ID
   * @param {Object} exceptionData - Exception data
   * @returns {Promise} Response data
   */
  grantException: async (blockId, exceptionData) => {
    return apiService.post(
      `/calendar/blocked-dates/${blockId}/exceptions`,
      exceptionData,
    );
  },

  /**
   * Revoke exception from user
   * @param {string} blockId - Block ID
   * @param {string} userId - User ID
   * @returns {Promise} Response data
   */
  revokeException: async (blockId, userId) => {
    return apiService.delete(
      `/calendar/blocked-dates/${blockId}/exceptions/${userId}`,
    );
  },

  /**
   * Check if date is blocked
   * @param {Object} checkData - Date check data
   * @returns {Promise} Response data
   */
  checkIfBlocked: async (checkData) => {
    return apiService.post("/calendar/blocked-dates/check", checkData);
  },

  /**
   * Get blocked dates in range
   * @param {Object} params - Query parameters
   * @returns {Promise} Response data
   */
  getBlockedDatesInRange: async (params = {}) => {
    const queryString = new URLSearchParams(
      Object.entries(params).filter(([_, v]) => v != null),
    ).toString();
    return apiService.get(`/calendar/blocked-dates/range?${queryString}`);
  },

  /**
   * Get my blocked dates
   * @param {Object} params - Query parameters
   * @returns {Promise} Response data
   */
  getMyBlockedDates: async (params = {}) => {
    const queryString = new URLSearchParams(
      Object.entries(params).filter(([_, v]) => v != null),
    ).toString();
    return apiService.get(`/calendar/blocked-dates/my-blocks?${queryString}`);
  },
};

export default calendarService;
