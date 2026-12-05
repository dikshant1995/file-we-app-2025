import React, { useEffect, useMemo, useRef } from 'react';
import { HOME_HTML } from './siteHtml.js';
import { emi, inr, renderProduct, renderLegal, paintIcons, paintLogos, productCardsHTML, guideCardsHTML } from './siteData.js';
import { withHrefs } from './siteRoutes.js';

// Page titles and descriptions live in seo.js (applied on every route change by CustomerFacingApp).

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
  useEffect(() => {
    const el = main.current;
    el.querySelector('#prodCards').innerHTML = withHrefs(productCardsHTML());
    el.querySelector('#guideCards').innerHTML = guideCardsHTML('home');
    paintIcons(el); paintLogos(el);
    return bindEmiCalculator(el);
  }, []);
  return <main id="home" className="screen on" ref={main} dangerouslySetInnerHTML={{ __html: withHrefs(HOME_HTML) }} />;
}

export function ProductPage({ productKey }) {
  const html = useMemo(() => withHrefs(renderProduct(productKey)), [productKey]);
  return <main id="product" className="screen on" key={productKey} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function LegalPage({ legalKey }) {
  const html = useMemo(() => withHrefs(renderLegal(legalKey)), [legalKey]);
  return <main id="legal" className="screen on" key={legalKey} dangerouslySetInnerHTML={{ __html: html }} />;
}
