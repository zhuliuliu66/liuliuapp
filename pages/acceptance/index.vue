<template>
	<view class="container">
		<!-- 系统标题区域 -->
		<view class="system-header">
			<view class="title-container">
				<text class="system-title">智能验收管理</text>
				<view class="title-underline"></view>
			</view>
		</view>
		
		<view class="content-area">
			<text class="placeholder-text">验收管理模块</text>
			<text class="placeholder-subtext">功能开发中，敬请期待...</text>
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
				title: '验收管理'
			}
		},
		onLoad() {

		},
		methods: {

		}
	}
</script>

<style>
	.container {
		background-color: #000000;
		padding: 0 20px 20px;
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
		margin-left: -20px;
		margin-right: -20px;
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
		color: #ffffff;
		font-weight: 700;
		text-align: center;
		margin-bottom: 8px;
		position: relative;
		z-index: 3;
		text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
	}

	.title-underline {
		width: 60px;
		height: 3px;
		background: linear-gradient(90deg, #4facfe 0%, #00f2fe 100%);
		margin: 0 auto;
		border-radius: 2px;
	}

	.content-area {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 400px;
	}

	.placeholder-text {
		font-size: 20px;
		color: #ffffff;
		font-weight: bold;
	}

	.placeholder-subtext {
		font-size: 16px;
		color: #cccccc;
		margin-top: 20px;
	}

</style>
