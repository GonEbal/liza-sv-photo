import { useState } from 'react';
import type { Collection } from '../lib/types';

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
        <img src={item.coverImage.src} srcSet={item.coverImage.srcSet} sizes={item.coverImage.sizes} width={item.coverImage.width} height={item.coverImage.height} alt={item.coverAlt} loading="lazy" />
        <p className="kicker">{item.location}{item.mediums.length ? ` · ${item.mediums.join(' / ')}` : ''}</p>
        <h2>{item.title}</h2>
      </a>)}
    </div>
  </>;
}
