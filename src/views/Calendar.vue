<template>
  <div class="booking-page">
    <section class="booking-section">
      <h2 class="booking-section__title">日期</h2>
      <div class="booking-card booking-card--calendar">
        <InlineCalendar v-model="day" :disable-date="isDisabled" />
      </div>
    </section>

    <section v-if="catalog.loading" class="booking-section">
      <div class="booking-card booking-state">
        <i class="weui-loading"></i>
        <span>正在加载服务日历…</span>
      </div>
    </section>
    <section v-else-if="catalog.error" class="booking-section">
      <div class="booking-card booking-state">
        <p>无法获取服务日历，请重试</p>
        <VuxButton @click="catalog.reloadLocations()">重试</VuxButton>
      </div>
    </section>

    <template v-else-if="day">
      <section class="booking-section">
        <h2 class="booking-section__title">校区</h2>
        <div v-if="campusSummaries.length" class="campus-switch">
          <span
            class="campus-switch__thumb"
            :class="{ 'is-hidden': campusId === null }"
            :style="thumbStyle"
            aria-hidden="true"
          ></span>
          <button
            v-for="item in campusSummaries"
            :key="item.campus.id"
            type="button"
            class="campus-switch__item"
            :class="{
              'is-active': campusId === item.campus.id,
              'is-disabled': !item.services.length
            }"
            :disabled="!item.services.length"
            :aria-pressed="campusId === item.campus.id"
            @click="campusId = item.campus.id"
          >
            {{ item.campus.name }}
          </button>
        </div>
        <p v-else class="booking-hint">当日暂无可预约校区</p>
      </section>

      <section v-if="campusId !== null" class="booking-section">
        <h2 class="booking-section__title">诊室</h2>
        <div v-if="selectedCampus?.services.length" class="service-card" role="radiogroup" aria-label="选择诊室">
          <label
            v-for="service in selectedCampus.services"
            :key="service.id"
            class="service-option"
            :class="{
              'is-selected': roomId === service.room_id,
              'is-disabled': !service.remaining
            }"
          >
            <input
              v-model="roomId"
              class="service-option__input"
              type="radio"
              name="service-room"
              :value="service.room_id"
              :disabled="!service.remaining"
            />
            <span class="service-option__radio" aria-hidden="true"></span>
            <DatePreview :date="service" />
          </label>
        </div>
        <p v-else class="booking-hint">该校区当天暂无服务</p>
      </section>
    </template>

    <p v-else class="booking-hint">请选择一个日期，查看可预约的校区和诊室</p>

    <div class="booking-footer">
      <p v-if="selectionError" class="booking-footer" role="alert">{{ selectionError }}</p>
      <VuxButton v-if="selectionError" @click="next">重试</VuxButton>
      <VuxButton
        v-if="!tickets.workingLoaded && !tickets.workingLoading"
        @click="tickets.refreshWorking()"
      >
        重试获取预约状态
      </VuxButton>
      <VuxButton
        type="primary"
        :disabled="buttonDisabled"
        :loading="selecting"
        @click="next"
      >
        {{ buttonText }}
      </VuxButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import DatePreview from '@/components/DatePreview.vue'
import InlineCalendar from '@/components/ui/InlineCalendar.vue'
import VuxButton from '@/components/ui/VuxButton.vue'
import { campusDates } from '@/domain/catalog'
import { CLINIC_TIME_ZONE, formatDateOnly } from '@/domain/format'
import { useCatalogStore } from '@/stores/catalog'
import { useTicketsStore } from '@/stores/tickets'

