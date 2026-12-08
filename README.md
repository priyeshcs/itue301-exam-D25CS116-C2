# MediSlot Clinic Appointment Booking System

ITUE301 Advanced Web Development Frameworks · Set B · D25CS116 · C2

MediSlot lets patients book in-person and video visits, track their status, and cancel booked visits. The API lets doctor accounts update availability and advance appointment statuses. The protected, lazy-loaded Doctor Panel shows appointments booked for the signed-in doctor and lets them advance each visit. The admin dashboard provides user search, role changes, and account suspension and reactivation.

## Run locally

Use Node.js 20.19+ or 22.12+ and MongoDB 8.0 or a compatible MongoDB Atlas cluster.

1. Start MongoDB on `127.0.0.1:27017`, or create an Atlas cluster and database user and allow your development IP. Use the Atlas connection string with the `medislot` database in `MONGO_URI`.
2. Start the API. Replace `JWT_SECRET` in your local environment file with a random value, for example the output from `openssl rand -hex 32`. The same secret is required by every API instance.

   ```bash
   cd backend
   npm ci
   cp .env.example .env
   # Edit .env with your MongoDB URI and JWT secret.
   npm run seed
   npm start
   ```

   `node server.js` is equivalent to `npm start`. The API waits for MongoDB and the indexes before listening. The seed runs safely more than once and creates three doctors, including one unavailable doctor.

3. In another terminal, start the frontend.

   ```bash
   cd frontend
   npm ci
   cp .env.example .env
   npm run dev
   ```

   Open the URL printed by Vite. The default `VITE_API_URL=/api/v1` uses the Vite proxy to port 4000. If you change the API port or deploy it separately, set `VITE_API_URL` to its full API base URL and rebuild. Use `npm run build` and `npm run preview` to test the production bundle.

4. Register a patient at `/`. For a doctor login, register a separate test account, then use Compass or run this in `mongosh` with your test email. Then link the account to its doctor record and sign in again to get a JWT with the updated role.

   ```javascript
   use medislot
   db.getCollection('User').updateOne(
     { email: 'doctor@example.com' },
     { $set: { role: 'doctor' } }
   )
   ```

   From the backend directory, link the account to the exact doctor name in the Doctor collection.

   ```bash
   node scripts/linkDoctor.js doctor@example.com "Dr. Kabir Mehta"
   ```

   For an existing doctor account, repeat only the linking command with its email. The link uses the account ID and retains any appointments already booked for that doctor. Register a test patient to make a booking, then use **Refresh list** in the Doctor Panel to load new visits.

5. To set up the first administrator locally, register a separate account and set its role directly in MongoDB. Sign out and back in to open the admin dashboard.

   ```bash
   mongosh "mongodb://127.0.0.1:27017/medislot" --eval \
     'db.getCollection("User").updateOne({ email: "admin@example.test" }, { $set: { role: "admin" } })'
   ```

   Use the email you registered. Administrators can switch patient and doctor roles and suspend or reactivate those accounts. Administrator accounts are protected from changes through the dashboard. A role or account-status change ends the affected user’s existing API session. A doctor role change still requires the profile link in step 4 for access to that doctor’s visits.

## Routes

| Page | Access |
| --- | --- |
| `/` | Sign-in and patient registration |
| `/book` | Patient booking page |
| `/my-appointments` | Protected patient appointment list |
| `/doctor` | Doctor account, loaded on demand. Requires a profile link to see visits. |
| `/admin` | Administrator user management, loaded on demand |

## REST API

Base path `/api/v1`. Send protected requests with `Authorization: Bearer <token>`. JWTs expire one hour after login.

| Method and path | Access | Request or result |
| --- | --- | --- |
| `POST /auth/register` | Public | Send `name`, `email`, `password`, `phone`. The account starts with role `patient`. |
| `POST /auth/login` | Public | Send `email`, `password`. Returns a token and user details. |
| `GET /doctors` | Public | Lists seeded doctors, availability, and fees with `X-Cache`. |
| `PATCH /doctors/:id` | Doctor | Toggles availability when the body is empty, or sets the supplied boolean `isAvailable`. |
| `POST /appointments` | Patient | Send `doctorId`, `date` as `YYYY-MM-DD`, `timeSlot`, `visitType`. Returns `201` or `409` for an occupied slot. |
| `GET /appointments/my` | Patient | Lists the signed-in patient's appointments, newest date first, with populated doctor details. |
| `PATCH /appointments/:id/cancel` | Patient owner | Cancels a booked appointment and frees the slot. |
| `GET /appointments/doctor` | Linked doctor | Lists visits for that doctor profile with patient names. |
| `PATCH /appointments/:id/status` | Assigned doctor | Send `status` for the immediate next stage in the visit. |
| `GET /admin/users` | Admin | Lists account names, emails, roles, and activation states. |
| `PATCH /admin/users/:id` | Admin | Updates `role` or `isActive` for a patient or doctor account. |

