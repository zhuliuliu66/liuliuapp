<template>
	<view class="container">
		<!-- 系统标题区域 -->
		<view class="system-header">
			<view class="title-container">
				<text class="system-title">智能仓库管理系统</text>
				<view class="title-underline"></view>
			</view>
		</view>
		
		<view class="modules-grid">
			<view class="module-item" v-for="m in filteredModules" :key="m.key" @click="navigateToSubModule(m.key)">
				<view class="module-icon">
					<text class="icon-text">{{ m.icon }}</text>
				</view>
				<text class="module-text">{{ m.label }}</text>
			</view>
		</view>
    <bottom-nav />
  </view>
</template>

<script>
import BottomNav from '../../components/bottom-nav.vue'
	export default {
    components: { BottomNav },
		data() {
			return {
				title: '仓库管理',
				role: '',
				visibleModules: [],
				visibleSet: new Set(),
				moduleConfigs: [
					{ key: 'inbound', icon: '入库', label: '物料入库' },
					{ key: 'outbound', icon: '出库', label: '物料出库' },
					{ key: 'requisition', icon: '领料', label: '物料领用' },
					{ key: 'approval', icon: '审批', label: '出入库审批' },
					{ key: 'balance', icon: '平衡', label: '材料平衡' },
					{ key: 'management', icon: '管理', label: '仓库系统管理' },
					{ key: 'inventory', icon: '库存', label: '库存信息' }
				]
			}
		},
		computed: {
			filteredModules() {
				const arr = Array.isArray(this.visibleModules) ? this.visibleModules : []
				if (this.role === 'developer' || arr.length === 0) return this.moduleConfigs
				return this.moduleConfigs.filter(m => arr.includes(m.key))
			}
		},
		onLoad() {
			this.evaluateRoleModules()
		},
		created() {
			this.evaluateRoleModules()
		},
		onShow() {
			this.evaluateRoleModules()

		},
		methods: {
			evaluateRoleModules() {
				try {
					let current = {}
					if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
						const curRaw = uni.getStorageSync('current_user')
						current = curRaw != null ? curRaw : {}
					} else if (typeof localStorage !== 'undefined') {
						try { 
							const s = localStorage.getItem('current_user')
							current = s != null ? JSON.parse(String(s)) : {} 
						} catch (_) { current = {} }
					}
					// 安全访问对象属性
					const r0 = (current.role || '').toLowerCase()
					const r = r0 === 'approver' || r0 === 'approve' ? 'approve' : (r0 === 'manager' || r0 === 'manger' ? 'manger' : (r0 === 'developer' || r0 === 'admin' || r0 === 'develop' ? 'developer' : r0))
					this.role = r.length > 0 ? r : 'developer'
					const map = {
						developer: ['inbound','outbound','requisition','approval','balance','management','inventory'],
						worker: ['requisition','approval'],
						manger: ['inbound','outbound','approval','inventory'],
						approve: ['inbound','approval','inventory'],
						out_house: ['outbound','inventory','approval'],
						in_house: ['inbound','approval']
					}
					let arr = map[this.role]
					if (arr == null) arr = map['developer']
					if (arr == null || arr.length === 0) arr = this.moduleConfigs.map(m => m.key)
					this.visibleModules = Array.isArray(arr) ? arr : []
					this.visibleSet = new Set(this.visibleModules)
				} catch (e) {
					this.role = 'developer'
					this.visibleModules = this.moduleConfigs.map(m => m.key)
					this.visibleSet = new Set(this.visibleModules)
				}
			},
			navigateToSubModule(module) {
				switch(module) {
					case 'inbound':
						uni.navigateTo({
							url: '/pages/warehouse/inbound/index'
						})
						break;
					case 'outbound':
						uni.navigateTo({
							url: '/pages/warehouse/outbound/index'
						})
						break;
					case 'requisition':
						uni.navigateTo({
							url: '/pages/warehouse/requisition/index'
						})
						break;
					case 'approval':
						uni.navigateTo({
							url: '/pages/warehouse/approval/index'
						})
						break;
					case 'balance':
						uni.navigateTo({
							url: '/pages/warehouse/balance/index'
						})
						break;
					case 'management':
						uni.navigateTo({
							url: '/pages/warehouse/management/index'
						})
						break;
					case 'inventory':
						uni.navigateTo({
							url: '/pages/warehouse/inventory/index'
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
		flex: 1;
		padding: 0 20px 20px;
		display: flex;
		flex-direction: column;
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
		font-weight: bold;
		text-align: center;
		margin-bottom: 8px;
		position: relative;
		z-index: 3;
		text-shadow: 0 2px 4px rgba(255, 255, 255, 0.3);
	}

	.title-underline {
		width: 230px;
		height: 3px;
		background: linear-gradient(90deg, #4facfe 0%, #00f2fe 100%);
		margin: 0 auto;
		border-radius: 2px;
	}

	/* 模块容器 */
	.modules-container {
		width: 100%;
		padding: 0 15px 10px;
		box-sizing: border-box;
	}
	
	.modules-grid {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-start;
	}
	
	.modules-grid .module-item {
		flex: none;
		width: calc((100% - 36px) / 4);
		margin-right: 12px;
		margin-bottom: 18px;
	}

	.modules-grid .module-item:nth-child(4n) {
		margin-right: 0;
	}
	
	.module-item {
		width: 100%;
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
	}

</style>
