================================================================================
SPINSTYLE - REVISION DOCUMENT (CHANGELOG)
================================================================================
Project: SpinStyle (Chrome Extension, Manifest V3)
Current Version: v2.4

--------------------------------------------------------------------------------
v1.0 - Initial Release
--------------------------------------------------------------------------------
- Created core extension files: manifest.json, popup.html, popup.css, popup.js,
  matcher.html, and matcher.js.
- Added manual capture of filtered ThredUp Tops and Bottoms to local storage.
- Built a basic stacked two-row carousel UI for matching outfits.

--------------------------------------------------------------------------------
v1.1 - Bug Fix and Feature Update
--------------------------------------------------------------------------------
- Broadened DOM scraping selectors to handle ThredUp card nesting variations.
- Added image candidate filtering to prioritize front-view photos over back or
  hover-state photos.
- Added live ThredUp Favoriting (added "tabs" permission) by automating
  heart-button clicks in background tabs.

--------------------------------------------------------------------------------
v1.2 - UI and Controls Upgrade
--------------------------------------------------------------------------------
- Redesigned matcher.html with a studio-style layout and Saved Outfits sidebar.
- Added live combined total price badge for the displayed top and bottom.
- Added Shuffle button and individual item Remove buttons.
- Added keyboard shortcuts: Left/Right Arrows (Tops), A/D (Bottoms),
  R (Shuffle), and S (Save Outfit).

--------------------------------------------------------------------------------
v1.3 - Experimental (Reverted)
--------------------------------------------------------------------------------
- Tested automatic split-view window resizing on launch; reverted in favor of
  standard new-tab behavior.
- Tested an injected sync.js content script with an on-screen status badge;
  reverted in favor of active tab polling.

--------------------------------------------------------------------------------
v2.0 - Major Update & Rebrand
--------------------------------------------------------------------------------
- Rebranded extension to SpinStyle for ThredUp shoppers.
- Removed content_scripts dependency from manifest.json.
- Added active tab polling (every 1.5 seconds) inside matcher.js to
  continuously append newly loaded items across infinite scroll and Page 2+
  navigation without resetting the currently viewed items.
- Added mouse-wheel and trackpad scrolling directly over the Top and Bottom
  image cards with throttling to prevent skipping past items.

--------------------------------------------------------------------------------
v2.1 - Studio Wheel, Brand/Size, Filters & Boards Update
--------------------------------------------------------------------------------
- Upgraded the stacked carousel into a 5-card slide wheel showing the active
  item centered with two faded previous and two faded next cards on each side,
  plus click-to-jump navigation.
- Expanded scraper.js to extract Brand, Size, and inferred Color for each item.
- Displayed Brand and Size pills directly on the active center card.
- Added Filter Strip with Color filter and Price Caps (Max Top $, Max Bottom $,
  and Max Outfit Total $) respected by both browsing and Shuffle.
- Added Lock Top / Lock Bottom buttons for lock-and-shuffle pairing.
- Added independent Top and Bottom Scale sliders to adjust garment zoom for
  proportion matching.
- Added Outfit Boards in the Saved Outfits sidebar (create custom boards,
  assign saved combos to boards, and filter by board).
- Added Stock / Sold-Out Check button to verify availability on ThredUp in
  background tabs and flag sold items.
- Added Cart Helper button to open paired items and attempt Add to Cart actions.
- Added Share (clipboard text summary with links/prices) and Export Card
  (downloadable standalone HTML outfit card).

--------------------------------------------------------------------------------
v2.2 - Dresses/Shoes/Bags Mode & Color Swatches
--------------------------------------------------------------------------------
- Added dual mode toggle in header: Tops + Bottoms and Dresses + Shoes/Bags.
- Added full-width Dresses wheel above side-by-side Shoes and Bags/Accessories
  wheels with keyboard shortcuts (Z/C for Bags/Accessories).
- Replaced the color dropdown with clickable color swatch circles.
- Expanded scraper.js to classify garments into dresses, shoes, accessories,
  bottoms, and tops while filtering out junk brand labels ("image X of Y").

--------------------------------------------------------------------------------
v2.3 - Dark Mode, PNG Export, Undo, Sidebar Collapse & Image Fallback
--------------------------------------------------------------------------------
- Added Dark Mode toggle persisted in chrome.storage.local.
- Made the Saved Outfits sidebar collapsible to the right side with persistent
  state.
- Added Brand search, Size dropdown, Sort selector (Newest, Price Low/High,
  Brand A-Z), and Reset button in the filter strip.
- Added Front/Back Flip button on active cards when a second image exists.
- Added Undo Remove button (Ctrl+Z) with a 25-item undo stack.
- Added Clear Sold button and Check Board Stock sweep for saved outfits.
- Added outfit notes and up/down reordering inside Saved Outfits boards.
- Added Export PNG collage generator alongside Export HTML card.
- Upgraded Cart Helper with polling for async ThredUp product pages.
- Added placeholder/spinner image filtering in scraper.js and automatic
  fallback to alternate images (or skipping) in matcher.js when a primary
  image fails, stalls, or is a loading placeholder.

--------------------------------------------------------------------------------
v2.4 - Outfit Studio Suite
--------------------------------------------------------------------------------
- Added Back / Forward Shuffle History (Prev/Next buttons beside Shuffle, plus
  [ and ] keyboard shortcuts) with a 20-combo history stack.
- Added Auto-Shuffle Slideshow (Play/Pause button, plus Space shortcut) that
  advances to a new random outfit every 2.5 seconds while respecting locks,
  filters, and price caps.
- Added Color-Harmony Highlighter (Match Colors toggle in the swatch row) to
  filter unlocked rows to complementary, neutral, or monochrome colors based on
  the locked or active anchor piece.
- Added Tuck / Layer / Silhouette Studio View (drag-and-drop overlay without
  card borders so garments can be tucked, layered, or overlapped freely).
- Added Build Around One Hero Piece ("Style This" button on active cards) to
  open a 2x2 Mini Lookbook Grid showing 4 randomized pairings at once.
- Added Mix-and-Match Matrix modal showing a clickable grid of combinations
  from the first 4 filtered Tops & Bottoms (or Dresses & Shoes).
- Added This-or-That Showdown (A vs. B Compare button in Saved Outfits
  sidebar) with one-click Keep Winner actions.
- Added Cost-Per-Wear / Budget Planner modal in the Saved Outfits sidebar to
  calculate deduplicated checkout totals (shared pieces counted once) and
  cost per wear.