Use the appointment's MongoDB `_id` in the two appointment PATCH URLs. The public-facing `appointmentNo` is a separate booking reference. Valid stages are `booked → checked-in → in-consultation → completed`. The clinic uses the Asia/Kolkata calendar, and booking dates are stored at midnight UTC.

**Richardson maturity level 2**  
The API exposes resource-oriented URIs and uses HTTP verbs and status codes to represent operations and outcomes.  
Clients use documented routes because responses contain no hypermedia links.

## Task 2 · Production JS bundle

Baseline measured from `npm run build` with Vite 8.4.2. Only the Doctor Panel import and its Suspense boundary differed in the original before-and-after builds.

| Build | Main JS | Main JS gzip | Doctor Panel chunk |
| --- | ---: | ---: | ---: |
| Before lazy loading | 272.48 kB | 86.20 kB | Included in the main bundle |
| After lazy loading | 273.89 kB | 86.81 kB | 0.64 kB, 0.35 kB gzip |

The main bundle increased by 1.41 kB in this build, consistent with dynamic import and Suspense overhead for a small panel. In DevTools with cache disabled and the 3G preset (400 kbit/s up and down, 2,000 ms latency), the separate chunk appeared only after the doctor signed in and opened `/doctor`.

With the live Doctor Panel and admin dashboard, the current main chunk is 274.39 kB (86.95 kB gzip). The Doctor Panel and admin chunks are 2.45 kB and 3.75 kB respectively.

## Task 5 · Doctor cache timings

Measured in Postman desktop against the local Express API and MongoDB. Before each pair, a doctor PATCH invalidated the 60-second cache. The subsequent two identical GET requests returned `X-Cache: MISS` and `X-Cache: HIT`.

| Trial | MISS (ms) | HIT (ms) |
| --- | ---: | ---: |
| 1 | 8 | 4 |
| 2 | 7 | 4 |
| 3 | 5 | 5 |
| **Average** | **6.67** | **4.33** |

The cache saved about 2.33 ms per request on average in this local run by serving the doctor list from memory.

The booking API returned `201` in 64.21 ms in the captured server log. The asynchronous reminder finished about two seconds after it started. The event carries the booking reference, doctor name, date, and time slot.

### Three instances behind a load balancer

- Each instance has its own cache. An availability update can leave stale doctor lists elsewhere. Use a shared Redis cache with shared invalidation.
- Each instance handles its own reminder events, and a process crash can lose pending work. Use a transactional outbox and a durable queue with idempotent workers.
- Two instances can both pass the existence check. The shared MongoDB partial unique index already makes the insert atomic for active slots, so the losing request returns `409`. Cancellation removes the record from that index.
- Every API instance can handle any request using a shared JWT secret, shared MongoDB, and external cache and queue state.

## Verify the core flows

- Register two patient accounts and promote a separate account to doctor in MongoDB, and link it to a doctor profile.
- With an available ₹500 doctor, book a video visit and confirm the API charges ₹400 even if the JSON also includes a different `fee`.
- Repeat the booking for the same doctor, date, and slot to observe `409`. Cancel as the original patient, then reserve that slot again.
- Book a visit for the linked doctor. In the Doctor Panel, use Check in, Start consultation, and Complete visit, then reload to verify persistence. A skipped status returns `400`, and a patient JWT receives `403` on the doctor appointment endpoint.
- In My appointments, combine both filters and cancel a booked visit. DevTools should show only the PATCH for cancellation, and no extra GET when the filters change.
- Submit a registration with an invalid email and phone. The database validation maps to `400` with an `errors` array. A duplicate valid email maps to `409`.

The example environment files are tracked. Keep the real environment files and access tokens private. The cover portrait is generated artwork, and font licenses are included alongside the assets.
