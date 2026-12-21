# HS2 Map — Queen’s Park and neighbouring London wards

**Project documentation and feature guide**  
**Updated:** 13 October 2026  
**Hosting:** GitHub Pages, with a public-facing embed on the Queen’s Park Trust Webador website.

## 1. Purpose and important limitations

This interactive map presents properties where new cracks and/or subsidence have been reported as potentially associated with HS2 construction, alongside properties recorded without reported damage. It provides geographical context using indicative tunnel alignments, estimated property-to-tunnel distances, electoral ward boundaries and safeguarding overlays.

**The map does not establish that HS2 caused any reported damage.** A property marked as having reported damage is not a verified HS2 damage claim. A property marked “unaffected” means no cracks/damage were reported in the dataset; it does not guarantee that the property has no defects. Tunnel-distance estimates are indicative horizontal measurements, not surveyed building-to-tunnel clearances, and do not determine legal eligibility or compensation.

## 2. Website versions

- **GitHub Pages:** `https://raylancashire.github.io/HS2-map/` — standalone map and maintenance controls.
- **Webador display:** `https://raylancashire.github.io/HS2-map/?display=1` — public presentation mode, suitable for an iframe on Webador.
- **Search engines:** `index.html` contains a `robots` meta instruction requesting `noindex, nofollow` for the GitHub Pages document. This is a request to compliant crawlers, **not** access control, and does not control indexing of the separate Webador page.

GitHub Pages hosts the files; Webador embeds the published site. The map also depends on external services for Google Sheet data, map tiles, geocoding and some geographical boundaries.

## 3. Main map features

### Interactive basemap

- Leaflet map with zoom, Home/recentre and map-layer selection controls.
- OpenStreetMap street mapping and alternative imagery/background layers, subject to third-party availability.
- Clickable property markers and map overlays; selectable layer visibility.

### Property records

- Property list loaded from a configured Google Sheet (`config.js`).
- Search by address, postcode or ID; property status and proximity filters.
- Street-grouped address list and property details on selection.
- Recorded damage descriptions and notes, where supplied.
- Optional property photographs using `photo-index.csv` and links to the Webador photograph album.
- Marker colours show estimated distance bands: **0–15 m**, **15–30 m**, **30–60 m**, **60–100 m**, **100+ m**, and **unknown**.
- Marker borders distinguish records with and without reported damage; marker colour itself is **not** a damage-causation indicator.

### HS2 alignments and safeguarding

- Selectable HS2 tunnel reference routes, including a published 2013 alignment and twin tunnel centreline data.
- Indicative tunnel corridor and optional legacy/unverified route polygon.
- HS2 2019 safeguarding layers: subsurface, surface and safeguarding limits.
- Route source selection influences indicative proximity calculations; these should not be treated as engineering or legal measurements.
- Maintenance tools for route editing and version comparison are included in the repository.

## 4. Electoral ward boundaries

The **Other Ward Boundaries** controls support wards in:

- Westminster
- Brent
- Royal Borough of Kensington and Chelsea (RBKC)
- Hammersmith & Fulham
- Camden

Queen’s Park is the primary ward and uses an official ONS boundary where available, with a local GeoJSON fallback. Other wards can be suggested by geographical intersection with the reference tunnel alignment or proximity of approximately 250 m. **Show all wards** allows access to more distant wards. The suggested list is geographical only; it is not a list of affected wards.

### Ward selection and highlighting

- Add or remove individual ward boundaries; zoom to a ward.
- Hover or focus a ward name to preview its area and label.
- Tap or click a ward name to keep its highlight and map label visible.
- Tap or click further wards to retain multiple highlights; tap a selected ward again to remove its highlight.
- **Clear highlights** removes persistent highlighting without removing the boundary layers.
- Dropdown entries for highlighted wards are marked **“(highlighted)”** rather than relying on font styles that may render inconsistently in Safari/iPadOS.
- Boundary colours distinguish boroughs; labels identify wards on the map.

## 5. Property analysis dashboard

