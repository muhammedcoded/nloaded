Create a Railway Cron service or scheduled job pointing at the deployed Nloaded web service. Schedule: `0 * * * *` (once per hour). Command:

```sh
curl -fsS -H "Authorization: Bearer $CRON_SECRET" "$NEXT_PUBLIC_SITE_URL/api/cron/fetch"
```

The route refuses requests without the matching bearer secret. Enable source `content_rewrite_allowed` and `image_reuse_allowed` only after checking the relevant publisher's reuse terms and permissions. Image imports are WebP-optimized and capped at 12 MB source size.
