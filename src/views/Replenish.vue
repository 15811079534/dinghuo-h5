<template>
  <div class="replenish-page">
    <van-nav-bar title="补货记录" />

    <!-- 日期范围选择 -->
    <van-cell-group inset style="margin: 16px;">
      <van-cell title="开始日期" :value="startDate" is-link @click="showStartPicker = true" />
      <van-cell title="结束日期" :value="endDate" is-link @click="showEndPicker = true" />
    </van-cell-group>

    <!-- 列表 -->
    <div class="record-list">
      <van-pull-refresh v-model="refreshing" @refresh="onRefresh">
        <van-list
          v-model:loading="loading"
          :finished="finished"
          finished-text="没有更多了"
          @load="onLoad"
        >
          <van-cell-group inset v-if="items.length > 0">
            <div
              v-for="item in items"
              :key="item.itemId"
              class="record-item"
            >
              <div class="item-header">
                <span class="product-name">{{ item.productName }}</span>
                <span class="order-date">{{ formatDate(item.createTime) }}</span>
              </div>
              <div class="item-detail">
                <span>规格: {{ item.specification || '无' }}</span>
                <span>客户: {{ item.customerName || '未知' }}</span>
              </div>
              <div class="item-quantity">
                <div class="quantity-item">
                  <span class="label">订购数量</span>
                  <span class="value order-quantity">{{ item.quantity }}</span>
                </div>
                <div class="quantity-item">
                  <span class="label">回填数量</span>
                  <div v-if="item.editing" class="edit-input">
                    <van-field
                      v-model="item.editValue"
                      type="number"
                      placeholder="请输入回填数量"
                      :rules="[{ validator: (val) => validateQuantity(val, item.quantity), message: `不能超过${item.quantity}` }]"
                    />
                  </div>
                  <span v-else class="value highlight">{{ item.actualQuantity || '-' }}</span>
                </div>
                <div class="quantity-item">
                  <span class="label">差异</span>
                  <span
                    class="value"
                    :class="{ 'negative': getDiff(item) < 0, 'positive': getDiff(item) > 0 }"
                  >
                    {{ getDiff(item) !== null ? getDiff(item) : '-' }}
                  </span>
                </div>
              </div>
              <div class="item-actions">
                <van-button
                  v-if="!item.editing"
                  type="primary"
                  size="small"
                  @click="startEdit(item)"
                >
                  编辑
                </van-button>
                <template v-else>
                  <van-button
                    type="primary"
                    size="small"
                    @click="saveEdit(item)"
                    :loading="item.saving"
                  >
                    保存
                  </van-button>
                  <van-button
                    size="small"
                    @click="cancelEdit(item)"
                    style="margin-left: 8px;"
                  >
                    取消
                  </van-button>
                </template>
              </div>
            </div>
          </van-cell-group>
          <van-empty v-else-if="!loading" description="暂无记录" />
        </van-list>
      </van-pull-refresh>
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
import { getHistoryItems } from '@/api/supplier'
import { fillReplenishQuantity } from '@/api/supplier'
import { showToast, showConfirmDialog } from 'vant'

const showStartPicker = ref(false)
const showEndPicker = ref(false)
const loading = ref(false)
const refreshing = ref(false)
const finished = ref(false)
const items = ref([])
const page = ref(1)
const pageSize = 20

// 默认最近7天
const today = new Date()
const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)

const startDateValue = ref([
  weekAgo.getFullYear().toString(),
  (weekAgo.getMonth() + 1).toString().padStart(2, '0'),
  weekAgo.getDate().toString().padStart(2, '0')
])

const endDateValue = ref([
  today.getFullYear().toString(),
  (today.getMonth() + 1).toString().padStart(2, '0'),
  today.getDate().toString().padStart(2, '0')
])

const startDate = computed(() => startDateValue.value.join('-'))
const endDate = computed(() => endDateValue.value.join('-'))

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  return dateStr.substring(0, 10)
}

const getDiff = (item) => {
  if (item.actualQuantity === null || item.actualQuantity === undefined) {
    return null
  }
  return item.actualQuantity - item.quantity
}

const validateQuantity = (val, maxQuantity) => {
  if (!val || val === '') return false
  const num = parseFloat(val)
  if (isNaN(num) || num < 0) return false
  if (num > maxQuantity) return false
  return true
}

