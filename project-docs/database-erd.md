# Database ERD

Core relations:
- `users` 1:1 `customer_profiles`
- `users` 1:1 `provider_profiles`
- `categories` 1:N `provider_profiles`
- `users` 1:N `service_requests` as customer and provider
- `service_requests` 1:1 `reviews`
- `service_requests` 1:N `contact_request_status_history`
- `users` M:N `roles`
- `roles` M:N `permissions`
- `users` 1:N `audit_logs`
- `users` 1:N `contractor_inquiries`
- `provider_profiles` 1:N `provider_skills`
- `provider_profiles` 1:N `provider_service_areas`
- `provider_profiles` 1:N `provider_availability`
- `provider_profiles` 1:N `provider_documents`
- `provider_profiles` 1:N `provider_applications`
- `users` 1:N `category_proposals`
- `categories` 1:N `category_proposals` after approval

Provider applications remain hidden unless `application_status=approved` and `is_active=true`.
