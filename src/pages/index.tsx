import Link from 'next/link';
import Layout from '@/components/Layout';
import Icon from '@/components/Icon';
import { ProductGrid } from '@/components/ProductCard';
import { faqLd, organizationLd, websiteLd } from '@/shared/seo';
import { ssr } from '@/server/ssr';
import type { HomeProps } from '@/shared/types';
import type { IconName } from '@/components/Icon';

export const getServerSideProps = ssr('home');

const CATEGORIES: { title: string; desc: string; href: string; img: string; alt: string }[] = [
  {
    title: 'Kreatif & Editing',
    desc: 'Alight Motion, CapCut Pro, Canva, dan tools desain harian.',
    href: '/products?q=edit',
    img: '/images/cat-creative.jpg',
    alt: 'Kategori kreatif dan editing',
  },
  {
    title: 'Streaming & Hiburan',
    desc: 'YouTube, Spotify, Disney+, dan hiburan digital favorit.',
    href: '/products?q=stream',
    img: '/images/cat-streaming.jpg',
    alt: 'Kategori streaming dan hiburan',
  },
  {
    title: 'AI & Produktivitas',
    desc: 'Akses asisten AI, cloud storage, dan aplikasi kerja cepat.',
    href: '/products?q=ai',
    img: '/images/cat-ai.jpg',
    alt: 'Kategori AI dan produktivitas',
  },
];

const STEPS: [IconName, string, string][] = [
  ['layers', 'Pilih produk', 'Cari layanan di katalog lalu tentukan jumlah pesanan.'],
  ['wallet', 'Bayar via QRIS atau saldo', 'Scan QRIS dari e-wallet/m-banking atau gunakan saldo akun.'],
  ['bolt', 'Terima akun otomatis', 'Detail akun langsung tampil begitu pembayaran terkonfirmasi.'],
];

const FAQ: [string, string][] = [
  ['Berapa lama produk dikirim?', 'Produk akun instan dikirim otomatis begitu pembayaran terkonfirmasi, biasanya dalam hitungan detik. Hasilnya tersimpan di menu Pesanan saya.'],
  ['Bagaimana cara membayar?', 'Pilih QRIS lalu scan lewat e-wallet atau m-banking, atau pakai saldo akun yang kamu isi lewat menu Deposit. Status pembayaran dicek otomatis tanpa perlu refresh.'],
  ['Bagaimana kalau pesanan gagal?', 'Kalau pesanan tidak dapat diproses, dana otomatis dikembalikan ke saldo akunmu agar bisa langsung dipakai untuk transaksi berikutnya.'],
  ['Apakah ada garansi?', 'Ketentuan garansi tertera di masing-masing halaman produk. Pastikan membaca deskripsi sebelum menyelesaikan pembayaran.'],
];

export default function Home(props: HomeProps) {
  const { site, stats, popular, user } = props;
  const nf = new Intl.NumberFormat('id-ID');
  const cards: [IconName, string, string, number, string][] = [
    ['bag', 'c-green', 'Produk terjual', stats.sold, 'dari pesanan sukses'],
    ['receipt', 'c-blue', 'Transaksi sukses', stats.trx, 'selesai & terkirim'],
    ['users', 'c-purple', 'Pelanggan terdaftar', stats.users, `+${nf.format(stats.today)} hari ini`],
    ['pulse', 'c-orange', 'Aktif sekarang', stats.online, 'dalam 5 menit terakhir'],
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
        {site.notice ? <div className="notice" style={{ marginTop: 20 }}>{site.notice}</div> : null}

        <section className="hero-split">
          <div className="hero-copy">
            <h1>Akun digital premium, kirim instan tanpa ribet.</h1>
            <p>
              Aplikasi kreatif, streaming, dan AI dengan harga transparan. Bayar lewat QRIS atau saldo akun, detail langsung muncul otomatis.
            </p>
            <form className="searchbar" action="/products" method="get" role="search">
              <Icon n="search" size={18} />
              <input name="q" placeholder="Cari produk, misalnya Alight Motion atau Spotify" maxLength={60} aria-label="Cari produk" />
              <button type="submit" className="btn btn-primary btn-sm">Cari</button>
            </form>
            <div className="hero-cta">
              <Link href="/products" className="btn btn-primary btn-lg">Lihat katalog <Icon n="arrow" size={17} /></Link>
              {!user ? (
                <Link href="/register" className="btn btn-line btn-lg">Daftar akun</Link>
              ) : (
                <Link href="/dashboard" className="btn btn-line btn-lg">Buka dashboard</Link>
              )}
            </div>
            <div className="hero-points">
              <span><Icon n="shield" size={16} /> Transaksi terlindungi</span>
              <span><Icon n="bolt" size={16} /> Proses otomatis</span>
              <span><Icon n="clock" size={16} /> Layanan 24 jam</span>
            </div>
          </div>

          <div className="hero-media">
            <img
              src="/images/hero.jpg"
              alt="Etalase produk digital premium Nivo"
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
            />
          </div>
        </section>

        <div className="strip">
          {cards.map(([ic, c, l, v, s]) => (
            <div className="card flat stat" key={l}>
              <div className="lab"><span className={`chip ${c}`}><Icon n={ic} /></span>{l}</div>
              <div className="v num">{nf.format(v)}</div>
              <div className="s">{s}</div>
            </div>
          ))}
        </div>

        <section className="sec">
          <div className="sec-head-row">
            <div>
              <h2>Kategori pilihan</h2>
              <p className="sub">Temukan kebutuhan aplikasi digital dalam satu tempat.</p>
            </div>
            <Link href="/products" className="btn btn-line btn-sm">Semua produk</Link>
          </div>
          <div className="cat-grid">
            {CATEGORIES.map((c) => (
              <Link key={c.title} href={c.href} className="cat-card">
                <div className="cat-media">
                  <img src={c.img} alt={c.alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
                </div>
                <div className="cat-body">
                  <h3>{c.title}</h3>
                  <p>{c.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="sec">
          <div className="sec-head-row">
            <div>
              <h2>Produk populer</h2>
              <p className="sub">Stok dan harga disinkronkan secara otomatis.</p>
            </div>
            <Link href="/products" className="btn btn-line btn-sm">Jelajahi katalog</Link>
          </div>
          {popular.length ? (
            <ProductGrid items={popular} />
          ) : (
            <div className="card empty">Produk belum tersedia. Silakan cek kembali beberapa saat lagi.</div>
          )}
        </section>

        <section className="sec">
          <div className="sec-head">
            <h2>Cara pemesanan</h2>
            <p className="sub">Tiga langkah ringkas sampai akun siap digunakan.</p>
          </div>
          <ol className="steps">
            {STEPS.map(([ic, t, d]) => (
              <li key={t}>
                <span className="chip c-blue" style={{ marginBottom: 12 }}><Icon n={ic} /></span>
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
          {FAQ.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>

        {!user && (
          <section className="sec">
            <div className="cta-band">
              <div>
                <h2>Mulai belanja sekarang</h2>
                <p>Buat akun gratis untuk melacak pesanan, menyimpan saldo, dan menikmati checkout cepat via QRIS.</p>
              </div>
              <Link href="/register" className="btn btn-lg">Daftar gratis <Icon n="arrow" size={18} /></Link>
            </div>
          </section>
        )}
      </div>
    </Layout>
  );
}
