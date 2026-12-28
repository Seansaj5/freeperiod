// Builds search trees for the ray tracer away from the main thread. Shapes used by many blocks are sent once and kept.
const tools = import('./build.js' + self.location.search), shapes = new Map();
onmessage = async ({ data }) => {
  const { block } = await tools;
  if (data.shape) { shapes.set(data.id, data.shape); return; }
  const parts = data.parts.map((p) => (p.shape ? { ...shapes.get(p.shape), ...p } : p)), r = block(parts, data.base, data.limit);
  postMessage({ id: data.id, rev: data.rev, ...r }, [r.nodes.buffer, r.tris.buffer]);
};
