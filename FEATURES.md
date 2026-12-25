================================================================================
SPINSTYLE - FULL FEATURE LIST
================================================================================

ITEM CAPTURE AND LIVE SYNC
- Manual Page Capture: Toolbar popup buttons (Set as Top Row / Set as Bottom
  Row) grab visible listings from the active filtered ThredUp tab while
  preserving your chosen size, brand, color, and price filters.
- Automatic Live Polling: While the SpinStyle tab is open, it automatically
  scans open ThredUp tabs every 1.5 seconds, detects whether a page contains
  Tops or Bottoms, and appends newly loaded items across infinite scroll and
  pagination (Page 2, 3, etc.) with deduplication.
- Front-View Photo Detection: Inspects all image candidates within each product
  card and prioritizes front-facing photos over back or hover-state images.
- Brand, Size & Color Extraction: Parses brand name, garment size, and inferred
  color from listing metadata and card text.
- Non-Destructive Updates: Newly synced items are appended to the end of each
  list so whichever top or bottom you are currently viewing stays locked in
  place.

OUTFIT MATCHING STUDIO UI
- 5-Card Slide Wheel: Studio-style interface displaying the active Top and
  Bottom centered with two faded preview cards on each side. Click any side
  card to jump straight to it.
- Brand & Size Display: Shows Brand and Size badges directly on the active
  center card alongside price and direct ThredUp listing link.
- Mouse-Wheel and Trackpad Scrolling: Hover over either the Top or Bottom wheel
  and scroll up/down (or swipe left/right) to flip through items, with built-in
  throttling to prevent over-scrolling.
- Independent Scale Sliders: Zoom the active Top or Bottom image independently
  (0.7x to 1.4x) to better compare proportions.
- Lock-and-Shuffle Pairing: Lock either the Top or Bottom in place while
  shuffling only the unlocked row.
- Color & Price Cap Filters: Filter loaded items by color and set Max Top $,
  Max Bottom $, and Max Outfit Total $ caps. The live total badge highlights
  when a pair exceeds your budget, and Shuffle attempts to stay under the cap.
- Keyboard Shortcuts:
    Left / Right Arrow  - Previous / Next Top
    A / D               - Previous / Next Bottom
    R                   - Shuffle random outfit combo (respects locks & caps)
    S                   - Save current outfit and favorite on ThredUp
- Direct Item Management: Quick Remove button to dismiss individual items you
  rule out (remembered across live polls), plus direct links to open each
  listing on ThredUp.

SAVING, BOARDS & THREDUP INTEGRATION
- Saved Outfits Sidebar & Boards: Pin favorite combinations to a persistent
  local gallery showing side-by-side thumbnails, brand/size info, and combined
  outfit cost. Create custom Outfit Boards (e.g., Work, Weekend, Date Night),
  assign outfits to boards, and filter the sidebar by board.
- Real ThredUp Favoriting: Saving an outfit automatically opens both items in
  background tabs (using your logged-in Chrome session), clicks ThredUp's
  Favorite/Heart button, skips items already favorited, and closes the tabs
  automatically.
- Sold-Out / Stock Check: Check the currently paired items against ThredUp in
  background tabs to flag listings that have sold out.
- Cart Helper: Open both paired items and attempt to add them to your ThredUp
  cart.
- Share & Export: Copy a clean text summary (brand, size, price, combined total,
  and links) to your clipboard, or export the outfit as a standalone HTML card.
- Local Persistence: All captured items, saved outfits, boards, and dismissed
  items persist via chrome.storage.local until cleared.