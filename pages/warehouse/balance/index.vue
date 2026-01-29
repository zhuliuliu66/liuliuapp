<template>
	<view class="container">
		<!-- 系统标题区域 -->
		<view class="system-header">
			<view class="title-container">
				<text class="system-title">材料平衡</text>
				<view class="title-underline"></view>
			</view>
		</view>
		
		<!-- 功能模块网格 -->
		<view class="modules-container">
			<view class="module-row">
				<view class="module-item" @click="handleFunction('balance')">
					<view class="module-icon">
						<text class="icon-text">衡</text>
					</view>
					<text class="module-text">材料平衡表</text>
					<view class="module-arrow">></view>
				</view>
				<view class="module-item" @click="handleFunction('engineering')">
					<view class="module-icon">
						<text class="icon-text">条</text>
					</view>
					<text class="module-text">工程条料表</text>
					<view class="module-arrow">></view>
				</view>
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
				title: '材料平衡表'
			}
		},
		onLoad() {

		},
		methods: {
			handleFunction(type) {
				switch (type) {
					case 'balance':
						uni.showToast({
							title: '材料平衡表功能',
							icon: 'none'
						})
						break
					case 'engineering':
						uni.showToast({
							title: '工程条料表功能',
							icon: 'none'
						})
						break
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
		margin-bottom: 50px;
		margin-top: 0;
		position: relative;
		background: transparent;
		padding: 0;
		overflow: hidden;
		width: 100%;
		height: 150px;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.title-container {
		position: relative;
		z-index: 2;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 100%;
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
		width: 60px;
		height: 3px;
		background: linear-gradient(90deg, #4facfe 0%, #00f2fe 100%);
		margin: 0 auto;
		border-radius: 2px;
	}

	/* 模块容器 */
	.modules-container {
		width: 100%;
		max-width: 400px;
		margin: 0 auto;
		padding: 0 20px;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.module-row {
		display: flex;
		flex-direction: row;
		justify-content: center;
		align-items: center;
		margin-bottom: 25px;
		width: 100%;
	}
	.module-row .module-item {
		margin-right: 40px;
	}


	.module-item {
		width: 140px;
		height: 140px;
		min-width: 140px;
		max-width: 140px;
		padding: 20px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		position: relative;
		transition: all 0.3s ease;
		box-sizing: border-box;
		flex-shrink: 0;
	}


	.module-icon {
		width: 60px;
		height: 60px;
		background: linear-gradient(135deg, #4A90E2, #357ABD);
		border-radius: 16px;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 15px;
		box-shadow: 0 6px 20px rgba(74, 144, 226, 0.4);
	}

	.icon-text {
		font-size: 28px;
		color: #ffffff;
		font-weight: bold;
	}

	.module-text {
		font-size: 16px;
		color: #333333;
		font-weight: 700;
		text-align: center;
		margin-bottom: 5px;
		line-height: 1.2;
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
