import React, { useEffect, useMemo, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { storeSelectedDate } from "../utils/selectedDate";
import { entryExit } from "../utils/request";
import { PROFILE_ICON } from "../utils/constants";

interface EntryExitParams {
  storedSiteId: string;
  fromUTC: number | null;
  toUTC: number | null;
  token: string;
  pageSize: number;
  pageNumber: number;
}

interface CrowdRecord {
  personId: string;
  personName: string;
  gender?: string;
  sex?: string;
  entryUtc: number;
  entryLocal: string;
  exitUtc: number;
  exitLocal: string;
  dwellMinutes: number;
}

const CrowdEntries = () => {
  const dispatch = useDispatch();

  const storedDate = useSelector((state: any) => state.selectedDate.date);
  const storedToken = useSelector((state: any) => state.appToken.token);
  const storedSiteId = useSelector((state: any) => state.selectedSite.siteId);

  const [records, setRecords] = useState<CrowdRecord[]>([]);
  const [totalRecordsCount, setTotalRecordsCount] = useState<number>(0);

  // Read the shared date directly from Redux; do not reset it when this screen mounts.
  const selectedDate = useMemo<Date | null>(
    () => storedDate ? new Date(storedDate) : new Date(),
    [storedDate]
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [paginationParams, setPaginationParams] = useState({
    pageSize: 50,
    pageNumber: 1,
  });

  useEffect(() => {
    if (!selectedDate || !storedSiteId || !storedToken) return;

    const start = new Date(selectedDate);
    start.setHours(0, 0, 0, 0);

    const end = new Date(selectedDate);
    end.setHours(23, 59, 59, 999);

    if (selectedDate.toDateString() === new Date().toDateString()) {
      end.setTime(Date.now());
    }

    setPaginationParams((previous) => ({
      ...previous,
      pageNumber: 1,
    }));

    fetchRecords({
      storedSiteId,
      fromUTC: start.getTime(),
      toUTC: end.getTime(),
      token: storedToken,
      pageSize: paginationParams.pageSize,
      pageNumber: 1,
    });

  }, [
    selectedDate,
    storedSiteId,
    storedToken,
    paginationParams.pageSize,
  ]);

  const fetchRecords = async ({
    storedSiteId: siteId,
    fromUTC,
    toUTC,
    token,
    pageSize,
    pageNumber,
  }: EntryExitParams) => {
    setLoading(true);
    setError("");

    try {
      const response = await entryExit(
        siteId,
        fromUTC,
        toUTC,
        token,
        pageSize,
        pageNumber
      );

      const data = response.data?.data ?? response.data;

      const rows = Array.isArray(data?.records)
        ? data.records
        : Array.isArray(data)
          ? data
          : [];

      setRecords(rows);
      setTotalRecordsCount(data?.totalRecords);

    } catch (requestError: any) {
      setRecords([]);
      setError(
        requestError?.message || "Unable to load crowd entries."
      );

    } finally {
      setLoading(false);
    }
  };

  const formatDwellTime = (minutes: number) => {
    if (!Number.isFinite(minutes)) return "--";

    const mins = Math.floor(minutes);
    const secs = Math.round((minutes - mins) * 60);

    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const totalPages = Math.ceil(
    totalRecordsCount / paginationParams.pageSize
  );

  const changePage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setPaginationParams((previous) => ({
        ...previous,
        pageNumber: page,
      }));
    }

    const start = selectedDate
      ? new Date(selectedDate)
      : new Date();

    start.setHours(0, 0, 0, 0);

    const end = selectedDate
      ? new Date(selectedDate)
      : new Date();

    end.setHours(23, 59, 59, 999);

    if (selectedDate?.toDateString() === new Date().toDateString()) {
      end.setTime(Date.now());
    }

    fetchRecords({
      storedSiteId,
      fromUTC: start.getTime(),
      toUTC: end.getTime(),
      token: storedToken,
      pageSize: paginationParams.pageSize,
      pageNumber: page,
    });
  };

  const getPageNumbers = (): (number | string)[] => {
    if (totalPages <= 4) {
      return Array.from(
        { length: totalPages },
        (_, index) => index + 1
      );
    }

    if (paginationParams.pageNumber <= 3) {
      return [1, 2, 3, "…", totalPages];
    }

    if (paginationParams.pageNumber >= totalPages - 2) {
      return [
        1,
        "…",
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ];
    }

    return [
      1,
      "…",
      paginationParams.pageNumber,
      "…",
      totalPages,
    ];
  };

  return (
    <main className="dashboard-page entries-page">

      <div className="page-heading entries-heading">
        <div>
          <h2>Overview</h2>
        </div>

        <label className="date-control entries-date">
          <CalendarDays size={17} />

          <DatePicker
            selected={selectedDate}
            onChange={(date: Date | null) => {
              dispatch(storeSelectedDate(date?.toISOString() ?? null));
            }}
            placeholderText="Today"
            dateFormat="dd MMM yyyy"
            maxDate={new Date()}
            popperClassName="!z-[9999]"
            calendarClassName="!text-xs scale-90 origin-top-left"
          />
        </label>
      </div>

      {error && (
        <div className="notice notice-error">
          {error}
        </div>
      )}

      <section className="entries-table-panel">

        <div className="entries-table-scroll">

          <table className="entries-table">

            <thead>
              <tr>
                <th>Name</th>
                <th>Sex</th>
                <th>Entry</th>
                <th>Exit</th>
                <th>Dwell Time</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (

                <tr>
                  <td colSpan={5}>
                    <div className="table-loading">
                      <span className="loader-spinner" />
                      Loading visitor records…
                    </div>
                  </td>
                </tr>

              ) : records.length ? (

                records.map((record, index) => (

                  <tr
                    key={
                      record.personId ||
                      `${record.entryUtc}-${index}`
                    }
                  >

                    <td>
                      <div className="person-cell">
                        <img src={PROFILE_ICON} alt="" />

                        <span>
                          {record.personName || "Unknown visitor"}
                        </span>
                      </div>
                    </td>

                    <td>
                      {record.sex || record.gender || "--"}
                    </td>

                    <td>
                      {record.entryLocal || "--"}
                    </td>

                    <td>
                      {record.exitLocal || "--"}
                    </td>

                    <td>
                      {record.exitUtc
                        ? formatDwellTime(Number(record.dwellMinutes))
                        : "--"}
                    </td>

                  </tr>

                ))

              ) : (

                <tr>
                  <td colSpan={5} className="table-empty">
                    No records found for this date.
                  </td>
                </tr>

              )}

            </tbody>

          </table>

        </div>

        {totalPages > 1 && (

          <footer className="entries-pagination">

            <button
              onClick={() =>
                changePage(paginationParams.pageNumber - 1)
              }
              disabled={paginationParams.pageNumber === 1}
              aria-label="Previous page"
            >
              <ChevronLeft size={17} />
            </button>

            {getPageNumbers().map((page, index) =>
              typeof page === "number" ? (

                <button
                  key={`${page}-${index}`}
                  className={
                    paginationParams.pageNumber === page
                      ? "current"
                      : ""
                  }
                  onClick={() => changePage(page)}
                >
                  {page}
                </button>

              ) : (

                <span
                  key={`ellipsis-${index}`}
                  className="page-ellipsis"
                >
                  {page}
                </span>

              )
            )}

            <button
              onClick={() =>
                changePage(paginationParams.pageNumber + 1)
              }
              disabled={
                paginationParams.pageNumber === totalPages
              }
              aria-label="Next page"
            >
              <ChevronRight size={17} />
            </button>

          </footer>

        )}

      </section>

    </main>
  );
};

export default CrowdEntries;