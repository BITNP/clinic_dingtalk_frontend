<template>
  <VuxPopup :show="visible" position="right" width="100%" @update:show="onShowChange">
    <div
      v-if="visible"
      class="announcement-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ban-dialog-title"
    >
      <div class="announcement-dialog__content">
        <div class="weui-cells vux-no-group-title">
          <div class="weui-cell cell-grey">
            <div class="weui-cell__bd">
              <p><label id="ban-dialog-title" class="vux-label">预约受限提示</label></p>
            </div>
            <div class="weui-cell__ft ban-drawer__status">已被限制预约</div>
          </div>
          <div class="weui-cell cell-grey">
            <div class="weui-cell__bd">
              <p><label class="vux-label">限制范围</label></p>
            </div>
            <div class="weui-cell__ft">{{ scopeLabel }}</div>
          </div>
          <div class="weui-cell cell-grey">
            <div class="weui-cell__bd">
              <p><label class="vux-label">剩余时间</label></p>
            </div>
            <div class="weui-cell__ft">{{ remainingText }}</div>
          </div>
          <div class="weui-cell cell-grey">
            <div class="weui-cell__bd">
              <p><label class="vux-label">到期时间</label></p>
            </div>
            <div class="weui-cell__ft">{{ expireText }}</div>
          </div>
        </div>

        <div class="card-padding ban-drawer__reason">
          <p class="ban-drawer__reason-title">限制原因</p>
          <p class="ban-drawer__reason-text">{{ reasonText }}</p>
        </div>
      </div>
      <div class="announcement-dialog__actions">
        <VuxButton plain type="primary" @click="tickets.dismissBanDialog()">我知道了</VuxButton>
      </div>
    </div>
  </VuxPopup>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import VuxButton from '@/components/ui/VuxButton.vue'
import VuxPopup from '@/components/ui/VuxPopup.vue'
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

function onShowChange(show: boolean): void {
  if (!show) {
    tickets.dismissBanDialog()
  }
}
</script>

<style scoped>
.ban-drawer__status {
  color: #d9534f;
  font-weight: 500;
}

.ban-drawer__reason {
  line-height: 1.7;
  color: #333;
}

.ban-drawer__reason-title {
  margin-bottom: 6px;
  font-size: 14px;
  color: #888;
}

.ban-drawer__reason-text {
  word-break: break-word;
}
</style>
