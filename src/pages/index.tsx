import { useMemo, useState } from 'react';
import Link from 'next/link';
import Layout from '@/components/Layout';
import { ProductGrid } from '@/components/ProductCard';
import { faqLd, organizationLd, websiteLd } from '@/shared/seo';
import { ssr } from '@/server/ssr';
import type { HomeProps } from '@/shared/types';

export const getServerSideProps = ssr('home');

const CAT_ICONS: Record<string, string> = {
  Semua: 'fa-solid fa-layer-group',
  Editing: 'fa-solid fa-pen-nib',
  Streaming: 'fa-solid fa-play',
  'AI & Produktivitas': 'fa-solid fa-wand-magic-sparkles',
  Utilitas: 'fa-solid fa-shield-halved',
  Lainnya: 'fa-solid fa-shapes',
};

const STEPS: [string, string, string][] = [
  ['fa-solid fa-layer-group', 'Pilih produk', 'Cari layanan favorit di katalog lalu tentukan jumlah pesanan.'],
  ['fa-solid fa-qrcode', 'Bayar instan via QRIS', 'Scan QRIS dari e-wallet/m-banking atau gunakan saldo akun.'],
  ['fa-solid fa-bolt', 'Terima akun otomatis', 'Detail akun langsung muncul di layar begitu pembayaran terkonfirmasi.'],
];

const FAQ: [string, string][] = [
  ['Berapa lama produk dikirim?', 'Produk akun instan dikirim otomatis begitu pembayaran terkonfirmasi, biasanya dalam hitungan detik. Hasilnya tersimpan di menu Pesanan saya.'],
  ['Bagaimana cara membayar?', 'Pilih QRIS lalu scan lewat e-wallet atau m-banking, atau pakai saldo akun yang kamu isi lewat menu Deposit. Status pembayaran dicek otomatis tanpa perlu refresh.'],
  ['Bagaimana kalau pesanan gagal?', 'Kalau pesanan tidak dapat diproses, dana otomatis dikembalikan ke saldo akunmu agar bisa langsung dipakai untuk transaksi berikutnya.'],
  ['Apakah ada garansi?', 'Ketentuan garansi tertera di masing-masing halaman produk. Pastikan membaca deskripsi sebelum menyelesaikan pembayaran.'],
];

