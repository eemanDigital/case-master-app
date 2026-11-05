import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import generalService from "./generalService";

const rejectRequest = (error, fallback) =>
  error.response?.data?.message || fallback;

export const fetchGeneralMatters = createAsyncThunk(
  "general/fetchAll",
  async (params, { rejectWithValue }) => {
    try {
      return await generalService.getAllGeneralMatters(params);
    } catch (error) {
      return rejectWithValue(rejectRequest(error, "Failed to fetch matters"));
    }
  },
);

export const fetchGeneralStats = createAsyncThunk(
  "general/fetchStats",
  async (_, { rejectWithValue }) => {
    try {
      const response = await generalService.getGeneralStats();
      return response.data;
    } catch (error) {
      return rejectWithValue(rejectRequest(error, "Failed to fetch statistics"));
    }
  },
);

export const fetchGeneralDetails = createAsyncThunk(
  "general/fetchDetails",
  async (matterId, { rejectWithValue }) => {
    try {
      const response = await generalService.getGeneralDetails(matterId);
      return response.data.generalDetail;
    } catch (error) {
      return rejectWithValue(
        rejectRequest(error, "Failed to fetch general matter"),
      );
    }
  },
);

export const createGeneralDetails = createAsyncThunk(
  "general/create",
  async ({ matterId, data }, { rejectWithValue }) => {
    try {
      const response = await generalService.createGeneralDetails(
        matterId,
        data,
      );
      return response.data.generalDetail;
    } catch (error) {
      return rejectWithValue(
        rejectRequest(error, "Failed to set up general matter"),
      );
    }
  },
);

export const updateGeneralDetails = createAsyncThunk(
  "general/update",
  async ({ matterId, data }, { rejectWithValue }) => {
    try {
      const response = await generalService.updateGeneralDetails(
        matterId,
        data,
      );
      return response.data.generalDetail;
    } catch (error) {
      return rejectWithValue(
        rejectRequest(error, "Failed to update general matter"),
      );
    }
  },
);

const initialState = {
  matters: [],
  selectedDetails: null,
  stats: null,
  pagination: { page: 1, limit: 50, total: 0, totalPages: 0 },
  filters: { search: "", serviceType: "", status: "" },
  loading: false,
  detailsLoading: false,
  statsLoading: false,
  actionLoading: false,
  error: null,
};

const generalSlice = createSlice({
  name: "general",
  initialState,
  reducers: {
    setFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearFilters(state) {
      state.filters = initialState.filters;
    },
    setPagination(state, action) {
      state.pagination = { ...state.pagination, ...action.payload };
    },
    clearSelectedDetails(state) {
      state.selectedDetails = null;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(fetchGeneralMatters.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchGeneralMatters.fulfilled, (state, action) => {
        state.loading = false;
        state.matters = action.payload.data || [];
        state.pagination = {
          page: action.payload.pagination?.currentPage || 1,
          limit: action.payload.pagination?.limit || 50,
          total: action.payload.pagination?.totalRecords || 0,
          totalPages: action.payload.pagination?.totalPages || 0,
        };
      })
      .addCase(fetchGeneralMatters.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchGeneralStats.pending, (state) => {
        state.statsLoading = true;
      })
      .addCase(fetchGeneralStats.fulfilled, (state, action) => {
        state.statsLoading = false;
        state.stats = action.payload;
      })
      .addCase(fetchGeneralStats.rejected, (state, action) => {
        state.statsLoading = false;
        state.error = action.payload;
      })
      .addCase(fetchGeneralDetails.pending, (state) => {
        state.detailsLoading = true;
        state.error = null;
        state.selectedDetails = null;
      })
      .addCase(fetchGeneralDetails.fulfilled, (state, action) => {
        state.detailsLoading = false;
        state.selectedDetails = action.payload;
      })
      .addCase(fetchGeneralDetails.rejected, (state, action) => {
        state.detailsLoading = false;
        state.error = action.payload;
      })
      .addCase(createGeneralDetails.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(createGeneralDetails.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.selectedDetails = action.payload;
      })
      .addCase(createGeneralDetails.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })
      .addCase(updateGeneralDetails.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(updateGeneralDetails.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.selectedDetails = action.payload;
      })
      .addCase(updateGeneralDetails.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      });
  },
});

export const {
  setFilters,
  clearFilters,
  setPagination,
  clearSelectedDetails,
} = generalSlice.actions;

export default generalSlice.reducer;
