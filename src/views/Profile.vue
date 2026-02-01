<template>
  <div class="profile-page">
    <van-nav-bar title="个人中心" left-arrow @click-left="onClickLeft" />

    <!-- 用户信息卡片 -->
    <div class="user-card">
      <van-image
        round
        width="60"
        height="60"
        src="https://fastly.jsdelivr.net/npm/@vant/assets/cat.jpeg"
      />
      <div class="user-info">
        <div class="user-name">{{ userStore.userInfo.realName || userStore.userInfo.username }}</div>
        <div class="user-supplier">{{ userStore.userInfo.supplierName || '未绑定供应商' }}</div>
      </div>
    </div>

    <!-- 功能菜单 -->
    <van-cell-group inset style="margin: 16px;">
      <van-cell title="我的账户" icon="user-o" is-link @click="showAccountInfo = true" />
      <van-cell title="修改密码" icon="lock" is-link @click="showChangePassword = true" />
      <van-cell title="联系客服" icon="service-o" is-link @click="callService" />
      <van-cell title="关于系统" icon="info-o" is-link @click="showAbout = true" />
    </van-cell-group>

    <!-- 退出登录 -->
    <div style="padding: 16px;">
      <van-button block type="danger" @click="handleLogout">
        退出登录
      </van-button>
    </div>

    <!-- 账户信息弹窗 -->
    <van-popup v-model:show="showAccountInfo" round position="bottom" style="height: 40%">
      <div class="popup-content">
        <div class="popup-title">账户信息</div>
        <van-cell-group>
          <van-cell title="用户名" :value="userStore.userInfo.username" />
          <van-cell title="真实姓名" :value="userStore.userInfo.realName || '未设置'" />
          <van-cell title="手机号" :value="userStore.userInfo.phone || '未设置'" />
          <van-cell title="绑定供应商" :value="userStore.userInfo.supplierName || '未绑定'" />
        </van-cell-group>
      </div>
    </van-popup>

    <!-- 修改密码弹窗 -->
    <van-popup v-model:show="showChangePassword" round position="bottom" style="height: 50%">
      <div class="popup-content">
        <div class="popup-title">修改密码</div>
        <van-form @submit="onChangePassword">
          <van-cell-group>
            <van-field
              v-model="passwordForm.oldPassword"
              type="password"
              label="原密码"
              placeholder="请输入原密码"
              :rules="[{ required: true, message: '请输入原密码' }]"
            />
            <van-field
              v-model="passwordForm.newPassword"
              type="password"
              label="新密码"
              placeholder="请输入新密码"
              :rules="[{ required: true, message: '请输入新密码' }]"
            />
            <van-field
              v-model="passwordForm.confirmPassword"
              type="password"
              label="确认密码"
              placeholder="请再次输入新密码"
              :rules="[{ required: true, message: '请确认新密码' }]"
            />
          </van-cell-group>
          <div style="margin: 16px;">
            <van-button round block type="primary" native-type="submit" :loading="changingPassword">
              确认修改
            </van-button>
          </div>
        </van-form>
      </div>
    </van-popup>

    <!-- 关于系统弹窗 -->
    <van-popup v-model:show="showAbout" round position="bottom" style="height: 30%">
      <div class="popup-content about-content">
        <div class="popup-title">关于系统</div>
        <div class="about-info">
          <p><strong>订货宝供应商系统</strong></p>
          <p>版本: 1.0.0</p>
          <p>用于供应商查看订单、回填数量、查看结算</p>
          <p style="margin-top: 16px; color: #969799;">© 2025 订货宝</p>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showDialog } from 'vant'
import { useUserStore } from '@/store/user'
import { changePassword } from '@/api/supplier'

const router = useRouter()
const userStore = useUserStore()

const showAccountInfo = ref(false)
const showChangePassword = ref(false)
const showAbout = ref(false)
const changingPassword = ref(false)

const passwordForm = ref({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const callService = () => {
  showDialog({
    title: '联系客服',
    message: '客服电话: 400-888-8888\n工作时间: 9:00-18:00',
    confirmButtonText: '知道了'
  })
}

const onChangePassword = async () => {
  if (passwordForm.value.newPassword !== passwordForm.value.confirmPassword) {
    showToast('两次输入的密码不一致')
    return
  }

  if (passwordForm.value.newPassword.length < 6) {
    showToast('新密码长度不能少于6位')
    return
  }

  changingPassword.value = true
  try {
    await changePassword({
      oldPassword: passwordForm.value.oldPassword,
      newPassword: passwordForm.value.newPassword
    })
    showToast('密码修改成功')
    showChangePassword.value = false
    passwordForm.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
  } catch (error) {
    console.error('修改密码失败:', error)
  } finally {
    changingPassword.value = false
  }
}

const onClickLeft = () => {
  router.back()
}

const handleLogout = () => {
  showDialog({
    title: '提示',
    message: '确定要退出登录吗？',
    showCancelButton: true
  }).then(() => {
    userStore.logout()
    router.push('/login')
  }).catch(() => {})
}
</script>

<style scoped>
.profile-page {
  background: #f7f8fa;
  min-height: 100vh;
}

.user-card {
  display: flex;
  align-items: center;
  padding: 24px 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.user-info {
  margin-left: 16px;
  color: #fff;
}

.user-name {
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 4px;
}

.user-supplier {
  font-size: 14px;
  opacity: 0.8;
}

.popup-content {
  padding: 16px;
}

.popup-title {
  font-size: 18px;
  font-weight: bold;
  text-align: center;
  margin-bottom: 16px;
}

.about-content {
  text-align: center;
}

.about-info {
  font-size: 14px;
  color: #646566;
  line-height: 1.8;
}

.about-info p {
  margin: 4px 0;
}
</style>
