import { configureStore } from "@reduxjs/toolkit";
import appToken from "./appToken";
import selectedSite from "./selectedSite";
import selectedSection from "./selectedSection";
import selectedDate from "./selectedDate";
const store=configureStore({
    reducer:{
        appToken:appToken,
        selectedSite:selectedSite,
        selectedSection:selectedSection,
        selectedDate:selectedDate,
    }
})
export default store;
