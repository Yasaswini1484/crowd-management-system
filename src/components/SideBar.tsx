import React, { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router";
import { LayoutDashboard, UsersRound, PanelLeftClose, PanelLeftOpen, LogOut } from "lucide-react";
import { toggleSection } from "../utils/selectedSection";
import { clearToken } from "../utils/appToken";
import { Menu } from "lucide-react";

const SideBar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [selectedItem, setSelectedItem] = useState("Overview");
  useEffect(() => { dispatch(toggleSection(selectedItem === "Overview")); }, [selectedItem, dispatch]);
  const items = [
    { name: "Overview", icon: <LayoutDashboard size={19} /> },
    { name: "Crowd Entries", icon: <UsersRound size={19} /> },
  ];
  const logout = () => {
    sessionStorage.removeItem("crowd_management_token");
    dispatch(clearToken());
    navigate("/", { replace: true });
  };

  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      <div className="sidebar-brand"><div className="brand-mark">K</div>{!collapsed && <span>kloudspot</span>}<button onClick={() => setCollapsed(!collapsed)} aria-label="Toggle sidebar"><Menu className="h-6 w-6 text-white cursor-pointer" /></button></div>
      <nav className="sidebar-nav">{items.map((item) => <button key={item.name} title={collapsed ? item.name : undefined} className={`nav-item ${selectedItem === item.name ? "active" : ""}`} onClick={() => setSelectedItem(item.name)}>{item.icon}{!collapsed && <span>{item.name}</span>}</button>)}</nav>
      <button className="sidebar-logout" onClick={logout} title="Logout"><LogOut size={19} />{!collapsed && <span>Logout</span>}</button>
    </aside>
  );
};
export default SideBar;
