// Blog articles on personal loan eligibility. Merged into blogPosts in blogData.js.
// Examples use made-up people and round figures; no partner bank's own policy is quoted.
const META = { date: 'December 5, 2026', published: '2026-12-05', updated: '2026-12-05', author: 'Laxmi Credit Team' };
const NOTE = '<p><em>Figures in this article are examples to explain the idea. Actual offers depend on the lender and on your profile, and the final decision on any loan is the lender\'s.</em></p>';

export const eligibilityPosts = [
    {
        id: 4,
        slug: 'what-is-foir-personal-loan',
        title: 'What Is FOIR, and Why Does It Decide Your Loan Amount?',
        ...META,
        summary: 'FOIR is the share of your salary that already goes into EMIs. It is the first number a bank looks at, and it explains most "why did I get so little?" questions.',
        content: `
      <p>You earn ₹60,000 a month and asked for ₹15 lakh. The bank offered ₹8 lakh. Nobody explained why. In most cases the reason is one four-letter word: FOIR.</p>

      <h2>FOIR in one line</h2>
      <p>FOIR stands for Fixed Obligation to Income Ratio. It is the part of your monthly income that goes into fixed payments, mainly EMIs, shown as a percentage.</p>
      <p>If you take home ₹60,000 and pay ₹15,000 in EMIs, your FOIR today is 25%.</p>

      <h2>How a bank uses it</h2>
      <p>Every lender sets a ceiling. Say the ceiling is 55%. That means all your EMIs put together, including the new loan, should stay within 55% of your income.</p>
      <p>So the bank works backwards:</p>
      <ul>
        <li>55% of ₹60,000 is ₹33,000. That is the most you may pay in EMIs.</li>
        <li>You already pay ₹15,000.</li>
        <li>That leaves ₹18,000 for the new loan.</li>
      </ul>
      <p>An EMI of ₹18,000 at 11% for five years supports a loan of roughly ₹8.3 lakh. That is where the ₹8 lakh came from. Your salary did not change and neither did your credit score. The room for one more EMI is simply this big.</p>

      <h2>What counts as an obligation</h2>
      <p>More than people expect.</p>
      <ul>
        <li>EMIs on personal, car, home and consumer loans.</li>
        <li>Credit card dues. Many lenders treat a small percentage of your card outstanding as a monthly obligation, even if you pay the bill in full.</li>
        <li>Loans where you are a co-applicant or guarantor, with some lenders.</li>
      </ul>
      <p>That phone you bought on a 9-month no-cost EMI counts too. It is small, but it sits on your report until it is closed.</p>

      <h2>The ceiling is not the same for everyone</h2>
      <p>Lenders usually allow a higher FOIR to people with higher incomes. The logic is simple: someone earning ₹2 lakh can live comfortably on 40% of it, while someone earning ₹30,000 cannot. The ceiling also changes from lender to lender, which is one reason the same person gets different offers from different banks.</p>

      <h2>Three ways to get more room</h2>
      <p><strong>Close a small loan.</strong> If one of your EMIs has four or five months left, paying it off frees that whole EMI. Freeing ₹6,000 a month can add about ₹2.7 lakh to what you are eligible for on a five-year loan.</p>
      <p><strong>Bring your card outstanding down</strong> before you apply, not after.</p>
      <p><strong>Take a longer tenure.</strong> The same ₹18,000 EMI supports a bigger loan over seven years than over five. You pay more interest overall, so do this only if you need the amount.</p>

      <h2>Where to see your own numbers</h2>
      <p>You do not have to do this arithmetic for fifteen lenders. When you <a href="/personal-loan">check your eligibility on Laxmi Credit</a>, you enter your salary and your running EMIs once, and we show what each bank and NBFC is likely to offer. The check does not affect your CIBIL score.</p>

      <h2>Questions people ask</h2>
      <details><summary>What is a good FOIR?</summary><p>Lower is better. If your existing EMIs are under about a third of your income, most lenders will have room for a new loan.</p></details>
      <details><summary>Is FOIR calculated on gross or in-hand salary?</summary><p>Usually on net monthly income, the amount credited to your account. Some lenders also count regular incentives.</p></details>
      <details><summary>Does rent count in FOIR?</summary><p>Generally no. FOIR looks at loan and card obligations, not household expenses.</p></details>
      <details><summary>My FOIR is fine but I still got a low amount. Why?</summary><p>FOIR is one check among several. Lenders also apply a salary multiplier and their own maximum loan amount, and they offer the lowest of the three.</p></details>
      ${NOTE}
    `,
        seo: {
            title: 'What Is FOIR in a Personal Loan? Meaning and Calculation',
            description: 'FOIR is the share of your income that goes into EMIs. See how banks use it to decide your personal loan amount, with a worked example, and how to improve it.'
        }
    },
    {
        id: 5,
        slug: 'personal-loan-on-50000-salary',
        title: 'How Much Personal Loan Can You Get on a ₹50,000 Salary?',
        ...META,
        summary: 'A rough guide to loan amounts on salaries of ₹30,000, ₹50,000, ₹75,000 and ₹1 lakh, and why your existing EMIs matter more than your salary.',
        content: `
      <p>On a ₹50,000 salary with no other EMIs, a loan of around ₹11 lakh over five years is a realistic expectation. With a ₹10,000 EMI already running, expect closer to ₹7 lakh. The second number surprises people more than the first.</p>

      <h2>The table</h2>
      <p>These figures assume the lender lets half your income go into EMIs, an interest rate of 11%, and a five-year loan. Real lenders will be a little above or below this.</p>
      <table>
        <tr><th>Monthly in-hand salary</th><th>No existing EMI</th><th>With a ₹10,000 EMI running</th></tr>
        <tr><td>₹30,000</td><td>about ₹6.9 lakh</td><td>about ₹2.3 lakh</td></tr>
        <tr><td>₹50,000</td><td>about ₹11.5 lakh</td><td>about ₹6.9 lakh</td></tr>
        <tr><td>₹75,000</td><td>about ₹17.2 lakh</td><td>about ₹12.6 lakh</td></tr>
        <tr><td>₹1,00,000</td><td>about ₹23 lakh</td><td>about ₹18.4 lakh</td></tr>
      </table>
      <p>Look at the first row. A ₹10,000 EMI cuts a ₹30,000 earner's eligibility by two thirds. The same EMI costs the ₹1 lakh earner only a fifth. Existing EMIs hurt most at lower salaries.</p>

      <h2>Where these numbers come from</h2>
      <p>A lender first decides how much EMI you can afford. In this example that is half your salary, minus what you already pay. Then it asks: what loan does that EMI repay over the tenure, at this interest rate?</p>
      <p>For ₹50,000: half is ₹25,000. An EMI of ₹25,000 at 11% for 60 months repays about ₹11.5 lakh.</p>

      <h2>Why your offer may be lower than the table</h2>
      <p><strong>A second ceiling.</strong> Many lenders also cap the loan at a multiple of your salary. If the cap works out lower than the EMI-based amount, you get the lower one.</p>
      <p><strong>Your employer.</strong> Lenders are more generous with employees of companies they know well.</p>
      <p><strong>Your credit score.</strong> A lower score can mean a higher rate, and a higher rate means the same EMI repays a smaller loan.</p>
      <p><strong>A shorter tenure.</strong> If the lender offers you four years and not five, the amount drops.</p>

      <h2>Why it may be higher</h2>
      <p>Go for seven years and the ₹50,000 earner's ₹25,000 EMI repays about ₹14.6 lakh. Some lenders also allow more than half your income to go into EMIs if you earn well. And if you get regular incentives or variable pay, some lenders count part of it as income.</p>

      <h2>Do not borrow the maximum just because you can</h2>
      <p>The table shows what a lender may give you. What you should take is a separate question. An EMI at half your salary leaves very little slack for a medical bill or a month between jobs. If ₹6 lakh solves your problem, take ₹6 lakh.</p>

      <h2>Get your actual figure</h2>
      <p>The table is a rough guide. Your own number depends on your company, your score and your running EMIs. <a href="/personal-loan">Check it on Laxmi Credit</a> and see what each of 15+ banks and NBFCs is likely to offer you. It takes about a minute and does not affect your CIBIL score.</p>

      <h2>Questions people ask</h2>
      <details><summary>Can I get a personal loan on a ₹25,000 salary?</summary><p>Yes, some lenders accept it, though the amount will be small and the choice of lenders narrower.</p></details>
      <details><summary>Is the loan based on gross or in-hand salary?</summary><p>In-hand, in most cases. Lenders look at what is credited to your bank account.</p></details>
      <details><summary>Does a longer tenure really increase the amount?</summary><p>Yes, because the same EMI is spread over more months. You will also pay more interest in total.</p></details>
      ${NOTE}
    `,
        seo: {
            title: 'Personal Loan on ₹50,000 Salary: How Much Can You Get?',
            description: 'On a ₹50,000 salary with no EMIs, about ₹11 lakh over 5 years is realistic. See a table for ₹30,000 to ₹1 lakh salaries and what changes the amount.'
        }
    },
    {
        id: 6,
        slug: 'company-category-personal-loan',
        title: 'Why Your Employer\'s Name Changes Your Personal Loan Offer',
        ...META,
        summary: 'Banks sort companies into categories, and the category your employer falls in affects your loan amount, rate and tenure. Here is how that works.',
        content: `
      <p>Two friends earn the same salary and have similar credit scores. One works at a large IT company, the other at a 40-person firm. They apply to the same bank. The first gets a bigger loan at a lower rate. It feels unfair, and nobody tells you it is happening.</p>

      <h2>Banks keep a list of companies</h2>
      <p>Almost every lender maintains an internal list of employers, sorted into categories. The names differ from lender to lender. You will hear things like Super A, Category A, B, C, or simply "listed" and "unlisted".</p>
      <p>The lender is trying to answer one question: how steady is this person's salary likely to be for the next five years? A salary from a large, established employer is treated as steadier than one from a small or new company.</p>

      <h2>What goes into the category</h2>
      <p>Lenders do not publish their method, but the usual inputs are well known:</p>
      <ul>
        <li>How big and how old the company is.</li>
        <li>Whether it is a government body, a public sector unit, a listed company or a private firm.</li>
        <li>The lender's own past experience with employees of that company.</li>
      </ul>
      <p>That last one matters a lot. If a bank has lent to hundreds of people from your company and they have repaid on time, your company rises on its list.</p>

      <h2>What the category changes</h2>
      <p>For a better category, a lender will typically:</p>
      <ul>
        <li>Allow a larger share of your salary to go into EMIs, so you qualify for a bigger loan.</li>
        <li>Offer a lower interest rate.</li>
        <li>Give a longer maximum tenure.</li>
        <li>Accept a lower minimum salary.</li>
      </ul>
      <p>None of these is dramatic on its own. Together they can change your offer by a few lakh.</p>

      <h2>The part most people miss</h2>
      <p>The same company can sit in different categories at different lenders. One bank may rate your employer highly because it runs their salary accounts. Another may barely know the company and put it in a lower group.</p>
      <p>This is why comparing lenders matters more than people think. You cannot change where you work. You can choose a lender that rates your employer well.</p>

      <h2>If your company is small or not on the list</h2>
      <p>You can still get a loan. Expect a somewhat higher rate or a lower amount, and expect some lenders to say no. NBFCs are usually more open to smaller employers than large banks are. A long time in the same job and salary credited by bank transfer both help.</p>
      <p>Salary paid in cash is the real obstacle. Most lenders will not consider it.</p>

      <h2>How to use this</h2>
      <p>Type your company name exactly as it appears on your salary slip. "Infotech Solutions Pvt Ltd" and "Infotech Systems Pvt Ltd" may be two different companies in a lender's records.</p>
      <p>On Laxmi Credit, you pick your company from a list as you type, and we look up how each partner bank treats it. Then you see the offers side by side. <a href="/personal-loan">Check your eligibility here.</a> It does not affect your CIBIL score.</p>

      <h2>Questions people ask</h2>
      <details><summary>Can I find out my company's category?</summary><p>Lenders do not share their lists publicly. The practical way is to compare offers: a lender that rates your employer well will show a better offer.</p></details>
      <details><summary>Do government employees get better terms?</summary><p>Usually, yes. Government and public sector jobs are treated as very stable by most lenders.</p></details>
      <details><summary>I changed jobs last month. Does that matter?</summary><p>It can. Many lenders want to see some months in the current job. If you have just moved, some will ask you to wait.</p></details>
      ${NOTE}
    `,
        seo: {
            title: 'Company Category for Personal Loan: How It Affects Your Offer',
            description: 'Banks sort employers into categories such as Super A, A, B and C. Learn how your company category changes your personal loan amount, rate and tenure.'
        }
    },
    {
        id: 7,
        slug: 'why-banks-offer-different-loan-amounts',
        title: 'Same Salary, Three Banks, Three Different Loan Amounts. Why?',
        ...META,
        summary: 'Banks do not use one common formula. Each has its own limits, and those small differences add up to offers that can be lakhs apart.',
        content: `
      <p>People often assume loan eligibility is one number, like a credit score. Check it once and you know. It is not. Every lender runs your details through its own rules, and the results can be far apart.</p>

      <h2>A made-up example</h2>
      <p>Take Arjun. He takes home ₹80,000 a month and pays ₹15,000 in EMIs. Here is how three imaginary lenders might look at him. These are not real banks or real policies; the point is the pattern.</p>
      <table>
        <tr><th>Lender</th><th>Its rule</th><th>What Arjun gets</th></tr>
        <tr><td>Lender A</td><td>All EMIs within 50% of income</td><td>about ₹11.5 lakh</td></tr>
        <tr><td>Lender B</td><td>All EMIs within 60% of income</td><td>about ₹15.2 lakh</td></tr>
        <tr><td>Lender C</td><td>18 times income after existing EMIs</td><td>₹11.7 lakh</td></tr>
      </table>
      <p>Same person, same day, a gap of almost ₹4 lakh. Arjun did nothing differently. The lenders did.</p>

      <h2>Five places where lenders differ</h2>
      <p><strong>How much of your income may go into EMIs.</strong> This ceiling varies between lenders and often rises with income.</p>
      <p><strong>The salary multiple.</strong> Many lenders also cap the loan at a number of times your salary. A lender may calculate both ways and offer the lower result.</p>
      <p><strong>How they see your employer.</strong> A company one lender rates highly may be average at another.</p>
      <p><strong>How they count your debts.</strong> Lenders treat credit card outstanding differently. Some count a larger share of it as a monthly obligation.</p>
      <p><strong>Their own limits.</strong> Each lender has a maximum loan size and a maximum tenure. A shorter maximum tenure means a smaller loan for the same EMI.</p>

      <h2>The interest rate plays a part too</h2>
      <p>If a lender prices you at a higher rate, each rupee of EMI repays less principal. So a lender that is strict on rate is, in effect, also offering you less money.</p>

      <h2>What this means when you need a loan</h2>
      <p>If you walk into the first bank you think of, you are picking one lender at random. It might be Lender B. It might be Lender A.</p>
      <p>And you cannot simply apply to all of them to find out. Each application puts a hard enquiry on your credit report, and several enquiries together make the next lender nervous.</p>
      <p>The sensible order is to compare first and apply once. On Laxmi Credit you enter your details one time and see what each of 15+ banks and NBFCs is likely to offer: amount, rate, EMI and tenure. No enquiry goes on your report. <a href="/personal-loan">You can check here.</a></p>

      <h2>Biggest is not always best</h2>
      <p>The lender offering the most money may also charge the most. Look at the rate and the EMI along with the amount. If you need ₹8 lakh, the best offer is the cheapest ₹8 lakh, not the largest number on the screen.</p>

      <h2>Questions people ask</h2>
      <details><summary>Is one lender always the most generous?</summary><p>No. It depends on your profile. A lender that is generous to one person can be strict with another.</p></details>
      <details><summary>Can I negotiate the amount?</summary><p>Sometimes, at the margins, if you can show extra income such as regular incentives. The lender's basic rules do not bend much.</p></details>
      <details><summary>Do NBFCs lend more than banks?</summary><p>They are often more flexible on who they lend to. Their rates are usually higher.</p></details>
      ${NOTE}
    `,
        seo: {
            title: 'Why Do Different Banks Offer Different Personal Loan Amounts?',
            description: 'Each bank uses its own limits on EMIs, salary multiples, employers and tenure. See why the same person can get offers lakhs apart, and how to compare safely.'
        }
    },
    {
        id: 8,
        slug: 'personal-loan-rejected-reasons',
        title: 'Personal Loan Rejected? Seven Common Reasons and What to Do',
        ...META,
        summary: 'A rejection usually comes without an explanation. These are the reasons behind most of them, and the fix for each one.',
        content: `
      <p>The message says "We regret to inform you" and nothing else. Banks rarely tell you why. Here are the reasons that account for most rejections, starting with the most common.</p>

      <h2>1. Too much of your salary already goes into EMIs</h2>
      <p>Lenders limit the share of your income that can go into EMIs. If your running loans and card dues are already near that limit, there is no room for one more.</p>
      <p><strong>What to do:</strong> close a small loan or bring your card outstanding down, then try again. Or ask for a smaller amount or a longer tenure.</p>

      <h2>2. A low credit score</h2>
      <p>A score of 750 or more opens most doors. Below 700, the options shrink quickly. Late payments and settled accounts are the usual cause.</p>
      <p><strong>What to do:</strong> get your credit report and read it. Pay every due on time for the next six months. There is no shortcut that works faster than that.</p>

      <h2>3. Too many recent applications</h2>
      <p>Every loan or card application leaves a hard enquiry on your report. Four in a month looks like someone in trouble, even if you were only shopping around.</p>
      <p><strong>What to do:</strong> stop applying. Wait a couple of months. Next time, compare offers without applying and then apply to one lender.</p>

      <h2>4. Your employer is not on the lender's list</h2>
      <p>Lenders are cautious with companies they do not know. This is about the lender's records and says nothing about you.</p>
      <p><strong>What to do:</strong> try a different lender. A company that one bank does not recognise may be perfectly acceptable to another, or to an NBFC.</p>

      <h2>5. You are new in your job</h2>
      <p>Many lenders want to see some months in your current job and some total work experience. A job change last month can pause things.</p>
      <p><strong>What to do:</strong> wait until you have a few salary credits from the new employer, or look for a lender with a shorter requirement.</p>

      <h2>6. Your salary is below the lender's minimum</h2>
      <p>Each lender sets a minimum income, and it is often higher in big cities. Salary paid in cash is a separate problem: most lenders will not accept it at all.</p>
      <p><strong>What to do:</strong> look at lenders with a lower minimum. If you receive incentives regularly, mention them, because some lenders count them.</p>

      <h2>7. Details that do not match</h2>
      <p>A different spelling of your name on PAN and Aadhaar. An address that does not match your documents. An income figure on the form that your bank statement does not support. These get applications rejected more often than you would think.</p>
      <p><strong>What to do:</strong> fix the documents first. Enter figures exactly as they appear on your salary slip.</p>

      <h2>What not to do after a rejection</h2>
      <p>Do not apply to another bank the same evening. If the reason was your score or your EMIs, the next bank will see the same thing, plus one more enquiry. Find the reason first.</p>

      <h2>A quicker way to find the reason</h2>
      <p>When you <a href="/personal-loan">check your eligibility on Laxmi Credit</a>, you see which lenders are likely to approve you and which are not, before you apply to anyone. If one lender does not fit, another may. The check leaves no mark on your credit report.</p>

      <h2>Questions people ask</h2>
      <details><summary>Does a rejection lower my CIBIL score?</summary><p>The rejection itself is not recorded. The enquiry made when you applied is, and that can lower the score slightly.</p></details>
      <details><summary>How long should I wait before applying again?</summary><p>If the cause was too many enquiries, give it two to three months. If it was your score, wait until it has actually improved.</p></details>
      <details><summary>Can I apply to a different bank straight away?</summary><p>Only if you know the reason was specific to the first lender, such as your employer not being on its list.</p></details>
      ${NOTE}
    `,
        seo: {
            title: 'Personal Loan Rejected? 7 Common Reasons and Fixes',
            description: 'High EMIs, a low CIBIL score, too many applications, employer category and more. The common reasons a personal loan is rejected, and what to do about each.'
        }
    }
];
