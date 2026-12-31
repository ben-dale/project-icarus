import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import Components from '@/views/Components.vue'
import BottomSheet from '@/components/ui/BottomSheet.vue'

const files = Object.keys(import.meta.glob('../src/components/**/*.vue'))
const names = files.map(file => file.split('/').pop().replace('.vue', ''))

// Vue reports missing props and unknown components as warnings.
beforeEach(() => { vi.spyOn(console, 'warn').mockImplementation(() => {}) })
afterEach(() => { vi.restoreAllMocks() })

test.each(names)('shows %s', async (name) => {
  const wrapper = mount(Components)
  await wrapper.find('select').setValue(name)
  expect(wrapper.vm.selectComponent).toBe(name)
  expect(wrapper.findComponent({ name }).exists()).toBe(true)
  expect(console.warn).not.toHaveBeenCalled()
})

test.each(['Game', 'RoleReveal', 'RoleCard'])('shows every variant of %s', async (name) => {
  const wrapper = mount(Components)
  await wrapper.find('select').setValue(name)
  const picker = wrapper.findAll('select')[1]
  const seen = new Set()
  for (const option of picker.findAll('option')) {
    await picker.setValue(option.element.value)
    if (name == 'RoleReveal') {
      await wrapper.findAll('button').find(b => b.text().startsWith('Hold')).trigger('pointerdown')
    }
    seen.add(wrapper.find('[data-sample]').html())
  }
  // On a quest, Good and Evil look the same on purpose.
  const same = name == 'Game' ? 1 : 0
  expect(seen.size).toBe(picker.findAll('option').length - same)
  expect(console.warn).not.toHaveBeenCalled()
})

test('shows every stage and role of The Resistance', async () => {
  const wrapper = mount(Components)
  await wrapper.find('select[aria-label=Game]').setValue('resistance')
  for (const [name, picker, count] of [['Game', 'Stage', 11], ['RoleCard', 'Role', 2]]) {
    await wrapper.find('select').setValue(name)
    const options = wrapper.findAll(`select[aria-label=${picker}] option`)
    expect(options.length).toBe(count)
    for (const option of options) {
      await wrapper.find(`select[aria-label=${picker}]`).setValue(option.element.value)
      expect(wrapper.find('[data-sample]').text()).not.toMatch(/\b(quests?|Merlin|Evil)\b/i)
    }
  }
  expect(console.warn).not.toHaveBeenCalled()
})

test.each([true, false])('a sheet opens and closes, dialog support: %s', async (supported) => {
  const proto = HTMLDialogElement.prototype
  const { showModal, close } = proto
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
  Object.assign(proto, { showModal, close })
})
