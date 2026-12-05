export const blogPosts = [
    {
        id: 1,
        slug: 'how-to-improve-loan-eligibility',
        title: 'How to Dramatically Improve Your Personal Loan Eligibility',
        date: 'February 21, 2026',
        published: '2026-02-21', // ISO dates for search engines; change `updated` whenever the article text changes
        updated: '2026-02-21',
        author: 'Laxmi Credit Team',
        summary: 'Discover the top 5 secrets that banks use to determine your loan eligibility and how you can hack the system for better rates.',
        content: `
      <h2>Understand Your Debt-to-Income Ratio</h2>
      <p>Banks look at how much of your monthly income goes towards paying existing EMIs. In our tool, we call this the combined debt calculation.</p>
      
      <h2>Maintain a Credit Score Above 750</h2>
      <p>A high credit score is your golden ticket to lower interest rates and higher loan amounts. Always pay your bills on time.</p>
      
      <h2>The Power of Balance Transfer (BT)</h2>
      <p>If you have high-interest credit card debt, consolidating it into a personal loan can clean up your profile and make you eligible for more funds.</p>
    `,
        seo: {
            title: 'Improve Loan Eligibility | Top 5 Secrets for Better Rates',
            description: 'Learn how to improve your personal loan eligibility and get lower interest rates with our expert financial guide.'
        }
    },
    {
        id: 2,
        slug: 'balance-transfer-guide-2026',
        title: 'Complete Guide to Personal Loan Balance Transfers in 2026',
        date: 'February 20, 2026',
        published: '2026-02-20',
        updated: '2026-02-20',
        author: 'Laxmi Credit Team',
        summary: 'Is a Balance Transfer right for you? We break down the math behind consolidating loans and getting extra top-up funds.',
        content: `
      <h2>What is a Balance Transfer?</h2>
      <p>A Balance Transfer (BT) allows you to move your existing high-interest loans to a new bank offering lower rates.</p>
      
      <h2>When Should You Consider BT?</h2>
      <p>When you have multiple active loans or credit card outstandings. It simplifies your finances into one single monthly EMI.</p>
    `,
        seo: {
            title: 'Guide to Loan Balance Transfers 2026 | Consolidate & Save',
            description: 'Expert guide on how to consolidate your debt using Personal Loan Balance Transfers. Save money on interest today.'
        }
    }
];

/** "2026-02-21" → "February 21, 2026" */
export const longDate = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

/** The date line of an article: published date, plus "Updated …" once the article has been revised. */
export const articleDateLine = (post) => post.date + (post.updated && post.published && post.updated !== post.published ? ' • Updated ' + longDate(post.updated) : '');
