# GitHub Actions — Required Secrets

Configure these in: **GitHub → Repository → Settings → Secrets and variables → Actions**

## Backend CI
| Secret | Description | Example |
|--------|-------------|---------|
| _(none required)_ | Tests run against SQLite in-memory | — |

## Mobile CI / EAS Build
| Secret | Description | How to get it |
|--------|-------------|---------------|
| `EXPO_TOKEN` | EAS / Expo account token | `npx eas-cli whoami` then create at expo.dev/accounts/[user]/settings/access-tokens |

## Release — EAS Submit
| Secret | Description | How to get it |
|--------|-------------|---------------|
| `GOOGLE_SERVICE_ACCOUNT_KEY` | Google Play API JSON key | Google Play Console → Setup → API access → Create service account |

## Optional (future)
| Secret | Description |
|--------|-------------|
| `SENTRY_DSN` | Error monitoring (add to `.env`) |
| `FCM_SERVER_KEY` | Firebase Cloud Messaging server key |

---

## EAS `eas.json` Placeholders to Update

In `mobile/eas.json`, replace:
- `your-apple-id@example.com` — your Apple ID
- `YOUR_ASC_APP_ID` — App Store Connect App ID (found in App Store Connect)
- `YOUR_TEAM_ID` — Apple Developer Team ID

## API URLs to Update

In `mobile/eas.json`, replace:
- `https://api-staging.zorafund.app` — your staging server URL
- `https://api.zorafund.app` — your production server URL