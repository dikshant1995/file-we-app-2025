// Asks the server whether this mobile number may run another eligibility check for this product
// (3 checks per product per number; see api/check-limit.js). Any failure counts as allowed, so a network or
// server problem never blocks a real customer.
export async function checkEligibilityLimit({ mobile, product, name }) {
  try {
    if (typeof window === 'undefined') return { allowed: true };
    const host = window.location.hostname;
    if ((host === 'localhost' || host === '127.0.0.1') && localStorage.getItem('lx_test_limit') !== '1') return { allowed: true };
    const res = await fetch('/api/check-limit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile, product, name })
    });
    if (!res.ok) return { allowed: true };
    const data = await res.json().catch(() => ({}));
    return data && data.allowed === false ? data : { allowed: true };
  } catch {
    return { allowed: true };
  }
}
