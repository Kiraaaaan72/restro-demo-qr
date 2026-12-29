import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { initHeroCanvas } from './webgl/heroCanvas';
import {
  fetchMenuFromSheet,
  type SheetMenuItem,
} from './utils/menuSheet';
import { MenuCard3D } from './components/MenuCard3D';

type ViewMode = 'grid' | 'list';

function LedgerRow({ item }: { item: SheetMenuItem }) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(item.imageUrl) && !imgFailed;

  return (
    <div className="ledger-row">
      {showImage ? (
        <img
          src={item.imageUrl}
          alt={item.name}
          className="ledger-thumb"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <div className="ledger-thumb-fallback" aria-hidden="true">
          {item.initials}
        </div>
      )}
      <div className="ledger-info">
        <div className="ledger-name">{item.name}</div>
        <p className="ledger-desc">{item.description}</p>
      </div>
      <span className="ledger-price">{item.price}</span>
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [items, setItems] = useState<SheetMenuItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    return initHeroCanvas(heroCanvasRef.current);
  }, []);

  const loadMenu = useCallback(async (isRefresh = false, signal?: AbortSignal) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const nextItems = await fetchMenuFromSheet(signal);
      setItems(nextItems);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load the menu sheet right now.'
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadMenu(false, controller.signal);
    return () => controller.abort();
  }, [loadMenu]);

  const categories = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = ['All'];
    for (const item of items) {
      if (!seen.has(item.category)) {
        seen.add(item.category);
        list.push(item.category);
      }
    }
    return list;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const catMatch =
        selectedCategory === 'All' || item.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [items, selectedCategory, searchQuery]);

  const groupedItems = useMemo(() => {
    const map = new Map<string, SheetMenuItem[]>();
    for (const item of filteredItems) {
      const existing = map.get(item.category);
      if (existing) {
        existing.push(item);
      } else {
        map.set(item.category, [item]);
      }
    }
    return Array.from(map.entries());
  }, [filteredItems]);

  return (
    <>
      <div className="grain-overlay" aria-hidden="true" />

      {/* 1. Navbar with Cafe Ethernal title */}
      <header className="site-header" id="site-header">
        <div className="container header-inner">
          <a
            href="#top"
            className="brand-lockup"
            aria-label="Cafe Ethernal Home"
          >
            <svg
              className="brand-mark"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M5 10H16V15C16 17.7614 13.7614 20 11 20H10C7.23858 20 5 17.7614 5 15V10Z"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <path
                d="M16 11.5H17.5C18.8807 11.5 20 12.6193 20 14C20 15.3807 18.8807 16.5 17.5 16.5H16"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
              <path
                d="M8.5 6.5C8.5 5 9.5 4.5 9.5 3.5M12.5 6.5C12.5 5 13.5 4.5 13.5 3.5"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
            <span>Cafe Ethernal</span>
          </a>

          <nav className="header-nav" aria-label="Primary">
            <a href="#menu" className="nav-link">
              Menu
            </a>
            <a href="#about" className="nav-link">
              About
            </a>
            <a href="#location" className="nav-link">
              Location
            </a>
            <button
              type="button"
              className="theme-toggle"
              id="theme-toggle"
              aria-label="Toggle color theme"
              title="Switch light or dark theme"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            >
              <svg
                id="theme-icon-sun"
                width="18"
                height="18"
                viewBox="0 0 256 256"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="128"
                  cy="128"
                  r="56"
                  stroke="currentColor"
                  strokeWidth="18"
                />
                <line
                  x1="128"
                  y1="24"
                  x2="128"
                  y2="44"
                  stroke="currentColor"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
                <line
                  x1="128"
                  y1="212"
                  x2="128"
                  y2="232"
                  stroke="currentColor"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
                <line
                  x1="24"
                  y1="128"
                  x2="44"
                  y2="128"
                  stroke="currentColor"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
                <line
                  x1="212"
                  y1="128"
                  x2="232"
                  y2="128"
                  stroke="currentColor"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
                <line
                  x1="54"
                  y1="54"
                  x2="68"
                  y2="68"
                  stroke="currentColor"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
                <line
                  x1="188"
                  y1="188"
                  x2="202"
                  y2="202"
                  stroke="currentColor"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
                <line
                  x1="54"
                  y1="202"
                  x2="68"
                  y2="188"
                  stroke="currentColor"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
                <line
                  x1="188"
                  y1="68"
                  x2="202"
                  y2="54"
                  stroke="currentColor"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
              </svg>
              <svg
                id="theme-icon-moon"
                width="18"
                height="18"
                viewBox="0 0 256 256"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M210.69 158.18A96.78 96.78 0 0 1 192 160 96.11 96.11 0 0 1 96 64a96.78 96.78 0 0 1 1.82-18.69A96.04 96.04 0 1 0 210.69 158.18Z"
                  stroke="currentColor"
                  strokeWidth="18"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </nav>
        </div>
      </header>

      <main id="top">
        {/* Compact Roasted Espresso Header Band leading straight into the Menu */}
        <section className="menu-hero">
          <canvas
            ref={heroCanvasRef}
            id="hero-gl-canvas"
            className="hero-canvas"
            aria-hidden="true"
          />

          <div className="container menu-hero-inner">
            <div className="hero-copy">
              <div className="hero-kicker">
                <span>Digital Menu Card</span>
                <span className="meta-sep" aria-hidden="true">
                  ·
                </span>
                <span>Dine-In Kitchen &amp; Coffee</span>
              </div>
              <h1 className="hero-title">Cafe Ethernal Menu</h1>
              <p className="hero-sub">
                Explore handcrafted beverages, starters, comfort plates, and
                classics. Tap any 3D card to flip for full dish details.
              </p>
            </div>

            <div className="hero-search-row">
              <div className="search-box">
                <svg
                  className="search-icon"
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="11"
                    cy="11"
                    r="7"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <line
                    x1="16.5"
                    y1="16.5"
                    x2="21"
                    y2="21"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
                <input
                  type="search"
                  className="search-input"
                  placeholder="Search dishes, drinks, or categories..."
                  aria-label="Search menu items"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <button
                type="button"
                className={`refresh-btn${refreshing ? ' is-spinning' : ''}`}
                aria-label="Refresh menu from Google Sheet"
                title="Refresh menu items"
                disabled={refreshing || loading}
                onClick={() => void loadMenu(true)}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M21 12a9 9 0 1 1-2.64-6.36L21 8.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <polyline
                    points="21 3 21 8.5 15.5 8.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </div>
        </section>

        {/* 2. List / 3D Cards of Menu Items loaded live from Google Sheets */}
        <section id="menu" className="menu-section">
          <div className="container">
            <div className="menu-toolbar">
              <div
                className="category-bar"
                role="tablist"
                aria-label="Menu categories"
              >
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={selectedCategory === cat}
                    className={`cat-btn${
                      selectedCategory === cat ? ' is-active' : ''
                    }`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="view-controls">
                <span className="item-count">
                  {filteredItems.length}{' '}
                  {filteredItems.length === 1 ? 'item' : 'items'}
                </span>
                <div
                  className="segmented-control"
                  role="tablist"
                  aria-label="Menu layout view"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'grid'}
                    className={`seg-btn${viewMode === 'grid' ? ' is-active' : ''}`}
                    onClick={() => setViewMode('grid')}
                  >
                    3D Cards
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'list'}
                    className={`seg-btn${viewMode === 'list' ? ' is-active' : ''}`}
                    onClick={() => setViewMode('list')}
                  >
                    List View
                  </button>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="menu-grid3d" aria-busy="true">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="skeleton-card">
                    <div className="skeleton-media skeleton-shimmer" />
                    <div className="skeleton-body">
                      <div
                        className="skeleton-line skeleton-shimmer"
                        style={{ width: '35%' }}
                      />
                      <div
                        className="skeleton-line skeleton-shimmer"
                        style={{ width: '75%', height: '20px' }}
                      />
                      <div
                        className="skeleton-line skeleton-shimmer"
                        style={{ width: '92%' }}
                      />
                      <div
                        className="skeleton-line skeleton-shimmer"
                        style={{ width: '68%' }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="state-panel" role="alert">
                <h2 className="state-title">Could not load menu</h2>
                <p className="state-desc">{error}</p>
                <button
                  type="button"
                  className="btn-accent"
                  onClick={() => void loadMenu(false)}
                >
                  Try Again
                </button>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="state-panel">
                <h2 className="state-title">No matching dishes found</h2>
                <p className="state-desc">
                  Try clearing your search filter or picking another category.
                </p>
                <button
                  type="button"
                  className="btn-accent"
                  onClick={() => {
                    setSelectedCategory('All');
                    setSearchQuery('');
                  }}
                >
                  Show All Items
                </button>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="menu-grid3d">
                {filteredItems.map((item, idx) => (
                  <MenuCard3D key={item.id} item={item} index={idx} />
                ))}
              </div>
            ) : (
              <div className="menu-list-ledger">
                {groupedItems.map(([category, groupItems]) => (
                  <div key={category} className="ledger-group">
                    <div className="ledger-group-head">
                      <h2 className="ledger-group-title">{category}</h2>
                      <span className="ledger-group-count">
                        {groupItems.length}{' '}
                        {groupItems.length === 1 ? 'dish' : 'dishes'}
                      </span>
                    </div>
                    <div>
                      {groupItems.map((item) => (
                        <LedgerRow key={item.id} item={item} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 3. About Cafe Ethernal & Location */}
        <section id="about" className="about-section">
          <div className="container about-grid">
            <div className="about-copy">
              <span className="about-kicker">About Cafe Ethernal</span>
              <h2 className="about-title">
                Warm hospitality, crafted freshly every day.
              </h2>
              <p className="about-text">
                Cafe Ethernal brings together specialty coffee, classic Indian
                comfort favorites, and crisp kitchen plates under one calm roof.
                From morning masala chai and smooth cold coffee to tandoor
                starters, wood-fired pizza, and hearty main courses, every dish
                is cooked to order so you can slow down and enjoy your table.
              </p>

              <div className="about-highlights">
                <div className="highlight-item">
                  <span className="highlight-val">
                    {items.length > 0 ? items.length : '—'}
                  </span>
                  <span className="highlight-lbl">Dishes &amp; Drinks</span>
                </div>
                <div className="highlight-item">
                  <span className="highlight-val">
                    {categories.length > 1 ? categories.length - 1 : '—'}
                  </span>
                  <span className="highlight-lbl">Menu Sections</span>
                </div>
                <div className="highlight-item">
                  <span className="highlight-val">8 AM – 10 PM</span>
                  <span className="highlight-lbl">Open Daily</span>
                </div>
              </div>
            </div>

            <div className="location-scene" id="location">
              <div className="location-card3d">
                <div>
                  <span className="location-kicker">Visit Our Cafe</span>
                  <h3 className="location-name">Cafe Ethernal</h3>
                  <p className="location-address">
                    Kedgaon Road, Arangaon, Kedgaon,
                    <br />
                    Ahilyanagar, Maharashtra
                  </p>
                </div>

                <div className="location-details">
                  <div className="location-row">
                    <span className="location-k">Hours</span>
                    <span className="location-v">Daily · 8:00 AM – 10:00 PM</span>
                  </div>
                  <div className="location-row">
                    <span className="location-k">Service</span>
                    <span className="location-v">Dine-In Kitchen &amp; Cafe</span>
                  </div>
                  <div className="location-row">
                    <span className="location-k">Cuisine</span>
                    <span className="location-v">Cafe, Indian &amp; Tandoor</span>
                  </div>
                </div>

                <a
                  href="https://www.google.com/maps/search/?api=1&query=Cafe+Ethernal+Arangaon+Kedgaon+Maharashtra"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="map-btn"
                >
                  Open in Google Maps
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M7 17L17 7M17 7H8M17 7V16"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span className="footer-brand">Cafe Ethernal</span>
          <span>Digital Hotel &amp; Cafe Menu Card</span>
          <span>© 2026 Cafe Ethernal</span>
        </div>
      </footer>
    </>
  );
}
