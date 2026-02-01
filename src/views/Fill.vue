<template>
  <div class="fill-page">
    <van-nav-bar title="供应商回填" />

    <!-- 日期选择 -->
    <van-cell-group inset style="margin: 16px;">
      <van-cell title="选择日期" :value="selectedDate" is-link @click="showDatePicker = true" />
    </van-cell-group>

    <!-- 提示信息 -->
    <van-notice-bar
      left-icon="info-o"
      text="按产品分组，成本单价跟着菜品走，每个客户可单独回填数量"
    />

    <!-- 产品分组列表 -->
    <div class="item-list">
      <van-cell-group inset v-if="loading">
        <van-cell title="加载中..." />
      </van-cell-group>
      <van-cell-group inset v-else-if="groupedProducts.length === 0">
        <van-cell title="暂无可回填的商品" />
      </van-cell-group>
      <div v-else class="product-groups">
        <div
          v-for="product in groupedProducts"
          :key="product.productKey"
          class="product-group"
        >
          <!-- 产品标题 -->
          <van-cell-group inset>
            <div class="product-header">
              <div class="product-title">
                <span class="product-name">{{ product.productName }}</span>
                <van-tag type="primary" size="small">
                  {{ product.customers.length }}个客户
                </van-tag>
              </div>
              <div class="product-spec" v-if="product.specification">
                规格: {{ product.specification }}
              </div>
              <!-- 成本单价输入（跟着菜品走） -->
              <div class="product-cost-input">
                <span class="cost-label">成本单价:</span>
                <van-field
                  v-model="product.costPriceInput"
                  type="number"
                  placeholder="输入成本单价"
                  @blur="handleProductCostChange(product)"
                >
                  <template #button>
                    <span class="cost-unit">元</span>
                    <!-- 快速选择建议价格按钮 -->
                    <van-button
                      v-if="product.suggestedCostPrice"
                      size="mini"
                      type="primary"
                      plain
                      @click="useSuggestedPrice(product)"
                      style="margin-left: 4px;"
                    >
                      用{{ product.suggestedCostPrice }}元
                    </van-button>
                  </template>
                </van-field>
              </div>
            </div>

            <!-- 车位/配送信息 -->
            <div class="delivery-info" v-if="product.parkingInfo && product.parkingInfo.length > 0">
              <div class="delivery-header">
                <van-icon name="location-o" />
                <span>配送信息</span>
              </div>
              <div class="parking-list">
                <div v-for="(parking, idx) in product.parkingInfo" :key="idx" class="parking-item">
                  <div class="parking-main">
                    <van-tag type="warning" size="small">{{ parking.spotNo }}</van-tag>
                    <span class="driver-name" v-if="parking.driverName">{{ parking.driverName }}</span>
                    <a v-if="parking.driverPhone" :href="'tel:' + parking.driverPhone" class="phone-link">
                      <van-icon name="phone-o" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <!-- 客户列表（每行2个） -->
            <div class="customers-container">
              <div
                v-for="(row, rowIndex) in product.customerRows"
                :key="rowIndex"
                class="customer-row"
              >
                <div
                  v-for="customer in row"
                  :key="customer.itemId"
                  class="customer-item"
                >
                  <!-- 客户信息 -->
                  <div class="customer-header">
                    <span class="customer-name">{{ customer.customerName }}</span>
                    <a v-if="customer.customerPhone" :href="'tel:' + customer.customerPhone" class="phone-link">
                      <van-icon name="phone-o" />
                    </a>
                    <van-tag
                      :type="customer.orderStatus === 2 ? 'default' : 'success'"
                      size="mini"
                    >
                      {{ customer.orderStatus === 2 ? '已关闭' : '可回填' }}
                    </van-tag>
                  </div>

                  <!-- 订购数量 -->
                  <div class="customer-info">
                    <span class="info-label">订购:</span>
                    <span class="info-value">{{ customer.quantity }} {{ customer.unit || '' }}</span>
                  </div>

                  <!-- 回填数量输入 -->
                  <div class="input-row">
                    <span class="input-label">回填:</span>
                    <van-field
                      v-model="customer.actualQuantityInput"
                      type="number"
                      placeholder="回填数量"
                      :disabled="customer.orderStatus === 2"
                      @blur="handleFill(customer)"
                    >
                      <template #button>
                        <span class="unit-text">{{ customer.unit || '' }}</span>
                      </template>
                    </van-field>
                  </div>
                </div>
              </div>
            </div>
          </van-cell-group>
        </div>
      </div>
    </div>

    <!-- 日期选择器 -->
    <van-popup v-model:show="showDatePicker" position="bottom">
      <van-date-picker
        v-model="currentDate"
        title="选择日期"
        @confirm="onDateConfirm"
        @cancel="showDatePicker = false"
      />
    </van-popup>

    <!-- 自定义提示框 -->
    <div v-if="tipVisible" class="custom-tip" :class="tipType">
      {{ tipMessage }}
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { showToast, showLoadingToast, closeToast } from 'vant'
import { getOrderItems, fillQuantity } from '@/api/supplier'

