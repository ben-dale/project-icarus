import { existsSync, readFileSync } from 'node:fs'
import { flushPromises, mount } from '@vue/test-utils'
import { encode } from 'uqr'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import QrCode from '@/components/common/QrCode.vue'
import ShareButton from '@/components/common/ShareButton.vue'

const link = window.location.href
let share, writeText, prompt

beforeEach(() => {
  share = vi.fn().mockResolvedValue()
  writeText = vi.fn().mockResolvedValue()
  prompt = vi.spyOn(window, 'prompt').mockReturnValue(null)
  Object.assign(navigator, { share, clipboard: { writeText } })
  window.matchMedia = () => ({ matches: true }) // a phone
})
afterEach(() => {
  delete navigator.share
  delete navigator.clipboard
  delete window.matchMedia
  vi.restoreAllMocks()
})

async function tap() {
  const wrapper = mount(ShareButton, { props: { text: 'Join my game.' } })
  await wrapper.find('button').trigger('click')
  await flushPromises()
  return wrapper.text()
}

test('phones open the share menu', async () => {
  expect(await tap()).toBe('Share link')
  expect(share).toHaveBeenCalledWith({ text: 'Join my game.', url: link })
  expect(writeText).not.toHaveBeenCalled()
})

test('closing the share menu does nothing', async () => {
  share.mockRejectedValue(new DOMException('closed', 'AbortError'))
  expect(await tap()).toBe('Share link')
  expect(writeText).not.toHaveBeenCalled()
  expect(prompt).not.toHaveBeenCalled()
})

test('copies the link on computers, and where sharing is missing or fails', async () => {
  window.matchMedia = () => ({ matches: false })
  expect(await tap()).toBe('Copied!')
  expect(share).not.toHaveBeenCalled()

  window.matchMedia = () => ({ matches: true })
  share.mockRejectedValue(new DOMException('no', 'NotAllowedError'))
  expect(await tap()).toBe('Copied!')
  delete navigator.share
  expect(await tap()).toBe('Copied!')
  expect(writeText.mock.calls).toStrictEqual([[link], [link], [link]])
})

test('shows the link when it cannot be copied either', async () => {
  delete navigator.share
  writeText.mockRejectedValue(new DOMException('no', 'NotAllowedError'))
  expect(await tap()).toBe('Share link')
  expect(prompt).toHaveBeenCalledWith(expect.any(String), link)
})

test('the QR code holds the link and has a border', () => {
  const text = 'https://project-icarus.fly.dev/game/BKRTMZ'
  const wrapper = mount(QrCode, { props: { text } })
  const size = Number(wrapper.attributes('viewBox').split(' ')[2])
  const drawn = [...wrapper.find('path').attributes('d').matchAll(/M(\d+) (\d+)h1v1h-1z/g)].map(([, x, y]) => [Number(x), Number(y)])
  const plain = encode(text, { border: 0 })
  expect(size).toBe(plain.size + 8)
  const expected = plain.data.flatMap((row, y) => row.flatMap((dark, x) => dark ? [[x + 4, y + 4]] : []))
  expect(drawn).toStrictEqual(expected)
})

test('links have a preview, with a picture that exists', () => {
  const page = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html')
  const meta = name => page.querySelector(`meta[property="og:${name}"]`).content
  expect(meta('title')).toContain('The Resistance and Avalon')
  expect(meta('description')).toContain('5 to 10 players')
  const image = new URL(meta('image'))
  expect(image.protocol).toBe('https:')
  expect(existsSync(`public${image.pathname}`)).toBe(true)
})
