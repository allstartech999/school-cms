package middleware

import (
	"errors"
	"net/http"
	"school-cms/tenant"
)

// TenantResolver resolves the incoming request Host to a tenant Context when mgr != nil.
// When mgr == nil (single-tenant / self-hosted mode), it passes through untouched.
func TenantResolver(mgr *tenant.Manager) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		if mgr == nil {
			return next
		}
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			tc, err := mgr.ResolveContext(r.Host)
			if err != nil {
				switch {
				case errors.Is(err, tenant.ErrTenantNotFound):
					http.Error(w, `{"error":"School website not found"}`, http.StatusNotFound)
				case errors.Is(err, tenant.ErrTenantSuspended):
					if wantsHTML(r) {
						writeSuspendedPage(w, r.Host)
						return
					}
					http.Error(w, `{"error":"School website is suspended"}`, http.StatusForbidden)
				case errors.Is(err, tenant.ErrTenantDedicated):
					http.Error(w, `{"error":"Tenant is hosted in a dedicated container; route traffic to its upstream URL"}`, http.StatusBadGateway)
				default:
					http.Error(w, `{"error":"Failed to resolve tenant"}`, http.StatusInternalServerError)
				}
				return
			}
			next.ServeHTTP(w, r.WithContext(tenant.WithTenant(r.Context(), tc)))
		})
	}
}
