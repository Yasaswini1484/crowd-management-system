import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { MapPin, ChevronDown, Bell } from "lucide-react";
import { getSites } from "../utils/request";
import { storeSiteId } from "../utils/selectedSite";
import {storeSelectedDate} from "../utils/selectedDate";

interface Site { siteId: string; name: string; timezone?: string; country?: string; city?: string }

const ContentHeader = () => {
  const dispatch = useDispatch();
  const token = useSelector((state: any) => state.appToken.token);
  const selectedSiteId = useSelector((state: any) => state.selectedSite.siteId);
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;
    let active = true;
    setLoading(true);
    getSites(token)
      .then((result) => {
        if (!active) return;
        const data = result.data?.data ?? result.data;
        const list = Array.isArray(data) ? data : data?.sites || [];
        setSites(list);
        if (list.length) dispatch(storeSiteId(list[0].siteId));
      })
      .catch((requestError: Error) => active && setError(requestError.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [token, dispatch]);

  return (
    <header className="topbar">
      <div className="topbar-title"><h1>Crowd Solutions</h1></div>
      <span className="topbar-divider" />
      <label className="site-select"><MapPin size={17} /><select aria-label="Select site" value={selectedSiteId} disabled={loading || !sites.length} onChange={(event) =>{ dispatch(storeSiteId(event.target.value))
         dispatch(storeSelectedDate(new Date().toISOString()))}}>
        {loading && <option value="">Loading sites…</option>}
        {!loading && !sites.length && <option value="">No sites available</option>}
        {sites.map((site) => <option key={site.siteId} value={site.siteId}>{site.name}</option>)}
      </select><ChevronDown size={15} />{loading && <span className="header-loader" />}</label>
      <div className="topbar-actions"><div className="language-switch"><span>En</span><span>ع</span></div><button className="header-icon" aria-label="Notifications"><Bell size={20} /><i /></button><div className="profile-avatar">K</div></div>
      {error && <span className="inline-error">{error}</span>}
    </header>
  );
};
export default ContentHeader;
