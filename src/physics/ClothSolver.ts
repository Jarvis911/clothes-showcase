// Damped, sub-stepped spring for hinged objects and free garment edges.
export class Spring {
  velocity = 0
  constructor(
    public x = 0,
    public k = 65,
    public drag = 9,
  ) {}
  step(goal: number, dt: number) {
    for (let t = Math.min(0.58, dt); t > 0; t -= 1 / 120) {
      const h = Math.min(t, 1 / 120)
      this.velocity += (this.k * (goal - this.x) - this.drag * this.velocity) * h
      this.x += this.velocity * h
    }
    return this.x
  }
  kick(amount: number) {
    this.velocity = Math.max(-4, Math.min(4, this.velocity + amount))
  }
}
// A chain of springs sampled across the hanging cloth. Edge motion travels
// between adjacent pleats, attenuating at the seam via the vertex weights.
export class ClothSolver {
  nodes = Array.from({ length: 17 }, () => new Spring(0, 42, 5))
  touch(u: number, force = 0.2) {
    this.nodes[Math.min(16, Math.max(0, Math.round(u * 16)))].kick(force)
  }
  update(dt: number) {
    const a = this.nodes.map((s) => s.x)
    this.nodes.forEach((s, i) => s.step(0.44 * ((a[i - 1] ?? 0) + (a[i + 1] ?? 0)), dt))
  }
  sample(u: number) {
    const x = u * 16,
      i = Math.floor(x)
    return this.nodes[i].x * (1 - x + i) + (this.nodes[i + 1]?.x || 0) * (x - i)
  }
}
