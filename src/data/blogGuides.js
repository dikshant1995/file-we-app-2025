// The two original guides (first published February 2026), rewritten in full on 2026-12-05. Their URLs are unchanged.
// Merged into blogPosts in blogData.js. Examples use made-up figures; no partner bank's own policy is quoted.
const NOTE = '<p><em>Figures in this article are examples to explain the idea. Actual offers depend on the lender and on your profile, and the final decision on any loan is the lender\'s.</em></p>';

export const guidePosts = [
    {
        id: 1,
        slug: 'how-to-improve-loan-eligibility',
        title: 'How to Improve Your Personal Loan Eligibility',
        date: 'February 21, 2026',
        published: '2026-02-21',
        updated: '2026-12-05',
        author: 'Laxmi Credit Team',
        summary: 'Eight things that raise the loan amount a bank will offer you, roughly in order of how quickly they work.',
        content: `
      <p>Your eligibility is not fixed. It moves with a handful of things you control. Some of them work within a week, others need a few months. Here they are, quickest first.</p>

      <h2>1. Close a loan that is nearly finished</h2>
      <p>Lenders care about how much of your salary is already going into EMIs. If one of your loans has a few months left, paying it off removes that EMI completely.</p>
      <p>The effect is larger than people expect. Freeing ₹6,000 a month can raise your eligibility on a five-year loan by around ₹2.7 lakh.</p>

      <h2>2. Pay down your credit card</h2>
      <p>Many lenders count a part of your card outstanding as a monthly obligation. A card carrying ₹1.5 lakh is quietly eating into your loan amount. Bring it down before you apply. It also helps your credit score.</p>

      <h2>3. Ask for a longer tenure</h2>
      <p>The same EMI repays a bigger loan over more months. An EMI of ₹20,000 at 11% supports about ₹9.2 lakh over five years and about ₹11.7 lakh over seven.</p>
      <p>The cost is more interest in total. Use this when you need the amount, and prepay later if your lender allows it.</p>

      <h2>4. Show all your income</h2>
      <p>If you receive incentives, variable pay or regular allowances, say so. Some lenders count them, fully or in part. Many people enter only their fixed salary and leave eligibility on the table.</p>

      <h2>5. Stop applying around</h2>
      <p>Every application adds a hard enquiry to your credit report. A few in a short time make lenders cautious. If you have applied to several places recently, the best thing you can do for your eligibility is to stop for a couple of months.</p>

      <h2>6. Check your credit report for mistakes</h2>
      <p>Errors are more common than you would think. A loan you closed two years ago still showing as active. A late payment that was not late. Get your report, read it line by line, and raise a dispute with the bureau for anything wrong.</p>

      <h2>7. Give a new job some time</h2>
      <p>Lenders like to see a few salary credits from your current employer. If you have just switched, waiting two or three months can turn a no into a yes.</p>

      <h2>8. Pick the lender that suits your profile</h2>
      <p>This one changes nothing about you and often makes the biggest difference. Lenders use different limits, and they rate employers differently. The same person can be offered ₹9 lakh by one and ₹13 lakh by another.</p>
      <p>You cannot find this out by applying everywhere, because of point 5. Compare without applying. On Laxmi Credit you enter your details once and see what each of 15+ banks and NBFCs is likely to offer. <a href="/personal-loan">Check your eligibility here.</a> No enquiry goes on your credit report.</p>

      <h2>What takes longer: the credit score</h2>
      <p>A higher score brings better rates and more willing lenders. There is no trick. Pay every EMI and card bill on time, keep card usage well under the limit, and give it six months. Be wary of anyone who promises to "fix" your score for a fee.</p>

      <h2>What does not help</h2>
      <p><strong>Inflating your income on the form.</strong> Lenders check it against your bank statement. A mismatch gets the application rejected.</p>
      <p><strong>Taking a small loan just to "build a record"</strong> right before a big one. It adds an EMI and an enquiry at the worst time.</p>

      <h2>Questions people ask</h2>
      <details><summary>What is the fastest way to increase my loan eligibility?</summary><p>Closing a small running loan or paying down a credit card. Both reduce your monthly obligations straight away.</p></details>
      <details><summary>Does adding a co-applicant help?</summary><p>For personal loans, most lenders assess a single applicant. Co-applicants are more common in home loans.</p></details>
      <details><summary>Will a salary hike increase my eligibility?</summary><p>Yes, once it shows in your salary credits. Lenders go by what is actually credited to your account.</p></details>
      ${NOTE}
    `,
        seo: {
            title: 'How to Improve Personal Loan Eligibility: 8 Practical Steps',
            description: 'Close a small loan, pay down your card, choose a longer tenure, show all income and pick the right lender. Eight ways to raise your personal loan eligibility.'
        }
    },
    {
        id: 2,
        slug: 'balance-transfer-guide-2026',
        title: 'Personal Loan Balance Transfer: How Much Do You Really Save?',
        date: 'February 20, 2026',
        published: '2026-02-20',
        updated: '2026-12-05',
        author: 'Laxmi Credit Team',
        summary: 'A balance transfer moves your loan to a lender that charges less. Here is the arithmetic, the costs people forget, and when it is not worth doing.',
        content: `
      <p>A balance transfer means a new lender pays off your existing loan and you repay the new lender at a lower rate. Whether it is worth the effort comes down to three numbers: how much you still owe, how many months are left, and how big the rate gap is.</p>

      <h2>A worked example</h2>
      <p>Ritu has a personal loan with ₹8 lakh still outstanding, at 16%, and four years to go. Her EMI is about ₹22,670.</p>
      <p>A second lender offers to take over the loan at 11% for the same four years. The EMI becomes about ₹20,680.</p>
      <table>
        <tr><th></th><th>Current loan at 16%</th><th>After transfer at 11%</th></tr>
        <tr><td>EMI</td><td>about ₹22,670</td><td>about ₹20,680</td></tr>
        <tr><td>Interest over 4 years</td><td>about ₹2.88 lakh</td><td>about ₹1.92 lakh</td></tr>
      </table>
      <p>She saves close to ₹2,000 a month and about ₹96,000 over the four years, before costs.</p>

      <h2>The costs people forget</h2>
      <p><strong>Processing fee on the new loan.</strong> If it is 1% of ₹8 lakh, that is ₹8,000, plus tax.</p>
      <p><strong>Foreclosure charge on the old loan.</strong> Some lenders charge a percentage of the outstanding amount when you close early. Check your loan agreement.</p>
      <p>Subtract both from the saving. In Ritu's case there is still a healthy amount left. On a small balance with a few months to go, the costs can swallow the saving entirely.</p>

      <h2>When a transfer is worth it</h2>
      <ul>
        <li>The rate gap is meaningful. A couple of percentage points or more is a reasonable starting point.</li>
        <li>You have a good part of the tenure left. Interest is heaviest in the early years of a loan, so the earlier you move, the more you save.</li>
        <li>The amount outstanding is large enough for the saving to outweigh the fees.</li>
      </ul>

      <h2>When it is not</h2>
      <p>If you are in the last year of your loan, most of the interest is already paid. Moving now saves little.</p>
      <p>The same goes for a small rate gap. Half a percentage point rarely justifies the paperwork.</p>

      <h2>The tenure trap</h2>
      <p>The new lender may offer a longer tenure, and the EMI will look wonderful. Suppose Ritu takes five years where she had four left. Her EMI drops to about ₹17,400. But her total interest rises to about ₹2.44 lakh, against ₹1.92 lakh on the four-year option.</p>
      <p>A lower EMI is a real benefit if your monthly budget is tight. Just know that you are paying for it.</p>

      <h2>Combining several debts</h2>
      <p>If you have two loans and a credit card balance, some lenders will take over all of them and give you a single loan. One EMI, one date. Card dues especially are worth moving, because card interest is far higher than loan interest. Not every lender takes over card dues, so check.</p>

      <h2>Extra money on top</h2>
      <p>Many lenders will lend more than your outstanding amount when you transfer. The extra is paid to you. It is useful if you need funds anyway. It also raises your EMI, so take only what you need.</p>

      <h2>What you need to do</h2>
      <ol>
        <li>Find out your exact outstanding amount and the foreclosure charge from your current lender.</li>
        <li>Compare offers from other lenders: the rate, the fee and the tenure.</li>
        <li>Apply to the one that leaves you with the most after costs.</li>
        <li>The new lender pays off the old loan. Collect the closure letter from the old lender and keep it.</li>
      </ol>
      <p>For step 2, the <a href="/balance-transfer">balance transfer check on Laxmi Credit</a> shows which lenders will take over your loans and card dues, your new EMI and your monthly saving, bank by bank. It does not affect your CIBIL score.</p>

      <h2>Questions people ask</h2>
      <details><summary>Does a balance transfer affect my CIBIL score?</summary><p>The new lender makes a hard enquiry when you apply, which may dip the score slightly. The old loan is marked closed. Paying the new EMI on time keeps your record healthy.</p></details>
      <details><summary>How many EMIs must I have paid before I can transfer?</summary><p>It varies by lender. Most want to see a clean repayment record for some months first.</p></details>
      <details><summary>Can I transfer a loan more than once?</summary><p>Yes, but each transfer has costs. It only makes sense when the saving clearly exceeds them.</p></details>
      ${NOTE}
    `,
        seo: {
            title: 'Personal Loan Balance Transfer: How Much Do You Save?',
            description: 'See how much a personal loan balance transfer saves with a worked example, the fees to subtract, the tenure trap, and when a transfer is not worth doing.'
        }
    }
];
