# Elsewhere

Elsewhere is a fresh, browser-based trip-design workspace. It is intentionally built as a new product direction rather than an iteration of the previous route-planning interface.

## What it does

- Create and save multiple trip canvases in a personal collection.
- Set destination, dates, traveller group, travel pace, interests and an overall budget.
- Generate an editable first-draft itinerary based on selected interests and trip length.
- Add, edit and remove itinerary days.
- Keep a reusable packing checklist and add custom items.
- Save trips and checklist progress in the browser with local storage.
- Responsive layout for desktop, tablet and mobile.

## Run locally

Open `index.html` in a modern browser. No build step or package installation is required.

## Publish with GitHub Pages

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select the default branch and the `/ (root)` folder, then save.
4. GitHub will display the published URL in the Pages section when deployment completes.

## Data and limitations

This version is a self-contained front-end prototype. Trip data and checklist state are stored in the current browser only; they are not synced across devices or backed up to a server. It does not yet connect to live flight, hotel, ticketing, weather, maps, or booking providers. The generated itinerary is an editable planning draft, not a live destination recommendation feed.

## Structure

- `index.html` — application structure
- `styles.css` — visual system and responsive layout
- `app.js` — trip state, itinerary drafting, checklist and browser persistence
