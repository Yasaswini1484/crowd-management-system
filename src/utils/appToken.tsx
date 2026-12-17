import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface AppState { token: string }

const initialState: AppState = {
  token: typeof window !== "undefined" ? sessionStorage.getItem("crowd_management_token") || "" : "",
};

const appToken = createSlice({
  name: "app",
  initialState,
  reducers: {
    storeToken: (state, action: PayloadAction<string>) => { state.token = action.payload; },
    clearToken: (state) => { state.token = ""; },
  },
});

export const { storeToken, clearToken } = appToken.actions;
export default appToken.reducer;
