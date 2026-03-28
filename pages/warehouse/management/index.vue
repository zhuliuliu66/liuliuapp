<template>
	<view class="container">
		<!-- 系统标题区域 -->
		<view class="system-header">
			<view class="title-container">
				<text class="system-title">仓库系统管理</text>
				<view class="title-underline"></view>
			</view>
		</view>
		
		<view class="modules-grid">
			<view class="module-item" v-if="canAccessAction('category')" @click="handleFunction('category')">
				<view class="module-icon">
					<text class="icon-text">类</text>
				</view>
				<text class="module-text">物料品类库</text>
			</view>
			<view
        class="module-item"
        v-if="canAccessAction('inventory')"
        @click="handleFunction('inventory')"
      >
				<view class="module-icon">
					<text class="icon-text">库</text>
				</view>
				<text class="module-text">库存管理</text>
			</view>
			<view class="module-item" v-if="canAccessAction('project')" @click="handleFunction('project')">
				<view class="module-icon">
					<text class="icon-text">工</text>
				</view>
				<text class="module-text">工程物料管理</text>
			</view>
		</view>
    <bottom-nav />
  </view>
</template>

<script>
import BottomNav from '../../../components/bottom-nav.vue'
import {
  AUTH_DENIED_MESSAGE,
  getCurrentUserContext,
  canAccessButton
} from '../../../utils/auth-permission.js'
	export default {
    components: { BottomNav },
		data() {
			return {
				title: '仓库系统管理',
        role: '',
        authContext: null
			}
		},
		onLoad() {
      this.initCurrentRole()
		},
    onShow() {
      this.initCurrentRole()
    },
		methods: {
      initCurrentRole() {
        try {
          let current = {}
          if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
            const curRaw = uni.getStorageSync('current_user')
            current = curRaw != null ? curRaw : {}
          } else if (typeof localStorage !== 'undefined') {
            try {
              const s = localStorage.getItem('current_user')
              current = s != null ? JSON.parse(String(s)) : {}
            } catch (_) {
              current = {}
            }
          }
          const r0 = (current.role || '').toLowerCase()
          const r = r0 === 'approver' || r0 === 'approve'
            ? 'approve'
            : (r0 === 'manager' || r0 === 'manger'
              ? 'manger'
              : (r0 === 'developer' || r0 === 'admin' || r0 === 'develop'
                ? 'developer'
                : (r0 === 'admin_2' ? 'admin_2' : r0)))
          this.role = r.length > 0 ? r : 'developer'
          this.authContext = getCurrentUserContext(current)
        } catch (e) {
          this.role = 'developer'
          this.authContext = null
        }
      },
      canAccessAction(actionKey) {
        const ctx = this.authContext || { roles: [], departments: [] }
        return canAccessButton('/pages/warehouse/management/index.vue', actionKey, ctx)
      },
			handleFunction(type) {
        if (!this.canAccessAction(type)) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: AUTH_DENIED_MESSAGE,
              icon: 'none'
            })
          }
          return
        }
				switch(type) {
					case 'category':
						uni.navigateTo({
							url: '/pages/warehouse/management/category'
						})
						break;
					case 'inventory':
						uni.navigateTo({
							url: '/pages/warehouse/management/inventory'
						})
						break;
					case 'project':
						uni.navigateTo({
							url: '/pages/warehouse/management/project'
						})
						break;
					case 'specialty':
						uni.showToast({
							title: '施工专业信息维护功能',
							icon: 'none'
						})
						break;
				}
			}
		}
	}
</script>

<style>
	.container {
		background: #ffffff;
		padding: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		position: relative;
		overflow: hidden;
	}

	/* 系统标题区域 */
	.system-header {
		width: 100%;
		margin-bottom: 20px;
		padding: 20px 0 0;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.title-container {
		text-align: center;
		position: relative;
		z-index: 2;
	}
	
	.system-title {
		font-size: 28px;
		color: #333333;
		font-weight: 700;
		text-align: center;
		margin-bottom: 8px;
		position: relative;
		z-index: 3;
		text-shadow: 0 2px 4px rgba(255, 255, 255, 0.3);
	}

	.title-underline {
		width: 180px;
		height: 3px;
		background: linear-gradient(90deg, #4facfe 0%, #00f2fe 100%);
		margin: 0 auto;
		border-radius: 2px;
	}

	/* 模块容器 */
	.modules-grid {
		display: flex;
		flex-direction: row;
		justify-content: space-between;
		align-items: stretch;
		width: 100%;
		padding: 0 16px;
	}

	.modules-grid .module-item {
		flex: 1;
		margin-right: 12px;
		margin-bottom: 0;
	}
	
	.modules-grid .module-item:last-child {
		margin-right: 0;
	}

	.module-item {
		min-height: 80px;
		padding: 8px 4px 2px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: flex-start;
		position: relative;
		transition: all 0.3s ease;
		box-sizing: border-box;
		flex-shrink: 0;
	}

	.module-item:active {
		transform: scale(0.95);
	}

	.module-icon {
		width: 40px;
		height: 40px;
		background: linear-gradient(135deg, #4A90E2, #357ABD);
		border-radius: 10px;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 5px;
		box-shadow: 0 6px 10px rgba(74, 144, 226, 0.4);
	}

	.icon-text {
		font-size: 11px;
		color: #ffffff;
		font-weight: bold;
	}

	.module-text {
		font-size: 10px;
		color: #333333;
		font-weight: normal;
		text-align: center;
		margin-bottom: 0;
		line-height: 1.2;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.module-arrow {
		position: absolute;
		top: 15px;
		right: 15px;
		font-size: 12px;
		color: rgba(0, 0, 0, 0.4);
		font-weight: bold;
	}
</style>