The collapsible **Property proximity & reported damage analysis** section appears below the map and includes:

- Live summary statistics for loaded records.
- Distribution by estimated distance from the selected alignment.
- Reported damage breakdown.
- Street-by-street comparison and drill-down to individual properties.
- CSV export of the analysis.

The dashboard describes the **properties included in the Google Sheet**, not every dwelling on each street or in each ward. Results depend on data quality, geocoding and the selected route source. Street names are retained as entered; possible spelling variants should be reviewed rather than silently merged.

## 6. Important Information notice

A notice above the map explains that the records concern reported new cracks and/or subsidence that **may potentially** be associated with HS2, but do not prove causation. Visitors can select the close (×) control and are asked to confirm that they have read and understood the notice before it closes. The notice reappears on page reload.

This acknowledgement is an interface confirmation, not a legal consent process or proof that a visitor understood the content.

## 7. Maintenance and editing

The standalone GitHub view includes maintenance functionality that is hidden in public Webador presentation mode:

- Manual property pinpoint editor: choose or create a property, correct its position, and enter address/notes/damage information.
- Local browser storage for edited pinpoints, with CSV export for preservation or transfer to the Google Sheet.
- Route and ward editing tools, with supporting route files and saved route versions.
- Published opening preferences in `public-settings.json`, including map centre, zoom, selected route source and default visible layers.

**Important:** Hiding maintenance controls with `?display=1` is presentation behaviour, **not security**. GitHub-hosted static files and public data remain accessible to anyone who knows the URLs. Local pinpoint changes are not automatically published to other visitors.

## 8. Data and files

| File | Role |
|---|---|
| `index.html` | Page structure, notice, map and dashboard containers; public display-mode flag; robots instruction. |
| `styles.css` | Layout, map/sidebar styling, ward highlighting, notice and responsive display. |
| `app.js` | Core map, property loading, layers, ward controls and interactions. |
| `config.js` | Google Sheet configuration, geocoder and photo-album URL. |
| `property-analysis.js` | Statistics, street comparison and analysis export. |
| `ward-editor.js` | Queen’s Park ward-boundary editing. |
| `route-editor.js`, `route-versions.js`, `twin-route-overlay.js` | Route maintenance, saved versions and route overlays. |
| `public-settings.json` | Default published map opening settings. |
| `photo-index.csv` | Photograph caption-to-image-URL mapping. |
| `queens-park-ward.geojson` | Local ward-boundary fallback. |
| `hs2_*.geojson`, `hs2-*.geojson`, `routes.json` | Tunnel, route, safeguarding and supporting geographical data. |

The repository also includes a reference image (`hs2-official-pc-01-004.jpg`). Keep all paths and filenames unchanged unless the code references are updated accordingly.

## 9. Photograph indexing

1. Caption each photograph in Webador starting with the property's exact number and street name.
2. Maintain `photo-index.csv` with **Caption** and **Image URL** columns; use publicly accessible direct HTTPS image URLs.
3. Upload the updated CSV to GitHub alongside the map files.
4. Select a property on the map to view matching photographs, when available.

The map does **not** automatically scrape or synchronise Webador photo albums. Check matches manually when captions or images change.

## 10. Updating and publishing

1. Back up the working repository or create a Git commit before making changes.
2. Replace **only the files changed** by an update, preserving all other files.
3. Commit changes to the branch/folder configured in GitHub Pages settings.
4. Wait for GitHub Pages to deploy, then refresh the standalone map and Webador embed.
5. Check the browser console if map layers or property data fail to load.

### Suggested regression checklist

- [ ] GitHub Pages loads with the Important Information notice.
- [ ] The notice closes only after confirmation and returns on reload.
- [ ] The Webador `?display=1` view works and hides maintenance controls.
- [ ] Google Sheet properties load; search and filters work.
- [ ] Property markers, popups and photographs behave correctly.
- [ ] Tunnel alignment and safeguarding overlays load.
- [ ] Queen’s Park official boundary displays correctly.
- [ ] Ward dropdown lists all five boroughs and allows selecting individual wards.
- [ ] Ward hover preview, persistent multi-selection, dropdown indicators and Clear highlights work.
- [ ] Touch interactions work on iPad/Safari.
- [ ] Property analysis and CSV export work.
- [ ] Published opening preferences are applied correctly.

