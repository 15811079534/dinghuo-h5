<template>
  <div class="settlement-page">
    <van-nav-bar title="结算清单" />

    <!-- 日期范围选择 -->
    <van-cell-group inset style="margin: 16px;">
      <van-cell title="开始日期" :value="startDate" is-link @click="showStartPicker = true" />
      <van-cell title="结束日期" :value="endDate" is-link @click="showEndPicker = true" />
    </van-cell-group>

    <!-- 结算汇总（按客户维度） -->
    <div class="summary-card">
      <div class="summary-title">结算汇总</div>
      <div class="summary-row">
        <div class="summary-item">
          <div class="item-label">配货金额</div>
          <div class="item-value">¥{{ formatMoney(settlement.totalDistributionAmount) }}</div>
        </div>
        <div class="summary-item">
          <div class="item-label">补货金额</div>
          <div class="item-value">¥{{ formatMoney(settlement.totalReplenishAmount) }}</div>
        </div>
      </div>
      <div class="summary-row">
        <div class="summary-item">
          <div class="item-label">总金额</div>
          <div class="item-value highlight">¥{{ formatMoney(settlement.totalAmount) }}</div>
        </div>
        <div class="summary-item" />
      </div>

      <div class="summary-subtitle">按客户汇总</div>
      <div v-if="customerSummaries.length === 0" class="summary-empty">暂无数据</div>
      <div v-else class="customer-summary-list">
        <div
          v-for="row in customerSummaries"
          :key="row.customerName"
          class="customer-summary-item"
        >
          <div class="customer-name">{{ row.customerName || '未知客户' }}</div>
          <div class="customer-amounts">
            <span>配 ¥{{ formatMoney(row.distributionAmount) }}</span>
            <span>补 ¥{{ formatMoney(row.replenishAmount) }}</span>
            <span class="total">总 ¥{{ formatMoney(row.totalAmount) }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 开始日期选择器 -->
    <van-popup v-model:show="showStartPicker" position="bottom">
      <van-date-picker
        v-model="startDateValue"
        title="选择开始日期"
        @confirm="onStartConfirm"
        @cancel="showStartPicker = false"
      />
    </van-popup>

    <!-- 结束日期选择器 -->
    <van-popup v-model:show="showEndPicker" position="bottom">
      <van-date-picker
        v-model="endDateValue"
        title="选择结束日期"
        @confirm="onEndConfirm"
        @cancel="showEndPicker = false"
      />
    </van-popup>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { getSettlementSummary } from '@/api/supplier'

const showStartPicker = ref(false)
const showEndPicker = ref(false)
const loading = ref(false)
const settlement = ref({})
const customerSummaries = computed(() => settlement.value.customers || [])

// 默认本月
const today = new Date()
const firstDay = new Date(today.getFullYear(), today.getMonth(), 1)

const startDateValue = ref([
  firstDay.getFullYear().toString(),
  (firstDay.getMonth() + 1).toString().padStart(2, '0'),
  firstDay.getDate().toString().padStart(2, '0')
])

const endDateValue = ref([
  today.getFullYear().toString(),
  (today.getMonth() + 1).toString().padStart(2, '0'),
  today.getDate().toString().padStart(2, '0')
])

const startDate = computed(() => startDateValue.value.join('-'))
const endDate = computed(() => endDateValue.value.join('-'))

const formatMoney = (value) => {
  const num = Number(value)
  if (!Number.isFinite(num)) return '0.00'
  return num.toFixed(2)
}

const fetchData = async () => {
  loading.value = true
  try {
    const res = await getSettlementSummary({ startDate: startDate.value, endDate: endDate.value })
    settlement.value = res.data || {}
  } catch (error) {
    console.error('获取数据失败:', error)
  } finally {
    loading.value = false
  }
}

const onStartConfirm = ({ selectedValues }) => {
  startDateValue.value = selectedValues
  showStartPicker.value = false
  fetchData()
}

const onEndConfirm = ({ selectedValues }) => {
  endDateValue.value = selectedValues
  showEndPicker.value = false
  fetchData()
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped>
.settlement-page {
  background: #f7f8fa;
  min-height: 100vh;
}

.summary-card {
  margin: 0 16px 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 8px;
  padding: 16px;
  color: #fff;
}

.summary-title {
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 16px;
}

.summary-row {
  display: flex;
  margin-bottom: 12px;
}

.summary-row:last-child {
  margin-bottom: 0;
}

.summary-item {
  flex: 1;
}

.summary-item .item-label {
  font-size: 12px;
  opacity: 0.8;
  margin-bottom: 4px;
}

.summary-item .item-value {
  font-size: 18px;
  font-weight: bold;
}

.summary-item .item-value.highlight {
  color: #ffd700;
}

.summary-subtitle {
  margin-top: 16px;
  font-size: 13px;
  font-weight: 600;
  opacity: 0.9;
}

.summary-empty {
  margin-top: 10px;
  font-size: 12px;
  opacity: 0.85;
}

.customer-summary-list {
  margin-top: 10px;
  background: rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  overflow: hidden;
}

.customer-summary-item {
  padding: 10px 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.18);
}

.customer-summary-item:last-child {
  border-bottom: none;
}

.customer-name {
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 6px;
}

.customer-amounts {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  font-size: 12px;
  opacity: 0.95;
}

.customer-amounts .total {
  color: #ffd700;
  font-weight: 700;
}
</style>
