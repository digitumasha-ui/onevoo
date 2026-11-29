import React from 'react';
import { Link } from 'react-router-dom';
import JsonLd from './JsonLd.jsx';
import { buildBreadcrumbSchema } from '../schemas/breadcrumbSchema.js';

/**
 * Accessible HTML Breadcrumbs with matching BreadcrumbList JSON-LD.
 * @param {{ items: Array<{ name: string, path: string }> }} props
 */
export default function Breadcrumbs({ items = [] }) {
  if (!items || items.length === 0) return null;

  const schema = buildBreadcrumbSchema(items);

  return (
    <>
      {schema && <JsonLd data={schema} idPrefix="onevoo-breadcrumb" />}
      <nav aria-label="Breadcrumb" style={{ marginBottom: '20px' }}>
        <ol
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '8px',
            listStyle: 'none',
            padding: 0,
            margin: 0,
            fontSize: '12px',
            fontFamily: 'var(--font-mono, "JetBrains Mono", monospace)',
            color: 'var(--text-muted)',
          }}
        >
          {items.map((item, idx) => {
            const isLast = idx === items.length - 1;
            return (
              <li key={item.path} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                {idx > 0 && <span aria-hidden="true">/</span>}
                {isLast ? (
                  <span aria-current="page" style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>
                    {item.name}
                  </span>
                ) : (
                  <Link
                    to={item.path}
                    style={{
                      color: 'var(--text-muted)',
                      textDecoration: 'none',
                    }}
                  >
                    {item.name}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
