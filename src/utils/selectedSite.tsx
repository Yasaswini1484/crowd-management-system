import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface AppState {
  siteId: string;
}

const initialState: AppState = {
  siteId: "",
};

const selectedSite = createSlice({
  name: "app",
  initialState,
  reducers: {
    storeSiteId: (state, action: PayloadAction<string>) => {
      state.siteId = action.payload;
    },
  },
});

export const { storeSiteId } = selectedSite.actions;

export default selectedSite.reducer;