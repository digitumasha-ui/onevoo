import React, { useEffect } from 'react';

/**
 * Injects one or more Schema.org JSON-LD objects into <head>
 * and cleans them up when unmounted or updated.
 */
export default function JsonLd({ data, idPrefix = 'onevoo-jsonld' }) {
  const serialized = JSON.stringify(
    Array.isArray(data) ? data.filter(Boolean) : data ? [data] : []
  );

  useEffect(() => {
    const items = JSON.parse(serialized);
    const createdNodes = [];

    items.forEach((schema, idx) => {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.id = `${idPrefix}-${idx}`;
      script.text = JSON.stringify(schema);
      document.head.appendChild(script);
      createdNodes.push(script);
    });

    return () => {
      createdNodes.forEach((node) => {
        if (node.parentNode) {
          node.parentNode.removeChild(node);
        }
      });
    };
  }, [serialized, idPrefix]);

  return null;
}
