================================================================================
SPINSTYLE - REVISION DOCUMENT (CHANGELOG)
================================================================================
Project: SpinStyle (Chrome Extension, Manifest V3)
Current Version: v2.1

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