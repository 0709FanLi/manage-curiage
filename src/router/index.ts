import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'
import MainLayout from '@/layout/MainLayout.vue'
import Login from '@/views/Login.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: Login
    },
    {
      // 详情页独立展示：不使用 MainLayout（无侧边栏）
      path: '/records/:id',
      name: 'record-detail-standalone',
      component: () => import('@/views/RecordDetail.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/',
      component: MainLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: 'records',
          name: 'records',
          component: () => import('@/views/Records.vue')
        },
        {
          path: 'knowledge',
          name: 'knowledge',
          component: () => import('@/views/Knowledge.vue')
        },
        {
          // 默认入口：/ -> /records（健康评估记录）
          path: '',
          redirect: 'records'
        },
        {
          path: 'dashboard',
          name: 'dashboard',
          component: () => import('@/views/Dashboard.vue')
        }
      ]
    }
  ]
})

router.beforeEach((to, from, next) => {
  const userStore = useUserStore()
  
  if (to.meta.requiresAuth && !userStore.token) {
    next('/login')
  } else if (to.path === '/login' && userStore.token) {
    next('/')
  } else {
    next()
  }
})

export default router
