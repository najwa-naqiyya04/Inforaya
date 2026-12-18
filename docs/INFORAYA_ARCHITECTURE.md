# InfoRaya — Product Architecture, Data Schema & Integration Specification

## 1. Product Mission & Core Objectives

**Product Name:** InfoRaya  
**Tagline:** Pahami Situasi. Kenali Dampak. Rencanakan Langkahmu. (*Understand the Situation. Know the Impact. Plan Your Next Move.*)  
**SDG Alignment:** SDG 16 — Peace, Justice, and Strong Institutions (Smart Governance & Public Service)

Every screen in InfoRaya is organized around three sequential user objectives:

1. **01 — Understand the Situation:** What public activity or disruption is reported, where it is located, its time window, information source, verification status, and WIB last-updated timestamp.
2. **02 — Understand the Impact:** Reported affected roads, public transportation adjustments (MRT, KRL, TransJakarta), nearby public facility accessibility, and practical travel considerations.
3. **03 — Decide What to Do:** Compare alternative corridors, inspect nearby essential public facilities and alternative entrances, review or contribute community reports, or save locations for alerts.

---

## 2. Information Architecture & Route Map

| Route | Purpose | Auth Required |
| --- | --- | --- |
| `/` | Public Landing Page with 3-objective positioning, quick area entry, and interactive preview | No |
| `/beranda` | Location-Aware Homepage (Location Header, Situation Overview, Potential Impact, Contextual Actions, Nearby Facilities, Map Preview) | No |
| `/situasi` (`?id=...`) | Dedicated Situation Details Page (01 Ringkasan Situasi, 02 Dampak yang Dilaporkan, 03 Laporan Warga Terkait & Langkah Lanjutan) | No |
| `/peta` | Situation Map with search, layer toggles, 4-state verification filter, and split inspector | No |
| `/rute` | Alternative Routes comparison with affected-area links and explicit non-guarantee disclaimer | No |
| `/fasilitas` | Public Facilities accessibility directory cross-linked to nearby reported situations | No |
| `/komunitas` | Community Reports platform (submit, confirm, comment, save, flag, profile) | Yes (read/write) |
| `/notifikasi` | Saved Locations & impact alert preferences | Yes |
| `/admin` | Role-based moderation panel (`verified`, `pending`, `rejected`, `expired`) and catalog management | Yes (Admin role) |
| `/masuk`, `/daftar`, `/lupa-sandi`, `/verifikasi-email` | Authentication flow | Public |

---

## 3. Target Cloud Firestore Data Schema

When connected to live Cloud Firestore + Firebase Authentication, InfoRaya uses the following normalized collections:

### `users/{uid}` *(Private — Owner & Admin Read Only)*
- `uid` (`string`): Firebase Auth UID
- `displayName` (`string`, 2–80 chars)
- `username` (`string`, unique public handle, 3–30 chars)
- `email` (`string`, private — never projected to public report documents)
- `role` (`'citizen' | 'moderator' | 'admin'`, default `'citizen'`, server-controlled only)
- `status` (`'active' | 'suspended'`)
- `city` (`string`)
- `bio` (`string`, max 240 chars)
- `createdAt` (`timestamp`)
- `updatedAt` (`timestamp`)

### `demonstrations/{demoId}` *(Public Read, Admin/Moderator Write)*
- `title` (`string`)
- `locationName` (`string`)
- `district` (`string`)
- `coordinates` (`{ lat: number, lng: number }`)
- `impactRadiusMeters` (`number`)
- `dateLabel` (`string`)
- `timeWindow` (`string`)
- `reportedCondition` (`string`)
- `affectedRoads` (`string[]`)
- `transitImpact` (`string`)
- `travelConsiderations` (`string[]`)
- `sourceName` (`string`)
- `sourceType` (`'Lembaga Resmi' | 'Pemantauan Media' | 'Laporan Terverifikasi'`)
- `verificationStatus` (`'verified' | 'pending' | 'rejected' | 'expired'`)
- `severity` (`'high' | 'medium' | 'low'`)
- `notes` (`string`)
- `lastUpdatedAt` (`timestamp`)

