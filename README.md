# ZENFRIX REST API V1

Developers: **Kaizen** and **Febzz**  
Runtime: Node.js 18+  
Deployment: Vercel Serverless Functions  
Endpoint catalog: **195**

## Deploy
1. Upload this folder to a GitHub repository.
2. Import the repository at https://vercel.com/new.
3. Deploy. No build command is required.
4. Your API base URL will be `https://YOUR-PROJECT.vercel.app/api`.

## Test
- `GET /api` — API overview
- `GET /api/health` — health check
- `GET /api/docs` — documentation summary
- `GET /api/endpoints` — all 195 catalogued endpoints
- `GET /api/endpoints?category=text` — filter by category
- `POST /api/text/base64-encode` with JSON `{"text":"Hello"}`
- `GET /api/utility/calculator?a=10&b=5&op=add`
- `GET /api/utility/random-number?min=1&max=100`
- `GET /api/validation/email?email=test@example.com`

## Authentication (optional)
Set `ZENFRIX_API_KEY` in Vercel → Project → Settings → Environment Variables.
When set, send the key in the `x-api-key` request header.

## Important honesty note
This project includes 195 named endpoint routes. A subset of local text, validation,
encoding, and utility routes is implemented and usable immediately. Other routes return HTTP
501 until their real third-party provider/API integration is added. Downloader, AI, anime,
search, prayer-time and social endpoints need suitable providers, credentials, and compliance
with those providers' terms. They are not falsely presented as working integrations.

## Security
- Never commit provider secrets or bot tokens to GitHub.
- Use Vercel Environment Variables for secrets.
- Configure `CORS_ORIGIN` to restrict browser origins if needed.
- Add durable rate limiting (e.g. Upstash Redis) before public production use.
- Do not expose private user data through public endpoints.
