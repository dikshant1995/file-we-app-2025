// Static markup of the customer site chrome and home page, taken from the approved design sample.
// Links use data-go="home | choose | product:<key> | form:<key> | legal:<key>"; SiteShell turns them into routes.

export const HEADER_HTML = `<header class="nav">
  <div class="wrap">
    <a class="brand" href="#" data-go="home"><img src="/laxmi-logo.png" alt="Laxmi Credit"><span class="wordmark">Laxmi credit</span></a>
    <nav class="menu" id="menu">
      <a href="#" data-go="product:pl">Personal Loan</a>
      <a href="#" data-go="product:bt">Balance Transfer</a>
      <a href="#" data-go="product:topup">Loan Top-Up</a>
      <a href="#" data-go="product:od">OD Limit</a>
    </nav>
    <div class="navr">
      <a class="btn btn-o btn-sm" href="#" data-go="choose">Check eligibility</a>
      <button class="burger" id="burger" aria-label="Open menu"><svg class="i" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
    </div>
  </div>
  <div class="mnav" id="mnav"><div class="wrap" id="mnavList"></div></div>
</header>`;

export const HOME_HTML = `  <section class="hero"><div class="wrap">
    <div>
      <span class="kicker hk">For salaried professionals<span class="hkx"> · 100% digital &amp; instant processing</span></span>
      <div class="mtrust"><span><b>15+</b> banks</span><span><b>60</b> seconds</span><span><b>Zero</b> CIBIL impact</span></div>
      <h1>Know which bank will say <span class="hl">yes</span> — before you apply.</h1>
      <p class="sub">Compare real soft-eligibility offers from 15+ banks &amp; NBFCs in 60 seconds. Loans up to ₹1 crore, rates from 9.95% p.a., soft check only — zero impact on your CIBIL score.</p>
      <div class="quick" id="quick">
        <div class="qf"><label>Monthly in-hand salary</label><b class="qv">₹60,000</b></div>
        <div class="qf"><label>City</label><b class="qv">Jaipur</b></div>
        <button class="btn btn-o" data-go="choose">Check my offers →</button>
        <span class="qex">Example</span>
      </div>
      <div class="qnote">
        <span><svg class="i" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>100% free</span>
        <span><svg class="i" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>No CIBIL impact</span>
        <span><svg class="i" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>Results in 60 sec</span>
      </div>
      <div class="perks">
        <div class="perk"><i data-icon="rupee"></i>Up to ₹1 crore</div>
        <div class="perk"><i data-icon="bolt"></i>100% digital</div>
        <div class="perk"><i data-icon="user"></i>Expert till disbursal</div>
      </div>
    </div>
    <div class="visual">
      <div class="hchip h2c"><span class="pct">50%</span><div>of your 1st EMI back<small>from Laxmi Credit*</small></div></div>
      <div class="hcard">
        <div class="hhead"><div><small>Eligibility report · Rohan Sharma</small><div class="ht">17 banks checked</div></div><span class="okb">Ready</span></div>
        <div class="hrow htop"><span class="mono">AX</span><div class="hname"><b>Axis Bank</b><span>9.99% · 7 years · EMI ₹35,847</span></div><div class="hright"><div class="amt">₹21.60 L</div><span class="tagb">Best offer</span></div></div>
        <div class="hrow"><span class="mono">CH</span><div class="hname"><b>Cholamandalam</b><span>14.50% · 7 years</span></div><div class="hright"><div class="amt">₹21.00 L</div></div></div>
        <div class="hrow"><span class="mono">IC</span><div class="hname"><b>ICICI Bank</b><span>10.50% · 6 years</span></div><div class="hright"><div class="amt">₹20.77 L</div></div></div>
        <div class="hrow"><span class="mono">KO</span><div class="hname"><b>Kotak Mahindra Bank</b><span>9.95% · 6 years</span></div><div class="hright"><div class="amt">₹18.60 L</div></div></div>
        <div class="hfoot"><span>+ 13 more banks</span><span class="cib">CIBIL 760 · unchanged</span></div>
      </div>
      <div class="hchip h1c"><span class="tick">✓</span><div>Soft check only<small>Your score stays safe</small></div></div>
    </div>
  </div></section>

  <div class="fbar"><div class="wrap">
    <span><svg class="i" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>Enquiry-less loan</span>
    <span><svg class="i" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>No collateral required</span>
    <span><svg class="i" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>Comparison of 15+ banks in one minute</span>
    <span><svg class="i" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>100% digital &amp; instant processing</span>
  </div></div>
  <div class="cbwrap"><div class="wrap">
    <div class="cb">
      <div class="pc">50%</div>
      <div><h3>Get 50% of your first EMI back*</h3><p>Paid directly by Laxmi Credit when your loan is processed through us — whichever bank you choose. It does not come from the bank.</p><div class="fine">*T&amp;C apply. Loans are subject to lender approval.</div></div>
      <div><a class="btn btn-w" href="#" data-go="choose">Claim my offer</a></div>
    </div>
  </div></div>

  <section id="why"><div class="wrap">
    <div class="xwhy">
      <div>
        <span class="kicker">Why compare first</span>
        <h2 class="h2">Why apply blindly when you can compare <span class="hl">exact bank offers</span> in 60 seconds?</h2>
        <p class="lede">Discover your soft-eligibility maximum loan amount and lowest interest rate across 15+ top banks — 100% enquiry-free.</p>
        <div class="xtri">
          <div><b>15+</b><span>Lenders<br>compared</span></div>
          <div><b>Zero</b><span>CIBIL<br>impact</span></div>
          <div><b>100%</b><span>Digital<br>process</span></div>
        </div>
      </div>
      <div class="xgap">
        <div class="xgaph"><div><small>Real result from our engine</small><h4>Same person. Same salary. Five different answers.</h4></div><span class="xtag">₹60,000 salary</span></div>
        <div class="xbars">
          <div class="xbar top"><span>Axis Bank</span><i style="--w:100%"></i><b>₹21.60 L</b></div>
          <div class="xbar"><span>ICICI Bank</span><i style="--w:96%"></i><b>₹20.77 L</b></div>
          <div class="xbar"><span>Kotak Mahindra</span><i style="--w:86%"></i><b>₹18.60 L</b></div>
          <div class="xbar"><span>HDFC Bank</span><i style="--w:61%"></i><b>₹13.20 L</b></div>
          <div class="xbar"><span>AU Small Finance</span><i style="--w:56%"></i><b>₹12.00 L</b></div>
        </div>
        <div class="xgapf"><b>₹9.60 lakh</b> gap between the highest and lowest offer — you only see it when you compare.</div>
      </div>
    </div>
    <div class="xneeds">
      <p>Whether it's managing a medical emergency, planning a wedding or renovating your home, we help you find flexible repayment options and competitive personal loan interest rates tailored to your requirements.</p>
      <div class="xneedrow">
        <span><i data-icon="heart"></i>Medical emergency</span><span><i data-icon="rings"></i>Wedding</span><span><i data-icon="home"></i>Home renovation</span><span><i data-icon="cap"></i>Higher education</span><span><i data-icon="plane"></i>Travel</span><span><i data-icon="layers"></i>Debt consolidation</span>
      </div>
    </div>
  </div></section>

  <section id="products" class="bg2"><div class="wrap">
    <div class="head"><span class="kicker">Our products</span><h2 class="h2">One platform, <span class="hl">four ways</span> to borrow smarter</h2><p class="lede">Pick what you need. Each one is checked against the real policy of every partner bank before you apply.</p></div>
    <div class="prods" id="prodCards"></div>
  </div></section>

  <section><div class="wrap">
    <div class="head"><span class="kicker">The problem</span><h2 class="h2">Applying bank by bank <span class="hl">hurts</span> your score.</h2><p class="lede">Every blind application is a hard enquiry. Five rejections later, your CIBIL is lower and you still have no loan. We fixed that.</p></div>
    <div class="mseg" data-for="mCompare"><button class="on" data-i="1">With Laxmi Credit</button><button data-i="0">The old way</button></div>
    <div class="compare" id="mCompare" data-show="1">
      <div class="pcard bad"><div class="ttl"><span class="badge">The old way</span>Agents &amp; bank hopping</div><ul class="list">
        <li><span class="dot" data-icon="x"></span>File sent to 5–6 banks at once</li>
        <li><span class="dot" data-icon="x"></span>Every application is a hard enquiry</li>
        <li><span class="dot" data-icon="x"></span>Agent picks the bank with the best commission</li>
        <li><span class="dot" data-icon="x"></span>Hidden fees and endless calls</li>
        <li><span class="dot" data-icon="x"></span>No idea of amount or rate until it's too late</li>
      </ul></div>
      <div class="pcard good"><div class="ttl"><span class="badge">Laxmi Credit</span>Compare first, apply once</div><ul class="list">
        <li><span class="dot" data-icon="check"></span>One form checks 15+ banks</li>
        <li><span class="dot" data-icon="check"></span>Soft check only — zero CIBIL impact</li>
        <li><span class="dot" data-icon="check"></span>See exact amount, rate, EMI and tenure</li>
        <li><span class="dot" data-icon="check"></span>You choose; we never push a bank</li>
        <li><span class="dot" data-icon="check"></span>Free, expert till disbursal — plus 50% first-EMI cashback</li>
      </ul></div>
    </div>
  </div></section>

  <section id="how" class="xdark"><div class="wrap">
    <div class="head"><span class="kicker onDark">How it works</span><h2 class="h2">Steps to check loan eligibility &amp; <span class="hl">compare offers</span></h2><p class="lede">Six steps in three short stages — from your first detail to applying with the right bank.</p></div>
    <div class="mseg" data-for="mPhases"><button class="on" data-i="0">1 · You tell us</button><button data-i="1">2 · We compare</button><button data-i="2">3 · You choose</button></div>
    <div class="xphases" id="mPhases" data-show="0">
      <div class="xphase">
        <div class="xph"><span class="xpn">Stage 1</span><h4>You tell us</h4><small>About 60 seconds</small></div>
        <div class="xstep"><i>1</i><div><b>Enter your basic details</b><p>Provide your name, mobile number, city, age and employment type.</p></div></div>
        <div class="xstep"><i>2</i><div><b>Add income &amp; financial information</b><p>Enter salary, bank-transfer mode, incentives and other income details.</p></div></div>
        <div class="xstep"><i>3</i><div><b>Declare existing loan obligations</b><p>Add running EMIs, credit card dues and other financial commitments.</p></div></div>
      </div>
      <div class="xlink"><svg class="i" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></div>
      <div class="xphase">
        <div class="xph"><span class="xpn">Stage 2</span><h4>We compare</h4><small>Instant · soft check only</small></div>
        <div class="xstep"><i>4</i><div><b>Eligibility engine analyses your profile</b><p>Our engine evaluates your profile against each bank and NBFC policy instantly.</p></div></div>
        <div class="xstep"><i>5</i><div><b>Compare eligible loan offers</b><p>See maximum amount, rate, EMI and tenure across lenders, side by side.</p></div></div>
        <div class="xmini"><span>Axis Bank</span><b>₹21.60 L</b><span>ICICI Bank</span><b>₹20.77 L</b><span>Kotak</span><b>₹18.60 L</b></div>
      </div>
      <div class="xlink"><svg class="i" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></div>
      <div class="xphase">
        <div class="xph"><span class="xpn">Stage 3</span><h4>You choose</h4><small>Expert with you till disbursal</small></div>
        <div class="xstep"><i>6</i><div><b>Select the best offer &amp; apply</b><p>Choose the bank that suits you; a loan expert completes the application with you.</p></div></div>
        <div class="xdone"><svg class="i" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg><div><b>On disbursal</b><span>50% of your first EMI back from Laxmi Credit*</span></div></div>
        <a class="btn btn-o" href="#" data-go="choose">Start now →</a>
      </div>
    </div>
  </div></section>

  <section id="feat"><div class="wrap">
    <div class="head"><span class="kicker">Features &amp; benefits</span><h2 class="h2">Built for the borrower, <span class="hl">not</span> the agent</h2></div>
    <div class="xbento">
      <div class="xb xb-wide">
        <div class="xbt"><div class="ic b" data-icon="scale"></div><h4>Compare 15+ bank policies</h4><p>Compare lending criteria across 15+ top banks — FOIR limits, employer category and income multipliers — to secure your lowest rate instantly.</p></div>
        <div class="xtier"><small>One employer, graded differently by each bank</small>
          <div><span>Axis Bank</span><b class="t1">Super A</b></div>
          <div><span>ICICI Bank</span><b class="t2">Elite</b></div>
          <div><span>HDFC Bank</span><b class="t3">Cat B</b></div>
          <div><span>Bandhan Bank</span><b class="t2">Cat A</b></div>
        </div>
      </div>
      <div class="xb xb-score">
        <div class="xring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50" fill="none" stroke="#E8EAF2" stroke-width="10"/><circle cx="60" cy="60" r="50" fill="none" stroke="#12905A" stroke-width="10" stroke-linecap="round" stroke-dasharray="258 314" transform="rotate(-90 60 60)"/></svg><div><b>760</b><span>unchanged</span></div></div>
        <h4>Zero CIBIL score impact</h4><p>Check and compare your eligibility safely across all lenders with 100% soft enquiries.</p>
      </div>
      <div class="xb">
        <div class="ic o" data-icon="badge"></div><h4>Discover your soft eligibility</h4><p>See the loan each bank can offer you on a soft check, tailored to your profile, with zero guesswork.</p>
        <div class="xpill"><span>Soft eligibility</span><b>₹21.60 L · 9.99%</b></div>
      </div>
      <div class="xb">
        <div class="ic b" data-icon="swap"></div><h4>Smart balance transfer</h4><p>Consolidate running debts and credit card dues into a single, lower-interest EMI.</p>
        <div class="xflow"><span>₹16,500<small>today</small></span><svg class="i" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg><span class="g">₹6,970<small>after BT</small></span></div>
      </div>
      <div class="xb">
        <div class="ic n" data-icon="headset"></div><h4>Dedicated expert assistance</h4><p>1-on-1 advisor guidance from bank selection straight through to disbursal.</p>
        <div class="xtrack"><span class="on">Bank selection</span><span class="on">Documents</span><span>Disbursal</span></div>
      </div>
      <div class="xb xb-free">
        <div><h4>100% free for borrowers</h4><p>We never charge you. Banks pay us when your loan is disbursed — and we share it back with you.</p></div>
        <div class="xfree"><span><svg class="i" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>No fees</span><span><svg class="i" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>No hidden charges</span><span><svg class="i" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>50% first-EMI cashback*</span></div>
      </div>
    </div>
  </div></section>

  <section id="calc" class="bg2"><div class="wrap">
    <div class="head"><span class="kicker">EMI calculator</span><h2 class="h2">Plan your <span class="hl">EMI</span> before you borrow</h2><p class="lede">Move the sliders or type a value. See your EMI, the full cost of the loan, and what you get back from us.</p></div>
    <div class="ecalc">
      <div class="einp">
        <div class="erow">
          <div class="etop"><label for="nA">Loan amount</label><div class="ebox"><em>₹</em><input id="nA" inputmode="numeric" aria-label="Loan amount"></div></div>
          <input type="range" id="rA" min="50000" max="10000000" step="10000" value="300000" aria-label="Loan amount slider">
          <div class="chips2" data-for="rA"><button data-v="100000">₹1L</button><button data-v="300000">₹3L</button><button data-v="500000">₹5L</button><button data-v="1000000">₹10L</button><button data-v="2500000">₹25L</button><button data-v="5000000">₹50L</button><button data-v="10000000">₹1Cr</button></div>
        </div>
        <div class="erow">
          <div class="etop"><label for="nR">Interest rate (p.a.)</label><div class="ebox"><input id="nR" inputmode="decimal" aria-label="Interest rate"><em class="suf">%</em></div></div>
          <input type="range" id="rR" min="9.95" max="24" step="0.05" value="11" aria-label="Interest rate slider">
          <div class="lims"><span>9.95% · lowest partner rate</span><span>24%</span></div>
        </div>
        <div class="erow">
          <div class="etop"><label>Tenure</label><b class="eval" id="cT"></b></div>
          <div class="tens" id="tens"></div>
        </div>
      </div>
      <div class="eout">
        <div class="eotop">
          <div><small>Your monthly EMI</small><div class="emiBig" id="oE"></div><span class="esub" id="oSub"></span></div>
          <div class="donut"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="48" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="16"/><circle id="dI" cx="60" cy="60" r="48" fill="none" stroke="#F58220" stroke-width="16" stroke-linecap="butt" transform="rotate(-90 60 60)"/></svg><div class="dlabel"><b id="dP"></b><span>principal</span></div></div>
        </div>
        <div class="legend"><span><i style="background:#fff"></i>Principal <b id="oA"></b></span><span><i style="background:#F58220"></i>Interest <b id="oI"></b></span></div>
        <div class="ln"><span>Total payable</span><b id="oP"></b></div>
        <div class="ln cbl"><span>Cashback from Laxmi Credit (50% of 1st EMI)*</span><b id="oC"></b></div>
        <div class="ln"><span>Effective first-year outgo</span><b id="oY"></b></div>
        <a class="btn btn-o" href="#" data-go="choose">See real offers for this amount →</a>
        <p class="efine">*Cashback paid by Laxmi Credit, not the bank. T&amp;C apply. EMI is indicative; the bank’s final rate depends on your profile.</p>
      </div>
    </div>
  </div></section>

  <section id="elig"><div class="wrap">
    <div class="head"><span class="kicker">Eligibility criteria &amp; documentation</span><h2 class="h2">Who can <span class="hl">apply</span></h2><p class="lede">To qualify across partner banks, make sure you meet these criteria. Documents are needed only when you apply.</p></div>
    <div class="xelig">
      <div class="xcrit">
        <div class="xc"><i data-icon="user"></i><b>21 – 60</b><span>Age in years*</span></div>
        <div class="xc"><i data-icon="brief"></i><b>Salaried</b><span>Private &amp; government</span></div>
        <div class="xc"><i data-icon="rupee"></i><b>₹15,000+</b><span>Net monthly salary*</span></div>
        <div class="xc"><i data-icon="clock"></i><b>₹1 Cr · 8 yrs</b><span>Maximum loan &amp; tenure</span></div>
        <p class="xfoot">*Varies by bank: most need ₹25,000+ salary; a few allow age up to 63 at loan end.</p>
      </div>
      <div class="xdocs">
        <div class="xdh"><h4>Just 3 documents</h4><span class="xtag g">100% paperless</span></div>
        <p>When you apply for a personal loan, you will need to provide:</p>
        <div class="xdoc"><i>1</i><div><b>PAN card</b><span>Identity verification</span></div></div>
        <div class="xdoc"><i>2</i><div><b>Aadhaar card</b><span>Instant online KYC</span></div></div>
        <div class="xdoc"><i>3</i><div><b>Last 3 months' bank statements &amp; pay slips</b><span>Income verification</span></div></div>
        <small>Needed only after you choose a bank — not for checking offers.</small>
      </div>
    </div>
  </div></section>

  <section id="stories" class="bg2"><div class="wrap">
    <div class="head"><span class="kicker">How borrowers use Laxmi Credit</span><h2 class="h2">Three ways people <span class="hl">compare</span> before they apply</h2><p class="lede">Typical journeys on the platform. Illustrative examples, based on how the eligibility check works.</p></div>
    <div class="mseg" data-for="mRvs"><button class="on" data-i="0">Fresh loan</button><button data-i="1">Transfer</button><button data-i="2">My company</button></div>
    <div class="rvs" id="mRvs" data-show="0">
      <article class="rv">
        <div class="rvtop"><span class="rvq">“</span><span class="rvtag">Fresh personal loan</span></div>
        <q>I was about to apply at my salary bank. I filled one form here and saw what each bank would offer me — amount, rate, EMI and tenure. <mark>The gap between the highest and the lowest offer was several lakhs.</mark> I selected the bank I liked and a loan expert called me to take it forward.</q>
        <div class="rvres"><div><b>17 banks</b><span>compared from one form</span></div><em>No CIBIL enquiry</em></div>
        <div class="who"><span class="av"><svg class="i" viewBox="0 0 24 24" style="width:16px;height:16px"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.2-6 8-6s6.800 2 8 6"/></svg></span><div><b>IT professional</b><span>Bengaluru · salaried</span></div></div>
      </article>
      <article class="rv">
        <div class="rvtop"><span class="rvq">“</span><span class="rvtag">Balance transfer</span></div>
        <q>I had a personal loan and credit card dues running together. The balance transfer check showed which banks would take both over, <mark>my new single EMI, and how much I would save every month.</mark> One bank was not possible because of its transfer limit — and it told me exactly why.</q>
        <div class="rvres"><div><b>One EMI</b><span>instead of a loan + card</span></div><em>Saving shown in ₹</em></div>
        <div class="who"><span class="av"><svg class="i" viewBox="0 0 24 24" style="width:16px;height:16px"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.2-6 8-6s6.800 2 8 6"/></svg></span><div><b>Marketing manager</b><span>Mumbai · salaried</span></div></div>
      </article>
      <article class="rv">
        <div class="rvtop"><span class="rvq">“</span><span class="rvtag">Company category</span></div>
        <q>I never knew my company is graded differently by every bank. Here I could see <mark>which banks have my employer on their list and which do not fund it at all</mark> — before applying anywhere. I applied to one bank instead of five, and my CIBIL score stayed untouched.</q>
        <div class="rvres"><div><b>1 application</b><span>instead of many</span></div><em>Reason for every “no”</em></div>
        <div class="who"><span class="av"><svg class="i" viewBox="0 0 24 24" style="width:16px;height:16px"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.2-6 8-6s6.800 2 8 6"/></svg></span><div><b>Operations lead</b><span>Pune · salaried</span></div></div>
      </article>
    </div>
  </div></section>

  <section id="guides" class="bg2"><div class="wrap">
    <div class="head"><span class="kicker">Guides</span><h2 class="h2">Understand your loan <span class="hl">before you apply</span></h2><p class="lede">Short, plain-language guides on eligibility, CIBIL and choosing the right product.</p></div>
    <div class="prods g3" id="guideCards"></div>
    <p style="margin-top:18px"><a href="/blog" style="color:var(--blue);font-weight:700">All guides →</a></p>
  </div></section>

  <section id="faq"><div class="wrap">
    <div class="xfaq">
      <div class="xfaqL">
        <span class="kicker">Frequently asked questions</span>
        <h2 class="h2">Questions, <span class="hl">answered</span></h2>
        <p class="lede">Everything borrowers ask us before they compare.</p>
        <div class="xhelp">
          <b>Still have a question?</b>
          <p>Talk to a loan advisor — Mon to Sat, 9:30 AM to 7:00 PM.</p>
          <div class="callnum"><i><svg class="i" viewBox="0 0 24 24" style="width:16px;height:16px"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg></i><b>+91 70144 39276</b></div>
        </div>
      </div>
      <div class="faq"><details open><summary>How does checking offers not affect my CIBIL score?</summary><p>We do not pull your credit report. You enter your details, including your CIBIL score, and our engine matches them against each partner bank's lending policy. No enquiry is sent to the credit bureau, so your score is not touched. A bank makes an enquiry only when you choose to apply with it.</p></details><details><summary>Are the amounts and rates on my result final?</summary><p>No. They are soft-eligibility, indicative values worked out from each bank's policy using the details you entered. The final loan amount, interest rate, EMI and tenure are confirmed by the bank after you apply and it processes your application and documents.</p></details><details><summary>What happens after I see my offers?</summary><p>You select the bank or banks you like and submit. A Laxmi Credit loan expert then calls you, explains the next steps and takes your application to the bank. You do not upload any documents on our website.</p></details><details><summary>Who can check eligibility?</summary><p>Salaried employees of private companies and government employees, aged 21 to 60 (a few banks allow up to 63 at the end of the loan). Most banks need a net monthly salary of ₹25,000 or more; some start from ₹15,000. Each bank also asks for a minimum total work experience.</p></details><div class="faqmore" id="faqMore" hidden><details><summary>Why does the same company get different offers at different banks?</summary><p>Every bank keeps its own company list and grades employers differently — one bank may rate your employer Super A while another rates it Category B, and some do not fund companies that are not on their list. We check your company against each bank's own list, which is why amounts and rates differ.</p></details><details><summary>I already have a personal loan with one of your partner banks. What will I see?</summary><p>That bank's card shows a top-up on your running loan (if you are eligible) instead of a fresh loan, and it appears after the other banks. All other banks show their normal offers.</p></details><details><summary>What can I check on Laxmi Credit?</summary><p>Four things: a fresh personal loan, a balance transfer of running personal loans and credit card dues, a top-up on a running loan, and an overdraft (OD) limit from our 5 OD partner banks.</p></details><details><summary>What loan amount and tenure can I get?</summary><p>Partner banks lend up to ₹1 crore, depending on your salary, company category, existing EMIs and each bank's policy. Tenures go from 12 months up to 8 years.</p></details><details><summary>Do you charge any fee?</summary><p>No. Checking eligibility and comparing offers on Laxmi Credit is free for borrowers. Any processing fee is charged by the lending bank, as per its own terms.</p></details><details><summary>How does the 50% first-EMI cashback work?</summary><p>When your loan is disbursed through Laxmi Credit, we pay you 50% of your first EMI. The cashback is paid by Laxmi Credit, not by the bank, so it is the same whichever bank you pick. T&amp;C apply.</p></details><details><summary>Which documents will I need?</summary><p>Nothing is needed to check your offers. After you choose a bank, our loan expert tells you what that bank asks for — usually PAN, Aadhaar, and your last 3 months' salary slips and bank statement.</p></details><details><summary>Which banks do you compare?</summary><p>ICICI Bank, HDFC Bank, Axis Bank, Kotak Mahindra Bank, IDFC FIRST Bank, IndusInd Bank, Bandhan Bank, AU Small Finance Bank, Tata Capital, Poonawalla Fincorp, Axis Finance, Cholamandalam, L&amp;T Finance, SMFG India Credit, Piramal Finance, InCred Finance and Aditya Birla Finance.</p></details></div><button class="faqbtn" id="faqBtn" type="button"><span>Show 8 more questions</span><svg class="i" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button></div>
    </div>
  </div></section>

  <div class="wrap" style="margin-top:96px"><div class="final">
    <h2>Check your offers in <span>60 seconds</span></h2>
    <p>Free. Soft check only. 15+ banks on one screen.</p>
    <a class="btn btn-o" href="#" data-go="choose">Check my offers →</a>
  </div></div>`;

