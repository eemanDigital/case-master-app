import apiService from "../../../services/api";
import { buildQueryString } from "../../../utils/formatters";

const getAllGeneralMatters = (params = {}) =>
  apiService.get(`/general${buildQueryString(params)}`);

const getGeneralStats = () => apiService.get("/general/stats");

const getGeneralDetails = (matterId) =>
  apiService.get(`/general/${matterId}/details`);

const createGeneralDetails = (matterId, data) =>
  apiService.post(`/general/${matterId}/details`, data);

const updateGeneralDetails = (matterId, data) =>
  apiService.patch(`/general/${matterId}/details`, data);

const generalService = {
  getAllGeneralMatters,
  getGeneralStats,
  getGeneralDetails,
  createGeneralDetails,
  updateGeneralDetails,
};

export default generalService;
