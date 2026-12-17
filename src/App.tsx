import React from 'react';
import logo from './logo.svg';
import './App.css';
import { Outlet } from "react-router";
import { Provider,useSelector} from "react-redux";
import store from "./utils/store";

const App = ()=> {

    return(
        <div className="h-screen flex flex-col">
            <Provider store={store}>
            <Outlet/>
            </Provider>
        </div>
    )
}
export default App;
