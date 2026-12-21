import { useState } from 'react';

interface Item { title:string; slug:string; category:string; location:string; mediums:string[]; coverImage:string; coverAlt:string }

export default function WorkFilter({ items }: { items: Item[] }) {
  const [filter,setFilter] = useState('All');
  const tabs = ['All','Weddings','Elopements','Engagements','Super 8'];
  const visible = items.filter(item => filter === 'All' || (filter === 'Super 8' ? item.mediums.includes('Super 8') : item.category === filter.slice(0,-1).toLowerCase()));
  return <>
    <div className="filters" role="tablist" aria-label="Filter work">
      {tabs.map(tab => <button key={tab} role="tab" aria-selected={filter===tab} onClick={() => setFilter(tab)}>{tab}</button>)}
    </div>
    <div className="work-grid">
      {visible.map(item => <a className="work-card" href={`/collections/${item.slug}`} key={item.slug}>
        <img src={item.coverImage} alt={item.coverAlt} loading="lazy" />
        <p className="kicker">{item.location} · {item.mediums.join(' / ')}</p>
        <h2>{item.title}</h2>
      </a>)}
    </div>
  </>;
}
