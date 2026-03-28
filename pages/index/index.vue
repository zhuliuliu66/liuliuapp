<template>
	<view class="container">
		<!-- 系统标题区域 -->
		<view class="title-section">
			<view class="title-lines">
				<text class="system-title-main">MINI-WORKER</text>
				<text class="system-title-sub">工程管理系统</text>
			</view>
			<view class="title-underline"></view>
		</view>
		
		<!-- 功能模块网格 -->
		<view class="modules-container">
			<view class="module-row">
				<view class="module-item" @click="navigateToProject">
					<view class="module-icon">
						<text class="icon-text">工</text>
					</view>
					<text class="module-text">工程管理</text>
				</view>
				<view class="module-item" @click="navigateToWarehouse">
					<view class="module-icon">
						<text class="icon-text">仓</text>
					</view>
					<text class="module-text">仓库管理</text>
				</view>
			</view>
			
			<view class="module-row">
				<view class="module-item" @click="navigateToAcceptance">
					<view class="module-icon">
						<text class="icon-text">验</text>
					</view>
					<text class="module-text">验收管理</text>
				</view>
				<view class="module-item" @click="navigateToSettlement">
					<view class="module-icon">
						<text class="icon-text">结</text>
					</view>
					<text class="module-text">结算管理</text>
				</view>
			</view>
		</view>
  </view>
</template>

<script>
	export default {
		data() {
			return {
				title: '工程管理系统'
			}
		},
		onLoad() {

		},
		methods: {
			navigateToModule(module) {
				switch(module) {
					case 'warehouse':
						this.navigateToWarehouse()
						break;
					case 'project':
						this.navigateToProject()
						break;
					case 'acceptance':
						this.navigateToAcceptance()
						break;
					case 'settlement':
						this.navigateToSettlement()
						break;
				}
			},
			navigateToWarehouse() {
				if (typeof uni !== 'undefined' && uni && typeof uni.reLaunch === 'function') {
					uni.reLaunch({ url: '/pages/warehouse/index' })
				}
			},
			navigateToProject() {
				let targetUrl = '/pages/project/home'
				try {
					if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
						const raw = uni.getStorageSync('current_user')
						const cur = raw != null ? raw : {}
						const normalizeRole = (value) => {
							const r0 = value != null ? String(value).toLowerCase() : ''
							if (!r0) return ''
							if (r0 === 'manager' || r0 === 'manger') return 'manger'
							if (r0 === 'developer' || r0 === 'develop' || r0 === 'admin') return 'developer'
							return r0
						}
						const role = normalizeRole(cur.role)
						const roles = []
						const appendRole = (value) => {
							const r = normalizeRole(value)
							if (!r || roles.includes(r)) return
							roles.push(r)
						}
						appendRole(cur.role)
						if (Array.isArray(cur.roles)) {
							cur.roles.forEach((it) => appendRole(it))
						}
						const username = cur.username != null ? String(cur.username).trim() : ''
						const isExemptUser = username === 'JL-刘洋' || username === 'JL-夏德运'
						const isLimitedRole = role === 'in_house' || role === 'out_house'
						const hasProjectAccessRole =
							roles.includes('reporter') || roles.includes('auditor') || roles.includes('recorder')
						if (isLimitedRole && !hasProjectAccessRole && !isExemptUser) {
							if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
								uni.showToast({
									title: '请切换角色或者联系管理员增加权限',
									icon: 'none'
								})
							}
							return
						}
						if (role === 'debugger') {
							targetUrl = '/pages/project/debug-list'
						}
					}
				} catch (e) {}
				if (typeof uni !== 'undefined' && uni && typeof uni.reLaunch === 'function') {
					uni.reLaunch({ url: targetUrl })
				}
			},
			navigateToAcceptance() {
				let canEnter = true
				try {
					if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
						const raw = uni.getStorageSync('current_user')
						const cur = raw != null ? raw : {}
						const normalizeRole = (value) => {
							const r0 = value != null ? String(value).toLowerCase() : ''
							if (!r0) return ''
							if (r0 === 'manager' || r0 === 'manger') return 'manger'
							if (r0 === 'developer' || r0 === 'develop' || r0 === 'admin') return 'developer'
							return r0
						}
						const role = normalizeRole(cur.role)
						const rolesRaw = Array.isArray(cur.roles) ? cur.roles : []
						const roles = []
						const appendRole = (value) => {
							const r = normalizeRole(value)
							if (!r || roles.includes(r)) return
							roles.push(r)
						}
						appendRole(role)
						rolesRaw.forEach((it) => appendRole(it))
						const departmentRaw = cur && cur.department ? String(cur.department) : ''
						const departments = []
						const appendDepartment = (value) => {
							if (value == null) return
							const text = String(value).trim()
							if (!text) return
							text
								.split(/[，,、/;\s]+/)
								.map((it) => it.trim())
								.filter((it) => !!it)
								.forEach((it) => {
									if (!departments.includes(it)) departments.push(it)
								})
						}
						if (Array.isArray(cur && cur.departments ? cur.departments : null)) {
							cur.departments.forEach((it) => appendDepartment(it))
						}
						appendDepartment(departmentRaw)
						const username = cur.username != null ? String(cur.username).trim() : ''
						const isSpecialUser = username === 'JL-刘洋' || username === 'JL-夏德运'
						const isDeveloper = roles.includes('developer')
						const isAdmin2 = roles.includes('admin_2')
						const isWorker = roles.includes('worker')
						const isManger = roles.includes('manger')
						const isEngineeringOrMaintenanceDepartment =
							departments.includes('工程部') || departments.includes('维护部')
						const canMangerEnter = isManger && isEngineeringOrMaintenanceDepartment
						canEnter = isDeveloper || isAdmin2 || isWorker || canMangerEnter || isSpecialUser
						if (!canEnter) {
							if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
								uni.showToast({
									title: '当前角色无权进入，请切换角色或联系管理员',
									icon: 'none'
								})
							}
							return
						}
					}
				} catch (e) {}
				if (typeof uni !== 'undefined' && uni && typeof uni.reLaunch === 'function') {
					uni.reLaunch({ url: '/pages/acceptance/index' })
				}
			},
			navigateToSettlement() {
				if (typeof uni !== 'undefined' && uni && typeof uni.reLaunch === 'function') {
					uni.reLaunch({ url: '/pages/settlement/index' })
				}
			}
		}
	}
