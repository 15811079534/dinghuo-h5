<template>
  <router-view />
  <van-tabbar v-model="active" route v-if="showTabbar">
    <van-tabbar-item to="/summary" icon="orders-o">配货汇总</van-tabbar-item>
    <van-tabbar-item to="/fill" icon="edit">供应商回填</van-tabbar-item>
    <van-tabbar-item to="/replenish-records" icon="add-o">补货记录</van-tabbar-item>
    <van-tabbar-item to="/settlement" icon="balance-list-o">结算清单</van-tabbar-item>
    <van-tabbar-item to="/profile" icon="user-o">个人中心</van-tabbar-item>
  </van-tabbar>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const active = ref(0)

// 登录页不显示tabbar
const showTabbar = computed(() => {
  return route.path !== '/login'
})
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background-color: #f7f8fa;
}

#app {
  min-height: 100vh;
  padding-bottom: 50px;
}

.page-container {
  padding: 16px;
}

.page-title {
  font-size: 18px;
  font-weight: bold;
  color: #323233;
  margin-bottom: 16px;
}
</style>