const router = useRouter()
const catalog = useCatalogStore()
const tickets = useTicketsStore()
const day = ref('')
const campusId = ref<number | null>(null)
const roomId = ref<number | null>(null)
const selecting = ref(false)
const selectionError = ref('')
let selectionVersion = 0
const today = () => formatDateOnly(new Intl.DateTimeFormat('en-CA', { timeZone: CLINIC_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()))
const validDates = computed(() => new Set(catalog.datesWithRoom.filter((date) =>
  date.room?.enabled && catalog.campuses.some((campus) => campus.id === date.room?.campus_id) && date.dateOnly >= today()
).map((date) => date.dateOnly)))
const campusOptions = computed(() => campusDates(catalog.datesWithRoom, catalog.campuses, day.value))
const campusSummaries = computed(() => catalog.campuses.map((campus) =>
  campusOptions.value.find((item) => item.campus.id === campus.id) ?? {
    campus,
    services: [],
    capacity: 0,
    count: 0,
    remaining: 0
  }
))
const selectedCampus = computed(() => campusOptions.value.find((item) => item.campus.id === campusId.value))
const selectedRoom = computed(() =>
  selectedCampus.value?.services.find((service) => service.room_id === roomId.value)
)
const activeCampusIndex = computed(() => Math.max(0, campusSummaries.value.findIndex((item) => item.campus.id === campusId.value)))
const thumbStyle = computed<Record<string, string>>(() => {
  const count = Math.max(1, campusSummaries.value.length)
  return {
    width: `calc((100% - 8px) / ${count})`,
    transform: `translateX(calc(${activeCampusIndex.value} * 100%))`
  }
})
const buttonText = computed(() => {
  if (selecting.value) return '正在获取诊室…'
  if (tickets.createUncertain) return '请先确认预约状态'
  if (selectionError.value) return '获取诊室失败'
  if (!day.value) return '请选择日期'
  if (!selectedCampus.value) return '请选择校区'
  if (!selectedCampus.value.services.length) return '该校区当天无服务'
  if (!selectedCampus.value.remaining) return '该校区已约满'
  if (roomId.value === null) return '请选择诊室'
  if (!selectedRoom.value?.remaining) return '该诊室已约满'
  if (!tickets.workingLoaded || tickets.workingLoading) return '正在获取预约状态…'
  if (tickets.hasWorking) return '已有未完成预约'
  return '下一步'
})
const buttonDisabled = computed(() =>
  tickets.createUncertain ||
  selecting.value ||
  !!selectionError.value ||
  catalog.loading ||
  !!catalog.error ||
  !day.value ||
  !selectedCampus.value ||
  !selectedCampus.value.remaining ||
  roomId.value === null ||
  !selectedRoom.value?.remaining ||
  !tickets.workingLoaded ||
  tickets.workingLoading ||
  tickets.hasWorking
)
function isDisabled(date: string): boolean { return !validDates.value.has(date) }

watch([day, () => campusOptions.value.map((item) => item.campus.id).join(',')], () => {
  if (!campusOptions.value.some((item) => item.campus.id === campusId.value)) {
    campusId.value = campusOptions.value[0]?.campus.id ?? null
  }
}, { immediate: true })
watch([day, campusId], () => {
  selectionVersion++
  selectionError.value = ''
  syncRoomSelection()
})
watch(roomId, () => {
  selectionVersion++
  selectionError.value = ''
})
watch(
  () => selectedCampus.value?.services.map((service) => `${service.room_id}:${service.remaining}`).join('|'),
  syncRoomSelection
)

function syncRoomSelection(): void {
  // Keep the user's choice stable while a booking request is in flight.
  if (selecting.value) return
  const services = selectedCampus.value?.services ?? []
  if (services.some((service) => service.room_id === roomId.value && service.remaining > 0)) return
  roomId.value = services.find((service) => service.remaining > 0)?.room_id ?? null
}

async function next(): Promise<void> {
  if (selecting.value || tickets.createUncertain || !day.value || !selectedCampus.value ||
    roomId.value === null || !selectedRoom.value?.remaining || tickets.hasWorking || !tickets.workingLoaded) return
  selectionError.value = ''
  selecting.value = true
  const version = selectionVersion
  const date = day.value
  const id = campusId.value!
  const room = roomId.value
  try {
    const ban = await tickets.refreshBanStatus(id, true)
    if (version !== selectionVersion || ban?.banned) return
    if (!await catalog.reloadLocations()) throw new Error('无法刷新服务日期')
    if (version !== selectionVersion) return
    const service = catalog.datesWithRoom.find((item) =>
      item.room_id === room &&
      item.dateOnly === date &&
      item.remaining > 0 &&
      item.room?.enabled &&
      item.room.campus_id === id
    )
    if (!service) {
      selectionError.value = '该诊室当前不可预约，请重新选择'
      return
    }
    await router.push({ name: 'record', query: { date, campus: String(id), room: String(room) } })
  } catch {
    if (version === selectionVersion) selectionError.value = '获取诊室失败，请重试'
  } finally { selecting.value = false }
}
onMounted(() => { void catalog.ensure() })
</script>

<style scoped>
.booking-page {
  display: flex;
  flex-direction: column;
}

.booking-section {
  margin-top: 12px;
}

.booking-section__title {
  margin: 0 0 6px;
  padding: 0 15px;
  font-size: 14px;
  font-weight: normal;
  color: #999;
}

.booking-card {
  margin: 0 12px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  overflow: hidden;
}

.booking-card--calendar {
  padding: 2px 12px 8px;
}

.booking-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 18px 15px;
  color: #666;
  text-align: center;
}

