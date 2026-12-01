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
