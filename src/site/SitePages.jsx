import React, { useEffect, useMemo, useRef } from 'react';
import { HOME_HTML } from './siteHtml.js';
import { P, ORDER, svg, emi, inr, renderProduct, renderLegal, paintIcons, paintLogos } from './siteData.js';

/** Sets the document title and meta description for a page. */
const useSeo = (title, description) => {
  useEffect(() => {
    document.title = title;
    if (description) document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  }, [title, description]);
};

const DONUT_LENGTH = 2 * Math.PI * 48;

/** Wires the home page EMI calculator (sliders, typed values, tenure buttons). Returns a cleanup function. */
function bindEmiCalculator(main) {
  const $ = (id) => main.querySelector('#' + id);
  let years = 5;
  $('tens').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8].map(y => `<button data-y="${y}">${y} yr</button>`).join('');
  const fill = (el) => {
    const p = (el.value - el.min) / (el.max - el.min) * 100;
    el.style.background = `linear-gradient(90deg,#1E40AF 0%,#2563EB ${p * 0.6}%,#F58220 ${p}%,#E3E6F0 ${p}%)`;
  };
  const calc = (from) => {
    const amount = +$('rA').value, rate = +$('rR').value, months = years * 12;
    const monthly = emi(amount, rate, months), interest = monthly * months - amount;
    if (from !== 'nA') $('nA').value = Math.round(amount).toLocaleString('en-IN');
    if (from !== 'nR') $('nR').value = rate.toFixed(2);
    $('cT').textContent = years + (years === 1 ? ' year' : ' years') + ' · ' + months + ' EMIs';
    $('tens').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.y === years));
    main.querySelectorAll('.chips2 button').forEach(b => b.classList.toggle('on', +b.dataset.v === amount));
    $('oE').textContent = inr(monthly); $('oSub').textContent = 'for ' + months + ' months at ' + rate.toFixed(2) + '%';
    $('oA').textContent = inr(amount); $('oI').textContent = inr(interest); $('oP').textContent = inr(amount + interest);
    $('oC').textContent = inr(monthly / 2); $('oY').textContent = inr(monthly * 12 - monthly / 2);
    const interestShare = interest / (amount + interest);
    $('dI').setAttribute('stroke-dasharray', (DONUT_LENGTH * interestShare).toFixed(1) + ' ' + DONUT_LENGTH.toFixed(1));
    $('dP').textContent = Math.round((1 - interestShare) * 100) + '%';
    fill($('rA')); fill($('rR'));
  };
  const onInput = (e) => {
    const id = e.target.id;
    if (id === 'rA' || id === 'rR') calc();
    if (id === 'nA') { const v = +$('nA').value.replace(/[^0-9]/g, ''); if (v) { $('rA').value = Math.min(10000000, Math.max(50000, v)); calc('nA'); } }
    if (id === 'nR') { const v = parseFloat($('nR').value); if (v) { $('rR').value = Math.min(24, Math.max(9.95, v)); calc('nR'); } }
  };
  const onClick = (e) => {
    const ten = e.target.closest('#tens button');
    if (ten) { years = +ten.dataset.y; calc(); return; }
    const chip = e.target.closest('.chips2 button');
    if (chip) { $('rA').value = chip.dataset.v; calc(); }
  };
  const onBlur = (e) => { if (e.target.id === 'nA' || e.target.id === 'nR') calc(); };
  main.addEventListener('input', onInput);
  main.addEventListener('click', onClick);
  main.addEventListener('focusout', onBlur);
  calc();
  return () => { main.removeEventListener('input', onInput); main.removeEventListener('click', onClick); main.removeEventListener('focusout', onBlur); };
}

export function HomePage() {
  const main = useRef(null);
  useSeo('Laxmi Credit — Compare personal loan offers from 15+ banks in 60 seconds',
    'Know which bank will say yes before you apply. Compare pre-approved personal loan, balance transfer, top-up and OD limit offers from 15+ banks & NBFCs with zero CIBIL impact.');
  useEffect(() => {
    const el = main.current;
    el.querySelector('#prodCards').innerHTML = ORDER.map(k => `<a class="prod" href="#" data-go="product:${k}"><span class="ic ${P[k].ic}">${svg(P[k].icon)}</span><h4>${P[k].name}</h4><p>${P[k].card}</p><span class="go">Learn more ${svg('arrow', 16)}</span></a>`).join('');
    paintIcons(el); paintLogos(el);
    return bindEmiCalculator(el);
  }, []);
  return <main id="home" className="screen on" ref={main} dangerouslySetInnerHTML={{ __html: HOME_HTML }} />;
}

const PRODUCT_SEO = {
  pl: ['Personal Loan — compare offers from 15+ banks | Laxmi Credit', 'See how much each bank will lend you — amount, rate, EMI and tenure — before you apply. Loans up to ₹1 crore, no CIBIL impact while you compare.'],
  bt: ['Balance Transfer — move loans & card dues to a lower rate | Laxmi Credit', 'Transfer running personal loans and credit card dues to a bank that charges less. See your new EMI and monthly saving bank by bank.'],
  topup: ['Loan Top-Up — extra money on your running loan | Laxmi Credit', 'Already paying a personal loan? Check how much extra the same bank can give you on top of it.'],
  od: ['OD Limit — a credit line that charges only when used | Laxmi Credit', 'Check your pre-approved overdraft limit with our OD partner banks. Pay interest only on the amount you use.']
};

export function ProductPage({ productKey }) {
  const html = useMemo(() => renderProduct(productKey), [productKey]);
  const [title, description] = PRODUCT_SEO[productKey];
  useSeo(title, description);
  return <main id="product" className="screen on" key={productKey} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function LegalPage({ legalKey }) {
  const html = useMemo(() => renderLegal(legalKey), [legalKey]);
  useSeo({ privacy: 'Privacy Policy', terms: 'Terms & Conditions', cashback: 'Cashback Terms & Conditions' }[legalKey] + ' | Laxmi Credit');
  return <main id="legal" className="screen on" key={legalKey} dangerouslySetInnerHTML={{ __html: html }} />;
}
