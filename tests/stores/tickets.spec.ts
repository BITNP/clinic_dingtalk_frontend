import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Page, Ticket, TicketDraft } from '@/api/types'

vi.mock('@/api/endpoints', () => ({
  endpoints: {
    getWorkingTicket: vi.fn(),
    getBanStatus: vi.fn(),
    getFinishedTickets: vi.fn(),
    createTicket: vi.fn(),
    updateTicket: vi.fn(),
    deleteTicket: vi.fn()
  }
}))

import { endpoints } from '@/api/endpoints'
import { useTicketsStore } from '@/stores/tickets'
import { useUiStore } from '@/stores/ui'

function ticket(id: number, status: Ticket['status'] = 'completed'): Ticket {
  return {
    url: `/api/tickets/${id}`,
    user: 'student01',
    status,
    realname: '张三',
    phone_num: '13800000000',
    campus: '北区医务室',
    appointment_time: '2026-11-02',
    description: '风扇异响',
    worker_description: '',
    model: 'ThinkPad X1',
    reject_reason: '',
    password: '123456',
    liquid_metal_status: 'unknown'
  }
}

function pageOf(items: Ticket[], total: number, page: number, pageSize = 20): Page<Ticket> {
  return { items, total, page, pageSize }
}

function draft(): TicketDraft {
  return {
    campus: '北区医务室',
    appointment_time: '2026-11-02',
    description: '风扇异响',
    realname: '张三',
    phone_num: '13800000000',
    model: 'ThinkPad X1',
    password: ''
  }
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  vi.mocked(endpoints.getWorkingTicket).mockResolvedValue({ count: 0 })
})

describe('finished ticket pagination', () => {
  it('walks pages, deduplicates records, and stops at the total', async () => {
    vi.mocked(endpoints.getFinishedTickets)
      .mockResolvedValueOnce(pageOf([ticket(2), ticket(1)], 3, 1, 2))
      .mockResolvedValueOnce(pageOf([ticket(1), ticket(0)], 3, 2, 2))

    const store = useTicketsStore()

    expect(await store.loadFinishedPage(1)).toBe(true)
    expect(store.finished.map((item) => item.url)).toEqual([
      '/api/tickets/2',
      '/api/tickets/1'
    ])
    expect(store.hasMoreFinished).toBe(true)

    expect(await store.loadFinishedPage(2)).toBe(true)
    expect(store.finished.map((item) => item.url)).toEqual([
      '/api/tickets/2',
      '/api/tickets/1',
      '/api/tickets/0'
    ])
    expect(store.hasMoreFinished).toBe(false)
  })

  it('exposes an error state instead of spinning forever', async () => {
    vi.mocked(endpoints.getFinishedTickets).mockRejectedValueOnce(new Error('网络错误'))
    const store = useTicketsStore()
    const ui = useUiStore()
    const errorSpy = vi.spyOn(ui, 'error')

    expect(await store.loadFinishedPage(1)).toBe(false)
    expect(store.finishedError).toBe('网络错误')
    expect(errorSpy).toHaveBeenCalledWith('网络错误')
  })
})