### `reports/{reportId}` *(Public Read for Non-Rejected, Authenticated Create, Moderator/Admin Status Update)*
- `authorUid` (`string`, server-verified owner ID)
- `authorPublic` (`{ displayName, username, initials, avatarColor }` — strictly excludes `email` and raw GPS)
- `category` (`'road_closure' | 'traffic_congestion' | 'transportation_interruption' | 'public_facility' | 'demonstration_update'`)
- `locationName` (`string`)
- `areaTag` (`string`)
- `coordinates` (`{ lat: number, lng: number }`, general area/reported point only)
- `content` (`string`, 10–500 chars)
- `imageUrl` (`string | null`)
- `imageCaption` (`string | null`)
- `verificationStatus` (`'pending' | 'verified' | 'rejected' | 'expired'`, defaults to `'pending'`)
- `confirmedByUids` (`string[]`)
- `flaggedCount` (`number`)
- `flagReasons` (`string[]`)
- `createdAt` (`timestamp`)
- `updatedAt` (`timestamp`)

### `reports/{reportId}/comments/{commentId}` *(or top-level `comments` indexed by `reportId`)*
- `reportId` (`string`)
- `authorUid` (`string`)
- `authorPublic` (`{ displayName, username, initials, avatarColor }`)
- `content` (`string`, 3–300 chars)
- `createdAt` (`timestamp`)

### `public_facilities/{facilityId}` *(Public Read, Admin Write)*
- `name` (`string`)
- `category` (`'hospital' | 'health_center' | 'police_station' | 'fire_station' | 'bus_stop' | 'train_station' | 'terminal' | 'public_service'`)
- `address` (`string`)
- `district` (`string`)
- `coordinates` (`{ lat: number, lng: number }`)
- `accessStatus` (`'normal' | 'limited' | 'diverted'`)
- `accessNote` (`string`)
- `operatingHours` (`string`)
- `alternativeEntrance` (`string`)
- `emergencyPhone` (`string | null`)
- `nearAreaTag` (`string`)
- `lastUpdatedAt` (`timestamp`)

### `users/{uid}/saved_locations/{locationId}` *(Strictly Owner Read/Write)*
- `label` (`string`)
- `areaTag` (`string`)
- `addressNote` (`string`)
- `coordinates` (`{ lat: number, lng: number }`)
- `alertsEnabled` (`boolean`)
- `savedAt` (`timestamp`)

### `users/{uid}/notifications/{notificationId}` *(Owner Read/Mark-Read, Server/Admin Create)*
- `title` (`string`)
- `body` (`string`)
- `areaTag` (`string`)
- `relatedReportId` (`string | null`)
- `relatedDemoId` (`string | null`)
- `severity` (`'info' | 'warning' | 'alert'`)
- `read` (`boolean`)
- `createdAt` (`timestamp`)

---

## 4. Honest Runtime & Backend Status

- **Current Interactive Prototype:** Runs React 19 + TypeScript + Vite + Tailwind CSS + Leaflet with browser-local simulated state (`localStorage` key `inforaya_prototype_state_v2`). All data, timestamps, and auth sessions are explicitly labeled as demo/simulation data.
- **Laravel / PHP Boundary:** This AI Studio sandbox provides a Node.js runtime (`vite`, `express`, `tsx`) and does not run PHP/Laravel. If deploying externally with Laravel, expose REST endpoints (`/api/demonstrations`, `/api/reports`, `/api/facilities`, `/api/saved-locations`, `/api/notifications`, `/api/admin/*`) that verify Firebase Auth Bearer ID tokens via Firebase Admin SDK before reading/writing Cloud Firestore.
- **Live Firebase Option in AI Studio:** Cloud Firestore and Firebase Authentication can be provisioned directly inside this workspace when requested, replacing the local simulation store while preserving the exact UI and domain types above.
