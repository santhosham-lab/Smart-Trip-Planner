# SmartTrip Planner

A browser-based, India-focused road-trip planner. The app is a static site: open `index.html` locally or publish the repository with GitHub Pages.

## Features

- Multi-stop route planning with road-distance and travel-time estimates using OpenStreetMap Nominatim and OSRM.
- Day-by-day driving plan, suggested breaks, sightseeing stops and destination-area discovery.
- Trip budgets for fuel, tolls, transport, accommodation, food, activities and contingency.
- Transport-mode comparisons (car, bike, cab, bus, train and flight) and adjustable travel style.
- Local essentials near the destination: mapped fuel stations, accommodation, restaurants/cafés and attractions from OpenStreetMap Overpass.
- Solo, couple, family and friends/group recommendation guidance.
- Print-friendly itinerary / save as PDF.
- A built-in Ladakh sample itinerary.

## Run locally

No build step or package installation is required.

1. Download or clone this repository.
2. Open `index.html` in a modern browser.
3. Enter a starting point and destination, then select **Plan my trip**.

For best results, serve the folder through a local static server (for example, `python -m http.server 8000`) and open `http://localhost:8000`.

## Publish with GitHub Pages

In GitHub, open **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/(root)`, then save. GitHub Pages will publish the static app.

## Data sources and limitations

- **Geocoding:** OpenStreetMap Nominatim.
- **Road routing:** OSRM demo routing service.
- **Nearby places:** OpenStreetMap Overpass API.
- **Some sightseeing discovery:** Wikipedia geosearch.

These public/community endpoints have usage policies, rate limits and variable availability. The app uses best-effort lookups and can fall back to estimated distances. Nearby listings are not a live inventory: petrol stock, room availability, restaurant seating, opening status, prices, ratings and road closures are not guaranteed. Confirm critical details directly with providers and local authorities before travel.

The budget is an estimate based on user inputs and typical rates, not a booking quote. Route geometry and travel time are estimates and can change with traffic, weather, road conditions and restrictions.

## Next production upgrades

For reliable production use, connect licensed routing/places providers and booking partners; add server-side API key protection, caching, rate-limit handling, live traffic/closures, verified fuel and lodging availability, user accounts, saved trips, and automated tests.
