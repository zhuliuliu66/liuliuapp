<template>
	<view class="container">
		<view class="header">
			<text class="page-title">领料人员信息管理</text>
		</view>
		
		<view class="table-container">
			<!-- 表格头部 -->
			<view class="table-header">
				<view class="header-cell col-1">序号</view>
				<view class="header-cell col-2">人员姓名</view>
				<view class="header-cell col-3">施工单位</view>
				<view class="header-cell col-4">信息维护</view>
			</view>
			
			<!-- 表格内容 -->
			<view class="table-content">
				<view class="table-row" v-for="(item, index) in personnelList" :key="index">
					<view class="table-cell col-1">{{ index + 1 }}</view>
					<view class="table-cell col-2">
						<input 
							type="text" 
							v-model="item.name" 
							placeholder="请输入姓名"
							class="table-input"
						/>
					</view>
					<view class="table-cell col-3">
						<input 
							type="text" 
							v-model="item.company" 
							placeholder="请输入施工单位"
							class="table-input"
						/>
					</view>
					<view class="table-cell col-4">
						<view class="action-buttons">
							<button class="btn-delete" @click="deleteItem(index)">清空</button>
						</view>
					</view>
				</view>
			</view>
		</view>
		
		<!-- 操作按钮区域 -->
		<view class="button-container">
			<button class="btn-add" @click="addNewRow">增加行</button>
			<button class="btn-save" @click="saveData">保存</button>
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
      personnelList: [
        { name: '', company: '' },
        { name: '', company: '' },
        { name: '', company: '' },
        { name: '', company: '' },
        { name: '', company: '' },
        { name: '', company: '' },
        { name: '', company: '' },
        { name: '', company: '' },
        { name: '', company: '' },
        { name: '', company: '' },
        { name: '', company: '' },
        { name: '', company: '' },
        { name: '', company: '' }
      ]
    }
  },
  methods: {
    deleteItem(index) {
      this.personnelList[index] = { name: '', company: '' }
      uni.showToast({
        title: '已清空',
        icon: 'success'
      })
    },
    addNewRow() {
      this.personnelList.push({ name: '', company: '' })
    },
    saveData() {
      const validData = this.personnelList.filter(item =>
        String(item.name || '').trim() !== '' || String(item.company || '').trim() !== ''
      )
      console.log('有效数据:', validData)
      uni.showToast({
        title: '保存成功',
        icon: 'success'
      })
    }
  }
}
</script>

<style>
	.container {
		display: flex;
		flex-direction: column;
		background: #f5f5f5;
		padding: 20px;
	}
	
	.header {
		background: #ffffff;
		padding: 20px;
		border-bottom: 1px solid #e0e0e0;
		text-align: center;
		margin-bottom: 20px;
		border-radius: 8px;
		box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
	}
	
	.page-title {
		font-size: 24px;
		font-weight: 700;
		color: #333333;
	}
	
	/* 表格容器 */
	.table-container {
		background: #ffffff;
		border-radius: 8px;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
		overflow: hidden;
		border: 1px solid #e9ecef;
		width: 360px;
		max-width: 360px;
		margin: 0 auto;
		height: 560px; /* 头部40px + 13行*40px = 560px */
		display: flex;
		flex-direction: column;
	}
	
	/* 表格头部 */
	.table-header {
		display: flex;
		flex-direction: row;
		background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
		border-bottom: 2px solid #5a67d8;
		width: 100%;
		height: 40px;
	}
	
	.header-cell {
		flex: 1;
		padding: 16px 12px;
		text-align: center;
		border-right: 1px solid rgba(255, 255, 255, 0.2);
		font-size: 16px;
		font-weight: 700;
		color: #ffffff;
		display: flex;
		align-items: center;
		justify-content: center;
		text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
	}
	
	
	/* 表格内容 */
	.table-content {
		background: #ffffff;
		flex: 1;
		max-height: 520px; /* 13行*40px = 520px */
	}
	
	.table-row {
	display: flex;
	flex-direction: row;
	border-bottom: 1px solid #e9ecef;
	transition: background-color 0.2s;
	width: 100%;
	height: 40px;
}
	
	
 
	
	
	.table-cell {
	flex: 1;
	padding: 12px;
	text-align: center;
	border-right: 1px solid #e9ecef;
	font-size: 14px;
	color: #495057;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	min-height: 50px;
}
	
	
	/* 操作按钮容器 */
.action-buttons {
	display: flex;
	flex-direction: row;
	justify-content: center;
	align-items: center;
	width: 100%;
}
	
	/* 编辑和删除按钮 */
	.btn-edit, .btn-delete {
		padding: 1px 10px;
		border-radius: 4px;
		font-size: 10px;
		border: none;
 
		transition: all 0.2s;
		font-weight: 700;
		min-width: 50px;
		max-width: 58px;
		width: 58px;
	}
	
	.btn-edit {
		background: #007bff;
		color: white;
	}
	
	
	.btn-delete {
		background: #dc3545;
		color: white;
	}
	
	
	/* 列宽度设置 - 移动端优化 */
.col-1 {
	flex: 0 0 50px;
	max-width: 50px;
	width: 50px;
	min-width: 50px;
}

.col-2 {
	flex: 0 0 80px;
	max-width: 80px;
	width: 80px;
	min-width: 80px;
}

.col-3 {
	flex: 0 0 90px;
	max-width: 90px;
	width: 90px;
	min-width: 90px;
}

.col-4 {
	flex: 0 0 130px;
	max-width: 130px;
	width: 130px;
	min-width: 130px;
}

/* 按钮容器 */
.button-container {
	display: flex;
	flex-direction: row !important;
	justify-content: center;
	align-items: center;
 
	margin-top: 2px;
	padding: 20px;
	width: 100%;
}
.btn-add { margin-right: 30px; }

/* 增加行和保存按钮 */
.btn-add, .btn-save {
	width: 80px;
	height: 40px;
	min-width: 80px;
	max-width: 80px;
	flex-shrink: 0;
	border-radius: 6px;
	font-size: 14px;
	font-weight: 700;
	border: none;
 
	transition: all 0.3s;
	padding: 0;
	margin: 0;
	display: flex;
	align-items: center;
	justify-content: center;
}

.btn-add {
	background: #28a745;
	color: white;
}

/* 伪类选择器不支持，移除 hover 规则 */

.btn-save {
	background: #007bff;
	color: white;
}

/* 伪类选择器不支持，移除 hover 规则 */

.table-input {
	width: 100%;
	height: 30px;
	border: 1px solid #ddd;
	border-radius: 3px;
	padding: 0 8px;
	font-size: 12px;
	box-sizing: border-box;
	/* outline 不支持，移除 */
}

</style>
