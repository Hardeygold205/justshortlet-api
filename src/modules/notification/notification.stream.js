const clients = new Map();

export const openStream = (userId, req, res) => {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no", 
  });
  res.write("retry: 5000\n\n");
  res.write("event: ready\ndata: {}\n\n");
  res.flush?.();

  if (!clients.has(userId)) clients.set(userId, new Set());
  clients.get(userId).add(res);

  const heartbeat = setInterval(() => { res.write(": ping\n\n"); res.flush?.(); }, 25_000);
  req.on("close", () => {
    clearInterval(heartbeat);
    const set = clients.get(userId);
    set?.delete(res);
    if (set && set.size === 0) clients.delete(userId);
  });
};

export const publish = (userId, event, payload) => {
  const set = clients.get(userId);
  if (!set) return;
  const frame = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of set) { res.write(frame); res.flush?.(); }
};
