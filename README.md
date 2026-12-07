# SophiRC

SophiMotion's interactive RC car design website, with Original, Track, Formula, Rally, Retro GT and Cybertruck previews, exterior CAD downloads and a live dimension design lab.

## Run locally

```sh
python -m http.server 8980
```

Open http://localhost:8980/. No build step is required; this is a static HTML, CSS and JavaScript website. The model viewer and CAD assets are included.

## Hosting

The repository root can be served by GitHub Pages or any static web host. All website paths are relative, so the site supports the `/rc/` subdirectory.

## Cybertruck downloads

Includes the current blueprint-based exterior and the CAD-validated 411 x 206 x 129 mm STEP preset. Other dimension combinations are live previews only. The four pole holes and wheel-opening alignment are preserved in the CAD preset. Physical print fit and dynamic wheel travel still require prototype testing.
