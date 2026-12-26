================================================================================
SPINSTYLE - FULL FEATURE LIST
================================================================================

ITEM CAPTURE AND LIVE SYNC
- Manual Page Capture: Toolbar popup buttons capture Tops, Bottoms, Dresses,
  Shoes, and Bags/Accessories from the active filtered ThredUp tab while
  preserving your chosen size, brand, color, and price filters.
- Automatic Live Polling: While the SpinStyle tab is open, it automatically
  scans open ThredUp tabs every 1.5 seconds, detects the garment category, and
  appends newly loaded items across infinite scroll and pagination with
  deduplication.
- Front-View Photo Detection & Flip: Inspects all image candidates within each
  product card, prioritizes front-facing photos, filters out loading spinners
  and placeholders, and provides a Flip button to toggle to the alternate photo.
- Automatic Broken-Image Fallback: If a primary product image fails to load,
  stalls, or is a placeholder, SpinStyle automatically switches to its
  alternate photo. If no valid image can load, the item is skipped from the
  active carousel.
- Brand, Size & Color Extraction: Parses brand name (filtering out junk labels
  such as "image X of Y"), garment size, and inferred color from listing
  metadata and card text.
- Non-Destructive Updates: Newly synced items are appended to the end of each
  list so whichever item you are currently viewing stays locked in place.

OUTFIT MATCHING STUDIO UI
- Dual Outfit Modes: Switch between Tops + Bottoms and Dresses + Shoes/Bags
  right from the top header bar.
- 5-Card Slide Wheel: Studio-style interface displaying the active piece
  centered with faded preview cards on each side. Click any side card to jump
  straight to it.
- Studio View (Tuck / Layer / Silhouette Mode): Drag-and-drop overlay that
  removes card borders so you can overlap, tuck, and position garments freely.
- Build Around One Hero Piece: Click "Style This" on any active card to open a
  2x2 Mini Lookbook Grid showing 4 randomized pairings with it at once.
- Mix-and-Match Matrix: Open a clickable grid of combinations from your first
  4 filtered Tops & Bottoms (or Dresses & Shoes) to spot versatile pieces fast.
- Color-Harmony Highlighter: Toggle "Match Colors" in the swatch row to filter
  unlocked rows to complementary, neutral, or monochrome colors based on your
  locked or active anchor piece.
- Back / Forward Shuffle History & Auto-Shuffle Slideshow: Step backward and
  forward through your last 20 shuffled combos, or press Play to auto-shuffle
  every 2.5 seconds while respecting locks and price caps.
- Dark Mode & Collapsible Sidebar: Toggle between light and dark themes, and
  collapse the Saved Outfits sidebar to the right edge for more stage room.
- Brand & Size Display: Shows Brand and Size badges directly on the active
  center card alongside price and direct ThredUp listing link.
- Mouse-Wheel and Trackpad Scrolling: Hover over any wheel and scroll up/down
  (or swipe left/right) to flip through items, with built-in throttling.
- Independent Scale Sliders: Zoom each active row independently (0.7x to 1.4x)
  to compare garment proportions.
- Lock-and-Shuffle Pairing: Lock individual rows in place while shuffling only
  the unlocked rows.
- Color Swatches, Brand/Size/Sort & Price Cap Filters: Filter by clickable
  color swatches, search by brand, filter by size, sort by price or brand, and
  set Max Top/Dress $, Max Bottom/Shoe/Bag $, and Max Outfit Total $ caps.
- Keyboard Shortcuts:
    Left / Right Arrow  - Previous / Next Top (or Dress)
    A / D               - Previous / Next Bottom (or Shoes)
    Z / C               - Previous / Next Bags/Accessories
    R                   - Shuffle random outfit combo (respects locks & caps)
    [ / ]               - Previous / Next combo in Shuffle History
    Space               - Play / Pause Auto-Shuffle Slideshow
    S                   - Save current outfit and favorite on ThredUp
    Ctrl+Z              - Undo last removed item
    Esc                 - Close open modal overlay
- Direct Item Management: Quick Remove button (remembered across live polls),
  Undo Remove, Clear Sold, and direct links to open each listing on ThredUp.

SAVING, BOARDS & THREDUP INTEGRATION
- Saved Outfits Sidebar & Boards: Pin favorite combinations to a persistent
  local gallery showing thumbnails, brand info, outfit notes, combined cost,
  and up/down reordering. Create custom Outfit Boards, assign outfits, and
  filter the sidebar by board.
- This-or-That Showdown (A vs. B): Compare two saved outfits side by side and
  keep the winner while removing the runner-up.
- Cost-Per-Wear / Budget Planner: Check off multiple saved outfits to compute
  the deduplicated checkout total (shared pieces counted once) and estimate
  cost per wear.
- Real ThredUp Favoriting: Saving an outfit opens pieces in background tabs
  (using your logged-in Chrome session), clicks ThredUp's Favorite/Heart
  button, skips items already favorited, and closes the tabs automatically.
- Sold-Out / Stock Check & Board Sweep: Verify the currently paired items or
  sweep an entire saved board against ThredUp in background tabs to flag sold
  listings.
- Cart Helper: Open paired items and poll to click Add to Cart / Add to Bag on
  async ThredUp product pages.
- Share & Export: Copy a clean text summary to your clipboard, export the
  outfit as a standalone HTML card, or download a PNG collage.
- Local Persistence: All captured items, saved outfits, boards, theme/sidebar
  preferences, and dismissed items persist via chrome.storage.local.