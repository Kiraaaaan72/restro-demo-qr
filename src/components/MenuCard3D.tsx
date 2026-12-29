import { useState, type PointerEvent } from 'react';
import type { SheetMenuItem } from '../utils/menuSheet';

interface MenuCard3DProps {
  item: SheetMenuItem;
  index: number;
}

export function MenuCard3D({ item, index }: MenuCard3DProps) {
  const [flipped, setFlipped] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 35, active: false });

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 14;
    const rx = -(py - 0.5) * 12;
    setTilt({
      rx,
      ry,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 35, active: false });
  };

  const showImage = Boolean(item.imageUrl) && !imgFailed;

  return (
    <article
      className={`menu-card3d-scene${flipped ? ' is-flipped' : ''}`}
      style={{ animationDelay: `${Math.min(index * 45, 360)}ms` }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div
        className={`menu-card3d-tilt${tilt.active ? ' is-tilting' : ''}`}
        style={{
          transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
        }}
      >
        <div className="menu-card3d-inner">
          {/* Front Face */}
          <div
            className="menu-card3d-face menu-card3d-front"
            onClick={() => setFlipped(true)}
            role="button"
            tabIndex={0}
            aria-label={`View details for ${item.name}`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setFlipped(true);
              }
            }}
          >
            <div className="card3d-media">
              {showImage ? (
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="card3d-img"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                />
              ) : (
                <div className="card3d-fallback" aria-hidden="true">
                  <span className="card3d-monogram">{item.initials}</span>
                  <span className="card3d-fallback-cat">{item.category}</span>
                </div>
              )}
              <div className="card3d-media-scrim" aria-hidden="true" />
              <div
                className="card3d-glare"
                style={{
                  background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255, 240, 215, 0.28) 0%, transparent 62%)`,
                  opacity: tilt.active ? 1 : 0,
                }}
                aria-hidden="true"
              />
              <span className="card3d-price-float">{item.price}</span>
            </div>

            <div className="card3d-body">
              <span className="card3d-category">{item.category}</span>
              <h3 className="card3d-title">{item.name}</h3>
              <p className="card3d-desc">{item.description}</p>
              <div className="card3d-footer">
                <span className="card3d-hint">Tap to flip</span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 12a8 8 0 0 1 13.66-5.66L20 8.5M20 12a8 8 0 0 1-13.66 5.66L4 15.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <polyline
                    points="20 4 20 8.5 15.5 8.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <polyline
                    points="4 20 4 15.5 8.5 15.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Back Face */}
          <div
            className="menu-card3d-face menu-card3d-back"
            onClick={() => setFlipped(false)}
            role="button"
            tabIndex={0}
            aria-label={`Flip back to photo of ${item.name}`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setFlipped(false);
              }
            }}
          >
            <div className="card3d-back-top">
              <span className="card3d-back-brand">Cafe Ethernal</span>
              <span className="card3d-back-cat">{item.category}</span>
            </div>

            <div className="card3d-back-content">
              <h3 className="card3d-back-title">{item.name}</h3>
              <p className="card3d-back-desc">{item.description}</p>

              <div className="card3d-back-specs">
                <div className="card3d-spec-line">
                  <span className="card3d-spec-k">Menu Price</span>
                  <span className="card3d-spec-v">{item.price}</span>
                </div>
                <div className="card3d-spec-line">
                  <span className="card3d-spec-k">Prepared</span>
                  <span className="card3d-spec-v">Fresh to order</span>
                </div>
                <div className="card3d-spec-line">
                  <span className="card3d-spec-k">Service</span>
                  <span className="card3d-spec-v">Dine-in menu card</span>
                </div>
              </div>
            </div>

            <div className="card3d-back-footer">
              <span className="card3d-flip-label">Tap to return</span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