const showDatePicker = ref(false)
const loading = ref(false)
const items = ref([])

// 使用 ref 存储分组后的产品数据（可修改）
const groupedProducts = ref([])

// 自定义提示框
const tipVisible = ref(false)
const tipMessage = ref('')
const tipType = ref('success') // success 或 error

const showTip = (message, type = 'success') => {
  tipMessage.value = message
  tipType.value = type
  tipVisible.value = true
  setTimeout(() => {
    tipVisible.value = false
  }, 2000)
}

// 初始化为今天
const today = new Date()
const currentDate = ref([
  today.getFullYear().toString(),
  (today.getMonth() + 1).toString().padStart(2, '0'),
  today.getDate().toString().padStart(2, '0')
])

const selectedDate = computed(() => {
  return currentDate.value.join('-')
})

// 根据 items 构建分组数据
const buildGroupedProducts = () => {
  const productMap = new Map()

  items.value.forEach(item => {
    // 使用产品编码+名称作为分组key
    const key = `${item.productCode}_${item.productName}`

    if (!productMap.has(key)) {
      productMap.set(key, {
        productKey: key,
        productCode: item.productCode,
        productName: item.productName,
        specification: item.specification,
        unit: item.unit,
        parkingInfo: item.parkingInfo || [],
        costPriceInput: item.costPrice ? String(item.costPrice) : '',
        suggestedCostPrice: item.suggestedCostPrice || null,  // 建议成本价（从菜品库获取）
        customers: []
      })
    }

    // 添加客户信息
    const product = productMap.get(key)

    product.customers.push({
      itemId: item.itemId,
      customerName: item.customerName,
      customerPhone: item.customerPhone,
      quantity: item.quantity,
      unit: item.unit,
      orderStatus: item.orderStatus,
      actualQuantityInput: item.actualQuantity ? String(item.actualQuantity) : (item.quantity ? String(item.quantity) : '')
    })
  })

  // 转换为数组并为每个产品创建customerRows（每行2个客户）
  groupedProducts.value = Array.from(productMap.values()).map(product => {
    const customerRows = []
    for (let i = 0; i < product.customers.length; i += 2) {
      customerRows.push(product.customers.slice(i, i + 2))
    }
    return {
      ...product,
      customerRows
    }
  })
}

const fetchData = async () => {
  loading.value = true
  try {
    const dateStr = selectedDate.value
    const res = await getOrderItems({ startDate: dateStr, endDate: dateStr })
    items.value = (res.data || []).map(item => ({
      ...item,
      costPrice: item.costPrice || '',
      actualQuantity: item.actualQuantity || item.quantity || ''
    }))
    // 构建分组数据
    buildGroupedProducts()
  } catch (error) {
    console.error('获取数据失败:', error)
  } finally {
    loading.value = false
  }
}

// 处理产品成本单价变化（批量更新该产品的所有客户）
const handleProductCostChange = async (product) => {
  const costPriceStr = product.costPriceInput
  if (!costPriceStr || costPriceStr === '') {
    return
  }

  const costPrice = parseFloat(costPriceStr)
  if (isNaN(costPrice) || costPrice < 0) {
    showToast('请输入有效的成本价')
    return
  }
  // 批量更新该产品下所有未关闭订单的成本价
  const activeCustomers = product.customers.filter(c => c.orderStatus !== 2)
  if (activeCustomers.length === 0) {
    showToast('该产品所有订单已关闭')
    return
  }

  showLoadingToast({ message: '保存中...', forbidClick: true, duration: 0 })
  try {
    // 批量更新所有客户的成本价
    const promises = activeCustomers.map(customer =>
      fillQuantity({
        itemId: customer.itemId,
        costPrice: costPrice
      }).catch(err => ({ code: 500, message: err.message }))
    )
    const results = await Promise.all(promises)
    console.log('批量更新结果:', results)

    // 统计成功和失败的数量
    const successCount = results.filter(r => r.code === 200).length
    const failedCount = activeCustomers.length - successCount

    closeToast()

    if (failedCount === 0) {
      showTip(`成功更新 ${successCount} 个客户的成本价`, 'success')
    } else {
      showTip(`更新完成：${successCount} 成功，${failedCount} 失败`, 'error')
    }
  } catch (error) {
    console.error('更新成本价失败:', error)
    closeToast()
    showTip(error.message || '更新成本价失败', 'error')
  }
}

// 使用建议价格
const useSuggestedPrice = async (product) => {
  if (!product.suggestedCostPrice) return
  
  // 设置输入框的值
  product.costPriceInput = String(product.suggestedCostPrice)
  
  // 自动触发保存
  await handleProductCostChange(product)
}

