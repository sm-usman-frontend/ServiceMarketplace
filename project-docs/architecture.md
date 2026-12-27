# Architecture

The repository has separate Laravel and React applications. React calls versioned JSON endpoints at `/api/v1`. Sanctum provides bearer-token authentication. Laravel owns validation, authorization, migrations, and audit rules.

Free-first local services are used: MariaDB, Laravel, React, Vite, Bootstrap, i18next, and log mail. No paid gateway or external API is enabled.