describe('ticket mutations', () => {
  it('gets a fresh working snapshot after a mutation invalidates an in-flight read', async () => {
    let finish!: (value: { count: number }) => void
    vi.mocked(endpoints.getWorkingTicket)
      .mockImplementationOnce(() => new Promise((resolve) => { finish = resolve }))
      .mockResolvedValueOnce({ count: 1, data: ticket(4, 'pending') })
    vi.mocked(endpoints.createTicket).mockResolvedValueOnce(ticket(4, 'pending'))
    const store = useTicketsStore()
    const oldRead = store.refreshWorking()
    const creation = store.createTicket(draft())
    finish({ count: 0 })
    await oldRead
    expect(await creation).toBe(true)
    expect(store.working?.url).toBe('/api/tickets/4')
    expect(endpoints.getWorkingTicket).toHaveBeenCalledTimes(2)
  })
  it('reconciles an uncertain create and prevents a second request', async () => {
    vi.mocked(endpoints.createTicket).mockRejectedValueOnce(new Error('connection lost'))
    const store = useTicketsStore()
    expect(await store.createTicket(draft())).toBe(false)
    expect(store.createUncertain).toBe(true)
    expect(endpoints.getWorkingTicket).toHaveBeenCalled()
    expect(await store.createTicket(draft())).toBe(false)
    expect(endpoints.createTicket).toHaveBeenCalledTimes(1)
    vi.mocked(endpoints.getWorkingTicket).mockRejectedValueOnce(new Error('still offline'))
    expect(await store.checkUncertainCreate()).toBe(false)
    expect(store.createUncertain).toBe(true)
    expect(await store.checkUncertainCreate()).toBe(true)
    expect(store.createUncertain).toBe(true)
    expect(store.uncertainChecked).toBe(true)
  })
  it('only replaces the working ticket after a successful update', async () => {
    const store = useTicketsStore()
    const original = ticket(5, 'confirmed')
    store.working = original

    vi.mocked(endpoints.updateTicket).mockRejectedValueOnce(new Error('更新失败'))
    expect(await store.updateTicket(original, draft())).toBe(false)
    expect(store.working).toEqual(original)

    const updated = { ...original, description: '已更换风扇' }
    vi.mocked(endpoints.updateTicket).mockResolvedValueOnce(updated)
    expect(await store.updateTicket(original, draft())).toBe(true)
    expect(store.working).toEqual(updated)
  })

  it('ignores a second create while the first request is in flight', async () => {
    let resolveCreate: ((value: Ticket) => void) | undefined
    vi.mocked(endpoints.createTicket).mockImplementation(
      () =>
        new Promise<Ticket>((resolve) => {
          resolveCreate = resolve
        })
    )

    const store = useTicketsStore()
    const first = store.createTicket(draft())
    const second = store.createTicket(draft())

    expect(endpoints.createTicket).toHaveBeenCalledTimes(1)

    resolveCreate?.(ticket(9, 'pending'))
    expect(await first).toBe(true)
    expect(await second).toBe(false)
  })

  it('refreshes the working ticket after deletion', async () => {
    const store = useTicketsStore()
    store.working = ticket(7, 'confirmed')

    vi.mocked(endpoints.deleteTicket).mockResolvedValueOnce(undefined)
    vi.mocked(endpoints.getWorkingTicket).mockResolvedValueOnce({ count: 0 })

    expect(await store.deleteTicket(store.working as Ticket)).toBe(true)
    expect(store.working).toBeNull()
  })

  it('refreshes ban status and controls ban dialog visibility', async () => {
    vi.mocked(endpoints.getBanStatus).mockResolvedValueOnce({
      banned: true,
      remaining_seconds: 7200,
      expirate_at: '2026-12-03T12:00:00Z',
      reason: '未按时到诊',
      scope: 'global',
      campus_id: null
    })

    const store = useTicketsStore()
    const status = await store.refreshBanStatus(undefined, true)

    expect(status?.banned).toBe(true)
    expect(store.isBanned).toBe(true)
    expect(store.banDialogOpen).toBe(true)

    store.dismissBanDialog()
    expect(store.banDialogOpen).toBe(false)

    store.openBanDialog()
    expect(store.banDialogOpen).toBe(true)

    vi.mocked(endpoints.getBanStatus).mockResolvedValueOnce({
      banned: false,
      remaining_seconds: 0,
      expirate_at: null,
      reason: '',
      scope: null,
      campus_id: null
    })

    await store.refreshBanStatus(1, true)
    expect(endpoints.getBanStatus).toHaveBeenLastCalledWith(1)
    expect(store.isBanned).toBe(false)
    expect(store.banDialogOpen).toBe(false)
  })
})
