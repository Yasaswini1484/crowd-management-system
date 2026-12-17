import React from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { useSelector } from "react-redux";

/** Keeps every nested route behind authentication. */
const ProtectedRoute = () => {
  const token = useSelector((state: any) => state.appToken.token);
  const location = useLocation();

  if (!token) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