const startEdit = (item) => {
  item.editing = true
  item.editValue = item.actualQuantity || ''
  item.saving = false
}

const cancelEdit = (item) => {
  item.editing = false
  item.editValue = ''
}

const saveEdit = async (item) => {
  if (!item.editValue || item.editValue === '') {
    showToast('请输入回填数量')
    return
  }

  const actualQuantity = parseFloat(item.editValue)
  if (isNaN(actualQuantity) || actualQuantity < 0) {
    showToast('请输入有效的数量')
    return
  }

  if (actualQuantity > item.quantity) {
    showToast(`回填数量不能超过下单数量(${item.quantity})`)
    return
  }

  item.saving = true
  try {
    await fillReplenishQuantity({
      itemId: item.itemId,
      actualQuantity: actualQuantity
    })
    showToast('保存成功')
    item.actualQuantity = actualQuantity
    item.editing = false
  } catch (error) {
    showToast(error.message || '保存失败')
  } finally {
    item.saving = false
  }
}

const fetchData = async (reset = false) => {
  if (reset) {
    page.value = 1
    items.value = []
    finished.value = false
  }

  loading.value = true
  try {
    const res = await getHistoryItems({
      startDate: startDate.value,
      endDate: endDate.value,
      current: page.value,
      size: pageSize
    })
    const newItems = res.data?.records || []
    // 为每个item添加编辑状态
    newItems.forEach(item => {
      item.editing = false
      item.editValue = ''
      item.saving = false
    })
    if (reset) {
      items.value = newItems
    } else {
      items.value.push(...newItems)
    }
    if (newItems.length < pageSize) {
      finished.value = true
    }
    page.value++
  } catch (error) {
    console.error('获取数据失败:', error)
    finished.value = true
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

const onLoad = () => {
  fetchData()
}

const onRefresh = () => {
  fetchData(true)
}

const onStartConfirm = ({ selectedValues }) => {
  startDateValue.value = selectedValues
  showStartPicker.value = false
  fetchData(true)
}

const onEndConfirm = ({ selectedValues }) => {
  endDateValue.value = selectedValues
  showEndPicker.value = false
  fetchData(true)
}

onMounted(() => {
  // 初始加载由van-list触发
})
</script>

<style scoped>
.replenish-page {
  background: #f7f8fa;
  min-height: 100vh;
}

.record-list {
  padding-bottom: 60px;
}

.record-item {
  padding: 12px 16px;
  border-bottom: 1px solid #ebedf0;
}

.record-item:last-child {
  border-bottom: none;
}

.item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.product-name {
  font-size: 16px;
  font-weight: 500;
  color: #323233;
}

.order-date {
  font-size: 12px;
  color: #969799;
}

.item-detail {
  font-size: 12px;
  color: #969799;
  margin-bottom: 12px;
}

.item-detail span {
  margin-right: 16px;
}

.item-quantity {
  display: flex;
  background: #f7f8fa;
  border-radius: 4px;
  padding: 8px;
  margin-bottom: 12px;
}

.quantity-item {
  flex: 1;
  text-align: center;
}

.quantity-item .label {
  display: block;
  font-size: 12px;
  color: #969799;
  margin-bottom: 4px;
}

.quantity-item .value {
  font-size: 16px;
  font-weight: 500;
  color: #323233;
}

.quantity-item .value.order-quantity {
  background: #ffd700;
  color: #ff8800;
  padding: 4px 8px;
  border-radius: 4px;
  font-weight: 600;
  display: inline-block;
}

.quantity-item .value.highlight {
  color: #1989fa;
}

.quantity-item .value.negative {
  color: #ee0a24;
}

.quantity-item .value.positive {
  color: #07c160;
}

.edit-input {
  width: 100%;
  padding: 0 4px;
}

.edit-input :deep(.van-field) {
  padding: 4px 8px;
  background: #fff;
  border-radius: 4px;
  border: 1px solid #1989fa;
}

.edit-input :deep(.van-field__control) {
  text-align: center;
  font-size: 14px;
}

.item-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
}

.item-actions .van-button {
  min-width: 60px;
}
</style>
