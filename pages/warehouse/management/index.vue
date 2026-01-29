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
			<view class="module-item" @click="handleFunction('category')">
				<view class="module-icon">
					<text class="icon-text">类</text>
				</view>
				<text class="module-text">物料品类库</text>
			</view>
			<view class="module-item" @click="handleFunction('inventory')">
				<view class="module-icon">
					<text class="icon-text">库</text>
				</view>
				<text class="module-text">库存管理</text>
			</view>
			<view class="module-item" @click="handleFunction('project')">
				<view class="module-icon">
					<text class="icon-text">工</text>
				</view>
				<text class="module-text">工程物料管理</text>
			</view>

			<view class="module-item" @click="handleFunction('personnel')">
				<view class="module-icon">
					<text class="icon-text">人</text>
				</view>
				<text class="module-text">人员信息维护</text>
			</view>
		</view>
    <bottom-nav />
  </view>
</template>

<script>
import BottomNav from '../../../components/bottom-nav.vue'
	export default {
    components: { BottomNav },
		data() {
			return {
				title: '仓库系统管理'
			}
		},
		onLoad() {

		},
		methods: {
			handleFunction(type) {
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

					case 'personnel':
						uni.navigateTo({
							url: '/pages/warehouse/management/personnel'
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
		flex-wrap: wrap;
		justify-content: flex-start;
	}

	.modules-grid .module-item {
		flex: none;
		width: calc((100% - 51px) / 4);
		margin-right: 17px;
		margin-bottom: 23px;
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
