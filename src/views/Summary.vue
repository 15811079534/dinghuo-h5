<template>
  <div class="summary-page">
    <van-nav-bar title="配货汇总" fixed placeholder>
      <template #right>
        <van-button type="success" size="small" @click="handleExport" :loading="exporting">导出</van-button>
      </template>
    </van-nav-bar>

    <!-- 日期范围选择 -->
    <van-cell-group inset style="margin: 16px;">
      <van-cell title="开始日期" :value="startDate" is-link @click="showStartPicker = true" />
      <van-cell title="结束日期" :value="endDate" is-link @click="showEndPicker = true" />
      <van-cell center>
        <template #value>
          <van-button type="primary" size="small" block @click="fetchData" :loading="loading">查询</van-button>
        </template>
      </van-cell>
    </van-cell-group>

    <!-- 统计卡片 -->
    <div class="stats-row">
      <div class="stat-item">
        <div class="stat-value">{{ items.length }}</div>
        <div class="stat-label">配货项数</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">{{ totalQuantity }}</div>
        <div class="stat-label">总数量</div>
      </div>
    </div>

    <!-- 表格 -->
    <div class="table-container">
      <van-loading v-if="loading" class="loading-center" vertical>加载中...</van-loading>
      <van-empty v-else-if="items.length === 0" description="暂无配货数据" />
      <div v-else class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>车位</th>
              <th>司机名称</th>
              <th>司机电话</th>
              <th>单位</th>
              <th>单位电话</th>
              <th>产品名称</th>
              <th>规格</th>
              <th>单位</th>
              <th>数量</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            <template v-for="(group, groupIndex) in groupedItems" :key="groupIndex">
              <tr v-for="(item, itemIndex) in group.items" :key="`${groupIndex}-${itemIndex}`">
                <!-- 车位、司机、单位信息只在第一行显示，使用 rowspan 合并 -->
                <td v-if="itemIndex === 0" :rowspan="group.items.length" class="merged-cell">
                  {{ item.spotNo || '-' }}
                </td>
                <td v-if="itemIndex === 0" :rowspan="group.items.length" class="merged-cell">
                  {{ item.driverName || '-' }}
                </td>
                <td v-if="itemIndex === 0" :rowspan="group.items.length" class="merged-cell">
                  {{ item.driverPhone || '-' }}
                </td>
                <td v-if="itemIndex === 0" :rowspan="group.items.length" class="merged-cell">
                  {{ item.customerName || '-' }}
                </td>
                <td v-if="itemIndex === 0" :rowspan="group.items.length" class="merged-cell">
                  {{ item.customerPhone || '-' }}
                </td>

                <!-- 产品信息每行都显示 -->
                <td class="product-name">{{ item.productName }}</td>
                <td class="center">{{ item.specification || '-' }}</td>
                <td class="center">{{ item.unit || '-' }}</td>
                <td class="quantity">{{ item.quantity }}</td>
                <td class="remark">{{ item.remark || '-' }}</td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 开始日期选择器 -->
    <van-popup v-model:show="showStartPicker" position="bottom">
      <van-date-picker
        v-model="startDateArr"
        title="选择开始日期"
        @confirm="onStartConfirm"
        @cancel="showStartPicker = false"
      />
    </van-popup>

    <!-- 结束日期选择器 -->
    <van-popup v-model:show="showEndPicker" position="bottom">
      <van-date-picker
        v-model="endDateArr"
        title="选择结束日期"
        @confirm="onEndConfirm"
        @cancel="showEndPicker = false"
      />
    </van-popup>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { showToast, showLoadingToast, closeToast } from 'vant'
import { getDistributionSummary, exportDistributionSummary } from '@/api/supplier'

const loading = ref(false)
const exporting = ref(false)
const items = ref([])
const showStartPicker = ref(false)
const showEndPicker = ref(false)

// 初始化为今天
const today = new Date()
const formatDateArr = (date) => [
  date.getFullYear().toString(),
  (date.getMonth() + 1).toString().padStart(2, '0'),
  date.getDate().toString().padStart(2, '0')
]

const startDateArr = ref(formatDateArr(today))
const endDateArr = ref(formatDateArr(today))

const startDate = computed(() => startDateArr.value.join('-'))
const endDate = computed(() => endDateArr.value.join('-'))

const totalQuantity = computed(() => {
  return items.value.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
})

// 按车位分组数据
const groupedItems = computed(() => {
  const groups = []
  const groupMap = new Map()

  items.value.forEach(item => {
    // 使用车位号 + 司机 + 客户作为分组键
    const key = `${item.spotNo || ''}-${item.driverName || ''}-${item.customerName || ''}`

    if (!groupMap.has(key)) {
      const newGroup = {
        key,
        spotNo: item.spotNo,
        driverName: item.driverName,
        customerName: item.customerName,
        items: []
      }
      groupMap.set(key, newGroup)
      groups.push(newGroup)
    }

    groupMap.get(key).items.push(item)
  })

  return groups
})