.booking-hint {
  margin: 10px 15px;
  color: #999;
  font-size: 14px;
}

.campus-switch {
  position: relative;
  display: flex;
  margin: 0 12px;
  padding: 4px;
  background: #f2f2f2;
  border-radius: 10px;
}

.campus-switch__thumb {
  position: absolute;
  top: 4px;
  bottom: 4px;
  left: 4px;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
  opacity: 1;
  transition: transform 0.25s cubic-bezier(0.35, 0, 0.25, 1), opacity 0.15s ease;
}

.campus-switch__thumb.is-hidden {
  opacity: 0;
}

.campus-switch__item {
  position: relative;
  z-index: 1;
  flex: 1;
  min-width: 0;
  padding: 8px 10px;
  border: 0;
  background: transparent;
  font-family: inherit;
  font-size: 15px;
  color: #666;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 0.2s ease;
}

.campus-switch__item.is-active {
  color: #078640;
  font-weight: 600;
}

.campus-switch__item.is-disabled {
  color: #c8c8cd;
}

.service-card {
  margin: 0 12px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  overflow: hidden;
}

.service-option {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.service-option + .service-option {
  border-top: 1px solid #f0f0f0;
}

.service-option.is-selected {
  background: #eaf8ef;
}

.service-option.is-disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.service-option__input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}

.service-option__input:focus-visible ~ .service-option__radio {
  box-shadow: 0 0 0 3px rgba(7, 134, 64, 0.25);
}

.service-option__radio {
  position: relative;
  flex: none;
  width: 22px;
  height: 22px;
  box-sizing: border-box;
  border: 2px solid #c8c8cd;
  border-radius: 50%;
  background: #fff;
  transition: border-color 0.2s ease;
}

.service-option.is-selected .service-option__radio {
  border-color: #078640;
}

.service-option.is-selected .service-option__radio::after {
  content: '';
  position: absolute;
  inset: 3px;
  border-radius: 50%;
  background: #078640;
}

.booking-footer {
  position: fixed;
  left: 0;
  bottom: 0;
  right: 0;
  z-index: 5;
  margin-top: 15px;
  padding: 10px 15px calc(10px + env(safe-area-inset-bottom, 0px));
  background: rgba(251, 249, 254, 0.96);
  border-top: 1px solid #eee;
  backdrop-filter: blur(6px);
}

.booking-footer {
  margin-bottom: 8px;
  color: #b42318;
  font-size: 13px;
}
</style>
