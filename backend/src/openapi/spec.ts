export const openApiSpec = {
  openapi: '3.1.0',
  info: {
    title: 'Jal-Rakshya API',
    version: '3.0.0',
    description:
      'TypeScript REST API (/api/v1) for Nashik District groundwater snapshot monitoring. Uses one shared threshold module (shared/thresholds.ts).',
  },
  servers: [{ url: '/api/v1', description: 'Versioned API v1' }],
  paths: {
    '/health': { get: { summary: 'Health check', tags: ['System'], responses: { 200: { description: 'OK' } } } },
    '/meta': { get: { summary: 'Dataset summary, thresholds, official links, and limitations', tags: ['System'], responses: { 200: { description: 'Metadata' } } } },
    '/resources/official': { get: { summary: 'Verified official public water portals', tags: ['System'], responses: { 200: { description: 'Official portal links' } } } },
    '/locations': { get: { summary: 'Paginated station list with search', tags: ['Locations'], responses: { 200: { description: 'Locations' }, 400: { description: 'Invalid query' } } } },
    '/locations/nearby': { get: { summary: 'Nearest stations by lat/lng (Haversine km)', tags: ['Locations'], responses: { 200: { description: 'Nearest stations' }, 400: { description: 'Invalid coords' } } } },
    '/locations/{name}': { get: { summary: 'Station metadata by name', tags: ['Locations'], responses: { 200: { description: 'Found' }, 404: { description: 'Not found' } } } },
    '/water/overview/all': { get: { summary: 'Latest snapshot row per station', tags: ['Water'], responses: { 200: { description: 'Overview' } } } },
    '/water/stats/district': { get: { summary: 'District aggregates and status counts', tags: ['Water'], responses: { 200: { description: 'District stats' } } } },
    '/water/district-alerts': { get: { summary: 'District threshold alerts with identical status counts', tags: ['Water'], responses: { 200: { description: 'District alerts' } } } },
    '/water/rankings': { get: { summary: 'Stations ranked by Water Score', tags: ['Water'], responses: { 200: { description: 'Rankings' } } } },
    '/water/priority': { get: { summary: 'Filterable priority list with flag reasons', tags: ['Water'], responses: { 200: { description: 'Priority list' }, 400: { description: 'Invalid query' } } } },
    '/water/compare': { get: { summary: 'Compare station vs district average & nearby stations', tags: ['Water'], responses: { 200: { description: 'Comparison' }, 400: { description: 'Missing params' }, 404: { description: 'Not found' } } } },
    '/water/search-suggestions': { get: { summary: 'Search suggestions with score and status', tags: ['Water'], responses: { 200: { description: 'Suggestions' } } } },
    '/water/{location}': { get: { summary: 'Real recorded rows for a station', tags: ['Water'], responses: { 200: { description: 'Records' }, 404: { description: 'Not found' } } } },
    '/water/{location}/latest': { get: { summary: 'Latest real row for a station', tags: ['Water'], responses: { 200: { description: 'Latest record' }, 404: { description: 'Not found' } } } },
    '/water/{location}/summary': { get: { summary: 'Plain-language status, reason, snapshot year, 3 actions', tags: ['Water'], responses: { 200: { description: 'Summary' }, 404: { description: 'Not found' } } } },
    '/water/{location}/alerts': { get: { summary: 'Threshold alerts for a station', tags: ['Water'], responses: { 200: { description: 'Alerts' }, 404: { description: 'Not found' } } } },
    '/water/{location}/predictions': { get: { summary: 'Forecast only when >= 3 real recorded years exist', tags: ['Water'], responses: { 200: { description: 'Forecast or unavailable notice' }, 404: { description: 'Not found' } } } },
    '/water/{location}/yearly-changes': { get: { summary: 'YoY changes only when >= 2 real recorded years exist', tags: ['Water'], responses: { 200: { description: 'Changes or unavailable notice' }, 404: { description: 'Not found' } } } },
    '/upload/csv': { post: { summary: 'Protected token CSV upload with Zod validation', tags: ['Admin'], responses: { 200: { description: 'Imported' }, 400: { description: 'Validation failed' }, 401: { description: 'Unauthorized' }, 503: { description: 'Disabled in read-only mode' } } } },
    '/auth/register': { post: { summary: 'Create citizen account (requires DATABASE_URL & JWT_SECRET)', tags: ['Auth'], responses: { 201: { description: 'Created & signed in' }, 409: { description: 'Email in use' }, 503: { description: 'Database not configured' } } } },
    '/auth/login': { post: { summary: 'Sign in with httpOnly session cookie + CSRF token', tags: ['Auth'], responses: { 200: { description: 'Authenticated' }, 401: { description: 'Invalid credentials' }, 503: { description: 'Database not configured' } } } },
    '/auth/logout': { post: { summary: 'Clear session cookies (CSRF required)', tags: ['Auth'], responses: { 200: { description: 'Signed out' } } } },
    '/auth/me': { get: { summary: 'Current authenticated user profile', tags: ['Auth'], responses: { 200: { description: 'User profile' }, 401: { description: 'Unauthenticated' } } } },
    '/reports': {
      post: { summary: 'Citizen submits a well water-level report (pending until officer review)', tags: ['Reports'], responses: { 201: { description: 'Created' }, 401: { description: 'Unauthenticated' }, 403: { description: 'CSRF invalid' } } },
      get: { summary: 'Officer/admin report review queue', tags: ['Reports'], responses: { 200: { description: 'Reports list' }, 403: { description: 'Forbidden' } } },
    },
    '/reports/mine': { get: { summary: 'Citizen views own submitted reports and review status', tags: ['Reports'], responses: { 200: { description: 'My reports' }, 401: { description: 'Unauthenticated' } } } },
    '/reports/{id}/review': { patch: { summary: 'Officer/admin approves or rejects a citizen report (audited)', tags: ['Reports'], responses: { 200: { description: 'Reviewed' }, 403: { description: 'Forbidden' }, 404: { description: 'Not found' } } } },
    '/admin/import-csv': { post: { summary: 'Admin transactional CSV import into PostgreSQL with row errors & audit log', tags: ['Admin'], responses: { 200: { description: 'Committed' }, 400: { description: 'Rejected invalid rows' }, 403: { description: 'Forbidden' } } } },
    '/admin/audit-logs': { get: { summary: 'Admin audit trail of logins, report decisions, and CSV imports', tags: ['Admin'], responses: { 200: { description: 'Audit logs' }, 403: { description: 'Forbidden' } } } },
    '/admin/uploads': { get: { summary: 'Admin CSV upload batch history', tags: ['Admin'], responses: { 200: { description: 'Upload batches' }, 403: { description: 'Forbidden' } } } },
  },
};

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function renderDocsHtml(): string {
  const sections = Object.entries(openApiSpec.paths)
    .flatMap(([routePath, methods]) =>
      Object.entries(methods).map(([method, spec]) => {
        const s = spec as { summary: string; responses: Record<string, { description: string }> };
        const statuses = Object.entries(s.responses)
          .map(([c, r]) => `<li><strong>${escapeHtml(c)}</strong>: ${escapeHtml(r.description)}</li>`)
          .join('');
        return `<section class="card"><div class="head"><span class="method">${escapeHtml(
          method.toUpperCase()
        )}</span><code>/api/v1${escapeHtml(routePath)}</code></div><p>${escapeHtml(
          s.summary
        )}</p><ul>${statuses}</ul></section>`;
      })
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Jal-Rakshya API v1 Reference</title>
<style>
  body { font-family: "IBM Plex Sans", system-ui, sans-serif; margin: 0; padding: 24px; background: #FAF9F6; color: #1C242B; line-height: 1.5; }
  .wrap { max-width: 880px; margin: 0 auto; }
  h1 { margin: 0 0 8px; font-size: 24px; color: #1B4965; }
  p.lead { margin: 0 0 16px; color: #525C65; font-size: 14px; }
  .card { background: #fff; border: 1px solid #DDD9D0; border-radius: 4px; padding: 14px 16px; margin-bottom: 10px; }
  .head { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; }
  .method { font-size: 11px; font-weight: 700; color: #fff; background: #1B4965; padding: 2px 6px; border-radius: 3px; }
  code { font-size: 13px; font-weight: 600; }
  p { margin: 4px 0; font-size: 13px; }
  ul { margin: 6px 0 0; padding-left: 18px; font-size: 12px; color: #525C65; }
  a { color: #1B4965; }
</style></head>
<body><div class="wrap">
<h1>${escapeHtml(openApiSpec.info.title)} v${escapeHtml(openApiSpec.info.version)}</h1>
<p class="lead">${escapeHtml(openApiSpec.info.description)} · <a href="/api/v1/openapi.json">openapi.json</a> · <a href="/api/v1/meta">meta</a></p>
${sections}
</div></body></html>`;
}
