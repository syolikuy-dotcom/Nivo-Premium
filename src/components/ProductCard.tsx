import Link from 'next/link';
import { ProductImg } from './ui';
import { rupiah } from '@/shared/format';
import { cn } from '@/shared/cn';
import type { ProductPub } from '@/shared/types';

export function ProductCard({ p }: { p: ProductPub }) {
  return (
    <Link href={`/products/${p.slug}`} className="product-card pcard">
      <div className="pcard-media">
        <ProductImg src={p.image} name={p.name} logoFit />
      </div>
      <div className="pbody">
        <span className="cat">
          <span>{p.category}</span>
          <span className={cn('pcard-stock', p.available ? 'ok' : 'out')}>
            {p.available ? `Ready · ${p.stock}` : 'Habis'}
          </span>
        </span>
        <span className="nm">{p.name}</span>
        <div className="pr">
          <b>{rupiah(p.price)}</b>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>
            Beli <i className="fa-solid fa-arrow-right" style={{ fontSize: 11, marginLeft: 2 }} aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function ProductGrid({ items }: { items: ProductPub[] }) {
  return (
    <div className="pgrid">
      {items.map((p) => (
        <ProductCard key={p.id} p={p} />
      ))}
    </div>
  );
}