export const FOOTER_HTML = `<div class="banks xstripEnd" aria-label="Partner banks">
    <div class="blabel">Compare offers from 15+ partner banks &amp; NBFCs</div>
    <div class="bview"><div class="track"><span>ICICI Bank</span><span>HDFC Bank</span><span>Axis Bank</span><span>Kotak Mahindra Bank</span><span>IDFC FIRST Bank</span><span>IndusInd Bank</span><span>Bandhan Bank</span><span>AU Small Finance Bank</span><span>Tata Capital</span><span>Poonawalla Fincorp</span><span>Axis Finance</span><span>Cholamandalam</span><span>L&amp;T Finance</span><span>SMFG India Credit</span><span>Piramal Finance</span><span>InCred Finance</span><span>Aditya Birla Finance</span><span>ICICI Bank</span><span>HDFC Bank</span><span>Axis Bank</span><span>Kotak Mahindra Bank</span><span>IDFC FIRST Bank</span><span>IndusInd Bank</span><span>Bandhan Bank</span><span>AU Small Finance Bank</span><span>Tata Capital</span><span>Poonawalla Fincorp</span><span>Axis Finance</span><span>Cholamandalam</span><span>L&amp;T Finance</span><span>SMFG India Credit</span><span>Piramal Finance</span><span>InCred Finance</span><span>Aditya Birla Finance</span></div></div>
  </div>

<footer>
  <div class="wrap">
    <div class="fgrid2">
      <div>
        <span class="wm2">Laxmi credit</span>
        <p class="fp">India's leading enquiry-less multi-bank personal loan comparison engine. Compare real-time soft-eligibility offers across 15+ partner banks in 60 seconds with zero credit bureau impact.</p>
        <span class="fbadge">✓ 100% Free • Bank-Grade 256-Bit SSL</span>
      </div>
      <div class="fopen">
        <h5>Need assistance?</h5>
        <p class="fp">Our dedicated loan advisors and support desk are available to guide you through your application.</p>
        <div class="fcontact"><i><svg class="i" viewBox="0 0 24 24" style="width:16px;height:16px"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg></i><span><small>Support helpline</small><b>+91 70144 39276</b><b>+91 95091 88340</b></span></div>
        <a class="fcontact" href="mailto:support@laxmicredit.com"><i><svg class="i" viewBox="0 0 24 24" style="width:16px;height:16px"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></i><span><small>Email support</small><b class="o">support@laxmicredit.com</b></span></a>
        <div class="fcontact"><i><svg class="i" viewBox="0 0 24 24" style="width:16px;height:16px"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></i><span><small>Working hours</small><b>Mon – Sat (9:30 AM – 7:00 PM IST)</b></span></div>
      </div>
      <div>
        <h5>Help us improve</h5>
        <p class="fp">Your feedback directly shapes our portal features and helps us deliver smoother, faster loan experiences.</p>
        <button class="btn btn-o btn-sm" type="button" id="fbOpen">Give us feedback</button>
        <ul class="flinks"><li><a href="#" data-go="product:pl">Personal loan</a></li><li><a href="#" data-go="product:bt">Balance transfer</a></li><li><a href="#" data-go="product:topup">Loan top-up</a></li><li><a href="#" data-go="product:od">OD limit</a></li><li><a href="#" data-go="blog">Blog &amp; guides</a></li><li><a href="#" data-go="legal:about">About us</a></li></ul>
      </div>
    </div>
    <div class="flegal">
      <div class="wide"><small>Registered office</small><b>Laxmi Credit, P N 22, Pal Link Road, Shyam Nagar, Jodhpur, Rajasthan – 342008</b></div>
      <div><small>GSTIN</small><b>08KROPK5350Q1ZQ</b></div>
    </div>
    <div class="fbanks"><span><b>Partner banks:</b> HDFC Bank • ICICI Bank • Axis Bank • Kotak Mahindra Bank • IDFC FIRST Bank • IndusInd Bank • Bandhan Bank • AU Small Finance Bank • Tata Capital • Poonawalla Fincorp • Axis Finance • Cholamandalam • L&amp;T Finance • SMFG India Credit • Piramal Finance • InCred Finance • Aditya Birla Finance</span><span class="fsafe">🔒 100% Encrypted &amp; RBI Guidelines Compliant</span></div>
    <div class="fbottom">
      <span>© 2026 Laxmi Credit. Personal Loan Eligibility &amp; Multi-Bank Comparison Portal. All rights reserved.</span>
      <span class="flegalinks"><a href="#" data-go="legal:privacy">Privacy policy</a><a href="#" data-go="legal:terms">Terms &amp; conditions</a><a href="#" data-go="legal:cashback">Cashback T&amp;C</a></span>
    </div>
    <p class="fdisc">Disclaimer: We do not charge borrowers any fees. In-principle approvals are subject to bank partner credit policies. Laxmi Credit is a loan comparison and facilitation platform, not a lender. *Cashback is paid by Laxmi Credit, not by any bank; T&amp;C apply.</p>
  </div>
</footer>`;

