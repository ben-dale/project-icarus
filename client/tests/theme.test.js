// @vitest-environment node
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

const css = readFileSync(new URL('../src/theme.css', import.meta.url), 'utf8')
const colors = Object.fromEntries([...css.matchAll(/--color-(\w+): (#\w{6});/g)].map(([, name, hex]) => [name, hex]))

function luminance(hex) {
  const [r, g, b] = [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a, b) {
  const [dark, light] = [luminance(colors[a]), luminance(colors[b])].sort((x, y) => x - y)
  return (light + 0.05) / (dark + 0.05)
}

test.each([
  ...['night', 'surface', 'raised'].flatMap(b => [['ivory', b], ['muted', b], ['gold', b]]),
  ['ivory', 'good'], ['ivory', 'evil'], ['ink', 'gold'], ['night', 'ivory']
])('%s text is readable on %s', (text, background) => {
  expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5)
})