## 11. Privacy, accuracy and publication

- Do not publish personal contact details, private correspondence or sensitive information in public property records or photograph captions.
- Verify coordinates and photo matches before publication.
- Identify the date and source of any official route or boundary dataset; published boundaries can change.
- Clearly distinguish **reported damage**, **estimated proximity** and **verified causation**.
- `noindex` does not make a site private, and search engines may take time to respect it.

## 12. Known constraints and verification status

This README describes the features present in the **latest supplied project ZIP** (`HS2-map-dropdown-style-fix.zip`) and the intended operation of those controls. JavaScript syntax checks performed during earlier updates are **not** a substitute for live browser testing. In particular, third-party ward-boundary availability, exact alignment intersections, iPad/Safari dropdown presentation and live Webador embedding should be checked after deployment.

---

**Project:** HS2 Map — Queen’s Park and neighbouring London wards  
**Documentation version:** 1.0 — 13 October 2026


## TBM progress timeline (30 November 2026)
Enable **TBM progress timeline (FOI)** in Layers or the Leaflet layer menu. The map control offers daily playback (22 July–16 September), machine selection and street details. Hollow pins are future crossings, solid pins completed, large pins in transit on the selected calendar day. No continuous machine position is inferred. Dates and times from FOI-26-6426 Annex A; timezone unconfirmed, arrival is cutterhead, departure is rear of machine. Madeleine did not cross Bravington Road. Karen's duplicated chainage 6136 is shown as one shared approximate pin. Coordinates are illustrative projections along existing provisional geometry using chainage differences from the western ward boundary (proxy for Kilburn Lane west); the northern line is assigned Madeleine using the annex date labels, not the provisional filenames. Verify positions against surveyed data before analytical use. The timeline does not filter property records: existing CSV parser has no structured first-noticed date field. Files: tbm-progress.js, tbm-progress.json, tbm-annex-a.pdf, index.html and styles.css. Existing app.js and property-analysis.js unchanged.

### TBM diagram and reference alignment update
The timeline now begins 21 July and includes independently selectable street records, page 1 diagram dots and undated dots. 92 visually digitised dot positions (52 dated dot records, including one uncertain paired label). No dates invented for unlabelled dots. Positions are approximately registered to the historical 2013 reference geometry; Madeleine uses the northern HS1 LINK as a visual proxy only, Karen the southern HS2 DOWN MAIN. Existing street locations snapped to the corresponding reference line, not surveyed crossing locations. The old provisional geometry is not used for displaying these markers. The diagram registration uses shared dates and prior approximate street positions, not surveyed control points. Do not use for precise property or settlement calculations.

### Named-road street markers
Large street rings are repositioned at intersections of the matching named OpenStreetMap road and the assigned historical reference line, selecting the crossing closest to the original approximate position. If no suitable intersection exists, a nearby point on the named road may be used and identified in its popup; if road geometry is unavailable, the original approximation remains explicitly labelled. This uses a live Overpass request with session caching and does not change the small PDF dots or official timings/chainages. Karen's duplicated chainage is retained but the two named streets are located independently where possible. The reference lines are not verified as-built alignments. Road geometry © OpenStreetMap contributors.

### Historical view and timeline status
The TBM layer opens in All historical records mode, without simulated status or date highlighting. Moving the slider, using Previous/Next, or pressing Play activates the historical date simulation. Street popups show the selected date and status separately from official transit data. All records restores the neutral view. Road placement and source data are unchanged.

