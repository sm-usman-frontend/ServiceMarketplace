# API Reference

Base URL: `http://127.0.0.1:8000/api/v1`

- `GET /health` - API health
- `GET /categories?locale=en|ur|roman` - public category catalogue
- `GET /providers?city=&category=` - approved and active provider search
- `GET /providers/{id}` - public approved provider profile
- `POST /auth/register` - customer/provider registration
- `POST /auth/login` - token login
- `GET /auth/me` - current user, bearer token required
- `POST /auth/logout` - revoke current token
- `POST /service-requests` - submit request, bearer token required
- `GET /service-requests` - customer's and provider's requests
- `PATCH /service-requests/{id}` - authorized status transition and history
- `POST /providers/apply` - submit provider application
- `GET /providers/me` - provider application state
- `POST /otp/send` - safe demo OTP or production adapter hook
- `POST /otp/verify` - verify an unexpired OTP with attempt limits
- `GET /admin/dashboard` - privileged platform metrics
- `GET /admin/providers/pending` - privileged pending applications
- `PATCH /admin/providers/{id}` - approve/reject/request provider changes
- `GET|PATCH /notifications...` - in-app notification history/read state
- `GET|PUT /notification-preferences` - user notification preferences
- `POST /media` - private, type/size validated upload
- `DELETE /auth/account` - account deletion request
- `POST /auth/password/reset` - reset after a verified password-reset OTP
- `PATCH /providers/me` - update own provider profile
- `GET|PUT /notification-preferences` - notification channel preferences
- `GET /admin/audit-logs` - privileged audit history
- `GET /admin/export?type=users|providers|requests|contractor_inquiries|reviews` - privileged CSV export
- `GET /admin/review-reports` - privileged review reports
- `GET /subcategories?category_id=&locale=` - public subcategory catalogue
- `GET|PUT /providers/me/domain` - provider skills, areas and availability
- `PATCH /reviews/{id}/respond` - provider review response
- `PATCH /reviews/{id}/moderate` - privileged review moderation
- `PATCH /contractor-inquiries/{id}/status` - privileged contractor workflow status
- `GET /media/{id}` - owner or authorized admin private file download
- `POST /providers/me/documents` - upload provider verification document privately
- `GET /reviews/mine` - authenticated provider's approved reviews
- `POST /providers/category-proposals` - authenticated provider category/subcategory proposal
- `GET /admin/category-proposals` - privileged pending category proposals
- `PATCH /admin/category-proposals/{id}` - approve or reject a category proposal
- `POST /auth/provider/activate` - set provider password after approval using a verified provider_activation OTP
- `PATCH /admin/review-reports/{id}` - update report status

Private provider phone/contact fields are never returned by public provider endpoints.
Contact unlocking requires authorized admin approval when `contact_unlock_manual_approval=true`, which is the seeded default.

## Guest browse (v1.02, no auth required)
- `GET /categories`, `GET /subcategories` - public catalogue
- `GET /locations` - distinct province/city/area values from approved, active listings
- `GET /providers` - approved + active only. Filters: `service`/`category` (dropdown value or typed text, Roman Urdu/Urdu/English aliases e.g. `nal`, `bijli`, `نل`), `province`, `city`, `area`, `search`/`q` (free text or voice transcript; service alias + city/area tokens detected, stop-words ignored), `lat`+`lng` (nearest first, `distance_km` returned), `radius`, `per_page` (max 50)
- `GET /providers/{id}` - single approved + active provider
- `GET /providers/{id}/reviews` - approved reviews only, reviewer first name only

Public provider responses never include mobile/email or exact latitude/longitude;
coordinates are used server-side for distance sorting only.

## Review/comment eligibility (v1.02)
- `POST /reviews` requires Sanctum auth (guest = 401), the `customer` role,
  and the customer's own `completed` service request. One review per request.
