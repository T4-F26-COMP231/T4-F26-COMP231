# T4-F26-COMP231

## MyCombo

#Authors:
* Jeremy St Pierre
* Adrian Myers
* Saul Ramirez Barragan
* Julian Sellanes
* Alicce Huynh
* Patricia Anne Usal
* Nicholas Bonneville

## Run the app locally

The app is in this folder (Expo / React Native). The API is in [`../backend`](../backend/README.md) (ASP.NET Core).

### One-time setup

1. **Install** the .NET 10 SDK and Node.js. Check with `dotnet --version` and `node --version`.
2. **Install the app's packages** (again whenever `package.json` changes):
   ```powershell
   cd T4-F26-COMP231
   npm install
   ```
3. **Save the weather API key** as a user secret for the API (ask a teammate for the key in a direct message, or get a free one at https://www.weatherapi.com):
   ```powershell
   cd backend
   dotnet user-secrets set "Weather-api-key" "<key>" --project MyCombo.Api
   ```
   It is stored in your Windows profile, not in the repo. Skip this and everything works except the Home screen weather. See [Weather API key](../backend/README.md#weather-api-key-user-secret).
4. **Point the app at the API.** Create `T4-F26-COMP231/.env.local` (git ignores it):
   ```
   EXPO_PUBLIC_API_URL=http://localhost:5127
   EXPO_PUBLIC_DEV_USER_ID=3
   ```
   `3` signs you in as Jordan Patel (User Admin) until Entra sign-in is set up. Do **not** put the weather key here: anything in this file is built into the app.

### Every time

1. **Start the API** (terminal 1):
   ```powershell
   cd backend
   dotnet run --project MyCombo.Api
   ```
   Wait for `Now listening on: http://localhost:5127`.
2. **Start the app** (terminal 2):
   ```powershell
   cd T4-F26-COMP231
   npm start
   ```
   Press **`w`** to open it at http://localhost:8081. Keep this port: the API only accepts browser requests from it.
3. **Stop** both with `Ctrl+C`.

### Good to know

- **Data:** the API uses an in-memory database with 4 sample users, reset on every restart.
- **Users:** 1 = Alex (User), 2 = Sam (Support), 3 = Jordan (Admin), 4 = Chris (User). Change `EXPO_PUBLIC_DEV_USER_ID` and restart `npm start` to switch. The Home, Wardrobe and Account screens always show Alex for now.
- **Without the API:** delete or rename `.env.local` and restart. The app uses its built-in sample data.
- **Users tab shows an error:** check the API is running, the address is `localhost:8081`, and restart Expo with `npx expo start -c` after editing `.env.local`.
- **Weather error "Weather-api-key is not configured":** do setup step 3, then restart the API.
- **Calling the API directly:** see [Send requests from VS Code](../backend/README.md#send-requests-from-vs-code).

### Tests

Run the API tests from the backend directory:

```powershell
cd backend
dotnet test
```

Run the frontend acceptance tests:

```powershell
cd T4-F26-COMP231

npm run test:e2e          # Default browser acceptance tests
npm run test:e2e:weather  # US34 - Weather card acceptance tests
npm run test:colour       # US22 - Colour compatibility tests
npm run test:e2e:swap     # US28 - Item swapping acceptance tests
npm run test:e2e:rest     # US62 - Item resting and unhiding acceptance tests
npm run test:e2e:all      # All acceptance test suites
```
