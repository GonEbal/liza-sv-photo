import type { Collection } from '../lib/types';
import PhotoSequence from './PhotoSequence';

export default function PortfolioGrid({ items }: { items: Collection[] }) {
  return (
    <div className="work-grid">
      {items.map(item => (
        <a className="work-card" href={`/collections/${item.slug}`} key={item.slug} aria-label={`View ${item.title} photo gallery`}>
        <PhotoSequence images={[item.coverImage, ...item.photos.slice(0, 3).map(photo => photo.image)]} label={item.coverAlt} />
        <h2>{item.title}</h2>
          <p className="kicker">{item.location}{item.mediums.length ? ` · ${item.mediums.join(' / ')}` : ''}</p>
        </a>
      ))}
    </div>
  );
}
