// Server-Sent Events broadcaster adapted from Jules-final (Reinhart-py/Jules-final).
const clients = new Set();

export function addSseClient(res, userId, workspaceId) {
  const client = { res, userId, workspaceId };
  clients.add(client);
  return () => clients.delete(client);
}

/* Closes the live connection of someone who was logged out or blocked. */
export function dropClients(userId) {
  for (const c of clients) if (c.userId === userId) { c.res.end(); clients.delete(c); }
}
export const openClients = (userId) => [...clients].filter((c) => c.userId === userId).length;

export function broadcast(event, payload, { workspaceId = null, userId = null } = {}) {
  if (!clients.size) return;
  const frame = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of clients) {
    if (workspaceId && client.workspaceId && client.workspaceId !== workspaceId) continue;
    if (userId && client.userId !== userId) continue;
    try {
      client.res.write(frame);
    } catch {
      clients.delete(client);
    }
  }
}

export function updateClientWorkspace(res, workspaceId) {
  for (const client of clients) {
    if (client.res === res) {
      client.workspaceId = workspaceId;
    }
  }
}

setInterval(() => {
  for (const client of clients) {
    try {
      client.res.write(': ping\n\n');
    } catch {
      clients.delete(client);
    }
  }
}, 25000).unref();
