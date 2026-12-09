import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { describe, expect, it, vi } from 'vitest'

import { endpoints } from '@/api/endpoints'
import { useCatalogStore } from '@/stores/catalog'
import { useTicketsStore } from '@/stores/tickets'
import Calendar from '@/views/Calendar.vue'

const push = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/api/endpoints', () => ({ endpoints: { getBanStatus: vi.fn() } }))

function setup(count: number) {
  setActivePinia(createPinia())
  push.mockReset()
  vi.mocked(endpoints.getBanStatus).mockResolvedValue({
    banned: false,
    remaining_seconds: 0,
    expirate_at: null,
    reason: '',
    scope: null,
    campus_id: null
  })

  const catalog = useCatalogStore()
  catalog.loaded = true
  catalog.campuses = [
    { id: 1, name: '中关村', selection_policy: 'balanced' },
    { id: 4, name: '学院路', selection_policy: 'fulfill' }
  ]
  catalog.rooms = [
    { id: 2, name: '诊室', address: '地址', campus_id: 1, enabled: true },
    { id: 5, name: '第二诊室', address: '二号地址', campus_id: 4, enabled: true }
  ]
  catalog.serviceDates = [
    { id: 3, room_id: 2, date: '2099-01-02', startTime: '2099-01-02T09:00:00+08:00', endTime: '2099-01-02T10:00:00+08:00', capacity: 1, count, title: '服务' },
    { id: 6, room_id: 5, date: '2099-01-02', startTime: '2099-01-02T09:00:00+08:00', endTime: '2099-01-02T10:00:00+08:00', capacity: 2, count: 0, title: '服务' }
  ]
  vi.spyOn(catalog, 'reloadLocations').mockResolvedValue(true)

  const tickets = useTicketsStore()
  tickets.workingLoaded = true

  return mount(Calendar, {
    global: {
      stubs: {
        InlineCalendar: { template: '<button class="pick-date" @click="$emit(\'update:modelValue\', \'2099-01-02\')">选日期</button>', emits: ['update:modelValue'] }
      }
    }
  })
}

async function pickDate(wrapper: ReturnType<typeof setup>): Promise<void> {
  await wrapper.find('.pick-date').trigger('click')
}

describe('appointment calendar', () => {
  it('defaults to the first campus and blocks the next step when it is full', async () => {
    const wrapper = setup(1)
    await pickDate(wrapper)

    const campus = wrapper.find('.campus-switch__item')
    expect(campus.classes()).toContain('is-active')
    expect(wrapper.findAll('.campus-switch__item')[1].classes()).not.toContain('is-active')
    expect(campus.attributes('disabled')).toBeUndefined()
    expect(wrapper.find('.date-preview').text()).toContain('诊室')
    expect(wrapper.find('.date-preview').text()).toContain('1/1')

    const button = wrapper.findAll('button').find((item) => item.text() === '该校区已约满')!
    expect(button).toBeDefined()
    expect(button.attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })

  it('routes to the form with the room selected in the radio list', async () => {
    const wrapper = setup(0)
    await pickDate(wrapper)

    const next = wrapper.findAll('button').find((item) => item.text() === '下一步')!
    await next.trigger('click')
    await flushPromises()

    expect(endpoints.getBanStatus).toHaveBeenCalledWith(1)
    expect(push).toHaveBeenCalledWith({ name: 'record', query: { date: '2099-01-02', campus: '1', room: '2' } })
    wrapper.unmount()
  })

  it('re-selects the first campus after a background snapshot removes and restores services', async () => {
    const wrapper = setup(0)
    const catalog = useCatalogStore()
    const oldDates = [...catalog.serviceDates]

    await pickDate(wrapper)
    expect(wrapper.find('.campus-switch__item').classes()).toContain('is-active')

    catalog.serviceDates = []
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.campus-switch__item').classes()).not.toContain('is-active')
    expect(wrapper.find('.campus-switch__item').attributes('disabled')).toBeDefined()

    catalog.serviceDates = oldDates
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.campus-switch__item').classes()).toContain('is-active')
    wrapper.unmount()
  })
})
