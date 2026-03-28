<template>
	<view class="bottom-nav" v-if="showNav">
		<view class="nav-item" :class="{ active: activeTab === 'home' }" @click="switchTab('home')">
			<image class="nav-icon-img" src="/static/home.png" mode="aspectFit" />
			<text class="nav-text">首页</text>
		</view>
		<view class="nav-item" :class="{ active: activeTab === 'project' }" @click="switchTab('project')">
			<image class="nav-icon-img" src="/static/project.png" mode="aspectFit" />
			<text class="nav-text">工单</text>
		</view>
		<view class="nav-item" :class="{ active: activeTab === 'warehouse' }" @click="switchTab('warehouse')">
			<image class="nav-icon-img" src="/static/Warehouse.png" mode="aspectFit" />
			<text class="nav-text">仓库</text>
		</view>
		<view class="nav-item" :class="{ active: activeTab === 'profile' }" @click="switchTab('profile')">
			<image class="nav-icon-img" src="/static/Personal Center.png" mode="aspectFit" />
			<view v-if="unreadBadgeText" class="nav-badge">
				<text class="nav-badge-text">{{ unreadBadgeText }}</text>
			</view>
			<text class="nav-text">个人中心</text>
		</view>
	</view>
</template>

<script>
	export default {
		name: 'BottomNav',
		data() {
			return {
				activeTab: 'home',
				showNav: true,
				unreadMessageCount: 0,
				lastUnreadFetchAt: 0
			}
		},
		computed: {
			unreadBadgeText() {
				const n = this.unreadMessageCount
				if (!n || n <= 0) return ''
				if (n > 99) return '99+'
				return String(n)
			}
		},
		mounted() {
			const uniPlatform =
				typeof process !== 'undefined' && process && process.env && process.env.UNI_PLATFORM
					? String(process.env.UNI_PLATFORM).toLowerCase()
					: ''
			if (uniPlatform === 'mp-weixin') {
				this.showNav = false
				return
			}
			this.updateActiveTab()
			this.refreshUnreadMessageCount(true)
			if (typeof uni !== 'undefined' && uni && typeof uni.$on === 'function') {
				uni.$on('messages-unread-refresh', this.handleUnreadRefresh)
			}
		},
		beforeDestroy() {
			if (typeof uni !== 'undefined' && uni && typeof uni.$off === 'function') {
				uni.$off('messages-unread-refresh', this.handleUnreadRefresh)
			}
		},
		methods: {
			handleUnreadRefresh(payload) {
				const p = payload || {}
				const delta = p && typeof p.delta === 'number' ? p.delta : null
				if (delta != null && !isNaN(delta)) {
					const next = this.unreadMessageCount + Math.floor(delta)
					this.unreadMessageCount = next > 0 ? next : 0
					return
				}
				const count = p && typeof p.count === 'number' ? p.count : null
				if (count != null) {
					this.unreadMessageCount = count > 0 ? Math.floor(count) : 0
					return
				}
				this.refreshUnreadMessageCount(true)
			},
			async refreshUnreadMessageCount(force) {
				const shouldForce = !!force
				const now = Date.now()
				if (!shouldForce && this.lastUnreadFetchAt > 0 && (now - this.lastUnreadFetchAt) < 60000) {
					return
				}
				try {
					if (typeof uni === 'undefined' || !uni || typeof uni.getStorageSync !== 'function') {
						this.unreadMessageCount = 0
						return
					}
					const raw = uni.getStorageSync('current_user')
					const cur = raw != null ? raw : {}
					const username = cur && cur.username != null ? String(cur.username).trim() : ''
					if (!username) {
						this.unreadMessageCount = 0
						return
					}
					const res = await uniCloud.callFunction({
						name: 'users',
						data: {
							action: 'getUnreadMessageCount',
							data: { username }
						}
					})
					const rr = res && res.result ? res.result : null
					const count = rr && rr.code === 200 && rr.data && typeof rr.data.count === 'number' ? rr.data.count : 0
					this.unreadMessageCount = count > 0 ? Math.floor(count) : 0
					this.lastUnreadFetchAt = Date.now()
				} catch (e) {
					this.unreadMessageCount = 0
				}
			},
			switchTab(tab) {
				let url = ''
				if (tab === 'home') {
					url = '/pages/index/index'
				} else if (tab === 'project') {
					url = '/pages/project/home'
				} else if (tab === 'warehouse') {
					url = '/pages/warehouse/index'
				} else if (tab === 'profile') {
					this.refreshUnreadMessageCount(true)
					url = '/pages/account/index'
				}
				if (url) {
					this.activeTab = tab
					if (typeof uni !== 'undefined' && uni && typeof uni.reLaunch === 'function') {
						uni.reLaunch({ url })
					}
				}
			},
			updateActiveTab() {
				try {
					const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : []
					if (!pages || !pages.length) return
					const current = pages[pages.length - 1] || {}
					const route = current.route || (current.$page && current.$page.fullPath) || ''
					if (!route) return
					if (route.indexOf('pages/index/index') === 0) {
						this.activeTab = 'home'
					} else if (route.indexOf('pages/project/') === 0) {
						this.activeTab = 'project'
					} else if (route.indexOf('pages/warehouse/') === 0 || route === 'pages/warehouse/index') {
						this.activeTab = 'warehouse'
					} else if (route.indexOf('pages/account/') === 0 || route === 'pages/account/index') {
						this.activeTab = 'profile'
					}
				} catch (e) {}
			}
		}
	}
</script>

<style>
	.bottom-nav {
		position: fixed;
		bottom: 0;
		left: 0;
		right: 0;
		height: 50px;
		background-color: #ffffff;
		display: flex;
		justify-content: space-around;
		align-items: center;
		border-top: none;
		padding-bottom: env(safe-area-inset-bottom);
	}

	.nav-item {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 100%;
		position: relative;
	}

	.nav-icon-img {
		width: 22px;
		height: 22px;
	}

	.nav-badge {
		position: absolute;
		top: 4px;
		left: 50%;
		margin-left: 9px;
		min-width: 14px;
		height: 14px;
		padding: 0 3px;
		border-radius: 8px;
		background-color: #f56c6c;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.nav-badge-text {
		color: #ffffff;
		font-size: 9px;
		line-height: 1;
	}

	.nav-text {
		font-size: 10px;
		color: #7A7E83;
		margin-top: 2px;
	}

	.nav-item.active .nav-text {
		color: #3cc51f;
	}
</style>
