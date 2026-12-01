import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import BanDialog from '@/components/BanDialog.vue'
import { formatRemainingDuration } from '@/domain/format'
import { useCatalogStore } from '@/stores/catalog'
import { useTicketsStore } from '@/stores/tickets'

describe('BanDialog', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('formats remaining ban duration cleanly', () => {
    expect(formatRemainingDuration(0)).toBe('已到期')
    expect(formatRemainingDuration(30)).toBe('不足1分钟')
    expect(formatRemainingDuration(3600)).toBe('1小时')
    expect(formatRemainingDuration(90060)).toBe('1天1小时1分钟')
  })

  it('renders ban details and dismisses when acknowledged', async () => {
    const catalog = useCatalogStore()
    catalog.campuses = [{ id: 2, name: '良乡校区', selection_policy: 'balanced' }]

    const tickets = useTicketsStore()
    tickets.banStatus = {
      banned: true,
      remaining_seconds: 5400,
      expirate_at: '2026-12-03T12:00:00Z',
      reason: '多次爽约',
      scope: 'campus',
      campus_id: 2
    }
    tickets.banDialogOpen = true

    const wrapper = mount(BanDialog, {
      global: {
        stubs: {
          Teleport: true
        }
      }
    })

    expect(wrapper.find('.announcement-dialog').exists()).toBe(true)
    expect(wrapper.text()).toContain('预约受限提示')
    expect(wrapper.text()).toContain('已被限制预约')
    expect(wrapper.text()).toContain('良乡校区')
    expect(wrapper.text()).toContain('多次爽约')
    expect(wrapper.text()).toContain('1小时30分钟')
    expect(wrapper.text()).toContain('2026/12/03 20:00')

    await wrapper.find('button').trigger('click')
    expect(tickets.banDialogOpen).toBe(false)
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })
})
