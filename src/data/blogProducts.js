// Blog articles on credit score, balance transfer, top-up and OD limit. Merged into blogPosts in blogData.js.
// Examples use made-up people and round figures; no partner bank's own policy is quoted.
const META = { date: 'December 5, 2026', published: '2026-12-05', updated: '2026-12-05', author: 'Laxmi Credit Team' };
const NOTE = '<p><em>Figures in this article are examples to explain the idea. Actual offers depend on the lender and on your profile, and the final decision on any loan is the lender\'s.</em></p>';

export const productPosts = [
    {
        id: 9,
        slug: 'cibil-700-personal-loan',
        title: 'Can You Get a Personal Loan With a CIBIL Score of 700?',
        ...META,
        summary: 'Yes, usually. But 700 is not 750, and the difference shows up in who lends to you and at what rate. A plain guide to what each score range means.',
        content: `
      <p>Yes. A score of 700 is good enough for many lenders. It will not get you the lowest rate on the board, and a few lenders will pass. Here is what to expect at each level.</p>

      <h2>What the ranges mean in practice</h2>
      <table>
        <tr><th>CIBIL score</th><th>What usually happens</th></tr>
        <tr><td>750 and above</td><td>Most lenders are open to you. You get their better rates.</td></tr>
        <tr><td>700 to 749</td><td>Many lenders will approve. The rate is often a little higher and the amount may be trimmed.</td></tr>
        <tr><td>650 to 699</td><td>Fewer lenders, mostly NBFCs. Higher rates. Expect questions.</td></tr>
        <tr><td>Below 650</td><td>Difficult. Work on the score before applying.</td></tr>
      </table>
      <p>These are general patterns. Each lender draws its own lines, and they move from time to time.</p>

      <h2>Why 700 and 760 are treated differently</h2>
      <p>A score sums up how you have handled credit. At 760, the lender sees years of on-time payments. At 700, there is usually something in the history: a few late payments, cards used close to the limit, or a short credit record.</p>
      <p>The lender does not refuse. It charges for the extra risk. One or two percentage points on a five-year loan is real money, so the score is worth caring about even when approval is not in doubt.</p>

      <h2>The score is not the only thing</h2>
      <p>Lenders read the report, not just the number. Two people at 700 can get very different answers.</p>
      <p>One had a rough patch three years ago and has paid everything on time since. The other missed two EMIs this year. The first is a much easier yes.</p>
      <p>A written-off or settled account on the report is a serious problem at any score. So is a payment that is overdue right now.</p>

      <h2>If you are at 700 and need a loan now</h2>
      <ul>
        <li>Do not apply to several lenders hoping one says yes. Each application is a hard enquiry and can push the score lower.</li>
        <li>Compare first. Find out which lenders accept your score, then apply to one.</li>
        <li>Keep your other EMIs low. A lender is more relaxed about a 700 score when little of your salary is already committed.</li>
      </ul>
      <p>You can <a href="/personal-loan">check which lenders fit your score on Laxmi Credit</a>. You enter your score yourself and no enquiry goes to the bureau.</p>

      <h2>If you can wait three to six months</h2>
      <p>Pay every EMI and card bill on or before the due date. Bring your card usage under about a third of the limit. Do not open new credit. These three habits move a 700 score upward more reliably than anything else, and the first one matters most.</p>

      <h2>No credit history at all?</h2>
      <p>That is different from a low score. If you have never had a loan or card, you may have no score. Some lenders do lend to people who are new to credit, especially with a stable job at a known employer.</p>

      <h2>Questions people ask</h2>
      <details><summary>What is the minimum CIBIL score for a personal loan?</summary><p>There is no single minimum. Many banks look for 700 to 750 or more. Some NBFCs go lower, at higher rates.</p></details>
      <details><summary>Will checking my own score reduce it?</summary><p>No. Checking your own score is a soft enquiry and has no effect.</p></details>
      <details><summary>How fast can a score improve?</summary><p>You can see movement in a few months of clean payments. Recovering from missed payments takes longer.</p></details>
      ${NOTE}
    `,
        seo: {
            title: 'Personal Loan With CIBIL Score 700: Will You Get It?',
            description: 'A CIBIL score of 700 is enough for many lenders, at a slightly higher rate. See what each score range means for approval and how to improve your chances.'
        }
    },
    {
        id: 10,
        slug: 'credit-card-dues-to-personal-loan',
        title: 'Should You Move Credit Card Dues to a Personal Loan?',
        ...META,
        summary: 'Card interest is among the costliest debt there is. Moving it to a personal loan can save a lot, but only if one thing changes afterwards.',
        content: `
      <p>If you are paying only part of your credit card bill each month, you are carrying some of the most expensive debt available to a salaried person. Moving it to a personal loan almost always costs less. Whether it helps you depends on what you do with the card afterwards.</p>

      <h2>What card debt really costs</h2>
      <p>Card companies charge interest by the month, often around 3% or more. That sounds small. Over a year it is well above 36%.</p>
      <p>Take Sameer, who owes ₹2 lakh on his card and pays ₹10,000 a month towards it. At 3% a month, he needs 31 months to clear it and pays about ₹1.1 lakh in interest. More than half of what he borrowed, again.</p>
      <p>Now suppose he moves the ₹2 lakh to a personal loan at 14% for two years. The EMI is about ₹9,600. The total interest is about ₹30,500.</p>
      <table>
        <tr><th></th><th>Stay on the card</th><th>Move to a loan at 14%</th></tr>
        <tr><td>Monthly payment</td><td>₹10,000</td><td>about ₹9,600</td></tr>
        <tr><td>Time to clear</td><td>31 months</td><td>24 months</td></tr>
        <tr><td>Interest paid</td><td>about ₹1.1 lakh</td><td>about ₹30,500</td></tr>
      </table>
      <p>He pays a little less each month, finishes seven months sooner, and keeps roughly ₹80,000.</p>

      <h2>When it makes sense</h2>
      <ul>
        <li>You have been rolling over a balance for more than two or three months.</li>
        <li>You have dues on more than one card and are losing track.</li>
        <li>You can get a loan at a rate well below the card rate, which is usually the case.</li>
      </ul>

      <h2>When it does not</h2>
      <p><strong>If you can clear the card in a month or two anyway.</strong> A loan comes with a processing fee, and for a short stretch the saving may not cover it.</p>
      <p><strong>If the card will fill up again.</strong> This is the real risk. You move ₹2 lakh to a loan, the card shows zero, and six months later it shows ₹1.5 lakh. Now you have an EMI and a card balance. Be honest with yourself about this one.</p>

      <h2>Things to check before you move</h2>
      <p><strong>The processing fee.</strong> Subtract it from your saving.</p>
      <p><strong>The tenure.</strong> A longer tenure lowers the EMI and raises the total interest. Pick the shortest one you can pay comfortably.</p>
      <p><strong>Whether the lender takes over card dues at all.</strong> Not every lender does. Some will only take over other loans.</p>

      <h2>What it does to your credit score</h2>
      <p>Usually good things, after a short dip. Applying for the loan adds one hard enquiry. But a card running near its limit pulls your score down, and clearing it removes that drag. Regular EMIs on the loan then build your record month by month.</p>

      <h2>See what you would actually save</h2>
      <p>On Laxmi Credit you can enter your card dues and running loans and see which lenders will take them over, the new EMI, and your monthly saving, bank by bank. <a href="/balance-transfer">Run the balance transfer check here.</a> It does not affect your CIBIL score.</p>

      <h2>Questions people ask</h2>
      <details><summary>Is the card's own EMI conversion a better option?</summary><p>Sometimes. Compare its rate and fee with a personal loan. Card EMI plans are convenient but are not always the cheapest.</p></details>
      <details><summary>Should I close the card after moving the dues?</summary><p>Not necessarily. An old card with a clean record helps your score. Keep it if you can use it lightly and pay in full. Close it if you cannot.</p></details>
      <details><summary>Can I combine card dues and a personal loan into one loan?</summary><p>Yes, with lenders that allow it. You end up with a single EMI in place of several payments.</p></details>
      ${NOTE}
    `,
        seo: {
            title: 'Credit Card Dues to Personal Loan: Is It Worth It?',
            description: 'Card interest runs above 36% a year. See, with a worked example, how much moving credit card dues to a personal loan can save, and when it is a bad idea.'
        }
    },
    {
        id: 11,
        slug: 'top-up-loan-vs-new-personal-loan',
        title: 'Top-Up Loan or a New Personal Loan: Which One Should You Take?',
        ...META,
        summary: 'You already have a personal loan and need more money. You can ask your lender for a top-up or take a second loan elsewhere. How to choose.',
        content: `
      <p>You took a loan last year. It is going fine. Now there is a new expense, and you need another ₹3 lakh. You have two routes, and they are less alike than they look.</p>

      <h2>What a top-up is</h2>
      <p>A top-up is extra money from the lender you already have a loan with. The lender adds the new amount to what you still owe and gives you one loan with one EMI.</p>
      <p>A new personal loan is a separate loan, from the same lender or another one. You end up with two loans and two EMIs.</p>

      <h2>Side by side</h2>
      <table>
        <tr><th></th><th>Top-up</th><th>New personal loan</th></tr>
        <tr><td>Who gives it</td><td>Your current lender</td><td>Any lender</td></tr>
        <tr><td>EMIs after this</td><td>One</td><td>Two</td></tr>
        <tr><td>Paperwork</td><td>Usually light</td><td>A full application</td></tr>
        <tr><td>Speed</td><td>Often quick</td><td>Depends on the lender</td></tr>
        <tr><td>Rate</td><td>Whatever your lender offers</td><td>You can shop around</td></tr>
      </table>

      <h2>When a top-up is the better choice</h2>
      <p>Your lender already knows you. If you have paid your EMIs on time, it has a year of proof that you repay. That often means less paperwork and a faster answer.</p>
      <p>You also keep life simple. One EMI, one due date, one loan account.</p>
      <p>Lenders generally want to see a track record first, so a top-up is usually available only after you have paid a certain number of EMIs without a miss.</p>

      <h2>When a new loan is the better choice</h2>
      <p><strong>Your current lender's rate is high.</strong> A top-up ties more of your money to that lender. If another lender offers a clearly lower rate, look there.</p>
      <p><strong>Your lender will not give enough.</strong> A top-up is limited by what your lender thinks you can carry. Another lender may calculate differently.</p>
      <p><strong>Your loan is too new.</strong> If you have paid only a few EMIs, a top-up may not be on offer yet.</p>

      <h2>A third route people forget</h2>
      <p>You can move your existing loan to a new lender and take extra money on top, all in one go. This is a balance transfer with a top-up. If your current rate is high, it can lower the rate on your old balance and give you the new money, with a single EMI at the end.</p>
      <p>It involves more steps than a plain top-up, and you should count the processing fee and any foreclosure charge on the old loan.</p>

      <h2>How to decide in practice</h2>
      <p>Get three numbers: the top-up your lender offers and its rate, the best new loan you can get, and what a balance transfer with top-up would look like. Then compare the total you will pay each month and over the full term.</p>
      <p>On Laxmi Credit you can <a href="/top-up-loan">check your top-up eligibility</a> and <a href="/balance-transfer">run a balance transfer check</a> in a minute each. Neither affects your CIBIL score.</p>

      <h2>Whichever you choose</h2>
      <p>Add up your total EMIs after the new borrowing and look at them against your salary. If they cross half of what you take home, think again about the amount.</p>

      <h2>Questions people ask</h2>
      <details><summary>Does a top-up change my tenure?</summary><p>Often, yes. The lender usually sets a fresh tenure for the combined amount.</p></details>
      <details><summary>Is the interest rate on a top-up lower?</summary><p>Not necessarily. It is set by your lender and may be the same as, lower than or higher than your current rate. Compare before you accept.</p></details>
      <details><summary>Will a top-up affect my credit score?</summary><p>It involves a credit check by the lender, like any new borrowing. Paying the new EMI on time helps your record.</p></details>
      ${NOTE}
    `,
        seo: {
            title: 'Top-Up Loan vs New Personal Loan: Which Is Better?',
            description: 'A top-up adds money to your existing loan with one EMI. A new loan lets you shop for a better rate. Compare the two, plus balance transfer with top-up.'
        }
    },
    {
        id: 12,
        slug: 'od-limit-vs-personal-loan',
        title: 'OD Limit vs Personal Loan: Which Suits You Better?',
        ...META,
        summary: 'A loan gives you all the money at once. An overdraft limit lets you draw as you need and charges only for what you use. A simple way to choose.',
        content: `
      <p>Pick a personal loan if you know exactly how much you need and you need it all now. Pick an overdraft (OD) limit if you are not sure how much you will need, or when. That is most of the decision. The rest is detail.</p>

      <h2>How each one works</h2>
      <p>With a <strong>personal loan</strong>, the bank puts the full amount in your account. Interest starts on all of it from day one. You repay in fixed EMIs.</p>
      <p>With an <strong>OD limit</strong>, the bank sanctions an amount you are allowed to draw. You take money when you need it. Interest is charged only on what you have drawn, for the days you have it. When you put money back, the limit is available again.</p>

      <h2>The same need, two ways</h2>
      <p>Kavita is renovating her flat. The contractor's estimate is ₹5 lakh, to be paid in stages over a few months. She is fairly sure the real figure will be different.</p>
      <p><strong>With a personal loan</strong> of ₹5 lakh at 12% for three years, her EMI is about ₹16,600, and she pays about ₹98,000 in interest over the term. She pays interest on the full ₹5 lakh from the first month, though most of it is sitting in her account waiting for the next stage.</p>
      <p><strong>With an OD limit</strong> of ₹5 lakh, she draws ₹2 lakh for the first stage. If the rate is 13% and she repays that ₹2 lakh after three months, the interest is about ₹6,500. The unused ₹3 lakh has cost her nothing.</p>
      <p>The OD wins here because she is using the money in pieces and returning it quickly.</p>

      <h2>When the loan wins</h2>
      <p>Change the story. Kavita needs ₹5 lakh for a single payment next week, and she will repay it steadily over three years.</p>
      <p>Now the loan is the better fit. The rate on a loan is often a little lower than on an OD. The fixed EMI brings discipline: in three years it is finished. An OD has no such finish line unless you set one.</p>

      <h2>Side by side</h2>
      <table>
        <tr><th></th><th>Personal loan</th><th>OD limit</th></tr>
        <tr><td>Money comes</td><td>All at once</td><td>As you draw it</td></tr>
        <tr><td>Interest on</td><td>The full amount</td><td>Only what you use</td></tr>
        <tr><td>Repayment</td><td>Fixed EMI</td><td>Flexible</td></tr>
        <tr><td>Reuse</td><td>No</td><td>Yes, within the limit</td></tr>
        <tr><td>Good for</td><td>One known expense</td><td>Uneven or uncertain expenses</td></tr>
      </table>

      <h2>Things to know about an OD before you take one</h2>
      <p><strong>It needs discipline.</strong> With no fixed EMI, it is easy to keep the balance drawn for years. Decide your own repayment plan and stick to it.</p>
      <p><strong>Ask how the limit behaves.</strong> With some lenders the limit reduces every month, so the facility winds down like a loan. With others it stays level and is reviewed periodically.</p>
      <p><strong>Ask about fees.</strong> There may be a processing fee or a renewal charge. There is no interest on the unused part.</p>
      <p><strong>Fewer lenders offer it.</strong> OD limits for salaried people are available from a smaller set of lenders than personal loans.</p>

      <h2>Check both before you choose</h2>
      <p>You can check your likely <a href="/od-limit">OD limit</a> and your <a href="/personal-loan">personal loan offers</a> on Laxmi Credit and compare them. Each check takes about a minute and does not affect your CIBIL score.</p>

      <h2>Questions people ask</h2>
      <details><summary>Is OD cheaper than a personal loan?</summary><p>It can be, if you use only part of the limit or repay quickly. If you draw the full amount and keep it for years, a loan is usually cheaper.</p></details>
      <details><summary>Is there a charge if I do not use the OD limit?</summary><p>There is no interest on the unused limit. Any processing or renewal fee is as per the lender's terms.</p></details>
      <details><summary>Can I have a personal loan and an OD limit together?</summary><p>Yes, if your income supports both. Lenders will count your existing EMIs when deciding the limit.</p></details>
      ${NOTE}
    `,
        seo: {
            title: 'OD Limit vs Personal Loan: Difference and Which to Choose',
            description: 'A personal loan charges interest on the full amount. An OD limit charges only on what you use. Compare the two with a worked example and pick the right one.'
        }
    }
];
