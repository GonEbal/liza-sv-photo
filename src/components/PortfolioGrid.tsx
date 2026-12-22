import type { Collection } from '../lib/types';

export default function PortfolioGrid({ items }: { items: Collection[] }) {
  return (
    <div className="work-grid">
      {items.map((item, index) => (
        <a className="work-card" href={`/collections/${item.slug}`} key={item.slug} aria-label={`View ${item.title} photo gallery`}>
          <img
            className="work-card__image"
            src={item.coverImage.src}
            srcSet={item.coverImage.srcSet}
            sizes="(max-width: 480px) calc(100vw - 32px), (max-width: 760px) 46vw, (max-width: 1600px) 24vw, 384px"
            width={item.coverImage.width}
            height={item.coverImage.height}
            alt={item.coverAlt}
            loading={index === 0 ? 'eager' : 'lazy'}
            decoding="async"
          />
          <h2>{item.title}</h2>
          <p className="kicker">{item.location}{item.mediums.length ? ` · ${item.mediums.join(' / ')}` : ''}</p>
        </a>
      ))}
    </div>
  );
}
