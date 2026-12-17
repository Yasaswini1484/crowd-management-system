
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface AppState {
    date: string | null;
}

const initialState: AppState = {
    date:new Date().toISOString(),
};

const selectedDate = createSlice({
    name: "selectedDate",
    initialState,
    reducers: {
        storeSelectedDate: (state, action: PayloadAction<string | null>) => {
            state.date = action.payload;
        },
    },
});

export const { storeSelectedDate } = selectedDate.actions;

export default selectedDate.reducer;
