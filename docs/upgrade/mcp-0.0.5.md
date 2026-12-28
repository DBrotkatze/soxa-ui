# Upgrade the Soxa UI MCP server to 0.0.5

## Who is affected

MCP clients and static documentation builds that need Soxa UI 1.4.3,
including the optional list pointer plugin and changes to panel focus
and Angular Forms.

## Before

The newest library version bundled with `@soxa-ui/mcp@0.0.4` is 1.4.2.
Requests for 1.4.3 fail because the server requires an exact version.

## After

Once 0.0.5 is available in npm, update the server package in your client
configuration and restart it.

```json
{
  "command": "npx",
  "args": ["-y", "@soxa-ui/mcp@0.0.5"]
}
```

Request library version `1.4.3`. All six earlier versions, including
`1.4.2`, remain available. For a static build, install `@soxa-ui/mcp@0.0.5`
and resolve `@soxa-ui/mcp/corpora/1.4.3/index.json` or the full catalog at
`@soxa-ui/mcp/catalog.json`.

## Verification

1. Call `list_versions` and check for `1.4.3`.
2. With version `1.4.3`, audience `consumer` and framework `vue`, call
   `get_document` with id `vue-list-pointer`.
3. Call `get_example` with the same arguments and example `list-pointer`.
   Follow the [ListBox guide](../ai/1.4.3/vue-list-pointer.md) and move
   the pointer beside each city label. Check that the preview follows the
   row, selection stays unchanged and leaving the list clears the preview.
