<template>
  <div class="layout-container">
    <!-- Sidebar -->
    <aside class="sidebar">
      <div class="sidebar-brand">
        <el-icon class="me-2"><DataAnalysis /></el-icon>
        Growth.AI
      </div>
      
      <nav class="sidebar-nav">
        <router-link to="/records" class="nav-item" active-class="active">
          <el-icon><List /></el-icon>
          <span>健康评估记录</span>
        </router-link>
        
        <router-link to="/knowledge" class="nav-item" active-class="active">
          <el-icon><Reading /></el-icon>
          <span>企业知识中台</span>
        </router-link>
        
        <router-link to="/dashboard" class="nav-item" active-class="" exact-active-class="active">
          <el-icon><TrendCharts /></el-icon>
          <span>运营决策看板</span>
        </router-link>
      </nav>
      
      <div class="sidebar-footer">
        <div class="user-info">
          <el-avatar :size="32" icon="UserFilled" />
          <span class="username">{{ userStore.user.username || 'Admin' }}</span>
        </div>
        <el-button link class="logout-btn" @click="handleLogout">
          <el-icon><SwitchButton /></el-icon>
        </el-button>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="main-content">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
  </div>
</template>

<script setup lang="ts">
import { useUserStore } from '@/stores/user'
import { useRouter } from 'vue-router'
import { DataAnalysis, TrendCharts, Reading, List, SwitchButton, UserFilled } from '@element-plus/icons-vue'

const userStore = useUserStore()
const router = useRouter()

const handleLogout = () => {
  userStore.logout()
  router.push('/login')
}
</script>

<style scoped>
.layout-container {
  display: flex;
  min-height: 100vh;
  background-color: #f1f5f9;
}

/* Sidebar Styles */
.sidebar {
  width: 260px;
  background-color: #0f172a;
  color: #94a3b8;
  display: flex;
  flex-direction: column;
  position: fixed;
  height: 100vh;
  left: 0;
  top: 0;
  z-index: 100;
  box-shadow: 4px 0 24px rgba(0,0,0,0.1);
}

.sidebar-brand {
  height: 70px;
  display: flex;
  align-items: center;
  padding: 0 25px;
  color: #fff;
  font-weight: 800;
  font-size: 1.3rem;
  letter-spacing: 1px;
  background: rgba(255,255,255,0.05);
  border-bottom: 1px solid rgba(255,255,255,0.1);
}

.sidebar-brand .el-icon {
  margin-right: 10px;
  color: #3b82f6;
}

.sidebar-nav {
  padding: 20px 12px;
  flex: 1;
}

.nav-item {
  display: flex;
  align-items: center;
  padding: 14px 20px;
  margin-bottom: 8px;
  color: #94a3b8;
  text-decoration: none;
  border-radius: 8px;
  transition: all 0.2s;
  font-weight: 500;
  font-size: 0.95rem;
}

.nav-item:hover {
  color: #fff;
  background-color: rgba(255,255,255,0.1);
}

.nav-item.active {
  background: linear-gradient(90deg, #3b82f6, #2563eb);
  color: white;
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
}

.nav-item .el-icon {
  margin-right: 12px;
  font-size: 1.2rem;
}

.sidebar-footer {
  padding: 20px;
  border-top: 1px solid rgba(255,255,255,0.1);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.user-info {
  display: flex;
  align-items: center;
}

.username {
  margin-left: 10px;
  color: #fff;
  font-weight: 500;
  font-size: 0.9rem;
}

.logout-btn {
  color: #94a3b8;
}

.logout-btn:hover {
  color: #ef4444;
}

/* Main Content */
.main-content {
  margin-left: 260px;
  flex: 1;
  padding: 30px;
  overflow-y: auto;
}

/* Transitions */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

