import React, { useState, useRef } from 'react';
// SiteShell first: its design stylesheet must load before the page components' own stylesheets.
import SiteShell, { SITE_ROUTES } from './site/SiteShell.jsx';
import CustomerLoanForm from './components/CustomerLoanForm.jsx';
import CustomerResultsDisplay from './components/CustomerResultsDisplay.jsx';
// import NeuralChatBot from './components/NeuralChatBot.jsx';
import { calculateLoanEligibility } from './services/realLoanService.js';
import { calculateTopUpEligibility } from './services/topUpService.js';
import { calculateODLimitEligibility } from './services/odLimitService.js';
import { saveLead } from './services/leadService.js';
import { sendLeadAlert } from './services/telegramAlert.js';
import { checkEligibilityLimit } from './services/checkLimit.js';
import { loadBankPolicies } from './services/policyStore.js';
import { Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import BlogHome from './components/BlogHome.jsx';
import BlogArticle from './components/BlogArticle.jsx';
import { HomePage, ProductPage, LegalPage } from './site/SitePages.jsx';
import { applySeo } from './site/seo.js';
import './CustomerFacingApp.css';

function NotFoundPage() {
  return (
    <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 16px', textAlign: 'center' }}>
      <h1 style={{ fontSize: '2rem', marginBottom: '8px' }}>Page not found</h1>
      <p style={{ color: '#64748b', marginBottom: '24px' }}>The page you are looking for does not exist or has moved.</p>
      <Link to="/" style={{ padding: '10px 24px', background: '#F58220', color: '#fff', borderRadius: '8px', fontWeight: 700, textDecoration: 'none' }}>Go to Home</Link>
    </div>
  );
}

// Routes that open the application form directly (ad and old links keep working).
const FORM_ROUTES = ['/personal-loan', '/balance-transfer', '/top-up-loan', '/od-limit'];

function CustomerFacingApp() {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [metadata, setMetadata] = useState(null);
  const [error, setError] = useState(null);
  // Set when this mobile number has used up its checks for this product (api/check-limit.js)
  const [limitInfo, setLimitInfo] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [savedFormData, setSavedFormData] = useState(() => {
    try {
      // Clear any PII persisted indefinitely by older versions
      localStorage.removeItem('laxmi_last_form_data');
      const cached = sessionStorage.getItem('laxmi_last_form_data');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });

  // Preload dashboard bank policies so the first eligibility check is fast
  React.useEffect(() => {
    loadBankPolicies();
  }, []);
  // Store raw formData so saveLead can access name/mobile/loans
  const lastFormDataRef = useRef(null);

  const handleFormSubmit = async (submissionData, rawFormData) => {
    setLoading(true);
    setError(null);
    setLimitInfo(null);
    setResults(null);

    const currentMode = 
      submissionData?.mode || 
      submissionData?.productMode || 
      rawFormData?.mode || 
      rawFormData?.productMode || 
      (location.pathname === '/top-up-loan' ? 'topup' : (location.pathname === '/od-limit' ? 'od' : 'pl'));
    // Balance transfer is its own product page, but the engine runs it as a personal loan with wantsBT.
    const engineMode = currentMode === 'bt' ? 'pl' : currentMode;

    const hasActiveLoans = Boolean(submissionData?.hasExistingLoans ?? rawFormData?.hasExistingLoans);
    const hasActiveCards = Boolean(submissionData?.hasCreditCards ?? rawFormData?.hasCreditCards);

    // Form unified reliable customer data object
    const isGovt = Boolean(submissionData?.employmentType === 'government' || rawFormData?.employmentType === 'government');
    const resolvedCompany = isGovt
      ? (rawFormData?.companyName?.trim() || submissionData?.companyName?.trim() || 'Government Employee (Central/State)')
      : (rawFormData?.companyName?.trim() || submissionData?.companyName?.trim() || submissionData?._metadata?.companyName?.trim() || 'Private Enterprise (Unlisted)');

    const combinedData = {
      ...(rawFormData || {}),
      ...(submissionData || {}),
      ...(submissionData?._metadata || {}),
      mode: engineMode,
      productMode: engineMode,
      // Which of the four product pages the customer came through: 'pl' | 'bt' | 'topup' | 'od' (results page wording).
      uiMode: rawFormData?.uiMode || submissionData?.uiMode || (location.pathname === '/balance-transfer' ? 'bt' : currentMode),
      customerName: (rawFormData?.customerName || submissionData?.customerName || submissionData?._metadata?.customerName || '').trim(),
      mobileNumber: (rawFormData?.mobileNumber || submissionData?.mobileNumber || submissionData?._metadata?.mobileNumber || '').trim(),
      companyName: resolvedCompany,
      category: isGovt ? 'GOVT' : (rawFormData?.category || submissionData?.category || submissionData?._metadata?.category || 'B'),
      basicSalary: rawFormData?.basicSalary || submissionData?.basicSalary || 0,
      askedLoanAmount: Number(submissionData?.askedLoanAmount ?? rawFormData?.askedLoanAmount) || null,
      age: rawFormData?.age || submissionData?.age || '',
      city: rawFormData?.city || submissionData?.city || '',
      state: rawFormData?.state || submissionData?.state || '',
      maritalStatus: rawFormData?.maritalStatus || submissionData?.maritalStatus || '',
      livingStatus: rawFormData?.livingStatus || submissionData?.livingStatus || '',
      salaryMode: rawFormData?.salaryMode || submissionData?.salaryMode || 'bank',
      hasPpfDeduction: rawFormData?.hasPpfDeduction !== undefined ? rawFormData.hasPpfDeduction : (submissionData?.hasPpfDeduction !== undefined ? submissionData.hasPpfDeduction : true),
      hasPfDeduction: rawFormData?.hasPfDeduction !== undefined ? rawFormData.hasPfDeduction : (submissionData?.hasPfDeduction !== undefined ? submissionData.hasPfDeduction : true),
      hasExistingLoans: hasActiveLoans,
      hasCreditCards: hasActiveCards,
      existingLoans: hasActiveLoans ? (submissionData?.existingLoans || rawFormData?.existingLoans || []).filter(l => (parseFloat(l?.monthlyEMI) > 0 || parseFloat(l?.emi) > 0 || parseFloat(l?.outstandingAmount) > 0)) : [],
      creditCards: hasActiveCards ? (submissionData?.creditCards || rawFormData?.creditCards || []).filter(c => (parseFloat(c?.creditLimitUsed) > 0 || parseFloat(c?.creditLimit) > 0 || parseFloat(c?.outstandingAmount) > 0)) : [],
      existingEMI: submissionData?.existingEMI ?? rawFormData?.existingEMI ?? 0,
      isBTMode: Boolean(submissionData?.wantsBT && ((submissionData?.loansForBT && submissionData.loansForBT.length > 0) || (submissionData?.existingLoans && submissionData.existingLoans.length > 0))),
      wantsBT: Boolean(submissionData?.wantsBT),
      loansForBT: (submissionData?.loansForBT && submissionData.loansForBT.length > 0) 
        ? submissionData.loansForBT 
        : (submissionData?.wantsBT && submissionData?.existingLoans ? submissionData.existingLoans : [])
    };

    setSavedFormData(combinedData);
    lastFormDataRef.current = combinedData;
    try {
      sessionStorage.setItem('laxmi_last_form_data', JSON.stringify(combinedData));
    } catch (e) {}

    // One mobile number may check each product only a few times (owner's rule); the server keeps the count.
    const limit = await checkEligibilityLimit({ mobile: combinedData.mobileNumber, product: combinedData.uiMode, name: combinedData.customerName });
    if (!limit.allowed) {
      setLimitInfo(limit);
      setLoading(false);
      setTimeout(() => document.getElementById('limit-reached')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
      return;
    }

    try {
      console.log('='.repeat(80));
      console.log('🚀 STARTING LOAN CALCULATION');
      console.log('='.repeat(80));
      console.log('📋 Input Data:', submissionData);
      console.log('⏱️  Start Time:', new Date().toLocaleTimeString());
      const startTime = performance.now();

      let calculationResults;

      const hasLoansForBT = Boolean(
        submissionData.wantsBT && (
          (submissionData.loansForBT && submissionData.loansForBT.length > 0) ||
          (submissionData.existingLoans && submissionData.existingLoans.length > 0) ||
          (submissionData.creditCards && submissionData.creditCards.length > 0)
        )
      );

      const effectiveBtLoans = (submissionData.loansForBT && submissionData.loansForBT.length > 0)
        ? submissionData.loansForBT
        : [
            ...(submissionData.existingLoans || []).map(l => ({ ...l, type: l.loanType === 'hl' ? 'Home Loan' : 'Personal Loan' })),
            ...(submissionData.creditCards || []).map(c => ({ ...c, type: 'Credit Card', outstandingAmount: parseFloat(c.creditLimitUsed || 0) }))
          ];

      if (engineMode === 'topup') {
        console.log('⚡ TOP-UP LOAN CALCULATION');
        calculationResults = await calculateTopUpEligibility(submissionData);
      } else if (engineMode === 'od') {
        console.log('⚡ OVERDRAFT (OD) LIMIT CALCULATION (5 PARTNER BANKS ONLY)');
        const odBtSubmission = (hasLoansForBT && effectiveBtLoans.length > 0)
          ? {
              ...submissionData,
              isBTMode: true,
              wantsBT: true,
              loansForBT: effectiveBtLoans,
              selectedLoansForBT: effectiveBtLoans
            }
          : submissionData;
        calculationResults = await calculateODLimitEligibility(odBtSubmission);
      } else if (engineMode === 'pl' && hasLoansForBT && effectiveBtLoans.length > 0) {
        console.log('🔄 BT MODE DETECTED!');
        const fullBtSubmission = {
          ...submissionData,
          isBTMode: true,
          wantsBT: true,
          loansForBT: effectiveBtLoans,
          selectedLoansForBT: effectiveBtLoans
        };
        calculationResults = await calculateLoanEligibility(fullBtSubmission);
      } else {
        console.log('💰 REGULAR LOAN CALCULATION');
        calculationResults = await calculateLoanEligibility(submissionData);
      }

      const endTime = performance.now();
      const timeTaken = ((endTime - startTime) / 1000).toFixed(2);
      console.log(`⏱️  TOTAL TIME TAKEN: ${timeTaken} seconds`);
      console.log('📊 Results from', calculationResults.length, 'banks');
      console.log('='.repeat(80));

      setResults(calculationResults);
      setMetadata(combinedData);

      // Save/update lead in Cloud Firestore & LocalStorage in background (non-blocking)
      try {
        const approvedBanks = (calculationResults || [])
          .filter(r => r && r.eligible)
          .map(r => r.bankName);
        saveLead(combinedData, submissionData, approvedBanks, calculationResults)
          .then(sendLeadAlert) // new lead + report → owner's Telegram
          .catch(err => console.warn('Lead background update:', err));
      } catch (postSaveErr) {
        console.warn('Post-calculation lead update notice:', postSaveErr);
      }

      try {
        window.history.pushState({ view: 'results' }, '', window.location.href);
      } catch (e) {}

      setTimeout(() => {
        document.getElementById('results-section')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }, 100);
    } catch (err) {
      console.error('❌ ERROR:', err);
      setError('Failed to calculate loan eligibility. Please try again. Error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleNewCalculation = () => {
    setResults(null);
    setMetadata(null);
    setError(null);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGetStarted = () => {
    setShowForm(true);
    // Scroll to top so the form page starts from the top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleHomeClick = () => {
    setShowForm(false);
    setResults(null);
    setMetadata(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Which kind of screen is showing; the stylesheet reads it (for example the phone tab bar is hidden on form and results).
  const sitePage = results ? 'results'
    : FORM_ROUTES.includes(location.pathname) ? 'form'
    : location.pathname === '/' ? 'home'
    : Object.values(SITE_ROUTES.product).includes(location.pathname) ? 'product'
    : Object.values(SITE_ROUTES.legal).includes(location.pathname) ? 'legal'
    : 'other';

  // Automatically scroll to top and open application form directly when visiting loan routes
  React.useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (FORM_ROUTES.includes(location.pathname)) {
      setShowForm(true);
      setResults(null);
      setError(null);
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      requestAnimationFrame(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      });
      setTimeout(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }, 50);
    } else if (location.pathname === '/') {
      setShowForm(false);
      setResults(null);
    }
  }, [location.pathname]);

  // Title, description, canonical and social tags of the current route (site/seo.js; the build writes the same into each page's HTML)
  React.useEffect(() => {
    applySeo(location.pathname);
  }, [location.pathname]);

  // Handle browser BACK button (from Results to Form)
  React.useEffect(() => {
    const handlePopState = () => {
      if (results) {
        setResults(null);
        setShowForm(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [results]);

  const renderProductPage = (mode) => (
    <>
      {/* PAGE 1: Application Form */}
      {(showForm || !results) && !results && (
        <div
          className="form-page"
          style={{ animation: 'formFadeIn 0.35s ease-out forwards' }}
        >
          {/* Unified Single Platform Form */}
          <CustomerLoanForm 
            mode={mode}
            onSubmit={handleFormSubmit} 
            loading={loading} 
            initialData={savedFormData}
            onBackToHome={() => { setShowForm(false); setResults(null); navigate('/'); window.scrollTo({ top: 0 }); }} 
          />

          {/* This number has used all its checks for this product */}
          {limitInfo && (
            <div className="error-container" id="limit-reached" role="alert">
              <div className="error-message">
                You have already checked your {limitInfo.product || 'loan'} eligibility {limitInfo.limit || 3} times with this mobile number in the last 30 days.
                Our loan expert will contact you shortly, or call us now: <a href="tel:+917014439276">+91 70144 39276</a>.
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="error-container">
              <div className="error-message">⚠️ {error}</div>
              <button onClick={() => setError(null)} className="btn-retry">Try Again</button>
            </div>
          )}
        </div>
      )}

      {/* PAGE 3: Results */}
      {results && (
        <div id="results-section">
          <CustomerResultsDisplay
            results={results}
            metadata={metadata}
            onNewCalculation={handleNewCalculation}
          />
        </div>
      )}
    </>
  );

  return (
    <SiteShell page={sitePage}>

      <Routes>
        <Route path="/" element={<HomePage />} />
        {Object.entries(SITE_ROUTES.product).map(([key, path]) => <Route key={path} path={path} element={<ProductPage productKey={key} />} />)}
        {Object.entries(SITE_ROUTES.legal).map(([key, path]) => <Route key={path} path={path} element={<LegalPage legalKey={key} />} />)}
        <Route path="/personal-loan" element={renderProductPage('pl')} />
        <Route path="/balance-transfer" element={renderProductPage('bt')} />
        <Route path="/top-up-loan" element={renderProductPage('topup')} />
        <Route path="/od-limit" element={renderProductPage('od')} />
        <Route path="/blog" element={<BlogHome />} />
        <Route path="/blog/:slug" element={<BlogArticle />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </SiteShell>
  );
}

export default CustomerFacingApp;
