/** หน้าแรก LrapX Store — โครงใหม่: 2 หมวดหมู่ (ไอดีเกม/เติมเกม) + รีวิวเลื่อนวน + สินค้าแนะนำ */
'use client';

import { useEffect, useRef, useState } from 'react';
import { navigate } from '@/lib/router';
import { api, type Category, type Product, type Review } from '@/lib/client';
import { formatTHB } from '@/lib/format';
import { SectionHeading, RatingStars, SafeImage, ProductCard } from '@/components/shared';
import { Button } from '@/components/ui/button';
import {
  Gamepad2, Zap, ChevronRight, Star, ShoppingBag, Tag, TrendingUp,
} from 'lucide-react';

export function HomePage() {
  const homeRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [bought, setBought] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [recommendedProducts, setRecommendedProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [stats, setStats] = useState({ users: 0, products: 0, stock: 0, sold: 0 });

  useEffect(() => {
    Promise.all([
      api<{ categories: Category[] }>('/api/data/categories', { silent: true }),
      api<{ products: Product[] }>('/api/data/products?limit=8', { silent: true }),
      api<{ reviews: Review[] }>('/api/data/reviews?limit=8', { silent: true }),
      api<{ products: Product[] }>('/api/data/products?featured=1&limit=8', { silent: true }),
      api<{ settings: Record<string, string> }>('/api/data/settings', { silent: true }),
      api<{ users: number; products: number; stock: number; sold: number }>('/api/stats', { silent: true }),
    ])
      .then(([c, b, r, p, s, st]) => {
        setCategories(c.categories);
        setBought(b.products.filter((x) => x.soldCount > 0).slice(0, 8));
        setReviews(r.reviews);
        setRecommendedProducts(p.products);
        setSettings(s.settings);
        setStats(st);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Reveal individual pieces just before they enter the viewport, never whole sections.
  useEffect(() => {
    const home = homeRef.current;
    if (!home || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;

    const items = home.querySelectorAll<HTMLElement>(
      ':scope > section:not(.home-hero) .store-section-heading, :scope > section:not(.home-hero) .grid > *, :scope > section:not(.home-hero) .marquee, :scope > section:not(.home-hero) > .gaming-card'
    );
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove('motion-pending');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px 120px 0px', threshold: 0 });

    items.forEach((item) => {
      // Keep visible or nearby content available immediately, including restored scroll positions.
      if (item.getBoundingClientRect().top < window.innerHeight + 120) return;
      item.classList.add('motion-pending');
      observer.observe(item);
    });
    return () => {
      observer.disconnect();
      items.forEach((item) => item.classList.remove('motion-pending'));
    };
  }, [loading]);

  const idCategories = categories.filter((c) => c.type === 'GAME_ID');
  const topupCategories = categories.filter((c) => c.type === 'TOPUP');

  return (
    <div ref={homeRef} className="lrapx-home-page">
      <div className="home-artwork" aria-hidden="true" />
      <StoreWelcome />
      <Hero settings={settings} loading={loading} />
      <TrustBar stats={stats} loading={loading} />

      {/* หมวดหมู่ที่ 1: ไอดีเกม */}
      <section className="mx-auto max-w-7xl px-4 py-12 md:px-6">
        <SectionHeading
          icon={Gamepad2}
          title={settings.home_id_title || "หมวดหมู่ไอดีเกม"}
          subtitle={settings.home_id_subtitle || "ไอดีสำเร็จรูปพร้อมขาย ตรวจสอบทุกไอดีก่อนส่งมอบ"}
          action={
            <Button variant="outline" size="sm" onClick={() => navigate('/game-ids')} className="border-primary/40 text-primary hover:bg-primary/10">
              ดูทั้งหมด <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          }
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {(loading ? [{}, {}] : idCategories).map((c, i) => (
            <CategoryBanner key={i} cat={c as Category} loading={loading} href={`/game-ids/${(c as Category).slug}`} />
          ))}
        </div>
      </section>

      {/* หมวดหมู่ที่ 2: เติมเกม — มีหมวดหมู่ย่อยเหมือนไอดีเกม ไม่รวมแพ็กเกจมาโชว์ */}
      <section className="mx-auto max-w-7xl px-4 py-12 md:px-6">
        <SectionHeading
          icon={Zap}
          title={settings.home_topup_title || "หมวดหมู่เติมเกม"}
          subtitle={settings.home_topup_subtitle || "เลือกหมวดย่อยที่ต้องการ — เติมเพชร FF, Robux และ Gift Game Pass"}
          action={
            <Button variant="outline" size="sm" onClick={() => navigate('/topup')} className="border-primary/40 text-primary hover:bg-primary/10">
              ดูทั้งหมด <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          }
        />
        <div className="grid gap-4 sm:grid-cols-3">
          {(loading ? [{}, {}, {}] : topupCategories).map((c, i) => (
            <TopupServiceCard key={i} cat={c as Category} loading={loading} />
          ))}
        </div>
      </section>

      {/* รีวิวจากลูกค้า + สินค้าที่มีคนซื้อ — เลื่อนไปข้าง ๆ เรื่อย ๆ วนไม่สิ้นสุด */}
      <section className="relative py-12 border-y border-border bg-black/30">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <SectionHeading
            icon={Star}
            title="รีวิวจากลูกค้า"
            subtitle="ความเห็นจริงจากผู้ใช้ พร้อมสินค้าที่ลูกค้าซื้อไปแล้ว"
          />
          <div className="marquee" aria-label="รีวิวและสินค้าที่มีคนซื้อ เลื่อนอัตโนมัติ 1 แถว">
            {(() => {
              const items = buildStrip(reviews, bought);
              return (
                <div className="marquee-track py-1">
                  {(loading ? Array.from({ length: 8 }) : [...items, ...items]).map((item, i) => (
                    <div key={i} className="w-[270px] shrink-0 pr-4">
                      {loading ? (
                        <div className="gaming-card h-44 animate-pulse bg-secondary/40" />
                      ) : 'rating' in (item as object) ? (
                        <MarqueeReviewCard r={item as Review} />
                      ) : (
                        <MarqueeProductCard p={item as Product} />
                      )}
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      </section>

      {/* สินค้าแนะนำ: แสดงสินค้าเด่นที่แอดมินเลือก ไม่ใช่หมวดหมู่ */}
      <section className="mx-auto max-w-7xl px-4 py-12 md:px-6">
        <SectionHeading
          icon={ShoppingBag}
          title="สินค้าแนะนำ"
        />
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 md:gap-4">
            {Array.from({ length: 8 }).map((_, i) => <div key={i} className="gaming-card aspect-[3/4] animate-pulse bg-secondary/40" />)}
          </div>
        ) : recommendedProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 md:gap-4">
            {recommendedProducts.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        ) : (
          <div className="gaming-card px-5 py-8 text-center text-sm text-muted-foreground">
            ยังไม่มีสินค้าแนะนำ — เลือกเปิด “สินค้าแนะนำ” ในหน้าจัดการสินค้าเพื่อให้แสดงที่นี่
          </div>
        )}
      </section>
    </div>
  );
}

/** จัดแถวเลื่อน: สลับรีวิวกับสินค้าที่มีคนซื้อ */
function buildStrip(reviews: Review[], products: Product[]): (Review | Product)[] {
  const items: (Review | Product)[] = [];
  const max = Math.max(reviews.length, products.length);
  for (let i = 0; i < max; i++) {
    if (reviews[i]) items.push(reviews[i]);
    if (products[i]) items.push(products[i]);
  }
  return items;
}

function MarqueeReviewCard({ r }: { r: Review }) {
  return (
    <div className="gaming-card h-44 overflow-hidden p-4">
      <div className="flex items-center gap-2.5 mb-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#8f603d] to-[#c89565] font-bold text-white text-sm">
          {r.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <div className="font-display font-semibold text-sm truncate">{r.name}</div>
          <RatingStars rating={r.rating} className="h-3 w-3" />
        </div>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">&ldquo;{r.comment}&rdquo;</p>
      {r.gameTag && (
        <span className="mt-2 inline-block rounded-full bg-primary/15 border border-primary/30 px-2 py-0.5 text-[10px] text-[#d9b18d]">
          {r.gameTag === 'freefire' ? 'Free Fire' : r.gameTag === 'roblox' ? 'Roblox' : r.gameTag === 'giftpass' ? 'Gift Pass' : 'รีวิวร้าน'}
        </span>
      )}
    </div>
  );
}

function MarqueeProductCard({ p }: { p: Product }) {
  return (
    <button onClick={() => navigate(`/product/${p.id}`)} className="gaming-card h-44 w-full overflow-hidden text-left cursor-pointer hover:border-primary/50 transition-colors">
      <div className="relative h-[4.6rem]">
        {p.images?.[0] && <SafeImage src={p.images[0]} alt={p.title} className="h-full w-full object-cover" />}
        <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-black/75 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
          <ShoppingBag className="h-3 w-3" /> มีคนซื้อแล้ว {p.soldCount} ชิ้น
        </span>
      </div>
      <div className="p-3">
        <h3 className="text-xs font-medium leading-snug line-clamp-2 min-h-[2.2rem]">{p.title}</h3>
        <div className="price-gold text-sm mt-1.5">{formatTHB(p.price)}</div>
      </div>
    </button>
  );
}

function StoreWelcome() {
  return (
    <section className="store-welcome" aria-labelledby="welcome-title">
      <div className="store-welcome-stars" aria-hidden="true" />
      <div className="store-welcome-content">
        <p className="store-welcome-eyebrow"><span /> YOUR GAMING STORE <span /></p>
        <h1 id="welcome-title" className="store-welcome-title">
          <span>LRAPX</span>
          <span>STORE</span>
        </h1>
        <p className="store-welcome-badge"><i aria-hidden="true" /> LRAPX STORE · GAME ID &amp; TOP UP</p>
        <p className="store-welcome-description">ไอดีเกมและบริการเติมเกม <strong>ครบในร้านเดียว</strong></p>
        <div className="store-welcome-actions">
          <button type="button" onClick={() => navigate('/game-ids')}>เลือกซื้อไอดีเกม <span aria-hidden="true">→</span></button>
          <button type="button" onClick={() => navigate('/topup')}>เติมเกม <span aria-hidden="true">↗</span></button>
        </div>
        <a href="#store-content" className="store-welcome-scroll">✦ &nbsp; เลื่อนลงเพื่อดูสินค้า</a>
      </div>
    </section>
  );
}

function Hero({ settings, loading }: { settings: Record<string, string>; loading: boolean }) {
  const image = settings.hero_background_image || '/images/hero-banner.png';
  const [imageAspectRatio, setImageAspectRatio] = useState<number | null>(null);

  return (
    <section id="store-content" className="home-hero relative w-full bg-transparent pt-8 pb-8 sm:pt-10 sm:pb-10 lg:pt-11 lg:pb-12">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        {settings.hero_corner_image && (
          <div
            className="relative z-20 mb-[-14px] ml-0 h-auto max-w-full sm:mb-[-20px]"
            style={{
              width: (Math.min(100, Math.max(10, Number(settings.hero_corner_width) || 38))) + '%',
              maxWidth: 620,
              transform: 'translateY(' + Math.min(300, Math.max(-300, Number(settings.hero_corner_offset_y) || 0)) + 'px)',
            }}
          >
            <a href="https://lrapxstore.vercel.app" target="_blank" rel="noopener noreferrer" aria-label="เปิดเว็บไซต์ LrapX Store">
              <img
                src={settings.hero_corner_image}
                alt="LrapX Store — lrapxstore.vercel.app"
                className="block h-auto w-full object-contain drop-shadow-[0_0_12px_rgba(255,140,20,0.22)]"
                loading="eager"
                decoding="async"
              />
            </a>
          </div>
        )}
        <div
          className="relative mx-auto w-[calc(100%+24px)] overflow-hidden rounded-[18px] bg-transparent sm:w-[calc(100%+32px)] sm:rounded-[26px]"
          style={{ aspectRatio: imageAspectRatio ?? '100 / 35' }}
        >
        {!loading && (
          <div className="shine-sweep shine-target-hero absolute inset-0 overflow-hidden rounded-[18px] sm:rounded-[26px]" style={{ borderRadius: 18, clipPath: "inset(0 round 18px)" }}>
            <span className="shine-sweep-overlay" aria-hidden="true" />
            <img
              key={image}
              src={image}
              alt="LrapX Store"
              className="home-hero-image absolute inset-0 h-full w-full object-contain"
              style={{ borderRadius: 18, clipPath: "inset(0 round 18px)" }}
              onLoad={(event) => {
                const { naturalWidth, naturalHeight } = event.currentTarget;
                if (naturalWidth > 0 && naturalHeight > 0) {
                  setImageAspectRatio(naturalWidth / naturalHeight);
                }
              }}
              fetchPriority="high"
              decoding="async"
            />
          </div>
        )}
        </div>
      </div>
    </section>
  );
}

function TrustBar({ stats, loading }: { stats: { users: number; products: number; stock: number; sold: number }; loading: boolean }) {
  const formatCount = (value: number) => new Intl.NumberFormat('th-TH', { notation: value >= 1000 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(value);
  const items = [
    { label: 'USER', value: stats.users, caption: 'ผู้ใช้งานทั้งหมด', icon: TrendingUp },
    { label: 'PRODUCT', value: stats.products, caption: 'สินค้าทั้งหมด', icon: ShoppingBag },
    { label: 'STOCK', value: stats.stock, caption: 'สต็อกที่พร้อมขาย', icon: Tag },
    { label: 'SOLD', value: stats.sold, caption: 'ขายแล้วทั้งหมด', icon: Star },
  ];
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <div className="mb-5 flex items-center gap-3">
        <TrendingUp className="h-6 w-6 shrink-0 text-primary" />
        <div>
          <h2 className="font-display text-lg font-bold">สถิติผู้ใช้งาน</h2>
          <p className="text-sm text-muted-foreground">จำนวนผู้ใช้งานและสินค้าในร้านทั้งหมด</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-7">
        {items.map((item) => (
          <div key={item.label} className="min-w-0 text-center">
            <div className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {loading ? <span className="inline-block h-9 w-20 animate-pulse rounded bg-white/10" /> : (
                <>{item.label.slice(0, Math.ceil(item.label.length / 2))}<span className="text-primary">{item.label.slice(Math.ceil(item.label.length / 2))}</span></>
              )}
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {item.caption} <span className="font-semibold text-primary">{loading ? '—' : formatCount(item.value)}</span> {item.label === 'USER' ? 'คน' : 'ชิ้น'}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function CategoryBanner({ cat, loading, href }: { cat?: Category; loading: boolean; href: string }) {
  if (loading || !cat) {
    return <div className="gaming-card h-48 animate-pulse bg-secondary/40" />;
  }
  return (
    <button onClick={() => navigate(href)} className="gaming-card store-category-card group relative overflow-hidden text-left cursor-pointer h-48" aria-label={`เข้าหมวด ${cat.name}`}>
      {cat.image && (
        <img src={cat.image} alt={cat.name} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" loading="lazy" />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-[#000000]/90 via-[#000000]/55 to-transparent" />
      <div className="relative flex h-full flex-col justify-end p-6">
        <h3 className="font-display text-2xl font-bold text-white">{cat.name}</h3>
        <p className="mt-1 text-sm text-[#d9b18d]/80 line-clamp-1">{cat.description}</p>
        <div className="mt-3 flex items-center gap-3">
          <span className="rounded-full bg-primary/25 border border-primary/40 px-3 py-1 text-xs font-medium text-[#d9b18d]">
            มีไอดีพร้อมขาย {cat._count?.products ?? 0} ชิ้น
          </span>
          <span className="inline-flex items-center text-sm font-semibold text-[#f0b429]">
            ดูไอดีทั้งหมด <ChevronRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </button>
  );
}

function TopupServiceCard({ cat, loading }: { cat?: Category; loading: boolean }) {
  const href = cat?.slug === 'giftpass' ? '/topup/gift-pass' : `/topup/${cat?.slug ?? ''}`;
  if (loading || !cat) return <div className="gaming-card h-48 animate-pulse bg-secondary/40" />;
  return (
    <button
      onClick={() => navigate(href)}
      className="gaming-card store-category-card group relative h-48 overflow-hidden text-left cursor-pointer"
      aria-label={`เข้าบริการ ${cat.name}`}
    >
      {cat.image && (
        <img
          src={cat.image}
          alt={cat.name}
          className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-110"
          loading="lazy"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-[#07070d]/95 via-[#07070d]/55 to-[#07070d]/10" />
      <div className="relative flex h-full flex-col justify-end p-6">
        <h3 className="font-display text-2xl font-bold text-white group-hover:text-primary transition-colors">{cat.name}</h3>
        <p className="mt-1 text-sm text-white/80 line-clamp-2">{cat.description}</p>
        <div className="mt-3 inline-flex items-center text-sm font-semibold text-[#d9b18d]">
          เลือกแพ็กเกจ ({cat._count?.packages ?? 0} แพ็ก) <ChevronRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
        </div>
      </div>
    </button>
  );
}
