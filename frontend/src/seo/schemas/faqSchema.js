/**
 * Build Schema.org FAQPage structured data
 * @param {Array<{question: string, answer: string}>} faqItems
 * @returns {object} FAQPage JSON-LD schema
 */
export function buildFaqSchema(faqItems = []) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}
