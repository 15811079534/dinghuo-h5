import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { title: '供应商登录' }
  },
  {
    path: '/',
    redirect: '/summary'
  },
  {
    path: '/summary',
    name: 'Summary',
    component: () => import('@/views/Summary.vue'),
    meta: { title: '配货汇总', requireAuth: true }
  },
  {
    path: '/fill',
    name: 'Fill',
    component: () => import('@/views/Fill.vue'),
    meta: { title: '供应商回填', requireAuth: true }
  },
  {
    path: '/replenish',
    name: 'Replenish',
    component: () => import('@/views/Replenish.vue'),
    meta: { title: '补货回填', requireAuth: true }
  },
  {
    path: '/replenish-records',
    name: 'ReplenishRecords',
    component: () => import('@/views/ReplenishRecords.vue'),
    meta: { title: '补货记录', requireAuth: true }
  },
  {
    path: '/settlement',
    name: 'Settlement',
    component: () => import('@/views/Settlement.vue'),
    meta: { title: '结算清单', requireAuth: true }
  },
  {
    path: '/profile',
    name: 'Profile',
    component: () => import('@/views/Profile.vue'),
    meta: { title: '个人中心', requireAuth: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  // 设置页面标题
  document.title = to.meta.title || '供应商系统'

  const token = localStorage.getItem('supplier_token')

  if (to.meta.requireAuth && !token) {
    next('/login')
  } else if (to.path === '/login' && token) {
    next('/summary')
  } else {
    next()
  }
})

export default router
