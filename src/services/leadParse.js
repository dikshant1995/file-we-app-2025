// Parse the stored form / results of a lead (empty object / array for older leads).
// Plain JS with no Firebase import, so the server functions (api/) can use it too.
export const parseLeadForm = (lead) => { try { return lead?.form ? JSON.parse(lead.form) : {}; } catch { return {}; } };
export const parseLeadResults = (lead) => { try { return lead?.results ? JSON.parse(lead.results) : []; } catch { return []; } };
