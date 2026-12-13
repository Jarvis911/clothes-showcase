// Opt in with ?benchmark=1. Timing stays in the browser, and the normal
// on-demand render loop is untouched when the test is not requested.
export const testing = new URLSearchParams(window.location.search).get('benchmark') === '1'
export function frameTest() {
  const intervals: number[] = []
  let warmup = -1,
    start = -1,
    last = 0,
    done = false
  function report(text: string) {
    const output = document.getElementById('frame-test')
    if (output) output.textContent = text
  }
  function cancel() {
    if (done) return
    done = true
    report('Test stopped · Reload to retry')
  }
  function sample(now: number, invalidate: () => void) {
    if (done) return 0
    if (document.hidden) {
      cancel()
      return 0
    }
    if (warmup < 0) warmup = now
    invalidate()
    if (now - warmup < 1000) return 0
    if (start < 0) {
      start = last = now
      report('Testing Studio · 8 seconds')
      return 0
    }
    intervals.push(now - last)
    last = now
    const elapsed = now - start
    if (elapsed >= 8000) {
      done = true
      intervals.sort((a, b) => a - b)
      const p95 = intervals[Math.ceil(intervals.length * 0.95) - 1]
      const fps = (1000 * intervals.length) / elapsed
      report('Studio · ' + fps.toFixed(1) + ' FPS · p95 ' + p95.toFixed(1) + ' ms')
      return 0
    }
    return 0.6 * Math.sin((elapsed * Math.PI) / 4000)
  }
  return { cancel, sample }
}
