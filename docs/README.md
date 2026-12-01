# Google Pub/Sub Event Bridge

The Google Pub/Sub Event Bridge (slug `google-pubsub-bridge`) is an Event Bridge extension that connects Pulse Stream to Google Cloud Pub/Sub. It pulls messages from a customer subscription into Pulse Stream and publishes Pulse Stream events to a topic. The extension is a manifest only: the transport runs in the platform's bridge runtime.

## Contents

1. [Quick start](#1-quick-start)
2. [What it does and does not do](#2-what-it-does-and-does-not-do)
3. [Requirements](#3-requirements)
4. [Install and configure](#4-install-and-configure)
5. [Troubleshooting](#5-troubleshooting)
6. [What it stores and where it sends data](#6-what-it-stores-and-where-it-sends-data)
7. [Limits](#7-limits)
8. [Placeholders](#8-placeholders)
9. [Where to go next](#9-where-to-go-next)

## 1. Quick start

1. Install the extension in the project from the catalogue. See [Install and configure](#4-install-and-configure).
2. Ask an operator to bind it to a Pulse Stream stream (`<stream-slug>`) and to a Google Cloud Pub/Sub subscription and topic (`<external-endpoint>`). See [Install and configure](#4-install-and-configure).
3. Have the operator allow the external host in the egress allowlist. The bridge runtime then moves events using the credentials held in the platform's credential store. The [usage guide](usage-guide.md) walks through each step.

Once the bridge is bound, an event published to `<stream-slug>` is delivered to the target the binding names, and events the bridge receives from it are written to the same stream. Publishing needs project admin; reading needs project admin or auditor. The SDK is `@k9o/core`, with `K9O_API_KEY` in the environment:

`snippets/illustrative/publish-and-read-events.ts`

Illustrative: shows the shape of the call. Replace the placeholders for your project.

```ts
import { createClient, KError } from "@k9o/core";

const k9o = createClient({
  orgSlug: "<org-slug>",
  projectSlug: "<project-slug>",
  apiKey: process.env.K9O_API_KEY,
});

try {
  await k9o.streams.publish("<stream-slug>", { id: "order-1", total: 42 });

  const { data } = await k9o.streams.replay("<stream-slug>", { limit: 10 });
  for (const event of data.events) {
    console.log(event.sequence, event.subject, JSON.stringify(event.data));
  }
  console.log(data.hasMore, data.nextCursor);
} catch (e) {
  if (e instanceof KError) console.error(e.code, e.message);
  else throw e;
}
```

`publish` returns `{ data, meta }` with `streamSlug`, `subject`, `bytes` and `accepted` in `data`. `replay` returns `{ data, meta }`; `data.events` is an array of `{ sequence, subject, data, publishedAt }`, and `data.nextCursor` and `data.hasMore` page through the rest. A failure throws `KError`, and the catch block prints its `code` and `message`.

The [usage guide](usage-guide.md) walks through the tasks. The `<org-slug>`, `<project-slug>` and `<stream-slug>` placeholders are listed in [section 8](#8-placeholders).

## 2. What it does and does not do

**It does**

- Declare one `event_bridge` surface with protocol `pubsub`, direction `both` and JSON serialization.
- Ingest: bring messages from a customer Pub/Sub subscription into a Pulse Stream stream.
- Sink: deliver Pulse Stream events to a customer Pub/Sub topic.
- Declare the two `databridge` grants listed in [Install and configure](#4-install-and-configure), and no others.

**It does not**

- Contain transport code. The transport runs in the platform's bridge runtime.
- Hold a credential. Credentials for Google Cloud are held in the platform's credential store; the manifest has no secret field and no settings.
- Choose the stream. The grants use the qualifier `*`; the operator binds the stream when the extension is installed.
- Serve a Console page, a runtime API route or background logic. Those three surfaces are `null`, and there is no `entry_point`: the runtime selects the connector from the protocol.
- Carry any format other than JSON.

## 3. Requirements

| Need | Detail |
|---|---|
| Platform | A project on a platform version whose manifest vocabulary accepts the `event_bridge` surface and the `databridge` stream actions, with the bridge runtime. |
| Operator binding | A binding that names this extension, the stream it reads and writes and the external target. The binding confines the extension to that stream and that target. |
| External account | A Google Cloud Pub/Sub subscription to pull from and a topic to publish to, in the customer's own Google Cloud project, with credentials that can read the subscription and publish to the topic. |
| Credentials | Held in the platform's credential store. They never appear in this repository or in the manifest. |

## 4. Install and configure

The extension has no settings. Everything it does is set by the operator binding. The manifest holds only the following.

| Field | Value |
|---|---|
| Slug | `google-pubsub-bridge` |
| Name | Google Pub/Sub Event Bridge |
| Version | `1.0.1` |
| Publisher | Kilimanjaro |
| Function category | `event-bridge` |
| Surface | `event_bridge`, protocol `pubsub`, serialization `json`, direction `both` |
| Code surfaces | none (`console`, `runtime_api` and `background_logic` are `null`) |
| Entry point | none; the runtime selects the connector by the protocol |

Grants:

| Domain | Action | Qualifier | Meaning |
|---|---|---|---|
| `databridge` | `write_stream` | `*` | Write events into a Pulse Stream stream, so messages pulled from the subscription can be stored |
| `databridge` | `read_stream` | `*` | Read a Pulse Stream stream, so its events can be published to the topic |

The qualifier `*` means the stream is not fixed in the manifest. The operator sets the stream slug per install.

To install, add the extension to the project from the catalogue, then have an operator create the binding. The [usage guide](usage-guide.md) lists the steps.

## 5. Troubleshooting

| You see | Cause | Fix |
|---|---|---|
| Events do not move | The extension is authorised by its `databridge` grants and an operator binding. The binding is missing, or names another extension, manifest version or stream. | Check that the binding names this extension, its manifest version and `<stream-slug>`. |

## 6. What it stores and where it sends data

**Stores.** The extension stores nothing. It creates no table, writes no log and holds no field. The manifest carries no secret.

**Sends.** The extension itself sends nothing. The platform's bridge runtime hosts the `pubsub` connector, and the operator binding sets the target: the Pub/Sub endpoint named in the operator binding. Credentials for it are read from the platform's credential store, not from this repository.

**Retention.** None, because nothing is stored.

## 7. Limits

| Limit | Value |
|---|---|
| Description length | 1 to 280 characters |
| Stream grants | 2 (`write_stream`, `read_stream`), each with qualifier `*` |
| Serialization | `json` only |
| Protocol per manifest | 1 |

The manifest sets no rate limit, payload cap, page size or timeout.

## 8. Placeholders

| Placeholder | Stands for | Where to find it |
|---|---|---|
| `<stream-slug>` | The Pulse Stream stream the operator binds to the extension. | The operator who created the binding. |
| `<external-endpoint>` | A Google Cloud Pub/Sub subscription and topic, as written in the operator binding. | The operator who created the binding, or your Google Cloud Pub/Sub account. |
| `<org-slug>` | Your organization slug. | The Console, in the organization settings. |
| `<project-slug>` | The slug of the project the extension is installed in. | The Console, in the project settings. |

## 9. Where to go next

- [Usage guide](usage-guide.md): tasks from install to removal, including the data flow end to end.
- [API reference](api-reference.md): the surface and the grants of the extension.
- License: Apache-2.0. See [LICENSE](../LICENSE).
