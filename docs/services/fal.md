# fal: many picture and clip models, paid per run

Checked 2026-12-29: [connection](https://fal.ai/docs/model-apis/mcp) and the model pages on [fal.ai](https://fal.ai/models).

**Good for:** Seedance, Kling and many others in one place, without a subscription. We found no free credits. Prices are per run and stand on each model's page; **read the page before every order**, for some models it shows more than one figure.

- Seedance 2.0, picture to video: about $0.30 a second in 720p, $0.68 in 1080p. A clip of 5 seconds is $1.50 to $3.40.
- Kling 2.5 Turbo Pro: $0.35 for 5 seconds, each further second $0.07.
- The model pages carry the mark "Commercial use" where it is allowed.

**Connect:** `claude mcp add --transport http --scope user fal https://mcp.fal.ai/mcp-relay`, then `/mcp` and sign in. No key.
1. Say the whole sum first: shots x seconds x price, and a third on top for attempts that fail.
2. One clip as a sample, look at it together, then the rest.
3. Start from an agreed still picture, as described in [flow.md](flow.md).
4. Save the clips in `inbox/<no-name>/` right away: links to results do not stay for ever.