</script>

<style>
	.container {
		background: #ffffff;
		padding: 20px;
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
	}
	
	/* 系统标题区域 */
	.title-section {
		width: 100%;
		text-align: center;
		margin-bottom: 20px;
		flex-shrink: 0;
	}

	.title-lines {
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.system-title-main {
		font-size: 28px;
		color: #333333;
		font-weight: bold;
		text-align: center;
		line-height: 1.2;
	}

	.system-title-sub {
		font-size: 18px;
		color: #333333;
		text-align: center;
		margin-top: 4px;
		margin-bottom: 12px;
		line-height: 1.2;
	}


	/* 模块容器 */
	.modules-container {
		width: 100%;
		max-width: 400px;
		margin: 0 auto;
		padding: 0 15px;
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
	}

	.module-row {
		display: flex;
		flex-direction: row;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 15px;
		width: 100%;
	}


	.module-item {
		width: calc((100% - 15px) / 2);
		height: 140px;
		background: rgba(255, 255, 255, 0.8);
		border: 1px solid rgba(0, 0, 0, 0.1);
		border-radius: 20px;
		padding: 14px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		position: relative;
		transition: all 0.3s ease;
		box-sizing: border-box;
		flex-shrink: 0;
		box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
		transform: scale(0.7);
		transform-origin: center center;
	}

	.module-item:active {
		transform: scale(0.67);
	}


	.module-icon {
		width: 60px;
		height: 60px;
		background: linear-gradient(135deg, #4A90E2, #357ABD);
		border-radius: 16px;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-top: 5px;
		margin-bottom: 15px;
		box-shadow: 0 6px 20px rgba(74, 144, 226, 0.4);
		flex-shrink: 0;
	}

	.icon-text {
		font-size: 28px;
		color: #ffffff;
		font-weight: bold;
	}

	.module-text {
		font-size: 16px;
		color: #333333;
		font-weight: normal;
		text-align: center;
		margin-bottom: 5px;
		line-height: 1.2;
		flex-shrink: 0;
	}

</style>