export default function Home(props: HomeProps) {
  const { site, stats, popular, user } = props;
  const [cat, setCat] = useState('Semua');
  const [q, setQ] = useState('');
  const nf = new Intl.NumberFormat('id-ID');

  const categories = useMemo(() => {
    const uniq = Array.from(new Set(popular.map((p) => p.category).filter(Boolean)));
    return ['Semua', ...uniq];
  }, [popular]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return popular.filter((p) => {
      if (cat !== 'Semua' && p.category !== cat) return false;
      if (term && !p.name.toLowerCase().includes(term) && !p.category.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [popular, cat, q]);

  const cards: [string, string, number, string][] = [
    ['fa-solid fa-bag-shopping', 'Produk terjual', stats.sold, 'dari pesanan sukses'],
    ['fa-solid fa-receipt', 'Transaksi sukses', stats.trx, 'selesai & terkirim'],
    ['fa-solid fa-users', 'Pelanggan', stats.users, `+${nf.format(stats.today)} hari ini`],
    ['fa-solid fa-bolt', 'Aktif sekarang', stats.online, 'dalam 5 menit terakhir'],
  ];

  return (
    <Layout
      {...props}
      metaTitle={`${site.name} – ${site.tagline}`}
      desc={`${site.name} menyediakan aplikasi premium, akun instan, dan tools kreator dengan pembayaran QRIS otomatis dan pengiriman cepat.`}
      canonical="/"
      ld={[organizationLd(site), websiteLd(site), faqLd(FAQ)]}
    >
      <div className="wrap">
        {site.notice ? (
          <div className="notice" style={{ marginTop: 20 }}>
            <i className="fa-solid fa-bullhorn" style={{ marginRight: 8 }} aria-hidden="true" />
            {site.notice}
          </div>
        ) : null}

        <section className="pmk-hero">
          <h1>
            Beli Akun Premium <span className="grad-txt">Murah &amp; Otomatis</span>
          </h1>
          <p>
            {site.tagline || 'Aplikasi streaming, editing, AI, dan produktivitas dengan harga bersahabat. Bayar QRIS instan, akun langsung terkirim 24/7.'}
          </p>

          <form className="pmk-search" action="/products" method="get" role="search">
            <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
            <input
              name="q"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari produk favorit, mis. Spotify, CapCut, Netflix…"
              maxLength={60}
              aria-label="Cari produk"
            />
            <button type="submit" className="btn btn-primary btn-sm">
              Cari
            </button>
          </form>

          <div className="hero-cta" style={{ justifyContent: 'center' }}>
            <Link href="/products" className="btn btn-primary btn-lg">
              <i className="fa-solid fa-tags" aria-hidden="true" />
              Lihat Pricelist
            </Link>
            {!user ? (
              <Link href="/register" className="btn btn-line btn-lg">
                <i className="fa-solid fa-user-plus" aria-hidden="true" />
                Daftar Gratis
              </Link>
            ) : (
              <Link href="/dashboard" className="btn btn-line btn-lg">
                <i className="fa-solid fa-layer-group" aria-hidden="true" />
                Buka Dashboard
              </Link>
            )}
          </div>
        </section>

        <div className="strip">
          {cards.map(([fa, l, v, s]) => (
            <div className="card glass-panel stat" key={l}>
              <div className="lab">
                <span className="chip" style={{ background: '#f5f3ff', color: '#7c3aed' }}>
                  <i className={fa} aria-hidden="true" />
                </span>
                {l}
              </div>
              <div className="v num">{nf.format(v)}</div>
              <div className="s">{s}</div>
            </div>
          ))}
        </div>

        <section className="sec" style={{ borderTop: 0 }}>
          <div className="sec-head-row">
            <div>
              <h2>Katalog Produk</h2>
              <p className="sub">Stok dan harga diperbarui otomatis dari supplier resmi.</p>
            </div>
            <Link href="/products" className="btn btn-soft btn-sm">
              Semua produk <i className="fa-solid fa-arrow-right" aria-hidden="true" />
            </Link>
          </div>

          {categories.length > 1 && (
            <div className="cats" role="tablist" aria-label="Filter kategori cepat">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="tab"
                  aria-selected={cat === c}
                  className={`category-btn ${cat === c ? 'active' : ''}`}
                  onClick={() => setCat(c)}
                >
                  <i className={CAT_ICONS[c] || 'fa-solid fa-shapes'} aria-hidden="true" />
                  {c}
                </button>
              ))}
            </div>
          )}

          {filtered.length ? (
            <ProductGrid items={filtered} />
          ) : (
            <div className="card glass-panel empty-rich">
              <i className="fa-solid fa-ghost" style={{ fontSize: 32, color: '#94a3b8', marginBottom: 10 }} aria-hidden="true" />
              <b>Produk tidak ditemukan</b>
              <p>{popular.length ? 'Coba ubah kata kunci atau pilih kategori lain.' : 'Sedang menyinkronkan katalog, silakan muat ulang sebentar lagi.'}</p>
              <button type="button" className="btn btn-line btn-sm" onClick={() => { setCat('Semua'); setQ(''); }}>
                Reset filter
              </button>
            </div>
          )}
        </section>

        <section className="sec">
          <div className="sec-head">
            <h2>Cara pemesanan</h2>
            <p className="sub">Tiga langkah ringkas sampai akun siap dipakai.</p>
          </div>
          <ol className="steps">
            {STEPS.map(([fa, t, d]) => (
              <li key={t}>
                <span className="chip" style={{ background: '#f5f3ff', color: '#7c3aed', marginBottom: 12 }}>
                  <i className={fa} aria-hidden="true" />
                </span>
                <h3>{t}</h3>
                <p className="muted" style={{ margin: 0 }}>{d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="sec faq">
          <div className="sec-head">
            <h2>Pertanyaan umum</h2>
            <p className="sub">Informasi penting seputar pembayaran, pengiriman, dan garansi.</p>
          </div>
          {FAQ.map(([qq, a]) => (
            <details key={qq}>
              <summary>{qq}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>

        {!user && (
          <section className="sec" style={{ borderTop: 0, paddingTop: 12 }}>
            <div className="cta-band" style={{ background: 'linear-gradient(135deg, #6d28d9 0%, #4f46e5 100%)', boxShadow: '0 20px 40px -12px rgba(124, 58, 237, 0.35)' }}>
              <div>
                <h2>Siap belanja lebih hemat?</h2>
                <p style={{ color: '#ede9fe' }}>Buat akun gratis untuk menyimpan saldo, melacak pesanan otomatis, dan checkout QRIS hitungan detik.</p>
              </div>
              <Link href="/register" className="btn btn-lg" style={{ background: '#fff', color: '#6d28d9', boxShadow: 'none' }}>
                Daftar gratis <i className="fa-solid fa-arrow-right" aria-hidden="true" />
              </Link>
            </div>
          </section>
        )}
      </div>
    </Layout>
  );
}
