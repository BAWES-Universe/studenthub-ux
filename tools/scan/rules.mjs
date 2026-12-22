// What the scan looks for. Two severities:
//   block  fails the check. Used where something almost certainly must not be public.
//   warn   is shown on the pull request but does not fail. Used where a person has to look.
// Never put a real secret in this file. Patterns only.

// Provider-shaped secrets. A match is a block, whatever words sit around it: a "fake" key shaped like a
// real one is still blocked, because it can't be told apart from a real one.
export const SECRET_RULES = [
  { id: 'private-key', re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED |PRIVATE )?(?:PRIVATE KEY|PRIVATE KEY BLOCK)-----/, what: 'a private key block' },
  { id: 'aws-access-key', re: /\b(?:AKIA|ASIA|ABIA|ACCA)[0-9A-Z]{16}\b/, what: 'an AWS access key id' },
  { id: 'github-token', re: /\b(?:gh[pousr]_[A-Za-z0-9]{30,255}|github_pat_[A-Za-z0-9_]{40,255})\b/, what: 'a GitHub token' },
  { id: 'anthropic-key', re: /\bsk-ant-[A-Za-z0-9_-]{16,}/, what: 'an Anthropic API key' },
  { id: 'openrouter-key', re: /\bsk-or-v1-[A-Za-z0-9]{24,}/, what: 'an OpenRouter API key' },
  { id: 'openai-style-key', re: /\bsk-(?!ant-|or-v1-)(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{32,}/, what: 'an API key of the sk- kind (OpenAI, DeepSeek and others)' },
  { id: 'google-api-key', re: /\bAIza[0-9A-Za-z_-]{35}\b/, what: 'a Google API key' },
  { id: 'google-oauth-secret', re: /\bGOCSPX-[A-Za-z0-9_-]{20,}/, what: 'a Google OAuth client secret' },
  { id: 'slack-token', re: /\bxox[abprs]-[A-Za-z0-9-]{10,}/, what: 'a Slack token' },
  { id: 'webhook-url', re: /https:\/\/(?:hooks\.slack\.com\/services\/T[A-Z0-9]+\/B[A-Z0-9]+\/[A-Za-z0-9]+|discord(?:app)?\.com\/api\/webhooks\/\d+\/[A-Za-z0-9_-]+)/, what: 'a webhook URL (it is a secret)' },
  { id: 'stripe-key', re: /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}\b/, what: 'a Stripe secret key' },
  { id: 'sendgrid-key', re: /\bSG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}\b/, what: 'a SendGrid key' },
  { id: 'npm-token', re: /\bnpm_[A-Za-z0-9]{36}\b/, what: 'an npm token' },
  { id: 'huggingface-token', re: /\bhf_[A-Za-z0-9]{30,}/, what: 'a Hugging Face token' },
  { id: 'groq-key', re: /\bgsk_[A-Za-z0-9]{40,}/, what: 'a Groq API key' },
  { id: 'tavily-key', re: /\btvly-[A-Za-z0-9_-]{20,}/, what: 'a Tavily API key' },
  { id: 'elevenlabs-key', re: /\bsk_[a-f0-9]{40,}/, what: 'an ElevenLabs API key' },
  { id: 'composio-key', re: /\bak_[A-Za-z0-9_-]{16,}/, what: 'a Composio key' },
  { id: 'sentry-token', re: /\b(?:sntrys_[A-Za-z0-9+/=_-]{40,}|https:\/\/[0-9a-f]{32}@[a-z0-9.-]*sentry\.io\/\d+)/, what: 'a Sentry token or DSN' },
  { id: 'posthog-personal-key', re: /\bphx_[A-Za-z0-9]{30,}/, what: 'a PostHog personal API key' },
  { id: 'auth-header', re: /\bAuthorization["']?\s*[:=]\s*["']?(?:Bearer|Basic|Token)\s+[A-Za-z0-9._~+/=-]{16,}/i, what: 'an Authorization header with a credential' },
];

// Three kinds of secret are found by a single walk along the line (see text.mjs), not by a pattern, because a pattern that
// searches for a delimiter far ahead can be made slow, and a token longer than a piece would be cut in two.
export const WALKED_RULES = {
  jwt: 'a signed token (JWT)',
  'credential-url': 'a link with a user name and password in it',
  'database-url': 'a database connection string with a password',
};
export const DATABASE_SCHEMES = new Set(['postgres', 'postgresql', 'mysql', 'mariadb', 'mongodb', 'mongodb+srv', 'redis', 'rediss', 'amqp', 'amqps']);

// A name that says "secret" followed by a long, random-looking value. Placeholders are let through.
export const GENERIC_ASSIGNMENT = {
  // A name (found once, from its first character), an equals or colon, then the value, which may start on the next line. A value followed by a colon is another key, not a value.
  re: /(?<![A-Za-z0-9_.-])([A-Za-z0-9_.-]+)["']?[ \t]*[:=][ \t]*(?:\r?\n[ \t]*)?["']?([A-Za-z0-9_\-+/=.~]{16,})(?![A-Za-z0-9_\-+/=.~])(?!["']?[ \t]*:)["']?/g,
  keyword: /(?:^|[._-])key$|api[_-]?key|apikey|secret|token|passw(?:or)?d|passwd|pwd|private[_-]?key|client[_-]?secret|access[_-]?key|auth[_-]?key|credential/i,
  minEntropy: 3.3,
  placeholder: /^(?:x{4,}|\*{4,}|\.{3,}|<.*>|\$\{?.*|\{\{.*|your[-_ ].*|example.*|changeme|change[-_]me|placeholder|redacted|dummy.*|process\.env.*|env\..*|null|none|true|false)$/i,
};

// Personal data and places that should not be in a public repository.
export const EMAIL_RE = /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.([A-Za-z]{2,}))\b/g;
export const FILE_LIKE_TLDS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'css', 'js', 'mjs', 'cjs', 'ts', 'json', 'md', 'html', 'ico', 'woff', 'woff2', 'ttf', 'otf', 'mp4', 'webm', 'mov', 'map', 'txt', 'yml', 'yaml']);
export const SAFE_EMAIL_DOMAINS = [/(^|\.)example\.(com|org|net)$/i, /\.example$/i, /\.test$/i, /\.invalid$/i, /\.localhost$/i, /^users\.noreply\.github\.com$/i];
export const SAFE_EMAIL_ADDRESSES = [/^noreply@(?:anthropic|github)\.com$/i];
export const PHONE_RE = /(?<![\w.])\+\d{1,3}[ .-]?\(?\d{1,4}\)?(?:[ .-]?\d{2,4}){2,4}(?![\w])/g;
export const LOCAL_PATH_RE = /(?:\/Users\/|\/home\/|C:\\Users\\)([A-Za-z0-9._-]{2,})/g;
export const SAFE_LOCAL_USERS = new Set(['user', 'runner', 'ubuntu', 'node', 'username', 'you', 'name', 'me', 'claude']);
export const IPV4_RE = /(?<![\d.])((?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3})(?![\d.])/g;

// Links. Anything that carries a login in the address, or isn't https, is wrong in a public file.
export const URL_RE = /\b(?:https?|ftp|ws|wss):\/\/[^\s<>"'`)\]}]+/gi;
export const SENSITIVE_PARAMS = /^(?:token|access[_-]?token|id[_-]?token|refresh[_-]?token|api[_-]?key|apikey|key|secret|client[_-]?secret|password|passwd|pwd|auth|authorization|sig|signature|x-amz-signature|x-amz-credential|x-amz-security-token|x-goog-signature|x-goog-credential|sas|sv|se|session|sessionid|sid|jwt|code|otp|bearer)$/i;
// `key`, `code`, `sv`, `se` are common and harmless; only treat them as sensitive when the value is long.
export const WEAK_PARAMS = new Set(['key', 'code', 'sv', 'se', 'auth', 'sid', 'sas']);
export const DANGEROUS_SCHEME_RE = /(?:\b(?:href|src|action|formaction)\s*=\s*["']?\s*|\]\(\s*)(?:javascript|vbscript|data:text\/html)\s*:/i;

// File names that never belong in a public repository, whatever is inside them.
export const BLOCKED_NAME_PATTERNS = [
  [/(^|\/)\.env(\.|$)/i, 'an environment file'],
  [/\.(pem|key|p12|pfx|jks|keystore|kdbx|ppk|asc|gpg)$/i, 'a key or certificate file'],
  [/(^|\/)(id_rsa|id_dsa|id_ecdsa|id_ed25519)(\.pub)?$/i, 'an SSH key'],
  [/(^|\/)\.(npmrc|netrc|pypirc|git-credentials|htpasswd)$/i, 'a credentials file'],
  [/(^|\/)(credentials|secrets?)\.(json|ya?ml|toml|ini|txt)$/i, 'a credentials file'],
  [/\.har$/i, 'a browser network recording (it holds cookies and tokens)'],
  [/\.(log|logs)$/i, 'a log file (operational logs are kept out)'],
  [/\.(sqlite|sqlite3|db|mdb|dump|sql\.gz|bak)$/i, 'a database or backup'],
  [/\.(pcap|pcapng|har\.gz)$/i, 'a network capture'],
  [/\.(zip|tar|tgz|gz|bz2|xz|7z|rar|jar|war|apk|ipa|dmg|iso)$/i, 'an archive (commit the files themselves so they can be read)'],
  [/\.(exe|dll|so|dylib|bin|msi)$/i, 'a program file'],
  [/\.pdf$/i, 'a PDF (its content cannot be read here; use a picture or text)'],
];

export const SENSITIVE_PROTECTED_PATHS = [/^\.github\/(workflows\/|CODEOWNERS$)/, /^tools\/scan(\/|\.mjs$)/, /^\.uxscan\.json$/, /^CODEOWNERS$/, /^tests\/scan/, /^tools\/(check-links|scan-selftest)\.mjs$/, /^tests\/links\.test\.mjs$/];
