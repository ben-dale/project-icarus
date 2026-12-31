import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import DesignPage from '@/design/DesignPage.vue'
import QuestScreen from '@/design/QuestScreen.vue'
import TeamScreen from '@/design/TeamScreen.vue'
import BottomSheet from '@/components/ui/BottomSheet.vue'
import GameIcon from '@/components/ui/GameIcon.vue'

const button = (wrapper, text) => wrapper.findAll('button').find(b => b.text().includes(text))

beforeEach(() => { vi.spyOn(console, 'warn').mockImplementation(() => {}) })
afterEach(() => {
  expect(console.warn).not.toHaveBeenCalled()
  vi.restoreAllMocks()
  location.hash = ''
})

test.each(['', 'team', 'vote', 'good', 'evil'])('design page %s', (page) => {
  location.hash = page
  const wrapper = mount(DesignPage)
  expect(wrapper.text()).toContain(page ? 'Quest 3' : 'Design samples')
  wrapper.findAllComponents(GameIcon).forEach(icon => expect(icon.html()).toContain('<svg'))
})

test('a quest looks the same for Good and Evil', async () => {
  const [good, evil] = [false, true].map(isEvil => mount(QuestScreen, { props: { isEvil } }))
  expect(good.html()).toBe(evil.html())
  await button(good, 'Sabotage').trigger('click')
  expect(good.text()).toContain('Good players can only choose Succeed')
  expect(button(good, 'Confirm').attributes('disabled')).toBeDefined()

  await button(good, 'Succeed').trigger('click')
  await button(evil, 'Succeed').trigger('click')
  expect(good.html()).toBe(evil.html())
  await button(evil, 'Sabotage').trigger('click')
  expect(button(evil, 'Sabotage').attributes('aria-pressed')).toBe('true')
})

test('a team can only have as many players as needed', async () => {
  const wrapper = mount(TeamScreen)
  await button(wrapper, 'Sam').trigger('click')
  await button(wrapper, 'Eve').trigger('click')
  expect(button(wrapper, 'Finn').attributes('disabled')).toBeDefined()
  expect(button(wrapper, 'Propose').attributes('disabled')).toBeUndefined()
})

test('the role shows only while held', async () => {
  const wrapper = mount(TeamScreen)
  expect(wrapper.text()).not.toContain('You are Merlin')
  await button(wrapper, 'Hold').trigger('pointerdown')
  expect(wrapper.text()).toContain('You are Merlin')
  await button(wrapper, 'Hold').trigger('pointerup')
  expect(wrapper.text()).not.toContain('You are Merlin')
})

test.each([true, false])('a sheet opens and closes, dialog support: %s', async (supported) => {
  const proto = HTMLDialogElement.prototype
  const original = [proto.showModal, proto.close]
  proto.showModal = supported ? function () { this.setAttribute('open', '') } : undefined
  proto.close = supported ? function () { this.removeAttribute('open') } : undefined
  const wrapper = mount(BottomSheet, { props: { open: false, title: 'History' } })
  const isOpen = () => wrapper.find('dialog').element.hasAttribute('open')
  expect(isOpen()).toBe(false)
  await wrapper.setProps({ open: true })
  expect(isOpen()).toBe(true)
  await wrapper.find('[aria-label=Close]').trigger('click')
  expect(wrapper.emitted('close').length).toBe(1)
  await wrapper.setProps({ open: false })
  expect(isOpen()).toBe(false)
  ;[proto.showModal, proto.close] = original
})
