# Raahi (राही) — Door-to-Door Personalised Himalayan Trip Planning

> **"Door-to-door personalised trip planning that people actually book."**

Built with **React 18 + TypeScript + Vite + Tailwind CSS + Lucide Icons**.

---

## 🏔️ Why Raahi Exists
Hill-station road trips currently force travellers to open 5–6 apps: Maps for routes, Booking.com for hotels, Instagram/YouTube for places, WhatsApp for road conditions, calculator for budget.

Even after hours, travellers still don't know:
1. **Fastest vs Scenic vs Safest route** (e.g. Kiratpur-Nerchowk 4-lane bypass with 5 new tunnels vs old twisty Swarghat snarls)
2. **Where to stop** for food, fuel, verified 60kW/120kW EV chargers, and clean restrooms
3. **Which stay actually matches their vibe** with safe car parking and guaranteed 24/7 midnight check-in
4. **Total cost** including FASTag tolls, hill gradient fuel penalties, and contingency buffer
5. **A realistic day-by-day plan** without tourist traps

Raahi provides **one clear, verified plan from doorstep to destination and back**.

---

## 🚀 Two Core Pages Included

### 1. Home Page (`src/pages/HomePage.tsx`)
- **Pristine Airbnb-grade aesthetic** with warm mountain coral accents, subtle typography, and generous negative space.
- **Interactive Pill Search Bar** (`src/components/SearchWidget.tsx`):
  - **Where from → To**: Delhi NCR, Chandigarh, Ambala to Manali, Shimla, Rishikesh, etc.
  - **Travel Mode**: Own Car (Petrol/Diesel), Electric Vehicle (with 60/120kW DC fast-charger mapping), Motorcycle Cruiser, Train + Onward Hill Cab.
  - **Duration & Travellers**: 3–6 days duration selector, interactive guest counter.
  - **Budget & Vibe**: Total budget slider (₹15,000 to ₹60,000+) & vibe filter (Scenic & Peaceful, Café & Culture, Offbeat, Value Smart).
- **Quick-start suggestion chips**: "⚡ Delhi → Manali by EV", "🚂 Delhi → Manali by Train + Cab", "🏔️ Chandigarh → Manali Weekend Escape".
- **Live Ground Corridor Status Bar**: Real-time operational indicator on NH-21 bypass tunnels, Atal Tunnel Rohtang, and Aut-Larji stretches.
- **"Why 6 Apps Fail vs The Raahi Plan"**: Real-world comparison card.
- **"How Raahi Works"**: 4-step sequence (Preferences → Route & Pitstops → Matched Stays → Budget & Return Leg).
- **"Built for Mountain Logistics"**: 6-card interactive grid (EV/fuel range, honest railhead guide, late-night check-in support, ground-verified database, weather adaptation, zero hidden costs).
- **Verified Corridors Showcase**: Deep cards for Delhi–Manali, Chandigarh–Manali, Delhi–Shimla, Delhi–Rishikesh. Clicking any card instantly populates the search and opens the full blueprint!

### 2. Search / Trip Blueprint Page (`src/pages/SearchPage.tsx`)
Designed strictly for **travellers who want essential, verified trip details without clutter or aggressive OTA upsells**:
- **Sticky Minimal Header**: Compact query summary pill (`Delhi NCR → Manali · 4 Days · 2 Guests · Car`) with an inline expandable editor.
- **Share & Save Offline**: Instant copy shareable link and clean printable PDF view.
- **Clean Tabbed Experience**:
  1. **Trip Overview**: Key metrics (drive time, road quality score e.g. 9.3/10, verified pitstops, stay pick, total out-of-pocket budget), corridor switcher, stay & day snapshot.
  2. **Doorstep Route & Stops**: Highway timeline with verified stops (e.g. Heritage Haveli Rupnagar, HPCL Nerchowk, Beas River Aut bypass, Statcon EV fast hub). Interactive filters for Food, EV fast chargers, and Fuel.
  3. **Verified Stays**: Hand-vetted apple orchard homestays and chalets. Highlights **car parking availability**, **24/7 late check-in contact reality**, distance from crowded town centers, and per-night + total stay rates.
  4. **Day-by-Day Plan**: Realistic mountain pacing with morning, afternoon, sunset, and night flow. Includes **Local Road / Mountain Secrets** (e.g., Atal tunnel morning window to beat tourist taxi queues).
  5. **Cost Breakdown & Buffer**: Complete door-to-door cost transparency (Fuel + uphill gradient penalty, FASTag tolls both ways, stays, meals, activities, and an emergency buffer).

---

## 🛠️ Project Structure

```
Travel/
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── tsconfig.json
├── src/
│   ├── main.tsx                # App entrypoint
│   ├── App.tsx                 # Core page routing & active trip state
│   ├── index.css               # Tailwind CSS & smooth scrollbar styling
│   ├── types/
│   │   └── travel.ts           # Types for corridors, routes, stays, and budget
│   ├── data/
│   │   └── mockTravelData.ts   # Verified data for Delhi/Chandigarh to Manali
│   ├── components/
│   │   ├── Navbar.tsx          # Minimal sticky header with live status
│   │   ├── Footer.tsx          # Clean footer with corridor links & road advisory
│   │   └── SearchWidget.tsx    # Interactive Airbnb-style pill search widget
│   └── pages/
│       ├── HomePage.tsx        # High-converting, elevated landing page
│       └── SearchPage.tsx      # Clean, information-first trip blueprint page
```

---

## 💻 How to Run Locally

```bash
# 1. Install dependencies (if needed)
npm install

# 2. Start the Vite development server
npm run dev

# 3. Build for production
npm run build
```

Run `npm run dev` and open the local URL (usually `http://localhost:5173`) in your browser.