const handleFill = async (customer) => {
  if (customer.orderStatus === 2) {
    showToast('该订单已关闭，无法回填')
    return
  }

  // 只需要填写回填数量
  if (!customer.actualQuantityInput || customer.actualQuantityInput === '') {
    return
  }

  const actualQuantity = parseFloat(customer.actualQuantityInput)
  if (isNaN(actualQuantity) || actualQuantity < 0) {
    showToast('请输入有效的回填数量')
    return
  }

  const params = {
    itemId: customer.itemId,
    actualQuantity: actualQuantity
  }

  showLoadingToast({ message: '保存中...', forbidClick: true, duration: 0 })
  try {
    const result = await fillQuantity(params)
    console.log('回填接口返回:', result)
    closeToast()
    showTip('回填成功', 'success')
  } catch (error) {
    console.error('回填失败:', error)
    closeToast()
    showTip(error.message || '回填失败', 'error')
  }
}

const onDateConfirm = ({ selectedValues }) => {
  currentDate.value = selectedValues
  showDatePicker.value = false
  fetchData()
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped>
.fill-page {
  background: #f7f8fa;
  min-height: 100vh;
  padding-bottom: 60px;
}

/* 自定义提示框 */
.custom-tip {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 14px;
  color: white;
  z-index: 9999;
  animation: fadeIn 0.3s ease;
}

.custom-tip.success {
  background: rgba(7, 193, 96, 0.9);
}

.custom-tip.error {
  background: rgba(238, 10, 36, 0.9);
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.8);
  }
  to {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
}

.item-list {
  padding: 0 0 20px 0;
}

.product-groups {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.product-group {
  margin-bottom: 0;
}

/* 产品头部 */
.product-header {
  padding: 12px 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-radius: 8px 8px 0 0;
}

.product-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.product-name {
  font-size: 16px;
  font-weight: 600;
}

.product-spec {
  font-size: 12px;
  opacity: 0.9;
  margin-bottom: 8px;
}

/* 产品成本单价输入 */
.product-cost-input {
  display: flex;
  align-items: center;
  margin-top: 8px;
}

.cost-label {
  font-size: 13px;
  color: white;
  font-weight: 500;
  margin-right: 8px;
  white-space: nowrap;
}

.product-cost-input :deep(.van-field) {
  flex: 1;
  padding: 0;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.3);
}

.product-cost-input :deep(.van-field__control) {
  padding: 6px 8px;
  font-size: 14px;
  text-align: right;
  font-weight: 500;
}

.product-cost-input :deep(.van-field__button) {
  padding-left: 4px;
}

.cost-unit {
  font-size: 12px;
  color: #646566;
  padding-right: 4px;
  font-weight: 500;
}

/* 配送信息 */
.delivery-info {
  background: #fffbe8;
  border-radius: 0;
  padding: 10px 16px;
  margin: 0;
  border-bottom: 1px solid #ebedf0;
}

.delivery-header {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #ed6a0c;
  margin-bottom: 6px;
}

.parking-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.parking-item {
  display: flex;
  align-items: center;
}

.parking-main {
  display: flex;
  align-items: center;
  gap: 6px;
}

.driver-name {
  font-size: 12px;
  color: #646566;
}

/* 客户容器 */
.customers-container {
  padding: 8px 8px 12px 8px;
}

.customer-row {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

.customer-row:last-child {
  margin-bottom: 0;
}

/* 客户卡片 */
.customer-item {
  flex: 1;
  background: #f7f8fa;
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  padding: 10px;
  min-width: 0;
}

.customer-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid #e8e8e8;
}

.customer-name {
  font-size: 14px;
  font-weight: 500;
  color: #323233;
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.customer-info {
  display: flex;
  align-items: center;
  font-size: 12px;
  margin-bottom: 8px;
  color: #646566;
}

.info-label {
  font-weight: 500;
  margin-right: 4px;
}

.info-value {
  color: #1989fa;
  font-weight: 500;
}

/* 输入行 */
.input-row {
  display: flex;
  align-items: center;
  margin-bottom: 6px;
}

.input-row:last-child {
  margin-bottom: 0;
}

.input-label {
  width: 40px;
  font-size: 12px;
  color: #646566;
  font-weight: 500;
}

.input-row :deep(.van-field) {
  flex: 1;
  padding: 0;
  background: white;
  border-radius: 4px;
  border: 1px solid #dcdee0;
}

.input-row :deep(.van-field__control) {
  padding: 6px 8px;
  font-size: 13px;
  text-align: right;
}

.input-row :deep(.van-field__button) {
  padding-left: 4px;
}

.unit-text {
  font-size: 12px;
  color: #969799;
  padding-right: 4px;
}

.phone-link {
  color: #1989fa;
  display: flex;
  align-items: center;
  padding: 2px;
  text-decoration: none;
}

/* 响应式调整 */
@media (max-width: 360px) {
  .customer-item {
    padding: 8px;
  }

  .customer-name {
    font-size: 13px;
  }

  .input-label {
    width: 36px;
    font-size: 11px;
  }
}
</style>
