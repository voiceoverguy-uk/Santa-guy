# Contact request limits

Contact requests are capped at 24 KiB, counted while reading the stream even
without Content-Length. Fields must be strings: name 100, email 254, reason 200,
message 5,000 and optional honeypot website 200 characters. Required strings
are trimmed; messages still require 25 characters. Invalid JSON/types return
400, oversized bodies 413, and rate-limited attempts 429.

The limiter permits five attempts per hour per IP **per running instance**.
Expired records are removed lazily on the next request, including records for
other IPs. At 10,000 live keys it rejects new keys until entries expire.
Restarts reset this memory; multiple serverless instances do not share counts.
This is not a globally enforced limit or a substitute for upstream abuse protection.

IP attribution currently takes the first `x-forwarded-for` address, then
`x-real-ip`, then a shared `unknown` bucket. Deployment operators must verify
that their trusted ingress strips/replaces untrusted forwarding headers and
which address in its chain is authoritative. Do not expose the origin directly
and assume client-supplied forwarding headers provide trustworthy limits.
If the platform appends headers or leaves them untrusted, configure a
platform-specific trusted IP source before relying on this limiter.

Tests isolate the mail provider and environment; they never send real email.
