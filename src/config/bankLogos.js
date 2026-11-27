// Bank logo files live in public/logos. Look a logo up by lender id (policyStore LENDERS) or by bank name.
const BY_ID = {
  'kotak': 'KO', 'tata': 'TC', 'poonawala': 'PF', 'idfc': 'ID', 'hdfc': 'HD', 'icici': 'IC', 'bandhan': 'BA',
  'chola': 'CH', 'axis-fin': 'AF', 'indusind': 'IB', 'piramal': 'PI', 'axis-bank': 'AX', 'lnt': 'LT',
  'smfg': 'SM', 'incred': 'IN', 'au-bank': 'AU', 'abfl': 'AB'
};
// Order matters: 'axis finance' must be tested before 'axis'.
const BY_NAME = [
  ['axis fin', 'AF'], ['axis', 'AX'], ['kotak', 'KO'], ['tata', 'TC'], ['poonawal', 'PF'], ['idfc', 'ID'], ['hdfc', 'HD'],
  ['icici', 'IC'], ['bandhan', 'BA'], ['chola', 'CH'], ['indusind', 'IB'], ['piramal', 'PI'], ['l&t', 'LT'], ['lnt', 'LT'],
  ['smfg', 'SM'], ['incred', 'IN'], ['au ', 'AU'], ['au small', 'AU'], ['aditya', 'AB'], ['abfl', 'AB']
];

/** Two-letter logo code for a lender id or bank name, or null when we have no logo. */
export const bankLogoCode = (idOrName) => {
  const key = String(idOrName || '').trim().toLowerCase();
  if (!key) return null;
  if (BY_ID[key]) return BY_ID[key];
  const hit = BY_NAME.find(([needle]) => (key + ' ').includes(needle));
  return hit ? hit[1] : null;
};

/** Public URL of the logo image, or null. */
export const bankLogoUrl = (idOrName) => {
  const code = bankLogoCode(idOrName);
  return code ? `/logos/${code}.png` : null;
};

/** Initials shown when a bank has no logo file. */
export const bankInitials = (name) => String(name || '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
