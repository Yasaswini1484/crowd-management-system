import React from "react";
import { useSelector } from "react-redux";
import ContentHeader from "./ContentHeader";
import OverView from "./OverView";
import CrowdEntries from "./CrowdEntries";
const Content = () => {
  const overview = useSelector((state: any) => state.selectedSection.isOverview);
  return <div className="content-wrap"><ContentHeader/>{overview ? <OverView/> : <CrowdEntries/>}</div>;
};
export default Content;
