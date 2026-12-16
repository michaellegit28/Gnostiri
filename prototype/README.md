# Gnostiri UI prototype — Meridian

A standalone prototype of Gnostiri's three destinations (High School, University, Discovery) and the design system behind them. It is a review artefact: it runs on fixtures, talks to no server, and changes nothing in the app.

- [Design system](DESIGN_SYSTEM.md) — tokens, type, layout, motion, components, accessibility
- [Implementation notes](IMPLEMENTATION_NOTES.md) — how it is organised, what is simulated, the route map to the app

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
```

The bar at the top of the page switches the viewport (Auto, Mobile, Tablet, Desktop), the theme (Night Scholar, Paper) and the forced data state (Normal, Loading, Empty, Error). "Design system" opens the in-app reference.
