import { createSlice } from "@reduxjs/toolkit";

const selectedSection=createSlice({
    name:"app",
    initialState:{
        isOverview:true
    },
    reducers:{
        toggleSection: (state,action) => {
            state.isOverview=action.payload;
        },
        
    }
})

export const {toggleSection}=selectedSection.actions;

export default selectedSection.reducer;