import { getToken } from '@/utils/auth'
import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/manager/home' },
    {
      path: '/manager',
      name: 'Layout',
      component: () => import('@/Layouts/Layout.vue'),
      children: [
        { path: 'home', name: 'Home', component: () => import('@/Views/Home.vue') },
        { path: 'lab', name: 'Lab', component: () => import('@/Views/Lab.vue') },
        { path: 'equipment', name: 'Equipment', component: () => import('@/Views/Equipment.vue') },
        { path: 'lablist', name: 'LabList', component: () => import('@/Views/LabList.vue') },
        { path: 'profile', name: 'Profile', component: () => import('@/Views/Profile.vue') },
        { path: 'password', name: 'Password', component: () => import('@/Views/Password.vue') },
        { path: 'user', name: 'User', component: () => import('@/Views/User.vue') },
        {
          path: 'lab-equipment',
          name: 'LabEquipment',
          component: () => import('@/Views/LabEquipment.vue')
        },
        {
          path: 'my-reservation',
          name: 'MyReservation',
          component: () => import('@/views/MyReservation.vue')
        },
        {
          path: 'audit-reservation',
          name: 'AuditReservation',
          component: () => import('@/views/AuditReservation.vue')
        },
        {
          path: 'ai-chat',
          name: 'AIChat',
          component: () => import('@/views/AIChat.vue')
        }
      ]
    },
    { path: '/login', name: 'Login', component: () => import('@/Views/Login.vue') },
    { path: '/register', name: 'Register', component: () => import('@/Views/Register.vue') }
  ]
})
//  路由守卫： 验证token
router.beforeEach((to, from) => {
  const token = getToken()

  if (to.path === '/login' || to.path === '/register') {
    return true
  } else {
    return token ? true : '/login'
  }
})

export default router