const fetchData = async () => {
  loading.value = true
  try {
    const res = await getDistributionSummary({
      startDate: startDate.value,
      endDate: endDate.value
    })
    items.value = res.data || []
  } catch (error) {
    console.error('获取数据失败:', error)
    showToast('获取数据失败')
  } finally {
    loading.value = false
  }
}

const handleExport = async () => {
  if (items.value.length === 0) {
    showToast('暂无数据可导出')
    return
  }

  exporting.value = true
  showLoadingToast({ message: '导出中...', forbidClick: true })

  try {
    const response = await exportDistributionSummary({
      startDate: startDate.value,
      endDate: endDate.value
    })

    // 检查是否为错误响应
    if (response instanceof Blob && response.type === 'application/json') {
      const text = await response.text()
      const json = JSON.parse(text)
      throw new Error(json.message || '导出失败')
    }

    // 创建下载链接
    const url = window.URL.createObjectURL(response)
    const link = document.createElement('a')
    link.href = url
    link.download = `配货汇总_${startDate.value}_${endDate.value}.xlsx`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)

    showToast('导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    showToast(error.message || '导出失败')
  } finally {
    exporting.value = false
    closeToast()
  }
}

const onStartConfirm = ({ selectedValues }) => {
  startDateArr.value = selectedValues
  showStartPicker.value = false
}

const onEndConfirm = ({ selectedValues }) => {
  endDateArr.value = selectedValues
  showEndPicker.value = false
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped>
.summary-page {
  background: #f7f8fa;
  min-height: 100vh;
  padding-bottom: 20px;
}

.stats-row {
  display: flex;
  gap: 12px;
  padding: 0 16px;
  margin-bottom: 16px;
}

.stat-item {
  flex: 1;
  background: #fff;
  border-radius: 8px;
  padding: 16px;
  text-align: center;
}

.stat-value {
  font-size: 20px;
  font-weight: bold;
  color: #1989fa;
}

.stat-label {
  font-size: 12px;
  color: #969799;
  margin-top: 4px;
}

.table-container {
  margin: 0 16px;
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
  min-height: 300px;
}

.loading-center {
  padding: 100px 0;
}

.table-scroll {
  overflow-x: auto;
  overflow-y: visible;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
}

.table-scroll::-webkit-scrollbar {
  width: 0;
  height: 0;
}

.data-table {
  width: 100%;
  min-width: 900px;
  border-collapse: collapse;
  font-size: 12px;
  background: #fff;
  border: 1px solid #dcdfe6;
}

.data-table thead {
  background: #f5f7fa;
  position: sticky;
  top: 0;
  z-index: 10;
}

.data-table th {
  padding: 12px 8px;
  text-align: center;
  font-weight: 600;
  color: #323233;
  border: 1px solid #dcdfe6;
  white-space: nowrap;
  background: #f5f7fa;
}

.data-table tbody tr {
  border-bottom: 1px solid #ebedf0;
}

.data-table tbody tr:hover {
  background: #fafafa;
}

.data-table td {
  padding: 10px 8px;
  color: #606266;
  vertical-align: middle;
  border: 1px solid #ebedf0;
  white-space: nowrap;
}

/* 合并的单元格样式 */
.data-table td.merged-cell {
  background: #fafbfc;
  font-weight: 500;
  text-align: center;
  color: #303133;
  border-right: 2px solid #dcdfe6;
}

/* 产品名称列 - 左对齐，可换行 */
.data-table td.product-name {
  color: #303133;
  font-weight: 500;
  max-width: 200px;
  white-space: normal;
  word-break: break-all;
  text-align: left;
}

/* 居中对齐 */
.data-table td.center {
  text-align: center;
}

/* 数量列 - 右对齐，红色 */
.data-table td.quantity {
  color: #f56c6c;
  font-weight: 600;
  text-align: right;
  font-size: 13px;
}

/* 备注列 - 左对齐，可换行 */
.data-table td.remark {
  max-width: 150px;
  white-space: normal;
  word-break: break-all;
  color: #909399;
  font-size: 11px;
  text-align: left;
}

/* 移动端优化 */
@media (max-width: 768px) {
  .table-container {
    margin: 0 8px;
  }

  .data-table {
    min-width: 0;
    table-layout: fixed;
    font-size: 10px;
  }

  .data-table th,
  .data-table td {
    padding: 6px 2px;
    font-size: 10px;
    white-space: normal;
    word-break: break-all;
    line-height: 1.2;
  }

  .data-table th {
    padding: 8px 2px;
    font-size: 10px;
  }

  /* 移动端列宽优化 */
  .data-table td.product-name {
    max-width: none;
    font-size: 10px;
  }

  .data-table td.remark {
    max-width: none;
    font-size: 10px;
  }

  .data-table td.quantity {
    font-size: 12px;
    white-space: nowrap;
    word-break: normal;
  }

  /* 统计卡片移动端优化 */
  .stat-value {
    font-size: 18px;
  }

  .stat-label {
    font-size: 11px;
  }

  .stat-item {
    padding: 12px;
  }
}
</style>
