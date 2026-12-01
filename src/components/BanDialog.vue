<template>
  <Teleport to="body">
    <Transition name="vux-fade">
      <div
        v-if="visible"
        class="vux-popup-mask vux-popup-show"
        :style="{ zIndex: 600 }"
        @click="tickets.dismissBanDialog()"
      />
    </Transition>
    <Transition name="vux-dialog">
      <div v-if="visible" class="ban-dialog" role="dialog" aria-modal="true" aria-labelledby="ban-dialog-title">
        <div class="ban-dialog__hd">
          <strong id="ban-dialog-title" class="ban-dialog__title">预约受限提示</strong>
        </div>
        <div class="ban-dialog__bd">
          <p class="ban-dialog__lead">您当前已被限制预约，暂时无法提交新预约。</p>
          <div class="ban-dialog__details">
            <div class="ban-dialog__row">
              <span class="ban-dialog__label">限制范围</span>
              <span class="ban-dialog__value">{{ scopeLabel }}</span>
            </div>
            <div class="ban-dialog__row">
              <span class="ban-dialog__label">限制原因</span>
              <span class="ban-dialog__value">{{ reasonText }}</span>
            </div>
            <div class="ban-dialog__row">
              <span class="ban-dialog__label">剩余时间</span>
              <span class="ban-dialog__value">{{ remainingText }}</span>
            </div>
            <div class="ban-dialog__row">
              <span class="ban-dialog__label">到期时间</span>
              <span class="ban-dialog__value">{{ expireText }}</span>
            </div>
          </div>
        </div>
        <div class="ban-dialog__ft">
          <VuxButton type="primary" @click="tickets.dismissBanDialog()">我知道了</VuxButton>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import VuxButton from '@/components/ui/VuxButton.vue'
import { formatDateTime, formatRemainingDuration } from '@/domain/format'
import { useCatalogStore } from '@/stores/catalog'
import { useTicketsStore } from '@/stores/tickets'

const tickets = useTicketsStore()
const catalog = useCatalogStore()

const ban = computed(() => tickets.banStatus)
const visible = computed(() => tickets.banDialogOpen && Boolean(ban.value?.banned))

const scopeLabel = computed(() => {
  if (!ban.value) return ''
  if (ban.value.scope === 'global' || ban.value.campus_id === null) return '全部校区'
  const campus = catalog.campuses.find((item) => item.id === ban.value?.campus_id)
  return campus ? campus.name : `校区 #${ban.value.campus_id}`
})

const reasonText = computed(() => ban.value?.reason.trim() || '违反预约规定')
const remainingText = computed(() => formatRemainingDuration(ban.value?.remaining_seconds ?? 0))
const expireText = computed(() => formatDateTime(ban.value?.expirate_at) || '未知')
</script>

<style scoped>
.ban-dialog {
  position: fixed;
  z-index: 601;
  width: 86%;
  max-width: 340px;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background-color: #fff;
  border-radius: 6px;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.16);
}

.ban-dialog__hd {
  padding: 18px 18px 8px;
  text-align: center;
}

.ban-dialog__title {
  font-weight: 600;
  font-size: 18px;
  color: #111;
}

.ban-dialog__bd {
  padding: 0 18px 16px;
  font-size: 14px;
  line-height: 1.6;
  color: #555;
}

.ban-dialog__lead {
  margin-bottom: 12px;
  text-align: center;
  color: #d9534f;
}

.ban-dialog__details {
  background-color: #f7f7f7;
  border-radius: 4px;
  padding: 10px 12px;
}

.ban-dialog__row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 3px 0;
}

.ban-dialog__label {
  color: #888;
  flex-shrink: 0;
}

.ban-dialog__value {
  color: #222;
  text-align: right;
  word-break: break-word;
}

.ban-dialog__ft {
  padding: 0 18px 16px;
}
</style>
