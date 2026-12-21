import { useState } from 'react';
import type { Collection } from '../lib/types';
import PhotoSequence from './PhotoSequence';

export default function WorkFilter({ items }: { items: Collection[] }) {
  const [filter,setFilter] = useState('All');
  const tabs = ['All','Weddings','Elopements','Engagements','Super 8'];
  const visible = items.filter(item => filter === 'All' || (filter === 'Super 8' ? item.mediums.includes('Super 8') : item.category === filter.slice(0,-1).toLowerCase()));
  return <>
    <div className="filters" id="super-8" role="group" aria-label="Filter work">
      {tabs.map(tab => <button key={tab} type="button" aria-pressed={filter===tab} onClick={() => setFilter(tab)}>{tab}</button>)}
    </div>
    <div className="work-grid">
      {visible.map(item => <a className="work-card" href={`/collections/${item.slug}`} key={item.slug}>
        <PhotoSequence images={[item.coverImage, ...item.photos.slice(0, 3).map(photo => photo.image)]} label={item.coverAlt} />
        <p className="kicker">{item.location}{item.mediums.length ? ` · ${item.mediums.join(' / ')}` : ''}</p>
        <h2>{item.title}</h2>
      </a>)}
    </div>
  </>;
}
