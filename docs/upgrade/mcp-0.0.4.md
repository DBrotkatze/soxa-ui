# Upgrade the Soxa UI MCP server to 0.0.4

## Who is affected

MCP clients and static documentation builds that need the published
Soxa UI 1.4.2 API. The new corpus covers all six adapters and includes
a Vue example with independent Slider intervals.

## Before

The newest library version bundled with `@soxa-ui/mcp@0.0.3` is 1.0.0.
Requests for 1.4.2 fail because the server requires an exact version.

## After

Once 0.0.4 is available in npm, update the server package in your client
configuration and restart it.

```json
{
  "command": "npx",
  "args": ["-y", "@soxa-ui/mcp@0.0.4"]
}
```

Use `1.4.2` for the library version in requests. Earlier corpora remain
available under `0.3.0`, `0.4.1`, `0.4.2`, `0.6.0` and `1.0.0`.

For a static build, install `@soxa-ui/mcp@0.0.4` and resolve
`@soxa-ui/mcp/corpora/1.4.2/index.json`. The catalog is available at
`@soxa-ui/mcp/catalog.json`.

## Verification

1. Call `list_versions` and check for `1.4.2`.
2. Call `get_component` with version `1.4.2`, audience `consumer`, your
   framework and component `slider-item`. Check for the `value` prop and
   the `commit` event.
3. For Vue, retrieve the [vue-slider guide](../ai/1.4.2/vue-slider.md)
   and its `slider-intervals` example. Press ArrowRight on the second
   thumb. The first interval should end at 31 while the second stays
   at 70 to 100.
