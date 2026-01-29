<template>
	<view class="bottom-nav" v-if="showNav">
		<view class="nav-item" :class="{ active: activeTab === 'home' }" @click="switchTab('home')">
			<image class="nav-icon-img" src="/static/home.png" mode="aspectFit" />
			<text class="nav-text">主页</text>
		</view>
		<view class="nav-item" :class="{ active: activeTab === 'project' }" @click="switchTab('project')">
			<image class="nav-icon-img" src="/static/project.png" mode="aspectFit" />
			<text class="nav-text">工程</text>
		</view>
		<view class="nav-item" :class="{ active: activeTab === 'warehouse' }" @click="switchTab('warehouse')">
			<image class="nav-icon-img" src="/static/Warehouse.png" mode="aspectFit" />
			<text class="nav-text">仓库</text>
		</view>
		<view class="nav-item" :class="{ active: activeTab === 'profile' }" @click="switchTab('profile')">
			<image class="nav-icon-img" src="/static/Personal Center.png" mode="aspectFit" />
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
				showNav: true
			}
		},
		mounted() {
			this.updateActiveTab()
		},
		methods: {
			switchTab(tab) {
				let url = ''
				if (tab === 'home') {
					url = '/pages/index/index'
				} else if (tab === 'project') {
					url = '/pages/project/index'
				} else if (tab === 'warehouse') {
					url = '/pages/warehouse/index'
				} else if (tab === 'profile') {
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
					} else if (route.indexOf('pages/project/index') === 0) {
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
	}

	.nav-icon-img {
		width: 22px;
		height: 22px;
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
