import type { ReactNode } from 'react'

export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return <dl className="facts">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}

export const Photo = ({ src, alt, name, eager }: { src: string; alt: string; name?: string; eager?: boolean }) =>
  <span className="photo" style={name ? { viewTransitionName: name } : undefined}><img src={src} alt={alt} loading={eager ? undefined : 'lazy'} draggable={false} /></span>

/** Three dots that fill up as the match gets closer. */
export const Closeness = ({ strong }: { strong: boolean }) =>
  <p className="closeness" data-strong={strong || undefined}><span aria-hidden="true"><i /><i /><i /></span>{strong ? 'Very close match' : 'Possible match'}</p>