### Playback-linked marker popups
During Play, visible dated PDF dots and street arrival rings open their attached popup in turn, for 1.8 seconds per marker. Multiple markers on the same calendar date are shown sequentially (display order is not an inferred time order). The selected date remains visible in the timeline panel; no separate top-of-map date overlay is displayed. Undated dots do not receive automatic popups. Automatic popups do not pan the map or pause playback; manual marker selection still pauses. Pause, All records, layer removal and playback completion close the automatic popup. Marker geometry and source data are unchanged.

### Show all dot dates
The timeline panel has an optional **Show all dot dates** checkbox, off on initial page load. It adds compact permanent date labels to visible dated PDF dots and arrival–departure ranges to visible street rings. Madeleine labels appear above markers and Karen labels below. Unlabelled PDF dots receive no permanent date; ambiguous dates retain a question mark. The switch respects machine and marker-type filters and works in historical and playback modes. It does not open popups, pause playback or alter the timeline date. Dense labels may overlap at lower zoom levels; zoom in or switch labels off. The preference is retained while the page remains open. All source records and positions are unchanged.


### TBM source-plan and road-crossing location review — 21 December 2026

This supersedes the earlier TBM positioning methods above. The official FOI dates, times and chainages are unchanged. All 92 source plan dots have been placed at the georeferenced centre of the visible source dot using the original embedded 1303 × 750 pixel Annex A map, with a two-dimensional affine registration fitted to 17 named street junctions from OpenStreetMap (3.27 m control-point fit RMS, 7.57 m maximum residual; not absolute positional accuracy). The two traces follow the actual diagram dot sequence, not the old 2013 reference alignments. The 17 recorded street transits use intersections of these diagram traces with the named road centrelines from the OSM road-network extract retrieved on 21 December 2026. Kilburn Lane west/east and Karen's Bravington Road/eastern Kilburn Lane positions are distinct, even though HS2 provides the same chainage (6136) for Karen's last two crossings. Where Oliphant Street intersects the trace more than once, the western crossing is selected based on the order of the Annex A street table. The street ring shows an indicative road-centre crossing; the arrival and rear-of-machine departure dates apply to the transit as a whole, not exact positions of the cutterhead at the ring. Madeleine's Bravington Road record remains Not crossed. The 11/12 August Karen date ambiguity and all unlabelled dots are preserved rather than guessed.

Coordinates are stored in tbm-progress.json; no live Overpass road lookup or browser-session cache is used. The optional coloured dashed Annex A reference traces are shown only with the timeline enabled; they are independent of the existing main map tunnel routes, property-distance calculations and property records. The Show all dot dates switch, playback and street selection are retained. The TBM location audit CSV lists old and revised stored coordinates, source pixels, official transit timings, road IDs and placement notes. Control junctions and transform are in the JSON metadata. Map coordinates remain approximate diagram-derived estimates, not verified as-built GIS or surveyed TBM cutterhead locations. Road data © OpenStreetMap contributors (https://www.openstreetmap.org/copyright).


### TBM timeline tunnel-line display alignment — 21 December 2026

The georeferenced Annex A upline and downline traces are now drawn as solid lines in the same colours as the Madeleine and Karen timeline markers. They use exactly the same unchanged coordinates as the road-alignment review. The previous historical 2013 and editable-route centrelines, and the editable-route indicative corridor, are drawn in a separate display pane and are temporarily hidden while the Annex A lines are shown. To compare the historical design and existing routes, enable **Compare previous tunnel lines** in the timeline panel; switching the timeline off, unchecking Annex A tunnel lines, or deselecting both machines restores the existing overlays as selected in Layers. No layer selection or saved public preference is changed by this display mode.

The historical 2013 lines differ from the diagram-derived dots and road markers by up to roughly 10.9 m in this section. The revised timeline lines pass through all the original diagram dots and within 0.01 m of the stored road-centre crossings (rounding only). This is geometric consistency, not surveyed positional accuracy. The Annex A trace is diagram-derived and local to Queen's Park; it is not an as-built surveyed alignment. Existing property distances, the selected property distance source, route editing, ward boundaries and official safeguarding overlays are unchanged. The property distance source may therefore still be a different line than the one shown in the TBM timeline; use the comparison switch to see those older routes.
