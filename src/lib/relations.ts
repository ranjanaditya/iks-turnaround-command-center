import { data as d } from "../data/schema";
export function related(id: string): Set<string> {
  const links = new Set<string>([id]);
  const add = (...ids: (string | undefined)[]) =>
    ids.forEach((x) => x && links.add(x));
  const decision = d.decisions.find((x) => x.id === id);
  if (decision) {
    add(...decision.programmes, ...decision.affects);
    d.outcomes.filter((o) => links.has(o.commitment)).forEach((o) => add(o.id));
  }
  const programme = [...d.programmes, d.newDemand].find((p) => p.id === id);
  if (programme) add(...Object.keys(programme.draws));
  if (d.functions.some((f) => f.id === id))
    for (const p of [...d.programmes, d.newDemand])
      if (Object.hasOwn(p.draws, id)) add(p.id);
  const role = d.stakeholders.find((s) => s.role === id);
  if (role) add(...role.decides);
  const o = d.outcomes.find((o) => o.id === id || o.commitment === id);
  if (o)
    add(
      o.id,
      o.commitment,
      ...d.decisions
        .filter((v) => v.affects.includes(o.commitment))
        .map((v) => v.id),
    );
  if (id === "X3") add("Operations", "Technology");
  if (id === "A8" || id === "T5") add("Technology");
  if (/^N\d+$/.test(id)) {
    const walk = (key: string, dir: number, seen: Set<string>) => {
      if (seen.has(key)) return;
      seen.add(key);
      add(key);
      d.criticalPath.edges
        .filter((e) => e[dir] === key)
        .forEach((e) => walk(e[1 - dir], dir, seen));
    };
    walk(id, 0, new Set());
    walk(id, 1, new Set());
    for (const lane of d.criticalPath.lanes) {
      const n = lane.nodes.find((n) => n.id === id);
      if (n && "resources" in n) add(...(n.resources ?? []));
    }
  }
  return links;
}
