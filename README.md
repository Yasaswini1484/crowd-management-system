# Crowd Management System

A React and TypeScript dashboard for crowd occupancy, visitor footfall, dwell time, demographics and entry/exit records.

## Run locally

```bash
npm install
npm start
```

## Environment

The frontend reads `REACT_APP_SOCKET_URL` from the `.env` file for the Socket.IO host. The current value points to the same host used by the REST API:

```env
REACT_APP_SOCKET_URL=https://hiring-dev.internal.kloudspot.com
```

Confirm the actual Socket.IO host, path, namespace and authentication handshake with the backend team. The UI listens for `live_occupancy` and `alert` events. It does not start or stop the backend simulation.

## Authentication

The login token is stored in `sessionStorage` for the current browser tab. Routes nested under `ProtectedRoute` require a token. The backend must also validate the token for protected API requests.

## Dashboard data

The overview loads footfall, dwell, occupancy and demographics requests together. The charts use values returned by the analytics APIs; no sample chart values are hardcoded. The crowd entries table displays up to 50 records per page, with scrolling contained within the table area.
