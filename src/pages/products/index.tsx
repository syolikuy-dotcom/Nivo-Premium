import Link from 'next/link';
import Layout from '@/components/Layout';
import { ProductGrid } from '@/components/ProductCard';
import { breadcrumbLd, itemListLd, originOf } from '@/shared/seo';
import { ssr } from '@/server/ssr';
import type { CatalogProps } from '@/shared/types';

export const getServerSideProps = ssr('catalog');

const CAT_ICONS: Record<string, string> = {
  Editing: 'fa-solid fa-pen-nib',
  Streaming: 'fa-solid fa-play',
  'AI & Produktivitas': 'fa-solid fa-wand-magic-sparkles',
  Utilitas: 'fa-solid fa-shield-halved',
  Lainnya: 'fa-solid fa-shapes',
};

export default function Catalog(props: CatalogProps) {
  const { filters: f, categories, items, total, page, pages } = props;
  const qs = (n: number, cat?: string) => {
    const p = new URLSearchParams();
    const targetCat = cat !== undefined ? cat : f.category;
    for (const [k, v] of Object.entries({
      q: f.q,
      category: targetCat,
      min: f.min || '',
      max: f.max || '',
      sort: f.sort === 'new' ? '' : f.sort,
      page: n > 1 ? n : '',
    })) if (v) p.set(k, String(v));
    const s = p.toString();
    return `/products${s ? `?${s}` : ''}`;
  };
  const filtered = Boolean(f.q || f.category || f.min || f.max || f.sort !== 'new');
  const origin = originOf(props.site);

  return (
    <Layout
      {...props}
      metaTitle="Pricelist & Katalog Produk"
      desc={`Pricelist ${props.site.name}: aplikasi premium dan akun instan dengan harga transparan. Stok diperbarui otomatis, bayar via QRIS atau saldo.`}
      noindex={filtered}
      follow={filtered}
      canonical={filtered || page <= 1 ? '/products' : `/products?page=${page}`}
      ld={[breadcrumbLd(origin, [['Beranda', '/'], ['Pricelist', '/products']]), itemListLd(props.site, `Katalog ${props.site.name}`, items)]}
    >
      <div className="wrap page-store">
        <div className="head-row">
          <div>
            <h1>Pricelist Produk</h1>
            <p className="muted"><span className="count-chip">{total}</span> produk tersedia untuk dipesan</p>
          </div>
          {filtered && <Link href="/products" className="btn btn-line btn-sm">Reset filter</Link>}
        </div>

        {categories.length > 0 && (
          <div className="cats" role="tablist" aria-label="Filter kategori">
            <Link href={qs(1, '')} className={`category-btn ${!f.category ? 'active' : ''}`}>
              <i className="fa-solid fa-layer-group" aria-hidden="true" />
              Semua
            </Link>
            {categories.map((c) => (
              <Link key={c} href={qs(1, c)} className={`category-btn ${f.category === c ? 'active' : ''}`}>
                <i className={CAT_ICONS[c] || 'fa-solid fa-shapes'} aria-hidden="true" />
                {c}
              </Link>
            ))}
          </div>
        )}

        <form className="card glass-panel filters" action="/products" method="get">
          <input className="input" name="q" defaultValue={f.q} placeholder="Cari nama produk…" maxLength={60} aria-label="Cari produk" />
          <select className="select" name="category" defaultValue={f.category} aria-label="Kategori">
            <option value="">Semua kategori</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input className="input num" name="min" defaultValue={f.min || ''} inputMode="numeric" placeholder="Min Rp" aria-label="Harga minimum" />
          <input className="input num" name="max" defaultValue={f.max || ''} inputMode="numeric" placeholder="Maks Rp" aria-label="Harga maksimum" />
          <select className="select" name="sort" defaultValue={f.sort} aria-label="Urutkan">
            <option value="new">Terbaru</option>
            <option value="price_asc">Harga terendah</option>
            <option value="price_desc">Harga tertinggi</option>
            <option value="name">Nama A–Z</option>
          </select>
          <button className="btn btn-primary" type="submit">Terapkan</button>
        </form>

        {items.length ? (
          <ProductGrid items={items} />
        ) : (
          <div className="card glass-panel empty-rich">
            <i className="fa-solid fa-ghost" style={{ fontSize: 32, color: '#94a3b8', marginBottom: 10 }} aria-hidden="true" />
            <b>Produk tidak ditemukan</b>
            <p>Coba ubah kata kunci pencarian atau pilih kategori lain.</p>
            <Link href="/products" className="btn btn-line">Lihat semua produk</Link>
          </div>
        )}

        {pages > 1 && (
          <nav className="pager" aria-label="Navigasi halaman">
            {page > 1 && <Link className="btn btn-line btn-sm" href={qs(page - 1)}>Sebelumnya</Link>}
            <span className="btn btn-soft btn-sm">Halaman {page} / {pages}</span>
            {page < pages && <Link className="btn btn-line btn-sm" href={qs(page + 1)}>Berikutnya</Link>}
          </nav>
        )}
      </div>
    </Layout>
  );
}
