<template>
  <div class="date-preview">
    <div class="date-preview__body">
      <span class="date-preview__name">{{ date.room?.name || '未知诊室' }}</span>
      <span class="date-preview__meta">
        {{ date.startLabel }} - {{ date.endLabel }} · 剩余 {{ date.remaining }}
        <template v-if="date.room?.address"> · {{ date.room.address }}</template>
      </span>
    </div>
    <span class="date-preview__count" :class="{ 'is-full': !date.remaining }">
      {{ date.count }}/{{ date.capacity }}
    </span>
  </div>
</template>

<script setup lang="ts">
import type { ServiceDateWithRoom } from '@/domain/catalog'

defineProps<{
  date: ServiceDateWithRoom
}>()
</script>

<style scoped>
.date-preview {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.date-preview__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.date-preview__name {
  color: #333;
  font-size: 16px;
}

.date-preview__meta {
  overflow: hidden;
  color: #999;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.date-preview__count {
  flex: none;
  color: #078640;
  font-size: 15px;
  font-variant-numeric: tabular-nums;
}

.date-preview__count.is-full {
  color: #bbb;
}
</style>
