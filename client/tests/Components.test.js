import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import Components from '@/views/Components.vue'

const files = Object.keys(import.meta.glob(['../src/components/**/*.vue', '!../src/components/ui/**']))
const names = files.map(file => file.split('/').pop().replace('.vue', ''))

// Vue reports missing props and unknown components as warnings.
beforeEach(() => { vi.spyOn(console, 'warn').mockImplementation(() => {}) })
afterEach(() => { vi.restoreAllMocks() })

test.each(names)('shows %s', async (name) => {
  const wrapper = mount(Components)
  await wrapper.find('select').setValue(name)
  expect(wrapper.vm.selectComponent).toBe(name)
  expect(wrapper.findAll('.container > .row').length).toBe(2) // the picker and the component
  expect(console.warn).not.toHaveBeenCalled()
})

test.each(['Game', 'RoleReveal', 'RoleCard'])('shows every variant of %s', async (name) => {
  const wrapper = mount(Components)
  await wrapper.find('select').setValue(name)
  const picker = wrapper.findAll('select')[1]
  const seen = new Set()
  for (const option of picker.findAll('option')) {
    await picker.setValue(option.element.value)
    seen.add(wrapper.findAll('.container > .row')[1].html())
  }
  expect(seen.size).toBe(picker.findAll('option').length)
  expect(console.warn).not.toHaveBeenCalled()
})