export const OVERLAYS_HTML = `<nav class="tabbar" id="tabbar" aria-label="Main">
  <button type="button" data-tab="home" class="on"><svg class="i" viewBox="0 0 24 24"><path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/></svg><span>Home</span></button>
  <button type="button" data-tab="loans"><svg class="i" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/></svg><span>Products</span></button>
  <button type="button" data-tab="check" class="fab" aria-label="Check eligibility"><i><svg class="i" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg></i><span>Check</span></button>
  <button type="button" data-tab="emi"><svg class="i" viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M8 16h2M12 16h4"/></svg><span>EMI</span></button>
  <button type="button" data-tab="help"><svg class="i" viewBox="0 0 24 24"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/></svg><span>Help</span></button>
</nav>
<div class="sheet" id="loanSheet" role="dialog" aria-modal="true" aria-label="Loan products"><div class="sheetbox">
  <span class="grab"></span><h3>Our products</h3><p class="cs">Learn how each one works and how we calculate it.</p>
  <div class="sheetlist" id="loanSheetList"></div>
</div></div>
<div class="sheet" id="helpSheet" role="dialog" aria-modal="true" aria-label="Help"><div class="sheetbox">
  <span class="grab"></span><h3>Need assistance?</h3><p class="cs">Talk to a loan advisor — Mon to Sat, 9:30 AM to 7:00 PM.</p>
  <div class="helprow"><i><svg class="i" viewBox="0 0 24 24" style="width:16px;height:16px"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg></i><div><small>Support helpline</small><b>+91 70144 39276</b><b>+91 95091 88340</b></div></div>
  <div class="helprow"><i><svg class="i" viewBox="0 0 24 24" style="width:16px;height:16px"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></i><div><small>Email support</small><b>support@laxmicredit.com</b></div></div>
  <button class="btn btn-o" type="button" id="helpFb" style="width:100%;margin-top:6px">Give us feedback</button>
</div></div>

<!-- CHOOSER POPUP -->
<div class="chooser" id="chooser" role="dialog" aria-modal="true" aria-labelledby="chTitle">
  <div class="cbox">
    <button class="x" id="chClose" aria-label="Close"><svg class="i" viewBox="0 0 24 24" style="width:18px;height:18px"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    <h3 id="chTitle">What would you like to check?</h3>
    <p class="cs">Choose one — we'll show you exact offers from every partner bank for it.</p>
    <div class="opts" id="opts"></div>
    <div class="cfoot"><span><svg class="i" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>Free</span><span><svg class="i" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>Soft check only</span><span><svg class="i" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>About 60 seconds</span></div>
  </div>
</div>

<div class="toast" id="toast" role="status"></div>

<!-- FEEDBACK -->
<div class="modal" id="fbModal" role="dialog" aria-modal="true" aria-labelledby="fbTitle"><div class="mbox fbbox">
  <button class="x" id="fbClose" type="button" aria-label="Close"><svg class="i" viewBox="0 0 24 24" style="width:18px;height:18px"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
  <form id="fbForm">
    <h3 id="fbTitle">Share your feedback</h3>
    <p>Tell us how we can make our loan eligibility and EMI comparison smoother for you.</p>
    <label class="fbl">How was your experience?</label>
    <div class="fbstars" id="fbStars"><button type="button" data-s="1" aria-label="1 star">★</button><button type="button" data-s="2" aria-label="2 stars">★</button><button type="button" data-s="3" aria-label="3 stars">★</button><button type="button" data-s="4" aria-label="4 stars">★</button><button type="button" data-s="5" aria-label="5 stars">★</button></div>
    <label class="fbl">Topic</label>
    <div class="seg" id="fbTopic"><button type="button" class="on">Loan Process</button><button type="button">EMI Calculator</button><button type="button">Customer Support</button><button type="button">Feature Request</button></div>
    <label class="fbl" for="fbText">Your comments or suggestions <u>*</u></label>
    <textarea id="fbText" rows="3" placeholder="What did you like? What can we do better?"></textarea>
    <div class="ferr" id="fbErr" hidden>Please write a comment before sending.</div>
    <button class="btn btn-o" type="submit" style="width:100%;margin-top:18px">Send feedback</button>
  </form>
  <div id="fbDone" hidden>
    <div class="okc2"><svg class="i" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg></div>
    <h3>Thank you!</h3>
    <p>Your feedback has been noted. It helps us make Laxmi Credit better for every borrower.</p>
    <button class="btn btn-o" type="button" id="fbDoneClose">Close</button>
  </div>
</div></div>
`;
