"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/services/api";
import { OptimizedImage } from "@/components/common/OptimizedImage";
import { ArrowLeft, Volume2, VolumeX, Heart, Send, MoreHorizontal, ShoppingBag, BadgeCheck } from "lucide-react";

type ReelProduct = {
  catalogItem?: { id: string; name?: string; itemType?: string; imageUrl?: string | null } | null;
};
type SupplierReel = {
  id: string;
  title: string;
  videoUrl: string;
  durationSeconds: number;
  organization: {
    id: string;
    name: string;
    verificationStatus?: string;
    businessType?: string | null;
    businessMedia?: { url: string }[];
  };
  products?: ReelProduct[];
};
type FeedResponse = { items?: SupplierReel[]; total?: number };

function getViewerKey() {
  const keyName = "sg_reel_viewer_key";
  let key = window.localStorage.getItem(keyName);
  if (!key) {
    key = `buyer-${Date.now()}-${Math.random().toString(36).slice(2, 14)}`;
    window.localStorage.setItem(keyName, key);
  }
  return key;
}

export default function ViralTrendsReels() {
  const router = useRouter();
  const [reels, setReels] = useState<SupplierReel[]>([]);
  const [total, setTotal] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [dragStart, setDragStart] = useState<number | null>(null);
  const [likedReels, setLikedReels] = useState<string[]>([]);
  const [moreMenuReel, setMoreMenuReel] = useState<string | null>(null);
  const [shopNotice, setShopNotice] = useState("");
  const viewerListRef = useRef<HTMLDivElement | null>(null);
  const viewerHistoryPushedRef = useRef(false);

  const closeViewer = useCallback(() => {
    if (viewerHistoryPushedRef.current && typeof window !== "undefined" && window.history.state?.sgReelViewer === true) {
      window.history.back();
      return;
    }
    viewerHistoryPushedRef.current = false;
    setViewerOpen(false);
  }, []);


  const track = useCallback(async (reelId: string, eventType: "IMPRESSION" | "VIEW" | "CLICK", watchSeconds = 0) => {
    try {
      const viewerKey = getViewerKey();
      const eventKey = `${viewerKey}-${reelId}-${eventType}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await api.post(`/reels/${encodeURIComponent(reelId)}/events`, { eventKey, viewerKey, eventType, watchSeconds });
    } catch {
      // Analytics must never interrupt playback.
    }
  }, []);

  const loadReels = useCallback(async () => {
    setLoading(true);
    try {
      const viewerKey = getViewerKey();
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      const result = await api.get<FeedResponse>(`/reels/feed?limit=5&seed=${encodeURIComponent(seed)}&viewerKey=${encodeURIComponent(viewerKey)}`);
      const items = Array.isArray(result?.items) ? result.items : [];
      setReels(items);
      setTotal(Number(result?.total || 0));
      setActiveIndex(items.length > 1 ? 1 : 0);
    } catch {
      setReels([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadReels(); }, [loadReels]);

  // Only the centre card plays automatically. Side cards remain paused.
  // When the carousel moves, the newly-centred Reel starts muted and loops.
  useEffect(() => {
    const cards = document.querySelectorAll<HTMLVideoElement>(".sg-viral-card video");
    cards.forEach((video) => {
      const isCentreCard = Boolean(video.closest(".sg-viral-card.is-active"));
      if (viewerOpen || !isCentreCard) {
        video.pause();
        return;
      }
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      const playback = video.play();
      if (playback && typeof playback.catch === "function") {
        playback.catch(() => {
          // Autoplay may be blocked by browser policy until a user gesture.
        });
      }
    });
    return () => {
      cards.forEach((video) => video.pause());
    };
  }, [reels, activeIndex, viewerOpen]);

  useEffect(() => {
    const reel = reels[activeIndex];
    if (!reel || viewerOpen) return;
    void track(reel.id, "IMPRESSION");
    const timer = window.setTimeout(() => { void track(reel.id, "VIEW", 3); }, 3000);
    return () => window.clearTimeout(timer);
  }, [reels, activeIndex, viewerOpen, track]);

  useEffect(() => {
    if (!viewerOpen) return;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handlePopState = () => { viewerHistoryPushedRef.current = false; setViewerOpen(false); };
    window.addEventListener("popstate", handlePopState);
    return () => { document.body.style.overflow = oldOverflow; window.removeEventListener("popstate", handlePopState); };
  }, [viewerOpen]);

  useEffect(() => {
    if (!viewerOpen) return;
    const active = reels[viewerIndex];
    if (!active) return;
    void track(active.id, "IMPRESSION");
    const timer = window.setTimeout(() => { void track(active.id, "VIEW", 3); }, 3000);
    return () => window.clearTimeout(timer);
  }, [viewerOpen, viewerIndex, reels, track]);

  const openSupplier = (reel: SupplierReel) => {
    void track(reel.id, "CLICK");
    const productId = reel.products?.find((item) => item.catalogItem?.id)?.catalogItem?.id;
    const guestSuffix = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("guest") === "1" ? "?guest=1" : "";
    if (productId) {
      router.push(`/buyer/products/${encodeURIComponent(productId)}${guestSuffix}`);
      return;
    }
    router.push(`/buyer/supplier/${encodeURIComponent(reel.organization.id)}${guestSuffix}`);
  };

  const openViewerAt = (index: number) => {
    if (typeof window !== "undefined" && !viewerHistoryPushedRef.current) {
      window.history.pushState({ ...(window.history.state || {}), sgReelViewer: true }, "", window.location.href);
      viewerHistoryPushedRef.current = true;
    }
    setViewerIndex(index);
    setMuted(true);
    setViewerOpen(true);
  };

  useEffect(() => {
    if (!viewerOpen) return;
    const videos = viewerListRef.current?.querySelectorAll<HTMLVideoElement>("video") ?? [];
    videos.forEach((video, index) => {
      video.muted = muted;
      video.loop = true;
      if (index === viewerIndex) {
        void video.play().catch(() => undefined);
      } else {
        video.pause();
      }
    });
    return () => videos.forEach((video) => video.pause());
  }, [viewerOpen, viewerIndex, muted]);

  useEffect(() => {
    if (!viewerOpen || !viewerListRef.current) return;
    const list = viewerListRef.current;
    list.scrollTo({ top: viewerIndex * list.clientHeight, behavior: "auto" });
  }, [viewerOpen]);

  const shopReel = (reel: SupplierReel) => {
    const productId = reel.products?.find((item) => item.catalogItem?.id)?.catalogItem?.id;
    void track(reel.id, "CLICK");
    const guestSuffix = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("guest") === "1" ? "?guest=1" : "";
    if (productId) router.push(`/buyer/products/${encodeURIComponent(productId)}${guestSuffix}`);
    else setShopNotice("This supplier has not linked a product to this Reel yet.");
  };

  const shareReel = async (reel: SupplierReel) => {
    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) await navigator.share({ title: reel.title, text: reel.organization.name, url: shareUrl });
      else if (navigator.clipboard) await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Share sheet dismissed; no action needed.
    }
  };

  const toggleLike = (reelId: string) => {
    setLikedReels((current) => current.includes(reelId) ? current.filter((id) => id !== reelId) : [...current, reelId]);
  };

  const move = (direction: -1 | 1) => {
    if (reels.length < 2) return;
    setActiveIndex((current) => (current + direction + reels.length) % reels.length);
  };

  const visibleCards = useMemo(() => {
    if (!reels.length) return [];
    const count = Math.min(3, reels.length);
    return Array.from({ length: count }, (_, slot) => {
      const offset = count === 1 ? 0 : count === 2 ? slot : slot - 1;
      return { reel: reels[(activeIndex + offset + reels.length) % reels.length], offset };
    });
  }, [reels, activeIndex]);

  return (
    <>
      <section className="sg-viral-section" aria-label="Viral supplier trends">
        <div className="sg-viral-heading">
          <div className="sg-viral-title-wrap">
            <h2><span>Viral</span> Trends</h2>
            <p>Discover what’s trending in fashion this week</p>
          </div>
          <button className="sg-viral-watch" type="button" disabled={reels.length === 0} onClick={() => openViewerAt(0)}>
            <span className="sg-viral-play">▶</span> Watch All <span aria-hidden="true">→</span>
          </button>
        </div>

        <div
          className="sg-viral-deck"
          onTouchStart={(event) => setDragStart(event.touches[0]?.clientX ?? null)}
          onTouchEnd={(event) => {
            if (dragStart === null) return;
            const delta = event.changedTouches[0].clientX - dragStart;
            if (Math.abs(delta) > 38) move(delta < 0 ? 1 : -1);
            setDragStart(null);
          }}
          onPointerDown={(event) => { if (event.pointerType === "mouse") setDragStart(event.clientX); }}
          onPointerUp={(event) => {
            if (dragStart === null) return;
            const delta = event.clientX - dragStart;
            if (Math.abs(delta) > 38) move(delta < 0 ? 1 : -1);
            setDragStart(null);
          }}
        >
          {reels.length > 0 ? visibleCards.map(({ reel, offset }) => {
            const logo = reel.organization.businessMedia?.[0]?.url;
            const side = offset !== 0;
            return (
              <article
                key={reel.id}
                className={`sg-viral-card ${side ? "is-side" : "is-active"} ${offset < 0 ? "is-left" : offset > 0 ? "is-right" : ""}`}
                onClick={() => side ? move(offset < 0 ? -1 : 1) : openViewerAt(activeIndex)}
                aria-label={`${reel.title} by ${reel.organization.name}`}
              >
                <video
                  src={reel.videoUrl}
                  muted
                  loop
                  playsInline
                  autoPlay={!side}
                  preload={side ? "metadata" : "auto"}
                  poster={logo || undefined}
                />
                <div className="sg-viral-shade" />
                <div className="sg-viral-card-top">
                  <span className="sg-viral-shared">▶ Most Shared</span>
                  {reel.organization.verificationStatus === "APPROVED" && <span className="sg-viral-verified">✓ Verified</span>}
                </div>
                <div className="sg-viral-card-bottom">
                  <strong>{reel.title}</strong>
                  <span className="sg-viral-supplier">
                    {logo ? <OptimizedImage src={logo} alt={reel.organization.name} preset="avatar" width={24} height={24} /> : <span className="sg-viral-logo-fallback">S</span>}
                    {reel.products?.length ? `${reel.products.length} looks · ` : ""}{reel.organization.name}
                  </span>
                  <button type="button" className="sg-viral-shop" onClick={(event) => { event.stopPropagation(); openSupplier(reel); }}>
                    {reel.products?.some((item) => item.catalogItem?.id) ? "View Product" : "View Supplier"} <span>→</span>
                  </button>
                </div>
              </article>
            );
          }) : (
            <div className="sg-viral-empty-deck" aria-live="polite">
              <div className="sg-viral-empty-card sg-viral-empty-left"><span>New season</span><strong>Fashion finds</strong></div>
              <div className="sg-viral-empty-card sg-viral-empty-right"><span>Supplier stories</span><strong>Behind the craft</strong></div>
              <div className="sg-viral-empty-card sg-viral-empty-active">
                <div className="sg-viral-empty-top"><span>▶ Supplier Reels</span><span>✦ STITCHGRID</span></div>
                <div className="sg-viral-empty-copy">
                  <span className="sg-viral-empty-play">▶</span>
                  <strong>{loading ? "Loading supplier trends..." : "Discover supplier stories"}</strong>
                  <small>{loading ? "Finding approved supplier videos" : "Approved supplier videos will appear here"}</small>
                </div>
                <span className="sg-viral-empty-bottom">Fashion • Fabrics • Manufacturing</span>
              </div>
            </div>
          )}
        </div>

        <div className="sg-viral-footer">
          <div className="sg-viral-dots">
            {reels.slice(0, 5).map((reel, index) => <button key={reel.id} type="button" aria-label={`Show trend ${index + 1}`} className={index === activeIndex ? "active" : ""} onClick={() => setActiveIndex(index)} />)}
          </div>
          <span>{total} approved supplier {total === 1 ? "reel" : "reels"}</span>
        </div>
      </section>

      {viewerOpen && (
        <div className="sg-viral-viewer" role="dialog" aria-modal="true" aria-label="Supplier reels">

          <header className="sg-viral-viewer-header"><button type="button" aria-label="Close reels" onClick={closeViewer}><ArrowLeft size={23}/></button><strong>STITCH<span>GRID</span></strong><button type="button" aria-label="Toggle sound" onClick={() => setMuted((value) => !value)}>{muted ? <VolumeX size={21}/> : <Volume2 size={21}/>}</button></header>
          <div className="sg-viral-viewer-list" ref={viewerListRef} onScroll={(event) => {
            const node = event.currentTarget;
            const next = Math.round(node.scrollTop / node.clientHeight);
            if (next !== viewerIndex) setViewerIndex(Math.max(0, Math.min(reels.length - 1, next)));
          }}>
            {reels.map((reel, index) => (
              <div className="sg-viral-viewer-slide" key={reel.id}>
                <video src={reel.videoUrl} muted={muted} loop playsInline autoPlay={index === viewerIndex} preload={Math.abs(index - viewerIndex) <= 1 ? "auto" : "none"} />
                <div className="sg-viral-shade" />
                <div className="sg-viral-viewer-actions">
                  <button type="button" aria-label="Like Reel" onClick={() => toggleLike(reel.id)}><Heart size={29} fill={likedReels.includes(reel.id) ? "currentColor" : "none"} className={likedReels.includes(reel.id) ? "liked" : ""}/><small>{likedReels.includes(reel.id) ? "Liked" : "Like"}</small></button>
                  <button type="button" aria-label="Share Reel" onClick={() => void shareReel(reel)}><Send size={27}/><small>Share</small></button>
                  <button type="button" aria-label="More options" onClick={() => setMoreMenuReel(current => current === reel.id ? null : reel.id)}><MoreHorizontal size={29}/><small>More</small></button>
                </div>
                {moreMenuReel === reel.id && <div className="sg-viral-more-menu">
                  <button type="button" onClick={() => { void shareReel(reel); setMoreMenuReel(null); }}>Share this Reel</button>
                  <button type="button" onClick={() => { setShopNotice("Open a linked product to view the supplier storefront."); setMoreMenuReel(null); }}>Visit supplier profile</button>
                  <button type="button" onClick={() => setMoreMenuReel(null)}>Cancel</button>
                </div>}
                {shopNotice && <div className="sg-viral-shop-notice" role="status">{shopNotice}<button type="button" onClick={() => setShopNotice("")}>×</button></div>}
                <div className="sg-viral-viewer-info">
                  <button className="sg-viral-viewer-name" type="button" onClick={() => setShopNotice("Open a linked product to view the supplier storefront.")}> 
                    {reel.organization.businessMedia?.[0]?.url ? <OptimizedImage src={reel.organization.businessMedia[0].url} alt={reel.organization.name} preset="avatar" width={34} height={34} /> : <span className="sg-viral-viewer-avatar">S</span>}
                    <span>{reel.organization.name}</span>{reel.organization.verificationStatus === "APPROVED" && <b><BadgeCheck size={15}/></b>}
                  </button>
                  <strong className="sg-viral-viewer-category">{reel.products?.find(item => item.catalogItem)?.catalogItem?.itemType || reel.organization.businessType || "Supplier story"}</strong>
                  <p>{reel.title}</p>
                  <button className="sg-viral-viewer-shop" type="button" onClick={() => shopReel(reel)}><ShoppingBag size={18}/> Shop Now <span>→</span></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <style jsx global>{`
        .sg-viral-section{width:100%;padding:18px 16px 14px;background:#fff;overflow:hidden}
        .sg-viral-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 auto 10px;max-width:516px}
        .sg-viral-title-wrap h2{margin:0;font-size:16px;font-weight:700;color:#17181c;font-style:italic}
        .sg-viral-title-wrap h2 span{color:#d68b0e}
        .sg-viral-title-wrap p{margin:4px 0 0;font-size:12px;line-height:1.35;color:#77736d;max-width:190px}
        .sg-viral-watch{flex-shrink:0;border:1px solid #d8a43b;border-radius:24px;padding:7px 10px;background:#fff;color:#9b690d;font-size:11px;font-weight:700;display:flex;align-items:center;gap:6px}
        .sg-viral-play{width:17px;height:17px;border-radius:50%;background:#d68b0e;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:8px}
        .sg-viral-deck{position:relative;max-width:516px;height:365px;margin:0 auto;touch-action:pan-y;user-select:none}
        .sg-viral-watch:disabled{opacity:.78;cursor:default}
        .sg-viral-empty-deck{position:relative;max-width:516px;height:365px;margin:0 auto;overflow:hidden}
        .sg-viral-empty-card{position:absolute;top:8px;width:min(62%,248px);height:340px;border-radius:22px;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:18px;color:#fff;box-shadow:0 12px 28px rgba(30,24,16,.16)}
        .sg-viral-empty-left{left:50%;transform:translateX(calc(-50% - 68px)) rotate(-7deg) scale(.88);background:linear-gradient(145deg,#b9a18a,#594d43 58%,#2d2925);opacity:.9}
        .sg-viral-empty-right{left:50%;transform:translateX(calc(-50% + 68px)) rotate(7deg) scale(.88);background:linear-gradient(145deg,#d6b18a,#7d5b3d 55%,#30251e);opacity:.9}
        .sg-viral-empty-active{left:50%;transform:translateX(-50%);z-index:2;background:linear-gradient(155deg,#d7c4aa 0%,#8d7862 45%,#29231f 100%);border:1px solid rgba(255,255,255,.8);align-items:center;text-align:center}
        .sg-viral-empty-top,.sg-viral-empty-bottom{width:100%;display:flex;justify-content:space-between;gap:8px;font-size:9px;font-weight:700;text-shadow:0 1px 3px #000}
        .sg-viral-empty-copy{display:grid;justify-items:center;gap:10px;text-shadow:0 1px 4px #000}
        .sg-viral-empty-copy strong{font-size:17px;line-height:1.2}
        .sg-viral-empty-copy small{font-size:11px;line-height:1.4;max-width:175px;color:rgba(255,255,255,.9)}
        .sg-viral-empty-play{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:#d68b0e;color:white;box-shadow:0 4px 15px rgba(0,0,0,.2)}
        .sg-viral-card{position:absolute;top:8px;left:50%;width:min(62%,248px);height:340px;transform:translateX(-50%);border-radius:22px;overflow:hidden;background:#292722;box-shadow:0 12px 28px rgba(30,24,16,.2);transition:transform .28s ease,opacity .28s ease;cursor:pointer}
        .sg-viral-card video,.sg-viral-viewer-slide video{width:100%;height:100%;object-fit:cover;display:block}
        .sg-viral-card.is-left{transform:translateX(calc(-50% - 68px)) rotate(-7deg) scale(.88);z-index:1;opacity:.9}
        .sg-viral-card.is-right{transform:translateX(calc(-50% + 68px)) rotate(7deg) scale(.88);z-index:1;opacity:.9}
        .sg-viral-card.is-active{z-index:3}
        .sg-viral-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.26),transparent 38%,rgba(0,0,0,.7));pointer-events:none}
        .sg-viral-card-top{position:absolute;top:12px;left:10px;right:10px;display:flex;justify-content:space-between;gap:6px}
        .sg-viral-shared,.sg-viral-verified{padding:5px 8px;border-radius:20px;background:rgba(30,30,30,.65);color:#fff;font-size:9px;font-weight:700;white-space:nowrap}
        .sg-viral-verified{background:rgba(70,70,70,.7)}
        .sg-viral-card-bottom{position:absolute;left:12px;right:12px;bottom:12px;color:#fff;display:grid;gap:8px}
        .sg-viral-card-bottom>strong{font-size:16px;line-height:1.15;text-shadow:0 1px 3px #000}
        .sg-viral-supplier{display:flex;align-items:center;gap:6px;font-size:10px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .sg-viral-supplier img,.sg-viral-logo-fallback{width:24px;height:24px;border-radius:50%;object-fit:cover;background:#f8e0c8;color:#8c5d0b;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
        .sg-viral-shop{border:0;border-radius:9px;background:rgba(255,255,255,.18);color:#fff;padding:8px 10px;font-size:11px;font-weight:700;display:flex;justify-content:center;align-items:center;gap:8px;backdrop-filter:blur(8px)}
        .sg-viral-footer{max-width:516px;margin:0 auto;display:flex;align-items:center;justify-content:center;gap:14px;min-height:20px}
        .sg-viral-footer>span{font-size:10px;color:#8a857e}
        .sg-viral-dots{display:flex;align-items:center;gap:6px}
        .sg-viral-dots button{width:6px;height:6px;padding:0;border:0;border-radius:8px;background:#ddd3c6}
        .sg-viral-dots button.active{width:22px;background:#d68b0e}
        .sg-viral-loading{height:340px;max-width:516px;margin:0 auto;border-radius:20px;background:linear-gradient(90deg,#f4f0ea,#fff,#f4f0ea);background-size:200% 100%;animation:sgViralPulse 1.2s infinite}
        @keyframes sgViralPulse{to{background-position:-200% 0}}
        .sg-viral-viewer{position:fixed;z-index:99999;inset:0;background:#090909;color:#fff}
        .sg-viral-viewer-list{height:100%;overflow-y:auto;scroll-snap-type:y mandatory}
        .sg-viral-viewer-slide{position:relative;height:100dvh;scroll-snap-align:start;background:#111}
        .sg-viral-viewer-info{position:absolute;left:18px;right:18px;bottom:max(28px,env(safe-area-inset-bottom));display:grid;gap:9px;z-index:2}.sg-viral-viewer-header{position:absolute;z-index:5;top:0;left:0;right:0;height:70px;padding:env(safe-area-inset-top) 18px 0;display:flex;align-items:center;justify-content:space-between;background:linear-gradient(180deg,rgba(0,0,0,.72),rgba(0,0,0,.24),transparent)}.sg-viral-viewer-header button{border:1px solid rgba(255,255,255,.12);background:rgba(0,0,0,.42);color:white;border-radius:50%;width:40px;height:40px;display:grid;place-items:center}.sg-viral-viewer-header strong{font-size:18px;letter-spacing:.4px;text-shadow:0 2px 8px #000}.sg-viral-viewer-header strong span{color:#d68b0e}.sg-viral-viewer-shop{width:100%;border:0;border-radius:13px;padding:14px 16px;background:linear-gradient(100deg,#bd7807,#e5a20f);color:#fff;font-size:15px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 7px 22px rgba(0,0,0,.28)}.sg-viral-viewer-shade{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,.18),transparent 35%,rgba(0,0,0,.2) 56%,rgba(0,0,0,.78))}.sg-viral-more-menu{position:absolute;right:15px;bottom:255px;z-index:6;min-width:185px;padding:7px;border:1px solid rgba(255,255,255,.18);border-radius:14px;background:rgba(25,23,20,.94);box-shadow:0 12px 35px rgba(0,0,0,.35);backdrop-filter:blur(14px)}.sg-viral-more-menu button{display:block;width:100%;padding:11px 10px;border:0;border-radius:9px;background:transparent;color:#fff;text-align:left;font-size:12px;font-weight:650}.sg-viral-more-menu button:active{background:rgba(255,255,255,.12)}.sg-viral-shop-notice{position:absolute;z-index:8;left:16px;right:16px;bottom:205px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border:1px solid rgba(255,255,255,.18);border-radius:12px;background:rgba(22,20,18,.94);color:#fff;font-size:12px;line-height:1.4;box-shadow:0 8px 24px rgba(0,0,0,.3)}.sg-viral-shop-notice button{flex-shrink:0;border:0;background:transparent;color:#fff;font-size:20px}
        .sg-viral-viewer-actions{position:absolute;right:16px;bottom:205px;z-index:4;display:grid;gap:20px}
        .sg-viral-viewer-actions button{display:grid;justify-items:center;gap:3px;border:0;background:transparent;color:#fff;font-size:29px;text-shadow:0 1px 5px #000}
        .sg-viral-viewer-actions small{font-size:10px;font-weight:700}
        .sg-viral-viewer-actions .liked{color:#ff526b}
        .sg-viral-viewer-info{left:18px;right:18px;bottom:28px;gap:9px}
        .sg-viral-viewer-name{display:flex;align-items:center;gap:8px;width:max-content;max-width:100%;border:0;background:transparent;color:#fff;text-align:left;font-size:14px;font-weight:750}
        .sg-viral-viewer-name img,.sg-viral-viewer-avatar{width:34px;height:34px;flex-shrink:0;border-radius:50%;object-fit:cover;background:#f8e0c8;color:#8b5c0b;display:grid;place-items:center}
        .sg-viral-viewer-name b{display:grid;place-items:center;width:17px;height:17px;border-radius:50%;background:#d68b0e;color:#fff;font-size:10px}
        .sg-viral-viewer-category{color:#fff;font-size:14px;font-weight:800}
        .sg-viral-viewer-info p{margin:0;color:#fff;font-size:13px;line-height:1.4}
        .sg-viral-viewer-shop{min-height:50px;margin-top:5px;border:0;border-radius:13px;background:#d68b0e;color:#fff;font-size:15px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 6px 18px rgba(0,0,0,.22)}
        .sg-viral-viewer-shop:disabled{opacity:.55}
        .sg-viral-viewer-info h3{margin:0;font-size:22px}
        .sg-viral-viewer-name{font-size:13px;font-weight:700}
        .sg-viral-close,.sg-viral-mute{position:absolute;z-index:2;top:18px;border:1px solid rgba(255,255,255,.4);border-radius:30px;background:rgba(0,0,0,.4);color:#fff;padding:7px 12px}
        .sg-viral-close{right:16px;font-size:25px;line-height:20px}
        .sg-viral-mute{right:64px;font-size:11px}
        @media(min-width:768px){.sg-viral-section{display:none}}
        @media(max-width:360px){.sg-viral-card{width:66%}.sg-viral-card.is-left{transform:translateX(calc(-50% - 54px)) rotate(-7deg) scale(.84)}.sg-viral-card.is-right{transform:translateX(calc(-50% + 54px)) rotate(7deg) scale(.84)}.sg-viral-deck,.sg-viral-empty-deck{height:340px}.sg-viral-card,.sg-viral-empty-card{height:315px}.sg-viral-empty-left{left:50%;transform:translateX(calc(-50% - 54px)) rotate(-7deg) scale(.84)}.sg-viral-empty-right{left:50%;transform:translateX(calc(-50% + 54px)) rotate(7deg) scale(.84)}}
        @media(prefers-reduced-motion:reduce){.sg-viral-card{transition:none}}
      `}</style>
    </>
  );
}
