# Our road atlas

Highlight stretches of road as good or bad, and pin notes for coffee, pit stops and viewpoints.

Run it from the parent folder, then open http://127.0.0.1:8140

    python -m http.server 8140 --bind 127.0.0.1 --directory road-atlas

There is no build step. Any static web host can serve this folder over https.

- Notes live in the browser's localStorage (`road-atlas-v1`). "Save a copy" and "Add someone's copy" move them between people; the newest edit of each note wins.
- Needs internet: map tiles from OpenStreetMap, road snapping from the OSRM demo server, address suggestions from Photon, place search from Nominatim. These are free, for light use only. Points you tap, places you search (as you type them, with your location rounded to about half a mile if you allow it, or else the rough area the map is showing), and the places in a trip plan (including your location, if you use it) are sent to them; your comments are not.
- `directions.js` turns router output into plain instructions and finds which notes lie along a route. It also colours the progress bar. Each trip keeps its own plan (an ordered list of places). "Open in Google Maps" hands over the places, not the exact roads.
- `export.js` makes the Google Maps links (split into parts when a trip has more places than one link allows) and the KML file for Google My Maps.
- Better address search: put a free ArcGIS Location Platform key in `config.js`. With a key, typing in the address boxes goes to Esri instead of Photon and Nominatim. If the key is missing or refused, the basic search takes over. The code is in `places.js`.
- `tour.js` is the guided tour shown on a first visit and from "How it works".
- `offline.js` saves a planned trip (route, directions and a map strip along it) in the browser's cache, using OpenFreeMap, which allows this within the limits noted in the file. Don't switch it to tile.openstreetmap.org: its rules forbid offline copies. `sw.js` keeps the app itself available without a signal, on https or localhost only; if you add a file to the app, add it to the list there too.
- Anything in this folder is public once hosted, including a key in `config.js`. Notes are not in the folder.
